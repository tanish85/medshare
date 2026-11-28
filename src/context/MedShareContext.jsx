import { useCallback, useEffect, useMemo, useState } from 'react';
import { MedShareContext } from './medShareStore';
import { supabase } from '../lib/supabaseClient';
import {
  INITIAL_ACTIVITY,
  INITIAL_DONATIONS,
  MEDICINE_LISTINGS,
} from '../constants/mockData';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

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

function formatSupabaseRpcError(error, fallbackMessage) {
  const message = error?.message || fallbackMessage;
  if (
    error?.code === 'PGRST202' ||
    error?.code === '42883' ||
    /could not find the function/i.test(message)
  ) {
    return 'Organization registration RPC is not deployed in Supabase yet. Run the SQL migration in supabase/migrations/001_organization_registration_rpc.sql first.';
  }
  return message;
}

function formatSupabaseAuthError(error) {
  const message = error?.message || 'Authentication request failed. Please try again.';
  if (/email not confirmed/i.test(message)) {
    return 'Please verify your email address before signing in. Check your inbox (and spam folder) for the confirmation link.';
  }
  if (/invalid login credentials/i.test(message)) {
    return 'Invalid email or password. Please check your credentials and try again.';
  }
  return message;
}

export function MedShareProvider({ children }) {
  const [activePage, setActivePage] = useState('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [listings] = useState(MEDICINE_LISTINGS);
  const [donations, setDonations] = useState([]);
  const [donationsLoading, setDonationsLoading] = useState(false);
  const [donationsError, setDonationsError] = useState(null);
  const [verificationQueue, setVerificationQueue] = useState(INITIAL_DONATIONS);
  const [requests, setRequests] = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [requestsError, setRequestsError] = useState(null);
  const [organizations, setOrganizations] = useState([]);
  const [organizationsLoading, setOrganizationsLoading] = useState(false);
  const [organizationsError, setOrganizationsError] = useState(null);
  const [activityLog, setActivityLog] = useState(INITIAL_ACTIVITY);
  const [selectedVerificationId, setSelectedVerificationId] = useState(INITIAL_DONATIONS[0].id);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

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

  const fetchProfile = useCallback(async (targetUserId) => {
    if (!targetUserId) {
      setProfile(null);
      setProfileError(null);
      setProfileLoading(false);
      return null;
    }

    setProfileLoading(true);
    setProfileError(null);

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, display_name')
        .eq('id', targetUserId)
        .maybeSingle();

      if (error) {
        setProfile(null);
        setProfileError(error.message || 'Unable to load your profile.');
        return null;
      }

      setProfile(data ?? null);
      return data ?? null;
    } catch {
      setProfile(null);
      setProfileError('Unable to load your profile. Please try again.');
      return null;
    } finally {
      setProfileLoading(false);
    }
  }, []);

  const fetchDonations = useCallback(async (targetUserId) => {
    if (!targetUserId) {
      setDonations([]);
      setDonationsError(null);
      setDonationsLoading(false);
      return [];
    }

    setDonationsLoading(true);
    setDonationsError(null);

    try {
      const { data, error } = await supabase
        .from('donations')
        .select('*')
        .eq('submitted_by', targetUserId)
        .order('created_at', { ascending: false });

      if (error) {
        setDonations([]);
        setDonationsError(error.message || 'Unable to load your donations.');
        return [];
      }

      const rows = Array.isArray(data) ? data : [];
      setDonations(rows);
      return rows;
    } catch {
      setDonations([]);
      setDonationsError('Unable to load your donations. Please try again.');
      return [];
    } finally {
      setDonationsLoading(false);
    }
  }, []);

  const fetchRequests = useCallback(async (targetUserId) => {
    if (!targetUserId) {
      setRequests([]);
      setRequestsError(null);
      setRequestsLoading(false);
      return [];
    }

    setRequestsLoading(true);
    setRequestsError(null);

    try {
      const { data, error } = await supabase
        .from('assistance_requests')
        .select('*')
        .eq('requested_by', targetUserId)
        .order('created_at', { ascending: false });

      if (error) {
        setRequests([]);
        setRequestsError(error.message || 'Unable to load your assistance requests.');
        return [];
      }

      const rows = Array.isArray(data) ? data : [];
      setRequests(rows);
      return rows;
    } catch {
      setRequests([]);
      setRequestsError('Unable to load your assistance requests. Please try again.');
      return [];
    } finally {
      setRequestsLoading(false);
    }
  }, []);

  const fetchOrganizations = useCallback(async (targetUserId) => {
    if (!targetUserId) {
      setOrganizations([]);
      setOrganizationsError(null);
      setOrganizationsLoading(false);
      return [];
    }

    setOrganizationsLoading(true);
    setOrganizationsError(null);

    try {
      const { data, error } = await supabase.rpc('get_my_organizations');

      if (error) {
        setOrganizations([]);
        setOrganizationsError(
          formatSupabaseRpcError(error, 'Unable to load your organization registrations.')
        );
        return [];
      }

      const rows = Array.isArray(data) ? data : [];
      setOrganizations(rows);
      return rows;
    } catch {
      setOrganizations([]);
      setOrganizationsError('Unable to load your organization registrations. Please try again.');
      return [];
    } finally {
      setOrganizationsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isCancelled = false;

    const loadUserRecords = async () => {
      if (!userId) {
        if (!isCancelled) {
          setProfile(null);
          setProfileError(null);
          setProfileLoading(false);
          setDonations([]);
          setDonationsError(null);
          setDonationsLoading(false);
          setRequests([]);
          setRequestsError(null);
          setRequestsLoading(false);
          setOrganizations([]);
          setOrganizationsError(null);
          setOrganizationsLoading(false);
        }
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

      try {
        const [profileRes, donationsRes, requestsRes, organizationsRes] = await Promise.all([
          supabase
            .from('profiles')
            .select('id, display_name')
            .eq('id', userId)
            .maybeSingle(),
          supabase
            .from('donations')
            .select('*')
            .eq('submitted_by', userId)
            .order('created_at', { ascending: false }),
          supabase
            .from('assistance_requests')
            .select('*')
            .eq('requested_by', userId)
            .order('created_at', { ascending: false }),
          supabase.rpc('get_my_organizations'),
        ]);

        if (isCancelled) return;

        if (profileRes.error) {
          setProfile(null);
          setProfileError(profileRes.error.message || 'Unable to load your profile.');
        } else {
          setProfile(profileRes.data ?? null);
        }

        if (donationsRes.error) {
          setDonations([]);
          setDonationsError(donationsRes.error.message || 'Unable to load your donations.');
        } else {
          setDonations(Array.isArray(donationsRes.data) ? donationsRes.data : []);
        }

        if (requestsRes.error) {
          setRequests([]);
          setRequestsError(
            requestsRes.error.message || 'Unable to load your assistance requests.'
          );
        } else {
          setRequests(Array.isArray(requestsRes.data) ? requestsRes.data : []);
        }

        if (organizationsRes.error) {
          setOrganizations([]);
          setOrganizationsError(
            formatSupabaseRpcError(
              organizationsRes.error,
              'Unable to load your organization registrations.'
            )
          );
        } else {
          setOrganizations(Array.isArray(organizationsRes.data) ? organizationsRes.data : []);
        }
      } catch {
        if (!isCancelled) {
          setProfile(null);
          setProfileError('Unable to load your profile. Please try again.');
          setDonations([]);
          setDonationsError('Unable to load your donations. Please try again.');
          setRequests([]);
          setRequestsError('Unable to load your assistance requests. Please try again.');
          setOrganizations([]);
          setOrganizationsError(
            'Unable to load your organization registrations. Please try again.'
          );
        }
      } finally {
        if (!isCancelled) {
          setProfileLoading(false);
          setDonationsLoading(false);
          setRequestsLoading(false);
          setOrganizationsLoading(false);
        }
      }
    };

    loadUserRecords();

    return () => {
      isCancelled = true;
    };
  }, [userId]);

  const refreshProfile = useCallback(async () => {
    if (!userId) return null;
    return fetchProfile(userId);
  }, [userId, fetchProfile]);

  const refreshDonations = useCallback(async () => {
    if (!userId) return [];
    return fetchDonations(userId);
  }, [userId, fetchDonations]);

  const refreshRequests = useCallback(async () => {
    if (!userId) return [];
    return fetchRequests(userId);
  }, [userId, fetchRequests]);

  const refreshOrganizations = useCallback(async () => {
    if (!userId) return [];
    return fetchOrganizations(userId);
  }, [userId, fetchOrganizations]);

  const updateProfileDisplayName = useCallback(
    async (nextDisplayName) => {
      if (!userId) {
        return { error: 'You must be signed in to update your profile.' };
      }

      const trimmedName = nextDisplayName.trim();
      if (!trimmedName) {
        return { error: 'Display name cannot be empty.' };
      }

      setProfileError(null);

      try {
        const { data, error } = await supabase
          .from('profiles')
          .update({ display_name: trimmedName })
          .eq('id', userId)
          .select('id, display_name')
          .maybeSingle();

        if (error) {
          return { error: error.message || 'Unable to update display name.' };
        }

        if (!data) {
          return {
            error:
              'No profile record exists for this account yet, so changes could not be saved.',
          };
        }

        const refreshed = await fetchProfile(userId);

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

        return { profile: refreshed ?? data };
      } catch {
        return { error: 'Unable to update display name. Please try again.' };
      }
    },
    [userId, fetchProfile]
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
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const submitDonation = useCallback(
    async (formValues) => {
      if (!userId) {
        return { error: 'Please sign in before submitting a donation.' };
      }

      const medicineName = (formValues.medicineName || '').trim();
      const strength = (formValues.strength || '').trim();
      const dosageForm = (formValues.dosageForm || '').trim();
      const expiryDate = formValues.expiryDate || '';
      const quantity = Number(formValues.quantity);

      if (!medicineName || !strength || !dosageForm || !expiryDate) {
        return {
          error: 'Medicine name, strength, dosage form, and expiry date are required.',
        };
      }

      if (!Number.isInteger(quantity) || quantity < 1) {
        return { error: 'Quantity must be a whole number of at least 1.' };
      }

      const payload = {
        submitted_by: userId,
        medicine_name: medicineName,
        strength,
        dosage_form: dosageForm,
        quantity,
        expiry_date: expiryDate,
      };

      try {
        const { data, error } = await supabase
          .from('donations')
          .insert(payload)
          .select('*')
          .single();

        if (error) {
          return { error: error.message || 'Failed to submit donation to Supabase.' };
        }

        await fetchDonations(userId);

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
      } catch {
        return { error: 'Unable to submit donation right now. Please try again.' };
      }
    },
    [userId, fetchDonations]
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
      if (!userId) {
        return { error: 'Please sign in before submitting an assistance request.' };
      }

      const medicineName = (listing?.name || '').trim();
      const strength = listing?.strength ? String(listing.strength).trim() : null;
      const quantity = Number(quantityRequested);

      if (!medicineName) {
        return { error: 'Medicine name is required.' };
      }

      if (!Number.isInteger(quantity) || quantity <= 0) {
        return { error: 'Quantity must be a positive whole number.' };
      }

      const payload = {
        requested_by: userId,
        medicine_name: medicineName,
        strength: strength || null,
        quantity,
      };

      try {
        const { data, error } = await supabase
          .from('assistance_requests')
          .insert(payload)
          .select('*')
          .single();

        if (error) {
          return { error: error.message || 'Failed to submit assistance request.' };
        }

        await fetchRequests(userId);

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
      } catch {
        return { error: 'Unable to submit assistance request right now. Please try again.' };
      }
    },
    [userId, fetchRequests]
  );

  const registerOrganization = useCallback(
    async ({ name, organizationType }) => {
      if (!userId) {
        return { error: 'Please sign in before registering an organization.' };
      }

      const trimmedName = (name || '').trim();
      const normalizedType = (organizationType || '').trim().toLowerCase();

      if (trimmedName.length < 2 || trimmedName.length > 150) {
        return { error: 'Organization name must be between 2 and 150 characters.' };
      }

      if (!['hospital', 'pharmacy', 'ngo'].includes(normalizedType)) {
        return { error: 'Please select a valid organization type (hospital, pharmacy, or NGO).' };
      }

      try {
        const { data, error } = await supabase.rpc('register_organization', {
          p_name: trimmedName,
          p_organization_type: normalizedType,
        });

        if (error) {
          return {
            error: formatSupabaseRpcError(error, 'Failed to register organization.'),
          };
        }

        await fetchOrganizations(userId);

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
      } catch {
        return { error: 'Unable to register organization right now. Please try again.' };
      }
    },
    [userId, fetchOrganizations]
  );

  const signUpWithEmail = useCallback(async ({ email, password, displayName }) => {
    const trimmedName = displayName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedEmail || !password) {
      return { error: 'Display name, email, and password are required.' };
    }

    const { data, error } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
      options: {
        data: {
          display_name: trimmedName,
        },
      },
    });

    if (error) {
      return { error: formatSupabaseAuthError(error) };
    }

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

    return {
      user: data?.user ?? null,
      needsEmailConfirmation,
    };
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

    if (error) {
      return { error: formatSupabaseAuthError(error) };
    }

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
    if (error) {
      return { error: formatSupabaseAuthError(error) };
    }
    setProfile(null);
    setProfileError(null);
    setDonations([]);
    setDonationsError(null);
    setRequests([]);
    setRequestsError(null);
    setOrganizations([]);
    setOrganizationsError(null);
    return {};
  }, []);

  const value = useMemo(
    () => ({
      activePage,
      searchQuery,
      setSearchQuery,
      navigateTo,
      listings,
      donations,
      donationsLoading,
      donationsError,
      refreshDonations,
      submitDonation,
      verificationQueue,
      requests,
      requestsLoading,
      requestsError,
      refreshRequests,
      organizations,
      organizationsLoading,
      organizationsError,
      refreshOrganizations,
      registerOrganization,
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
      donations,
      donationsLoading,
      donationsError,
      refreshDonations,
      submitDonation,
      verificationQueue,
      requests,
      requestsLoading,
      requestsError,
      refreshRequests,
      organizations,
      organizationsLoading,
      organizationsError,
      refreshOrganizations,
      registerOrganization,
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
