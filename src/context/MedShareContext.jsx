import { useCallback, useEffect, useMemo, useState } from 'react';
import { MedShareContext } from './medShareStore';
import { supabase } from '../lib/supabaseClient';
import {
  INITIAL_ACTIVITY,
  INITIAL_DONATIONS,
  MEDICINE_LISTINGS,
} from '../constants/mockData';
import {
  addOrgInventoryRpc,
  adminReviewOrganizationRpc,
  adminUpdateMembershipRpc,
  checkIsPlatformAdmin,
  fetchAdminOrganizations,
  fetchMyOrganizations,
  fetchMyRequestHistory,
  fetchOrgInventory,
  fetchOrgMatchedRequests,
  fetchUserAssistanceRequests,
  fetchUserDonations,
  fetchUserProfile,
  fetchVerifiedPublicInventory,
  formatSupabaseAuthError,
  formatSupabaseRpcError,
  insertUserAssistanceRequest,
  insertUserDonation,
  isMissingMigrationObjectError,
  registerOrganizationRpc,
  reviewAssistanceRequestRpc,
  updateOrgInventoryRpc,
  updateUserProfileDisplayName,
} from '../services/medshareApi';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

function formatOrgTypeLabel(orgType) {
  const lower = (orgType || '').toLowerCase();
  if (lower === 'ngo') return 'NGO';
  if (lower === 'hospital') return 'Hospital';
  if (lower === 'pharmacy') return 'Pharmacy';
  return orgType || 'Partner';
}

function normalizeVerifiedListing(row) {
  return {
    id: row.inventory_id,
    organizationId: row.organization_id,
    name: row.medicine_name,
    strength: row.strength,
    dosageForm: row.dosage_form || 'Tablets',
    category: row.prescription_required ? 'Prescription Stock' : 'OTC Verified Stock',
    organizationName: row.organization_name,
    organizationType: formatOrgTypeLabel(row.organization_type),
    location: row.batch_reference ? `Batch ${row.batch_reference}` : 'Verified Partner Facility',
    availability: row.quantity <= 10 ? 'Low Stock' : 'Available',
    unitsAvailable: row.quantity,
    expiryDate: row.expiry_date,
    batchReference: row.batch_reference || '',
    prescriptionRequired: Boolean(row.prescription_required),
    storageRequirement: row.storage_requirement || 'Standard partner storage',
    verifiedBy: `${formatOrgTypeLabel(row.organization_type)} Partner`,
    isLiveDb: true,
  };
}

function buildSimulatedChecks({ medicineName, batchNumber, expiryDate, hasImage }) {
  const trimmedName = medicineName.trim();
  const matchedCatalog = MEDICINE_LISTINGS.find((item) =>
    trimmedName.toLowerCase().includes(item.name.split(' ')[0].toLowerCase())
  );

  const today = new Date();
  const parsedExpiry = expiryDate ? new Date(expiryDate) : null;
  const daysRemaining =
    parsedExpiry && !Number.isNaN(parsedExpiry.getTime())
      ? Math.round((parsedExpiry.getTime() - today.getTime()) / MS_PER_DAY)
      : 0;

  let expiryCheck;
  if (daysRemaining <= 0) {
    expiryCheck = {
      status: 'Warning',
      detail: `Submitted date (${expiryDate || 'missing'}) appears expired or invalid for intake.`,
    };
  } else if (daysRemaining < 90) {
    expiryCheck = {
      status: 'Warning',
      detail: `Approximately ${daysRemaining} days remaining; below the 90-day partner intake guideline.`,
    };
  } else {
    expiryCheck = {
      status: 'Passed',
      detail: `Approximately ${daysRemaining} days remaining before ${expiryDate}.`,
    };
  }

  const requiresRx = matchedCatalog ? matchedCatalog.prescriptionRequired : true;

  return {
    nameMatch: {
      status: matchedCatalog ? 'Matched' : 'Needs Review',
      confidence: matchedCatalog ? 94 : 74,
      detail: matchedCatalog
        ? `Simulated OCR matched catalog reference: ${matchedCatalog.name} (${matchedCatalog.strength}).`
        : `No exact catalog match for "${trimmedName}"; flagged for manual pharmacist nomenclature check.`,
    },
    expiryCheck,
    packagingCheck: {
      status: hasImage && batchNumber.trim() ? 'Passed' : 'Needs Review',
      detail:
        hasImage && batchNumber.trim()
          ? `Demo packaging image attached with batch ${batchNumber.trim()}. Physical seal check still required.`
          : 'Missing clear packaging photo or batch code; manual visual inspection required.',
    },
    prescriptionStatus: {
      status: requiresRx ? 'Prescription Required' : 'OTC / Pharmacist Review',
      detail: requiresRx
        ? 'Dispensing partner must validate a current patient prescription prior to allocation.'
        : 'Non-prescription category; still subject to accredited pharmacist intake approval.',
    },
  };
}

