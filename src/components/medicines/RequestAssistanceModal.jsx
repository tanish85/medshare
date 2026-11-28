import { useState } from 'react';
import { useMedShare } from '../../hooks/useMedShare';
import {
  AlertTriangleIcon,
  BuildingIcon,
  CheckCircleIcon,
  CloseIcon,
  ShieldCheckIcon,
} from '../common/Icons';
import { StatusBadge } from '../common/StatusBadge';

/**
 * Authenticated modal for submitting a medicine assistance request to Supabase public.assistance_requests.
 */
export function RequestAssistanceModal({ listing, onClose }) {
  const { user, authLoading, setIsLoginModalOpen, submitAssistanceRequest, navigateTo } =
    useMedShare();
  const [quantityRequested, setQuantityRequested] = useState('1');
  const [acknowledged, setAcknowledged] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [submittedRequest, setSubmittedRequest] = useState(null);

  if (!listing) return null;

  const maxQuantity = Math.max(1, Math.min(5, listing.unitsAvailable));

  const handleClose = () => {
    setQuantityRequested('1');
    setAcknowledged(false);
    setSubmitting(false);
    setErrorMessage('');
    setSubmittedRequest(null);
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMessage('');

    if (!user) {
      setErrorMessage('Please sign in before submitting an assistance request.');
      setIsLoginModalOpen(true);
      return;
    }

    const parsedQuantity = Number(quantityRequested);
    if (!Number.isInteger(parsedQuantity) || parsedQuantity < 1) {
      setErrorMessage('Requested quantity must be a positive whole number.');
      return;
    }

    if (parsedQuantity > maxQuantity) {
      setErrorMessage(`Requested quantity cannot exceed ${maxQuantity} packs per request.`);
      return;
    }

    if (!acknowledged) {
      setErrorMessage('Please confirm the safety acknowledgment before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitAssistanceRequest({
        listing,
        quantityRequested: parsedQuantity,
      });

      if (result.error) {
        setErrorMessage(result.error);
        return;
      }

      setSubmittedRequest(result.request);
    } finally {
      setSubmitting(false);
    }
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
          onClick={handleClose}
          aria-label="Close assistance request modal"
          className="absolute top-4 right-4 cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
        >
          <CloseIcon className="h-5 w-5" />
        </button>

        {!submittedRequest ? (
          <>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-clinical-50 px-2.5 py-1 text-xs font-semibold text-clinical-700">
              <BuildingIcon className="h-3.5 w-3.5" />
              Verified Organization Request
            </span>
            <h2
              id="request-modal-title"
              className="mt-3 font-display text-xl font-bold text-slate-900"
            >
              {listing.name} {listing.strength}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Reference listing from{' '}
              <span className="font-semibold text-slate-900">{listing.organizationName}</span> (
              {listing.location})
            </p>

            {!authLoading && !user && (
              <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-clinical-100 bg-clinical-50/80 p-3.5 sm:flex-row sm:items-center">
                <div className="text-xs text-slate-700">
                  <p className="font-bold text-clinical-900">Sign In Required</p>
                  <p className="mt-0.5">
                    Sign in to submit an assistance request under your Supabase account.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsLoginModalOpen(true)}
                  className="shrink-0 cursor-pointer rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                >
                  Sign In
                </button>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950"
              >
                <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="req-quantity"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Requested Quantity (packs, max {maxQuantity})
                  </label>
                  <input
                    id="req-quantity"
                    type="number"
                    required
                    min={1}
                    max={maxQuantity}
                    step={1}
                    value={quantityRequested}
                    onChange={(e) => {
                      setQuantityRequested(e.target.value);
                      if (errorMessage) setErrorMessage('');
                    }}
                    disabled={submitting}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:bg-slate-100"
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

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(e) => {
                    setAcknowledged(e.target.checked);
                    if (errorMessage) setErrorMessage('');
                  }}
                  disabled={submitting}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>
                  I understand this platform involves <strong>zero payments</strong> or
                  peer-to-peer medicine transfers. Real fulfillment requires licensed pharmacist
                  verification through an accredited organization.
                </span>
              </label>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={submitting}
                  className="cursor-pointer rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !acknowledged || !user || authLoading}
                  className="cursor-pointer rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? 'Submitting request...' : 'Submit Assistance Request'}
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="py-2 text-center" role="status">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircleIcon className="h-6 w-6" />
            </div>
            <h3 className="mt-3 font-display text-lg font-bold text-slate-900">
              Assistance Request Submitted
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Your request for{' '}
              <span className="font-semibold text-slate-900">
                {submittedRequest.medicine_name}
                {submittedRequest.strength ? ` ${submittedRequest.strength}` : ''}
              </span>{' '}
              (Qty: {submittedRequest.quantity}) has been saved to Supabase.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-lg bg-clinical-50 px-3 py-1.5 text-xs font-medium text-clinical-800">
              <ShieldCheckIcon className="h-4 w-4 text-clinical-600" />
              <span>Status:</span>
              <StatusBadge label={submittedRequest.status || 'submitted'} />
            </div>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={handleClose}
                className="cursor-pointer rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Continue Browsing
              </button>
              <button
                type="button"
                onClick={() => {
                  handleClose();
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
