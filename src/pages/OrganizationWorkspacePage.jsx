import { useEffect, useState } from 'react';
import { useMedShare } from '../hooks/useMedShare';
import {
  AlertTriangleIcon,
  BuildingIcon,
  CheckCircleIcon,
  FileCheckIcon,
  PillIcon,
  ShieldCheckIcon,
} from '../components/common/Icons';
import { StatusBadge } from '../components/common/StatusBadge';

const DOSAGE_FORMS = [
  'Tablets',
  'Capsules',
  'Inhaler',
  'Oral Solution / Syrup',
  'Powder Sachets',
  'Topical Cream / Ointment',
  'Drops',
];

const INITIAL_INVENTORY_FORM = {
  medicineName: '',
  strength: '',
  dosageForm: 'Tablets',
  quantity: '10',
  expiryDate: '',
  batchReference: '',
  storageRequirement: '',
  prescriptionRequired: true,
};

function formatDate(value) {
  if (!value) return 'Recently';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value).slice(0, 10);
  return parsed.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Workspace for active members of verified organizations to manage medicine inventory
 * and explicitly review matched assistance requests without exposing requester PII.
 */
export function OrganizationWorkspacePage() {
  const {
    user,
    authLoading,
    setIsLoginModalOpen,
    organizations,
    organizationsLoading,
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
    navigateTo,
  } = useMedShare();

  const [selectedOrgId, setSelectedOrgId] = useState('');
  const [activeTab, setActiveTab] = useState('inventory'); // 'inventory' | 'matching'

  // Add inventory form state
  const [invForm, setInvForm] = useState(INITIAL_INVENTORY_FORM);
  const [invFormError, setInvFormError] = useState('');
  const [invSubmitting, setInvSubmitting] = useState(false);
  const [invFeedback, setInvFeedback] = useState('');

  // Inline inventory edit state
  const [editingItemId, setEditingItemId] = useState(null);
  const [editValues, setEditValues] = useState({
    quantity: '',
    expiryDate: '',
    batchReference: '',
    isAvailable: true,
  });
  const [busyRowId, setBusyRowId] = useState('');

  // Assistance request review notes map
  const [reviewNotes, setReviewNotes] = useState({});
  const [reviewFeedback, setReviewFeedback] = useState(null);

  const activeOrg =
    organizations.find((o) => o.organization_id === selectedOrgId) || organizations[0] || null;
  const activeOrgId = activeOrg?.organization_id || '';
  const isAuthorizedOrgMember =
    activeOrg?.verification_status === 'verified' &&
    activeOrg?.membership_status === 'active';

  useEffect(() => {
    if (!user || !activeOrgId || !isAuthorizedOrgMember) return;
    loadOrgInventory(activeOrgId);
    loadOrgMatchedRequests(activeOrgId);
  }, [user, activeOrgId, isAuthorizedOrgMember, loadOrgInventory, loadOrgMatchedRequests]);

  if (authLoading || organizationsLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-slate-500 sm:px-6 lg:px-8">
        Loading organization workspace...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-clinical-100 bg-clinical-50/70 p-6 sm:p-8">
          <h1 className="font-display text-xl font-bold text-slate-900">
            Sign In to Access Organization Workspace
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Verified organization inventory and assistance request matching require an active
            authenticated membership.
          </p>
          <button
            type="button"
            onClick={() => setIsLoginModalOpen(true)}
            className="mt-4 cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  if (!activeOrg) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center">
          <BuildingIcon className="mx-auto h-8 w-8 text-clinical-600" />
          <h1 className="mt-3 font-display text-xl font-bold text-slate-900">
            No Organization Membership Found
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Register a hospital, pharmacy, or NGO first to request verification.
          </p>
          <button
            type="button"
            onClick={() => navigateTo('register-organization')}
            className="mt-5 cursor-pointer rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            Register Organization
          </button>
        </div>
      </div>
    );
  }

  const handleAddInventory = async (e) => {
    e.preventDefault();
    if (invSubmitting) return;
    setInvFormError('');
    setInvFeedback('');

    const qty = Number(invForm.quantity);
    const todayStr = new Date().toISOString().slice(0, 10);

    if (!invForm.medicineName.trim() || !invForm.strength.trim() || !invForm.expiryDate) {
      setInvFormError('Medicine name, strength, and expiry date are required.');
      return;
    }
    if (!Number.isInteger(qty) || qty <= 0) {
      setInvFormError('Quantity must be a positive whole number.');
      return;
    }
    if (invForm.expiryDate < todayStr) {
      setInvFormError('Expiry date must be today or in the future.');
      return;
    }

    setInvSubmitting(true);
    try {
      const result = await addOrgInventory({
        organizationId: activeOrg.organization_id,
        medicineName: invForm.medicineName.trim(),
        strength: invForm.strength.trim(),
        dosageForm: invForm.dosageForm,
        quantity: qty,
        expiryDate: invForm.expiryDate,
        batchReference: invForm.batchReference.trim(),
        storageRequirement: invForm.storageRequirement.trim(),
        prescriptionRequired: invForm.prescriptionRequired,
      });

      if (result.error) {
        setInvFormError(result.error);
        return;
      }

      setInvForm(INITIAL_INVENTORY_FORM);
      setInvFeedback(`Added ${result.item?.medicine_name} (${result.item?.strength}) to inventory.`);
    } finally {
      setInvSubmitting(false);
    }
  };

  const startEditItem = (item) => {
    setEditingItemId(item.id);
    setEditValues({
      quantity: String(item.quantity),
      expiryDate: item.expiry_date,
      batchReference: item.batch_reference || '',
      isAvailable: Boolean(item.is_available),
    });
    setInvFormError('');
  };

  const handleSaveEdit = async (item) => {
    const qty = Number(editValues.quantity);
    if (!Number.isInteger(qty) || qty < 0) {
      setInvFormError('Quantity must be 0 or greater.');
      return;
    }
    if (!editValues.expiryDate) {
      setInvFormError('Expiry date is required.');
      return;
    }

    setBusyRowId(item.id);
    setInvFormError('');
    try {
      const res = await updateOrgInventory({
        organizationId: activeOrg.organization_id,
        inventoryId: item.id,
        quantity: qty,
        expiryDate: editValues.expiryDate,
        batchReference: editValues.batchReference,
        isAvailable: editValues.isAvailable,
      });
      if (res.error) {
        setInvFormError(res.error);
        return;
      }
      setEditingItemId(null);
      setInvFeedback(`Updated ${item.medicine_name}.`);
    } finally {
      setBusyRowId('');
    }
  };

  const handleToggleAvailability = async (item) => {
    setBusyRowId(item.id);
    setInvFormError('');
    try {
      const res = await updateOrgInventory({
        organizationId: activeOrg.organization_id,
        inventoryId: item.id,
        quantity: item.quantity,
        expiryDate: item.expiry_date,
        batchReference: item.batch_reference || '',
        isAvailable: !item.is_available,
      });
      if (res.error) {
        setInvFormError(res.error);
      } else {
        setInvFeedback(
          `${item.medicine_name} marked ${res.item?.is_available ? 'available' : 'unavailable'}.`
        );
      }
    } finally {
      setBusyRowId('');
    }
  };

  const handleRequestReview = async (req, decision) => {
    setBusyRowId(req.request_id);
    setReviewFeedback(null);
    try {
      const res = await reviewOrgAssistanceRequest({
        requestId: req.request_id,
        organizationId: activeOrg.organization_id,
        decision,
        inventoryId: req.matched_inventory_id,
        notes: reviewNotes[req.request_id] || '',
      });

      if (res.error) {
        setReviewFeedback({ type: 'error', text: res.error });
      } else {
        setReviewFeedback({
          type: 'success',
          text: `Recorded human review action "${decision}" for ${req.medicine_name}.`,
        });
      }
    } finally {
      setBusyRowId('');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header & Organization Selector */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
        <div>
          <span className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
            Verified Partner Operations
          </span>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
            Organization Workspace
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-slate-800">{activeOrg.name}</span>
            <StatusBadge label={activeOrg.organization_type} />
            <StatusBadge label={activeOrg.verification_status} />
            <StatusBadge label={activeOrg.membership_status} />
          </div>
        </div>

        {organizations.length > 1 && (
          <div>
            <label htmlFor="workspace-org-select" className="block text-xs font-semibold text-slate-600">
              Active Organization
            </label>
            <select
              id="workspace-org-select"
              value={activeOrg.organization_id}
              onChange={(e) => setSelectedOrgId(e.target.value)}
              className="mt-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900"
            >
              {organizations.map((org) => (
                <option key={org.organization_id} value={org.organization_id}>
                  {org.name} ({org.verification_status})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Verification / Membership Gate */}
      {!isAuthorizedOrgMember ? (
        <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50/70 p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <ShieldCheckIcon className="mt-0.5 h-6 w-6 shrink-0 text-amber-700" />
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Organization Verification &amp; Active Membership Required
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                Current state: Organization is{' '}
                <strong>{activeOrg.verification_status}</strong> and your membership is{' '}
                <strong>{activeOrg.membership_status}</strong>. Inventory management and
                assistance request matching are enforced at the database level and unlock only when
                a platform administrator verifies the organization and activates your membership.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Workspace Tabs */}
          <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
            <button
              type="button"
              onClick={() => setActiveTab('inventory')}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                activeTab === 'inventory'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              <PillIcon className="h-4 w-4" />
              Medicine Inventory ({orgInventory.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('matching')}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                activeTab === 'matching'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              <FileCheckIcon className="h-4 w-4" />
              Matched Assistance Requests ({orgMatchedRequests.length})
            </button>
          </div>

          {activeTab === 'inventory' ? (
            <div className="mt-6 grid gap-8 lg:grid-cols-12">
              {/* Add Inventory Form */}
              <form
                onSubmit={handleAddInventory}
                className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5"
              >
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Add Medicine Stock
                </h2>

                {invFormError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950"
                  >
                    <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                    <span>{invFormError}</span>
                  </div>
                )}

                {invFeedback && (
                  <div
                    role="status"
                    className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950"
                  >
                    <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                    <span>{invFeedback}</span>
                  </div>
                )}

                <div>
                  <label htmlFor="inv-med-name" className="block text-xs font-semibold text-slate-700">
                    Medicine Name *
                  </label>
                  <input
                    id="inv-med-name"
                    type="text"
                    required
                    value={invForm.medicineName}
                    onChange={(e) =>
                      setInvForm((prev) => ({ ...prev, medicineName: e.target.value }))
                    }
                    placeholder="e.g., Metformin Hydrochloride"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="inv-strength" className="block text-xs font-semibold text-slate-700">
                      Strength *
                    </label>
                    <input
                      id="inv-strength"
                      type="text"
                      required
                      value={invForm.strength}
                      onChange={(e) =>
                        setInvForm((prev) => ({ ...prev, strength: e.target.value }))
                      }
                      placeholder="e.g., 500 mg"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="inv-dosage" className="block text-xs font-semibold text-slate-700">
                      Dosage Form
                    </label>
                    <select
                      id="inv-dosage"
                      value={invForm.dosageForm}
                      onChange={(e) =>
                        setInvForm((prev) => ({ ...prev, dosageForm: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      {DOSAGE_FORMS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="inv-qty" className="block text-xs font-semibold text-slate-700">
                      Quantity *
                    </label>
                    <input
                      id="inv-qty"
                      type="number"
                      required
                      min={1}
                      step={1}
                      value={invForm.quantity}
                      onChange={(e) =>
                        setInvForm((prev) => ({ ...prev, quantity: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="inv-expiry" className="block text-xs font-semibold text-slate-700">
                      Expiry Date *
                    </label>
                    <input
                      id="inv-expiry"
                      type="date"
                      required
                      value={invForm.expiryDate}
                      onChange={(e) =>
                        setInvForm((prev) => ({ ...prev, expiryDate: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="inv-batch" className="block text-xs font-semibold text-slate-700">
                      Batch / Reference
                    </label>
                    <input
                      id="inv-batch"
                      type="text"
                      value={invForm.batchReference}
                      onChange={(e) =>
                        setInvForm((prev) => ({ ...prev, batchReference: e.target.value }))
                      }
                      placeholder="e.g., MF-90214C"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="inv-storage" className="block text-xs font-semibold text-slate-700">
                      Storage Note
                    </label>
                    <input
                      id="inv-storage"
                      type="text"
                      value={invForm.storageRequirement}
                      onChange={(e) =>
                        setInvForm((prev) => ({ ...prev, storageRequirement: e.target.value }))
                      }
                      placeholder="Below 25°C"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={invForm.prescriptionRequired}
                    onChange={(e) =>
                      setInvForm((prev) => ({
                        ...prev,
                        prescriptionRequired: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                  />
                  <span>Requires valid clinical prescription before dispensing</span>
                </label>

                <button
                  type="submit"
                  disabled={invSubmitting}
                  className="w-full cursor-pointer rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {invSubmitting ? 'Adding stock...' : 'Add to Verified Inventory'}
                </button>
              </form>

              {/* Organization Inventory List */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Organization Inventory ({orgInventory.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => loadOrgInventory(activeOrg.organization_id)}
                    className="cursor-pointer text-xs font-semibold text-clinical-700 hover:underline"
                  >
                    Refresh
                  </button>
                </div>

                {orgInventoryLoading ? (
                  <p className="mt-4 text-sm text-slate-500">Loading inventory...</p>
                ) : orgInventoryError ? (
                  <p className="mt-4 text-xs text-amber-800">{orgInventoryError}</p>
                ) : orgInventory.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">
                    No inventory items recorded for {activeOrg.name} yet.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {orgInventory.map((item) => {
                      const isEditing = editingItemId === item.id;
                      const isBusy = busyRowId === item.id;
                      return (
                        <div
                          key={item.id}
                          className="rounded-xl border border-slate-200/90 p-4"
                        >
                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-display text-base font-bold text-slate-900">
                                  {item.medicine_name}{' '}
                                  <span className="text-emerald-700">{item.strength}</span>
                                </h3>
                                <StatusBadge
                                  label={item.is_available && item.quantity > 0 ? 'Available' : 'Unavailable'}
                                  tone={item.is_available && item.quantity > 0 ? 'emerald' : 'slate'}
                                />
                              </div>
                              <p className="mt-1 text-xs text-slate-600">
                                {item.dosage_form} · Qty: <strong>{item.quantity}</strong> · Exp:{' '}
                                {item.expiry_date}
                                {item.batch_reference ? ` · Batch ${item.batch_reference}` : ''}
                              </p>
                              <p className="mt-0.5 text-[11px] text-slate-500">
                                Updated {formatDate(item.updated_at)}
                              </p>
                            </div>

                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  isEditing ? setEditingItemId(null) : startEditItem(item)
                                }
                                className="cursor-pointer rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                {isEditing ? 'Cancel' : 'Edit'}
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleToggleAvailability(item)}
                                className="cursor-pointer rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                {item.is_available ? 'Mark Unavailable' : 'Make Available'}
                              </button>
                            </div>
                          </div>

                          {isEditing && (
                            <div className="mt-3 grid gap-2 border-t border-slate-100 pt-3 sm:grid-cols-4">
                              <input
                                type="number"
                                min={0}
                                value={editValues.quantity}
                                onChange={(e) =>
                                  setEditValues((p) => ({ ...p, quantity: e.target.value }))
                                }
                                aria-label="Edit quantity"
                                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                              />
                              <input
                                type="date"
                                value={editValues.expiryDate}
                                onChange={(e) =>
                                  setEditValues((p) => ({ ...p, expiryDate: e.target.value }))
                                }
                                aria-label="Edit expiry date"
                                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                              />
                              <input
                                type="text"
                                value={editValues.batchReference}
                                onChange={(e) =>
                                  setEditValues((p) => ({ ...p, batchReference: e.target.value }))
                                }
                                placeholder="Batch ref"
                                aria-label="Edit batch reference"
                                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                              />
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleSaveEdit(item)}
                                className="cursor-pointer rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                              >
                                {isBusy ? 'Saving...' : 'Save Changes'}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Tab 2: Assistance Request Matching */
            <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Matched Assistance Requests ({orgMatchedRequests.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Matched by medicine name and strength against your available stock. Requester
                    PII is excluded, and every acceptance requires explicit human review.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => loadOrgMatchedRequests(activeOrg.organization_id)}
                  className="cursor-pointer self-start rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:self-auto"
                >
                  Refresh Matches
                </button>
              </div>

              {reviewFeedback && (
                <div
                  role={reviewFeedback.type === 'error' ? 'alert' : 'status'}
                  className={`mt-4 rounded-xl border p-3 text-xs ${
                    reviewFeedback.type === 'error'
                      ? 'border-amber-200 bg-amber-50 text-amber-950'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-950'
                  }`}
                >
                  {reviewFeedback.text}
                </div>
              )}

              {orgRequestsLoading ? (
                <p className="mt-5 text-sm text-slate-500">Checking matching requests...</p>
              ) : orgRequestsError ? (
                <p className="mt-5 text-xs text-amber-800">{orgRequestsError}</p>
              ) : orgMatchedRequests.length === 0 ? (
                <p className="mt-5 text-sm text-slate-500">
                  No open assistance requests currently match your organization&apos;s available
                  inventory.
                </p>
              ) : (
                <div className="mt-5 space-y-4">
                  {orgMatchedRequests.map((req) => {
                    const history = Array.isArray(req.history) ? req.history : [];
                    const isBusy = busyRowId === req.request_id;
                    const sufficientStock = req.available_quantity >= req.quantity;
                    return (
                      <div
                        key={req.request_id}
                        className="rounded-2xl border border-slate-200/90 bg-slate-50/40 p-5"
                      >
                        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-display text-base font-bold text-slate-900">
                                {req.medicine_name}{' '}
                                {req.strength && (
                                  <span className="text-emerald-700">{req.strength}</span>
                                )}
                              </h3>
                              <StatusBadge label={req.request_status} />
                            </div>
                            <p className="mt-1 text-xs text-slate-600">
                              Requested Qty: <strong>{req.quantity}</strong> · Submitted{' '}
                              {formatDate(req.created_at)}
                            </p>
                            <p className="mt-1 text-xs text-clinical-800">
                              Matched Inventory:{' '}
                              <strong>{req.available_quantity} available</strong> (Exp{' '}
                              {req.inventory_expiry_date}
                              {req.inventory_batch_reference
                                ? ` · Batch ${req.inventory_batch_reference}`
                                : ''}
                              )
                            </p>
                          </div>

                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <input
                              type="text"
                              value={reviewNotes[req.request_id] || ''}
                              onChange={(e) =>
                                setReviewNotes((prev) => ({
                                  ...prev,
                                  [req.request_id]: e.target.value,
                                }))
                              }
                              placeholder="Optional clinical review note..."
                              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
                            />
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleRequestReview(req, 'under_review')}
                                className="cursor-pointer rounded-lg border border-clinical-200 bg-clinical-50 px-3 py-1.5 text-xs font-semibold text-clinical-800 hover:bg-clinical-100 disabled:opacity-50"
                              >
                                Under Review
                              </button>
                              <button
                                type="button"
                                disabled={isBusy || !sufficientStock}
                                title={
                                  sufficientStock
                                    ? 'Explicitly accept match for partner verification'
                                    : 'Insufficient stock in matched inventory item'
                                }
                                onClick={() => handleRequestReview(req, 'accepted')}
                                className="cursor-pointer rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                Accept Match
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleRequestReview(req, 'rejected')}
                                className="cursor-pointer rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                              >
                                Reject
                              </button>
                            </div>
                          </div>
                        </div>

                        {history.length > 0 && (
                          <div className="mt-4 border-t border-slate-200/70 pt-3">
                            <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                              Review Status History
                            </p>
                            <ul className="mt-1.5 space-y-1 text-xs text-slate-600">
                              {history.map((entry) => (
                                <li key={entry.id} className="flex flex-wrap items-center gap-2">
                                  <StatusBadge label={entry.action} />
                                  <span>{formatDate(entry.created_at)}</span>
                                  {entry.notes && (
                                    <span className="text-slate-500">— {entry.notes}</span>
                                  )}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