function deriveVerificationStatus(checks) {
  if (checks.expiryCheck.status === 'Warning') {
    return 'Flagged for Expiry Review';
  }
  if (checks.nameMatch.status === 'Needs Review' || checks.packagingCheck.status === 'Needs Review') {
    return 'Pending Manual Intake Review';
  }
  return 'Pre-Screened — Awaiting Pharmacist';
}

export function MedShareProvider({ children }) {
  const [activePage, setActivePage] = useState('home');
  const [searchQuery, setSearchQuery] = useState('');

  // Public verified inventory (falls back to mock demo listings if migration 003 isn't deployed yet)
  const [listings, setListings] = useState(MEDICINE_LISTINGS);
  const [listingsLoading, setListingsLoading] = useState(true);
  const [listingsError, setListingsError] = useState(null);
  const [listingsSource, setListingsSource] = useState('demo-fallback');

  // Authenticated user & session
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  // User-scoped profile, donations, assistance requests, and org memberships
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState(null);

  const [donations, setDonations] = useState([]);
  const [donationsLoading, setDonationsLoading] = useState(false);
  const [donationsError, setDonationsError] = useState(null);

  const [requests, setRequests] = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [requestsError, setRequestsError] = useState(null);
  const [myRequestHistory, setMyRequestHistory] = useState([]);

  const [organizations, setOrganizations] = useState([]);
  const [organizationsLoading, setOrganizationsLoading] = useState(false);
  const [organizationsError, setOrganizationsError] = useState(null);

  // Admin state (backed by DB platform_admins via SECURITY DEFINER RPC)
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminOrganizations, setAdminOrganizations] = useState([]);
  const [adminOrgsLoading, setAdminOrgsLoading] = useState(false);
  const [adminOrgsError, setAdminOrgsError] = useState(null);

  // Organization Workspace state (inventory & assistance request matching)
  const [orgInventory, setOrgInventory] = useState([]);
  const [orgInventoryLoading, setOrgInventoryLoading] = useState(false);
  const [orgInventoryError, setOrgInventoryError] = useState(null);

  const [orgMatchedRequests, setOrgMatchedRequests] = useState([]);
  const [orgRequestsLoading, setOrgRequestsLoading] = useState(false);
  const [orgRequestsError, setOrgRequestsError] = useState(null);

  // Simulated AI Verification demo queue & activity log
  const [verificationQueue, setVerificationQueue] = useState(INITIAL_DONATIONS);
  const [selectedVerificationId, setSelectedVerificationId] = useState(INITIAL_DONATIONS[0].id);
  const [activityLog, setActivityLog] = useState(INITIAL_ACTIVITY);

  const refreshPublicInventory = useCallback(async () => {
    setListingsLoading(true);
    setListingsError(null);
    try {
      const rows = await fetchVerifiedPublicInventory();
      setListings(rows.map(normalizeVerifiedListing));
      setListingsSource('supabase');
    } catch (error) {
      if (isMissingMigrationObjectError(error)) {
        setListings(MEDICINE_LISTINGS);
        setListingsSource('demo-fallback');
      } else {
        setListings([]);
        setListingsSource('supabase');
        setListingsError(
          formatSupabaseRpcError(error, 'Unable to load verified organization inventory.')
        );
      }
    } finally {
      setListingsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isCancelled = false;

    fetchVerifiedPublicInventory()
      .then((rows) => {
        if (isCancelled) return;
        setListings(rows.map(normalizeVerifiedListing));
        setListingsSource('supabase');
        setListingsError(null);
      })
      .catch((error) => {
        if (isCancelled) return;
        if (isMissingMigrationObjectError(error)) {
          setListings(MEDICINE_LISTINGS);
          setListingsSource('demo-fallback');
          setListingsError(null);
        } else {
          setListings([]);
          setListingsSource('supabase');
          setListingsError(
            formatSupabaseRpcError(error, 'Unable to load verified organization inventory.')
          );
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setListingsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!isMounted) return;
        setUser(data?.session?.user ?? null);
        setAuthLoading(false);
      })
      .catch(() => {
        if (!isMounted) return;
        setUser(null);
        setAuthLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return;
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const userId = user?.id ?? null;

  const clearPrivateState = useCallback(() => {
    setProfile(null);
    setProfileError(null);
    setProfileLoading(false);
    setDonations([]);
    setDonationsError(null);
    setDonationsLoading(false);
    setRequests([]);
    setRequestsError(null);
    setRequestsLoading(false);
    setMyRequestHistory([]);
    setOrganizations([]);
    setOrganizationsError(null);
    setOrganizationsLoading(false);
    setIsAdmin(false);
    setAdminOrganizations([]);
    setAdminOrgsError(null);
    setAdminOrgsLoading(false);
    setOrgInventory([]);
    setOrgInventoryError(null);
    setOrgInventoryLoading(false);
    setOrgMatchedRequests([]);
    setOrgRequestsError(null);
    setOrgRequestsLoading(false);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!userId) return null;
    setProfileLoading(true);
    setProfileError(null);
    try {
      const data = await fetchUserProfile(userId);
      setProfile(data);
      return data;
    } catch (error) {
      setProfile(null);
      setProfileError(error?.message || 'Unable to load your profile.');
      return null;
    } finally {
      setProfileLoading(false);
    }
  }, [userId]);

  const refreshDonations = useCallback(async () => {
    if (!userId) return [];
    setDonationsLoading(true);
    setDonationsError(null);
    try {
      const rows = await fetchUserDonations(userId);
      setDonations(rows);
      return rows;
    } catch (error) {
      setDonations([]);
      setDonationsError(error?.message || 'Unable to load your donations.');
      return [];
    } finally {
      setDonationsLoading(false);
    }
  }, [userId]);

  const refreshRequests = useCallback(async () => {
    if (!userId) return [];
    setRequestsLoading(true);
    setRequestsError(null);
    try {
      const [rows, history] = await Promise.all([
        fetchUserAssistanceRequests(userId),
        fetchMyRequestHistory().catch(() => []),
      ]);
      setRequests(rows);
      setMyRequestHistory(history);
      return rows;
    } catch (error) {
      setRequests([]);
      setMyRequestHistory([]);
      setRequestsError(error?.message || 'Unable to load your assistance requests.');
      return [];
    } finally {
      setRequestsLoading(false);
    }
  }, [userId]);

  const refreshOrganizations = useCallback(async () => {
    if (!userId) return [];
    setOrganizationsLoading(true);
    setOrganizationsError(null);
    try {
      const rows = await fetchMyOrganizations();
      setOrganizations(rows);
      return rows;
    } catch (error) {
      setOrganizations([]);
      setOrganizationsError(
        formatSupabaseRpcError(
          error,
          'Unable to load your organization registrations.',
          'Run 001_organization_registration_rpc.sql in Supabase.'
        )
      );
      return [];
    } finally {
      setOrganizationsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    let isCancelled = false;

    const loadUserWorkspace = async () => {
      if (!userId) {
        if (!isCancelled) clearPrivateState();
        return;
      }

      setProfileLoading(true);
      setProfileError(null);
      setDonationsLoading(true);
      setDonationsError(null);
      setRequestsLoading(true);
      setRequestsError(null);
      setOrganizationsLoading(true);
      setOrganizationsError(null);

      const results = await Promise.allSettled([
        fetchUserProfile(userId),
        fetchUserDonations(userId),
        fetchUserAssistanceRequests(userId),
        fetchMyRequestHistory(),
        fetchMyOrganizations(),
        checkIsPlatformAdmin(),
      ]);

      if (isCancelled) return;

      const [profileRes, donationsRes, requestsRes, historyRes, orgsRes, adminRes] = results;

      if (profileRes.status === 'fulfilled') {
        setProfile(profileRes.value);
      } else {
        setProfile(null);
        setProfileError(profileRes.reason?.message || 'Unable to load your profile.');
      }
      setProfileLoading(false);

      if (donationsRes.status === 'fulfilled') {
        setDonations(donationsRes.value);
      } else {
        setDonations([]);
        setDonationsError(donationsRes.reason?.message || 'Unable to load your donations.');
      }
      setDonationsLoading(false);

      if (requestsRes.status === 'fulfilled') {
        setRequests(requestsRes.value);
      } else {
        setRequests([]);
        setRequestsError(
          requestsRes.reason?.message || 'Unable to load your assistance requests.'
        );
      }
      setMyRequestHistory(historyRes.status === 'fulfilled' ? historyRes.value : []);
      setRequestsLoading(false);

      if (orgsRes.status === 'fulfilled') {
        setOrganizations(orgsRes.value);
      } else {
        setOrganizations([]);
        setOrganizationsError(
          formatSupabaseRpcError(
            orgsRes.reason,
            'Unable to load your organization registrations.',
            'Run 001_organization_registration_rpc.sql in Supabase.'
          )
        );
      }
      setOrganizationsLoading(false);

      setIsAdmin(adminRes.status === 'fulfilled' ? Boolean(adminRes.value) : false);
    };

    loadUserWorkspace();

    return () => {
      isCancelled = true;
    };
  }, [userId, clearPrivateState]);

  const updateProfileDisplayName = useCallback(
    async (nextDisplayName) => {
      if (!userId) return { error: 'You must be signed in to update your profile.' };
      const trimmedName = nextDisplayName.trim();
      if (!trimmedName) return { error: 'Display name cannot be empty.' };

      setProfileError(null);
      try {
        const updated = await updateUserProfileDisplayName(userId, trimmedName);
        if (!updated) {
          return {
            error:
              'No profile record exists for this account yet, so changes could not be saved.',
          };
        }
        const refreshed = await refreshProfile();
        setActivityLog((prev) => [
          {
            id: `act-${Date.now()}`,
            timestamp: 'Just now',
            title: `Profile display name updated to ${refreshed?.display_name || trimmedName}`,
            category: 'Profile',
            detail: 'Saved to public.profiles via Supabase RLS.',
          },
          ...prev,
        ]);
        return { profile: refreshed ?? updated };
      } catch (error) {
        return { error: error?.message || 'Unable to update display name.' };
      }
    },
    [userId, refreshProfile]
  );

  const userDisplayName = useMemo(() => {
    if (!user) return '';
    return (
      profile?.display_name?.trim() ||
      user.user_metadata?.display_name ||
      user.email?.split('@')[0] ||
      'Member'
    );
  }, [user, profile]);

  const navigateTo = useCallback((page, options = {}) => {
    setActivePage(page);
    if (typeof options.search === 'string') {
      setSearchQuery(options.search);
    }
    if (options.verificationId) {
      setSelectedVerificationId(options.verificationId);
    }
    if (options.sectionId) {
      setTimeout(() => {
        const el = document.getElementById(options.sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const submitDonation = useCallback(
    async (formValues) => {
      if (!userId) return { error: 'Please sign in before submitting a donation.' };

      const medicineName = (formValues.medicineName || '').trim();
      const strength = (formValues.strength || '').trim();
      const dosageForm = (formValues.dosageForm || '').trim();
      const expiryDate = formValues.expiryDate || '';
      const quantity = Number(formValues.quantity);

      if (!medicineName || !strength || !dosageForm || !expiryDate) {
        return { error: 'Medicine name, strength, dosage form, and expiry date are required.' };
      }
      if (!Number.isInteger(quantity) || quantity < 1) {
        return { error: 'Quantity must be a whole number of at least 1.' };
      }

      try {
        const data = await insertUserDonation({
          submitted_by: userId,
          medicine_name: medicineName,
          strength,
          dosage_form: dosageForm,
          quantity,
          expiry_date: expiryDate,
        });

        await refreshDonations();

        const checks = buildSimulatedChecks({
          medicineName: `${medicineName} ${strength}`,
          batchNumber: formValues.batchNumber || 'N/A',
          expiryDate,
          hasImage: Boolean(formValues.imagePreviewUrl || formValues.imageFileName),
        });

        const previewId = `sim-${data.id}`;
        setVerificationQueue((prev) => [
          {
            id: previewId,
            medicineName: `${medicineName} ${strength}`,
            manufacturer: formValues.manufacturer?.trim() || 'Recorded via Intake Form',
            batchNumber: formValues.batchNumber?.trim() || 'Pending Label Scan',
            expiryDate,
            quantity,
            unitLabel: dosageForm,
            targetPartner: formValues.targetPartner || 'Verified Partner Facility',
            submittedAt: (data.created_at || new Date().toISOString()).slice(0, 10),
            imagePreviewUrl: formValues.imagePreviewUrl || '',
            imageFileName: formValues.imageFileName || 'packaging_upload_demo.jpg',
            verificationStatus: deriveVerificationStatus(checks),
            simulatedChecks: checks,
          },
          ...prev,
        ]);
        setSelectedVerificationId(previewId);

        setActivityLog((prev) => [
          {
            id: `act-${Date.now()}`,
            timestamp: 'Just now',
            title: `Donation submitted: ${medicineName} (${strength})`,
            category: 'Medicine Donation',
            detail: `Saved to public.donations with status "${data.status ?? 'pending'}".`,
          },
          ...prev,
        ]);

        return { donation: data, previewId };
      } catch (error) {
        return { error: error?.message || 'Failed to submit donation to Supabase.' };
      }
    },
    [userId, refreshDonations]
  );

  const rerunSimulatedCheck = useCallback((donationId) => {
    setVerificationQueue((prev) =>
      prev.map((item) => {
        if (item.id !== donationId) return item;
        const refreshedChecks = buildSimulatedChecks({
          medicineName: item.medicineName,
          batchNumber: item.batchNumber,
          expiryDate: item.expiryDate,
          hasImage: Boolean(item.imagePreviewUrl || item.imageFileName),
        });
        const nextStatus =
          item.verificationStatus === 'Cleared by Partner Pharmacist'
            ? item.verificationStatus
            : deriveVerificationStatus(refreshedChecks);

        return {
          ...item,
          verificationStatus: nextStatus,
          simulatedChecks: refreshedChecks,
        };
      })
    );

    setActivityLog((prev) => [
      {
        id: `act-${Date.now()}`,
        timestamp: 'Just now',
        title: `Simulated pre-screening re-evaluated (${donationId})`,
        category: 'AI Pre-Screening',
        detail: 'Demo screening refreshed; licensed pharmacist approval remains mandatory.',
      },
      ...prev,
    ]);
  }, []);

  const submitAssistanceRequest = useCallback(
    async ({ listing, quantityRequested }) => {
      if (!userId) return { error: 'Please sign in before submitting an assistance request.' };

      const medicineName = (listing?.name || '').trim();
      const strength = listing?.strength ? String(listing.strength).trim() : null;
      const quantity = Number(quantityRequested);

      if (!medicineName) return { error: 'Medicine name is required.' };
      if (!Number.isInteger(quantity) || quantity <= 0) {
        return { error: 'Quantity must be a positive whole number.' };
      }

      try {
        const data = await insertUserAssistanceRequest({
          requested_by: userId,
          medicine_name: medicineName,
          strength: strength || null,
          quantity,
        });

        await refreshRequests();

        setActivityLog((prev) => [
          {
            id: `act-${Date.now()}`,
            timestamp: 'Just now',
            title: `Assistance request submitted: ${medicineName}${strength ? ` ${strength}` : ''}`,
            category: 'Assistance Request',
            detail: `Saved to public.assistance_requests with status "${data.status ?? 'submitted'}".`,
          },
          ...prev,
        ]);

        return { request: data };
      } catch (error) {
        return { error: error?.message || 'Failed to submit assistance request.' };
      }
    },
    [userId, refreshRequests]
  );

  const registerOrganization = useCallback(
    async ({ name, organizationType }) => {
      if (!userId) return { error: 'Please sign in before registering an organization.' };

      const trimmedName = (name || '').trim();
      const normalizedType = (organizationType || '').trim().toLowerCase();

      if (trimmedName.length < 2 || trimmedName.length > 150) {
        return { error: 'Organization name must be between 2 and 150 characters.' };
      }
      if (!['hospital', 'pharmacy', 'ngo'].includes(normalizedType)) {
        return { error: 'Please select a valid organization type (hospital, pharmacy, or NGO).' };
      }

      try {
        const data = await registerOrganizationRpc({
          name: trimmedName,
          organizationType: normalizedType,
        });
        await refreshOrganizations();

        setActivityLog((prev) => [
          {
            id: `act-${Date.now()}`,
            timestamp: 'Just now',
            title: `Organization registered: ${trimmedName}`,
            category: 'Organization Registration',
            detail: `Status: ${data?.verification_status ?? 'pending'} (pending admin verification).`,
          },
          ...prev,
        ]);

        return { organization: data };
      } catch (error) {
        return {
          error: formatSupabaseRpcError(
            error,
            'Failed to register organization.',
            'Run 001_organization_registration_rpc.sql in Supabase.'
          ),
        };
      }
    },
    [userId, refreshOrganizations]
  );

  // Admin actions
  const loadAdminOrganizations = useCallback(
    async (statusFilter = null) => {
      if (!userId || !isAdmin) return [];
      setAdminOrgsLoading(true);
      setAdminOrgsError(null);
      try {
        const rows = await fetchAdminOrganizations(statusFilter);
        setAdminOrganizations(rows);
        return rows;
      } catch (error) {
        setAdminOrganizations([]);
        setAdminOrgsError(
          formatSupabaseRpcError(
            error,
            'Unable to load organizations for admin review.',
            'Run 002_admin_and_org_verification.sql in Supabase.'
          )
        );
        return [];
      } finally {
        setAdminOrgsLoading(false);
      }
    },
    [userId, isAdmin]
  );

  const reviewOrganization = useCallback(
    async ({ organizationId, decision, statusFilter = null }) => {
      if (!userId || !isAdmin) {
        return { error: 'Platform administrator privileges are required.' };
      }
      try {
        const updated = await adminReviewOrganizationRpc({ organizationId, decision });
        await Promise.all([
          loadAdminOrganizations(statusFilter),
          refreshOrganizations(),
          refreshPublicInventory(),
        ]);
        return { organization: updated };
      } catch (error) {
        return { error: formatSupabaseRpcError(error, 'Failed to update organization status.') };
      }
    },
    [userId, isAdmin, loadAdminOrganizations, refreshOrganizations, refreshPublicInventory]
  );

  const updateMembershipStatus = useCallback(
    async ({ organizationId, memberUserId, membershipStatus, statusFilter = null }) => {
      if (!userId || !isAdmin) {
        return { error: 'Platform administrator privileges are required.' };
      }
      try {
        const updated = await adminUpdateMembershipRpc({
          organizationId,
          userId: memberUserId,
          membershipStatus,
        });
        await Promise.all([loadAdminOrganizations(statusFilter), refreshOrganizations()]);
        return { membership: updated };
      } catch (error) {
        return { error: formatSupabaseRpcError(error, 'Failed to update membership status.') };
      }
    },
    [userId, isAdmin, loadAdminOrganizations, refreshOrganizations]
  );

  // Organization Workspace: inventory & assistance matching actions
  const loadOrgInventory = useCallback(
    async (organizationId) => {
      if (!userId || !organizationId) {
        setOrgInventory([]);
        return [];
      }
      setOrgInventoryLoading(true);
      setOrgInventoryError(null);
      try {
        const rows = await fetchOrgInventory(organizationId);
        setOrgInventory(rows);
        return rows;
      } catch (error) {
        setOrgInventory([]);
        setOrgInventoryError(
          formatSupabaseRpcError(
            error,
            'Unable to load organization inventory.',
            'Ensure 003_organization_inventory.sql is deployed and membership is active.'
          )
        );
        return [];
      } finally {
        setOrgInventoryLoading(false);
      }
    },
    [userId]
  );

  const addOrgInventory = useCallback(
    async (params) => {
      if (!userId) return { error: 'Authentication required.' };
      try {
        const created = await addOrgInventoryRpc(params);
        await Promise.all([loadOrgInventory(params.organizationId), refreshPublicInventory()]);
        return { item: created };
      } catch (error) {
        return { error: formatSupabaseRpcError(error, 'Failed to add inventory item.') };
      }
    },
    [userId, loadOrgInventory, refreshPublicInventory]
  );

  const updateOrgInventory = useCallback(
    async ({ organizationId, ...params }) => {
      if (!userId) return { error: 'Authentication required.' };
      try {
        const updated = await updateOrgInventoryRpc(params);
        await Promise.all([loadOrgInventory(organizationId), refreshPublicInventory()]);
        return { item: updated };
      } catch (error) {
        return { error: formatSupabaseRpcError(error, 'Failed to update inventory item.') };
      }
    },
    [userId, loadOrgInventory, refreshPublicInventory]
  );

  const loadOrgMatchedRequests = useCallback(
    async (organizationId) => {
      if (!userId || !organizationId) {
        setOrgMatchedRequests([]);
        return [];
      }
      setOrgRequestsLoading(true);
      setOrgRequestsError(null);
      try {
        const rows = await fetchOrgMatchedRequests(organizationId);
        setOrgMatchedRequests(rows);
        return rows;
      } catch (error) {
        setOrgMatchedRequests([]);
        setOrgRequestsError(
          formatSupabaseRpcError(
            error,
            'Unable to load matched assistance requests.',
            'Ensure 004_assistance_matching_and_history.sql is deployed.'
          )
        );
        return [];
      } finally {
        setOrgRequestsLoading(false);
      }
    },
    [userId]
  );

  const reviewOrgAssistanceRequest = useCallback(
    async (params) => {
      if (!userId) return { error: 'Authentication required.' };
      try {
        const result = await reviewAssistanceRequestRpc(params);
        await Promise.all([
          loadOrgMatchedRequests(params.organizationId),
          refreshRequests(),
        ]);
        return { review: result };
      } catch (error) {
        return { error: formatSupabaseRpcError(error, 'Failed to record request review.') };
      }
    },
    [userId, loadOrgMatchedRequests, refreshRequests]
  );

  // Auth actions
  const signUpWithEmail = useCallback(async ({ email, password, displayName }) => {
    const trimmedName = displayName.trim();
    const trimmedEmail = email.trim();
    if (!trimmedName || !trimmedEmail || !password) {
      return { error: 'Display name, email, and password are required.' };
    }

    const { data, error } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
      options: { data: { display_name: trimmedName } },
    });

    if (error) return { error: formatSupabaseAuthError(error) };

    const alreadyRegistered =
      Array.isArray(data?.user?.identities) && data.user.identities.length === 0;
    if (alreadyRegistered) {
      return {
        error:
          'An account with this email may already exist or require email confirmation. Please check your inbox or sign in.',
      };
    }

    const needsEmailConfirmation = Boolean(data?.user && !data?.session);
    setActivityLog((prev) => [
      {
        id: `act-${Date.now()}`,
        timestamp: 'Just now',
        title: `Account registered for ${trimmedName}`,
        category: 'Authentication',
        detail: needsEmailConfirmation
          ? 'Email confirmation link sent; verification required before sign-in.'
          : 'Authenticated session started.',
      },
      ...prev,
    ]);

    return { user: data?.user ?? null, needsEmailConfirmation };
  }, []);

  const signInWithEmail = useCallback(async ({ email, password }) => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      return { error: 'Email and password are required.' };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: trimmedEmail,
      password,
    });

    if (error) return { error: formatSupabaseAuthError(error) };

    const signedInName =
      data?.user?.user_metadata?.display_name || trimmedEmail.split('@')[0] || 'Member';
    setActivityLog((prev) => [
      {
        id: `act-${Date.now()}`,
        timestamp: 'Just now',
        title: `Signed in as ${signedInName}`,
        category: 'Authentication',
        detail: 'Authenticated session verified via Supabase Auth.',
      },
      ...prev,
    ]);

    return { user: data?.user ?? null };
  }, []);

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) return { error: formatSupabaseAuthError(error) };
    clearPrivateState();
    return {};
  }, [clearPrivateState]);

  const value = useMemo(
    () => ({
      activePage,
      searchQuery,
      setSearchQuery,
      navigateTo,
      listings,
      listingsLoading,
      listingsError,
      listingsSource,
      refreshPublicInventory,
      donations,
      donationsLoading,
      donationsError,
      refreshDonations,
      submitDonation,
      verificationQueue,
      requests,
      requestsLoading,
      requestsError,
      myRequestHistory,
      refreshRequests,
      organizations,
      organizationsLoading,
      organizationsError,
      refreshOrganizations,
      registerOrganization,
      isAdmin,
      adminOrganizations,
      adminOrgsLoading,
      adminOrgsError,
      loadAdminOrganizations,
      reviewOrganization,
      updateMembershipStatus,
      orgInventory,
      orgInventoryLoading,
      orgInventoryError,
      loadOrgInventory,
      addOrgInventory,
      updateOrgInventory,
      orgMatchedRequests,
      orgRequestsLoading,
      orgRequestsError,
      loadOrgMatchedRequests,
      reviewOrgAssistanceRequest,
      activityLog,
      selectedVerificationId,
      setSelectedVerificationId,
      rerunSimulatedCheck,
      submitAssistanceRequest,
      user,
      userDisplayName,
      authLoading,
      profile,
      profileLoading,
      profileError,
      refreshProfile,
      updateProfileDisplayName,
      signUpWithEmail,
      signInWithEmail,
      signOut,
      isLoginModalOpen,
      setIsLoginModalOpen,
    }),
    [
      activePage,
      searchQuery,
      navigateTo,
      listings,
      listingsLoading,
      listingsError,
      listingsSource,
      refreshPublicInventory,
      donations,
      donationsLoading,
      donationsError,
      refreshDonations,
      submitDonation,
      verificationQueue,
      requests,
      requestsLoading,
      requestsError,
      myRequestHistory,
      refreshRequests,
      organizations,
      organizationsLoading,
      organizationsError,
      refreshOrganizations,
      registerOrganization,
      isAdmin,
      adminOrganizations,
      adminOrgsLoading,
      adminOrgsError,
      loadAdminOrganizations,
      reviewOrganization,
      updateMembershipStatus,
      orgInventory,
      orgInventoryLoading,
      orgInventoryError,
      loadOrgInventory,
      addOrgInventory,
      updateOrgInventory,
      orgMatchedRequests,
      orgRequestsLoading,
      orgRequestsError,
      loadOrgMatchedRequests,
      reviewOrgAssistanceRequest,
      activityLog,
      selectedVerificationId,
      rerunSimulatedCheck,
      submitAssistanceRequest,
      user,
      userDisplayName,
      authLoading,
      profile,
      profileLoading,
      profileError,
      refreshProfile,
      updateProfileDisplayName,
      signUpWithEmail,
      signInWithEmail,
      signOut,
      isLoginModalOpen,
    ]
  );

  return <MedShareContext.Provider value={value}>{children}</MedShareContext.Provider>;
}
