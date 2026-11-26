import { useCallback, useMemo, useState } from 'react';
import { MedShareContext } from './medShareStore';
import {
  DEMO_ACCOUNTS,
  INITIAL_ACTIVITY,
  INITIAL_DONATIONS,
  INITIAL_REQUESTS,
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

export function MedShareProvider({ children }) {
  const [activePage, setActivePage] = useState('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [listings] = useState(MEDICINE_LISTINGS);
  const [donations, setDonations] = useState(INITIAL_DONATIONS);
  const [requests, setRequests] = useState(INITIAL_REQUESTS);
  const [activityLog, setActivityLog] = useState(INITIAL_ACTIVITY);
  const [selectedVerificationId, setSelectedVerificationId] = useState(INITIAL_DONATIONS[0].id);
  const [demoUser, setDemoUser] = useState(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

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

  const addDonation = useCallback((formValues) => {
    const checks = buildSimulatedChecks({
      medicineName: formValues.medicineName,
      batchNumber: formValues.batchNumber,
      expiryDate: formValues.expiryDate,
      hasImage: Boolean(formValues.imagePreviewUrl || formValues.imageFileName),
    });

    const newDonation = {
      id: `don-${Date.now()}`,
      medicineName: formValues.medicineName.trim(),
      manufacturer: formValues.manufacturer.trim(),
      batchNumber: formValues.batchNumber.trim(),
      expiryDate: formValues.expiryDate,
      quantity: Number(formValues.quantity),
      unitLabel: formValues.unitLabel || 'sealed packs',
      targetPartner: formValues.targetPartner,
      submittedAt: new Date().toISOString().slice(0, 10),
      imagePreviewUrl: formValues.imagePreviewUrl || '',
      imageFileName: formValues.imageFileName || 'demo_packaging_upload.jpg',
      verificationStatus: deriveVerificationStatus(checks),
      simulatedChecks: checks,
    };

    setDonations((prev) => [newDonation, ...prev]);
    setSelectedVerificationId(newDonation.id);
    setActivityLog((prev) => [
      {
        id: `act-${Date.now()}`,
        timestamp: 'Just now',
        title: `Donation submitted: ${newDonation.medicineName}`,
        category: 'Medicine Donation',
        detail: `Status: ${newDonation.verificationStatus}. Routed to ${newDonation.targetPartner}.`,
      },
      ...prev,
    ]);

    return newDonation;
  }, []);

  const rerunSimulatedCheck = useCallback((donationId) => {
    setDonations((prev) =>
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

  const submitAssistanceRequest = useCallback(({ listing, quantityRequested, notes }) => {
    const newRequest = {
      id: `req-${Date.now()}`,
      medicineName: `${listing.name} ${listing.strength}`,
      organizationName: listing.organizationName,
      location: listing.location,
      quantityRequested: Number(quantityRequested) || 1,
      submittedAt: new Date().toISOString().slice(0, 10),
      prescriptionStatus: listing.prescriptionRequired
        ? 'Prescription Check Required at Partner'
        : 'OTC — Pending Partner Confirmation',
      status: 'Submitted (Demo)',
      notes: notes?.trim() || '',
    };

    setRequests((prev) => [newRequest, ...prev]);
    setActivityLog((prev) => [
      {
        id: `act-${Date.now()}`,
        timestamp: 'Just now',
        title: `Assistance request submitted: ${newRequest.medicineName}`,
        category: 'Assistance Request',
        detail: `Demo request routed to ${listing.organizationName} (${listing.location}).`,
      },
      ...prev,
    ]);

    return newRequest;
  }, []);

  const loginDemoUser = useCallback((accountOrEmail) => {
    if (typeof accountOrEmail === 'string') {
      const matched = DEMO_ACCOUNTS.find((acc) => acc.id === accountOrEmail);
      setDemoUser(
        matched || {
          id: `user-${Date.now()}`,
          name: accountOrEmail.split('@')[0] || 'Demo Member',
          email: accountOrEmail,
          role: 'Community Member (Demo)',
          organization: 'Individual Account',
        }
      );
    } else if (accountOrEmail) {
      setDemoUser(accountOrEmail);
    }
    setIsLoginModalOpen(false);
  }, []);

  const logoutDemoUser = useCallback(() => {
    setDemoUser(null);
  }, []);

  const value = useMemo(
    () => ({
      activePage,
      searchQuery,
      setSearchQuery,
      navigateTo,
      listings,
      donations,
      requests,
      activityLog,
      selectedVerificationId,
      setSelectedVerificationId,
      addDonation,
      rerunSimulatedCheck,
      submitAssistanceRequest,
      demoUser,
      loginDemoUser,
      logoutDemoUser,
      isLoginModalOpen,
      setIsLoginModalOpen,
    }),
    [
      activePage,
      searchQuery,
      navigateTo,
      listings,
      donations,
      requests,
      activityLog,
      selectedVerificationId,
      addDonation,
      rerunSimulatedCheck,
      submitAssistanceRequest,
      demoUser,
      loginDemoUser,
      logoutDemoUser,
      isLoginModalOpen,
    ]
  );

  return <MedShareContext.Provider value={value}>{children}</MedShareContext.Provider>;
}
