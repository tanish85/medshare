import { useState } from 'react';
import { useMedShare } from '../../hooks/useMedShare';
import { BuildingIcon, CheckCircleIcon, CloseIcon, ShieldCheckIcon } from '../common/Icons';

/**
 * Demonstration modal for submitting a mock medicine assistance request to a verified partner.
 */
export function RequestAssistanceModal({ listing, onClose }) {
  const { submitAssistanceRequest, navigateTo } = useMedShare();
  const [quantityRequested, setQuantityRequested] = useState(1);
  const [notes, setNotes] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState(null);

  if (!listing) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!acknowledged) return;
    const created = submitAssistanceRequest({
      listing,
      quantityRequested,
      notes,
    });
    setSubmittedRequest(created);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="request-modal-title"
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close assistance request modal"
          className="absolute top-4 right-4 cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
        >
          <CloseIcon className="h-5 w-5" />
        </button>

        {!submittedRequest ? (
          <>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-clinical-50 px-2.5 py-1 text-xs font-semibold text-clinical-700">
              <BuildingIcon className="h-3.5 w-3.5" />
              Verified Organization Request (Demo)
            </span>
            <h2
              id="request-modal-title"
              className="mt-3 font-display text-xl font-bold text-slate-900"
            >
              {listing.name} {listing.strength}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Fulfilled exclusively by{' '}
              <span className="font-semibold text-slate-900">{listing.organizationName}</span> (
              {listing.location})
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="req-quantity"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Requested Quantity (packs)
                  </label>
                  <input
                    id="req-quantity"
                    type="number"
                    min={1}
                    max={Math.min(5, listing.unitsAvailable)}
                    value={quantityRequested}
                    onChange={(e) => setQuantityRequested(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                  />
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                  <p className="font-semibold text-slate-800">Dispensing Requirement</p>
                  <p className="mt-0.5">
                    {listing.prescriptionRequired
                      ? 'Valid clinical prescription verified at partner pickup.'
                      : 'Partner pharmacist eligibility review at pickup.'}
                  </p>
                </div>
              </div>

              <div>
                <label htmlFor="req-notes" className="block text-xs font-semibold text-slate-700">
                  Applicant Note (Optional Demo Field)
                </label>
                <textarea
                  id="req-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional pickup window or clinic reference..."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(e) => setAcknowledged(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>
                  I understand this is a <strong>demonstration prototype</strong> with zero
                  payments or peer-to-peer medicine transfers. Real fulfillment requires licensed
                  pharmacist verification.
                </span>
              </label>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!acknowledged}
                  className="cursor-pointer rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Submit Demo Request
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="py-2 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircleIcon className="h-6 w-6" />
            </div>
            <h3 className="mt-3 font-display text-lg font-bold text-slate-900">
              Demo Assistance Request Logged
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Your demonstration request for{' '}
              <span className="font-semibold text-slate-900">{submittedRequest.medicineName}</span>{' '}
              has been added to your User Dashboard.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-clinical-50 px-3 py-1.5 text-xs font-medium text-clinical-800">
              <ShieldCheckIcon className="h-4 w-4 text-clinical-600" />
              Partner: {submittedRequest.organizationName}
            </div>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Continue Browsing
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigateTo('dashboard');
                }}
                className="cursor-pointer rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                View in User Dashboard
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
