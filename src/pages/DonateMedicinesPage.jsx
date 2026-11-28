import { useState } from 'react';
import { useMedShare } from '../hooks/useMedShare';
import { extractMedicineLabelFromImage } from '../services/ocrService';
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  FileCheckIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UploadIcon,
} from '../components/common/Icons';
import { StatusBadge } from '../components/common/StatusBadge';
import { OcrReviewPanel } from '../components/common/OcrReviewPanel';

const PARTNER_FACILITIES = [
  'St. Jude Community Hospital Pharmacy (Austin, TX)',
  'CareBridge Relief NGO (Chicago, IL)',
  'Mercy Regional Dispensary (Seattle, WA)',
  'HarborHealth Outreach Pharmacy (Boston, MA)',
  'Riverview Medical Center (Chicago, IL)',
];

const DOSAGE_FORMS = [
  'Tablets',
  'Capsules',
  'Inhaler',
  'Oral Solution / Syrup',
  'Powder Sachets',
  'Topical Cream / Ointment',
  'Drops',
];

const SAMPLE_PACKAGING_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="260" viewBox="0 0 480 260">
    <rect width="480" height="260" rx="16" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
    <rect x="28" y="28" width="424" height="204" rx="12" fill="#ffffff" stroke="#10b981" stroke-width="2"/>
    <rect x="28" y="28" width="424" height="44" rx="12" fill="#059669"/>
    <text x="48" y="56" fill="#ffffff" font-family="Arial, sans-serif" font-size="16" font-weight="bold">DEMO PACKAGING LABEL — SEALED</text>
    <text x="48" y="106" fill="#0f172a" font-family="Arial, sans-serif" font-size="20" font-weight="bold">Metformin Hydrochloride 500 mg</text>
    <text x="48" y="134" fill="#475569" font-family="Arial, sans-serif" font-size="14">Mfr: SunCare Generics Ltd. · 30 Film-Coated Tablets</text>
    <text x="48" y="170" fill="#0f172a" font-family="Arial, sans-serif" font-size="14">Batch: MF-90214C   |   Exp: 2027-11-30</text>
    <text x="48" y="204" fill="#047857" font-family="Arial, sans-serif" font-size="12" font-weight="bold">FICTIONAL PROTOTYPE IMAGE FOR PRE-SCREENING DEMO</text>
  </svg>`
)}`;

const INITIAL_FORM = {
  medicineName: '',
  strength: '',
  dosageForm: 'Tablets',
  manufacturer: '',
  batchNumber: '',
  expiryDate: '',
  quantity: '2',
  targetPartner: PARTNER_FACILITIES[0],
  imagePreviewUrl: '',
  imageFileName: '',
  safetyConfirmed: false,
};

/**
 * Donation intake form connected to Supabase public.donations with required validation,
 * authenticated submitted_by enforcement, packaging preview, and database status display.
 */
export function DonateMedicinesPage() {
  const {
    user,
    authLoading,
    setIsLoginModalOpen,
    donations,
    submitDonation,
    navigateTo,
  } = useMedShare();

  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [latestResult, setLatestResult] = useState(null);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrError, setOcrError] = useState('');
  const [ocrResult, setOcrResult] = useState(null);
  const [ocrDraft, setOcrDraft] = useState({
    medicineName: '',
    strength: '',
    dosageForm: '',
    batchNumber: '',
    expiryDate: '',
  });

  const handleFieldChange = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (formError) setFormError('');
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Please select a valid image file (PNG, JPG, or WEBP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({
        ...prev,
        imagePreviewUrl: typeof reader.result === 'string' ? reader.result : '',
        imageFileName: file.name,
      }));
      setFormError('');
    };
    reader.readAsDataURL(file);
  };

  const handleUseSampleImage = () => {
    setForm((prev) => ({
      ...prev,
      imagePreviewUrl: SAMPLE_PACKAGING_SVG,
      imageFileName: 'sample_sealed_pack_demo.svg',
    }));
    setFormError('');
    setOcrResult(null);
    setOcrError('');
  };

  const handleRunOcr = async () => {
    if (ocrLoading) return;
    setOcrError('');
    setOcrLoading(true);
    try {
      const result = await extractMedicineLabelFromImage({
        fileName: form.imageFileName,
        dataUrl: form.imagePreviewUrl,
      });
      setOcrResult(result);
      setOcrDraft({
        medicineName: result.extracted.medicineName || '',
        strength: result.extracted.strength || '',
        dosageForm: result.extracted.dosageForm || '',
        batchNumber: result.extracted.batchNumber || '',
        expiryDate: result.extracted.expiryDate || '',
      });
    } catch (error) {
      setOcrError(error?.message || 'Unable to extract label information.');
    } finally {
      setOcrLoading(false);
    }
  };

  const handleApplyOcrDraft = () => {
    setForm((prev) => ({
      ...prev,
      medicineName: ocrDraft.medicineName.trim() || prev.medicineName,
      strength: ocrDraft.strength.trim() || prev.strength,
      dosageForm: DOSAGE_FORMS.includes(ocrDraft.dosageForm)
        ? ocrDraft.dosageForm
        : prev.dosageForm,
      batchNumber: ocrDraft.batchNumber.trim() || prev.batchNumber,
      expiryDate: ocrDraft.expiryDate || prev.expiryDate,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!user) {
      setFormError('Please sign in to submit a medicine donation.');
      setIsLoginModalOpen(true);
      return;
    }

    const trimmedName = form.medicineName.trim();
    const trimmedStrength = form.strength.trim();
    const trimmedDosageForm = form.dosageForm.trim();
    const parsedQuantity = Number(form.quantity);

    if (!trimmedName || !trimmedStrength || !trimmedDosageForm || !form.expiryDate) {
      setFormError(
        'Please complete all required fields: medicine name, strength, dosage form, and expiry date.'
      );
      return;
    }

    if (!Number.isInteger(parsedQuantity) || parsedQuantity < 1) {
      setFormError('Please enter a valid whole-number quantity of at least 1.');
      return;
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    if (form.expiryDate < todayStr) {
      setFormError('Expiry date cannot be in the past; expired medicines cannot be donated.');
      return;
    }

    if (!form.safetyConfirmed) {
      setFormError('Please confirm the safety acknowledgment before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitDonation({
        medicineName: trimmedName,
        strength: trimmedStrength,
        dosageForm: trimmedDosageForm,
        quantity: parsedQuantity,
        expiryDate: form.expiryDate,
        manufacturer: form.manufacturer,
        batchNumber: form.batchNumber,
        targetPartner: form.targetPartner,
        imagePreviewUrl: form.imagePreviewUrl,
        imageFileName: form.imageFileName,
      });

      if (result.error) {
        setFormError(result.error);
        return;
      }

      setLatestResult(result);
      setForm(INITIAL_FORM);
    } finally {
      setSubmitting(false);
    }
  };

  const highlightedDonation = latestResult?.donation || donations[0] || null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6">
        <span className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
          Partner-Guided Surplus Intake
        </span>
        <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
          Donate Medicines
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
          Log unopened, unexpired medicine details for verified partner drop-off review. No
          medicine sales, payments, or peer-to-peer transfers occur.
        </p>
      </div>

      {/* Sign-in Prompt when unauthenticated */}
      {!authLoading && !user && (
        <div className="mt-6 flex flex-col justify-between gap-3 rounded-2xl border border-clinical-100 bg-clinical-50/80 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <ShieldCheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-clinical-700" />
            <div className="text-xs text-slate-700">
              <p className="font-bold text-clinical-900">Authentication Required to Submit</p>
              <p className="mt-0.5">
                Sign in with your Supabase account so your donation is securely recorded under
                your user ID.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsLoginModalOpen(true)}
            className="shrink-0 cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            Sign In / Create Account
          </button>
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Left: Donation Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Medicine Submission Details
            </h2>
            <span className="rounded-full bg-clinical-50 px-2.5 py-1 text-xs font-medium text-clinical-800">
              Supabase Intake
            </span>
          </div>

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900"
            >
              <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="med-name" className="block text-xs font-semibold text-slate-700">
                Medicine Name *
              </label>
              <input
                id="med-name"
                type="text"
                required
                value={form.medicineName}
                onChange={handleFieldChange('medicineName')}
                placeholder="e.g., Metformin Hydrochloride"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="med-strength" className="block text-xs font-semibold text-slate-700">
                Strength *
              </label>
              <input
                id="med-strength"
                type="text"
                required
                value={form.strength}
                onChange={handleFieldChange('strength')}
                placeholder="e.g., 500 mg"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="med-dosage-form"
                className="block text-xs font-semibold text-slate-700"
              >
                Dosage Form *
              </label>
              <select
                id="med-dosage-form"
                required
                value={form.dosageForm}
                onChange={handleFieldChange('dosageForm')}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
              >
                {DOSAGE_FORMS.map((dosage) => (
                  <option key={dosage} value={dosage}>
                    {dosage}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="med-quantity" className="block text-xs font-semibold text-slate-700">
                Quantity *
              </label>
              <input
                id="med-quantity"
                type="number"
                required
                min={1}
                step={1}
                value={form.quantity}
                onChange={handleFieldChange('quantity')}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="med-expiry" className="block text-xs font-semibold text-slate-700">
                Expiry Date *
              </label>
              <input
                id="med-expiry"
                type="date"
                required
                value={form.expiryDate}
                onChange={handleFieldChange('expiryDate')}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="med-manufacturer"
                className="block text-xs font-semibold text-slate-700"
              >
                Manufacturer (Optional for Pre-Screen)
              </label>
              <input
                id="med-manufacturer"
                type="text"
                value={form.manufacturer}
                onChange={handleFieldChange('manufacturer')}
                placeholder="e.g., SunCare Generics Ltd."
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="med-batch" className="block text-xs font-semibold text-slate-700">
                Batch / Lot Number (Optional for Pre-Screen)
              </label>
              <input
                id="med-batch"
                type="text"
                value={form.batchNumber}
                onChange={handleFieldChange('batchNumber')}
                placeholder="e.g., MF-90214C"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="med-partner" className="block text-xs font-semibold text-slate-700">
                Preferred Drop-Off / Review Partner
              </label>
              <select
                id="med-partner"
                value={form.targetPartner}
                onChange={handleFieldChange('targetPartner')}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
              >
                {PARTNER_FACILITIES.map((partner) => (
                  <option key={partner} value={partner}>
                    {partner}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Packaging Image Preview */}
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="med-image" className="block text-xs font-semibold text-slate-700">
                Medicine Packaging Image Preview (Local Demo)
              </label>
              <button
                type="button"
                onClick={handleUseSampleImage}
                className="cursor-pointer text-xs font-semibold text-clinical-700 hover:text-clinical-800"
              >
                Use sample demo label image
              </button>
            </div>

            <div className="mt-2 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-5 text-center transition-colors hover:border-emerald-400">
              {form.imagePreviewUrl ? (
                <div className="space-y-3">
                  <img
                    src={form.imagePreviewUrl}
                    alt="Uploaded medicine packaging preview"
                    className="mx-auto max-h-48 rounded-xl border border-slate-200 object-contain shadow-xs"
                  />
                  <div className="flex flex-wrap items-center justify-center gap-3 text-xs">
                    <span className="font-medium text-slate-700">{form.imageFileName}</span>
                    <button
                      type="button"
                      disabled={ocrLoading}
                      onClick={handleRunOcr}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-60"
                    >
                      <SparklesIcon className="h-3.5 w-3.5" />
                      {ocrLoading ? 'Extracting...' : 'Extract Label (OCR)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setForm((prev) => ({
                          ...prev,
                          imagePreviewUrl: '',
                          imageFileName: '',
                        }));
                        setOcrResult(null);
                        setOcrError('');
                      }}
                      className="cursor-pointer font-semibold text-amber-700 hover:underline"
                    >
                      Remove image
                    </button>
                  </div>
                </div>
              ) : (
                <label htmlFor="med-image" className="flex cursor-pointer flex-col items-center">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                    <UploadIcon className="h-5 w-5" />
                  </div>
                  <span className="mt-2.5 text-sm font-semibold text-slate-800">
                    Upload packaging photo
                  </span>
                  <span className="mt-1 text-xs text-slate-500">
                    PNG, JPG, or WEBP showing sealed pack, batch number, and expiry date
                  </span>
                  <input
                    id="med-image"
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="sr-only"
                  />
                </label>
              )}
            </div>

            {ocrError && (
              <p role="alert" className="mt-2 text-xs text-amber-800">
                {ocrError}
              </p>
            )}

            <OcrReviewPanel
              ocrResult={ocrResult}
              ocrDraft={ocrDraft}
              onDraftChange={(field, value) =>
                setOcrDraft((prev) => ({ ...prev, [field]: value }))
              }
              actionLabel="Apply Reviewed Fields to Form"
              onAction={handleApplyOcrDraft}
            />
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={form.safetyConfirmed}
              onChange={handleFieldChange('safetyConfirmed')}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <span>
              I confirm this submission involves zero medicine sales, payments, or peer-to-peer
              transfers, and requires licensed pharmacist verification before redistribution.
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full cursor-pointer rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Submitting donation...' : 'Submit Medicine Donation'}
          </button>
        </form>

        {/* Right: Database Record & Verification Status Panel */}
        <aside className="space-y-6 lg:col-span-5">
          {latestResult?.donation && (
            <div
              role="status"
              className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5"
            >
              <div className="flex items-start gap-3">
                <CheckCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Donation Saved to Supabase
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">
                    <strong>
                      {latestResult.donation.medicine_name} ({latestResult.donation.strength})
                    </strong>{' '}
                    has been recorded under your account and refreshed in your dashboard.
                  </p>
                </div>
              </div>
            </div>
          )}

          {highlightedDonation ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-clinical-700 uppercase">
                    <FileCheckIcon className="h-4 w-4" />
                    Database Record Status
                  </span>
                  <h2 className="mt-1 font-display text-lg font-bold text-slate-900">
                    {highlightedDonation.medicine_name}{' '}
                    <span className="text-emerald-700">{highlightedDonation.strength}</span>
                  </h2>
                </div>
                <StatusBadge label={highlightedDonation.status || 'pending'} />
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-slate-500">Dosage Form</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {highlightedDonation.dosage_form}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-slate-500">Quantity</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {highlightedDonation.quantity}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-slate-500">Expiry Date</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {highlightedDonation.expiry_date}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-slate-500">Submitted On</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {(highlightedDonation.created_at || '').slice(0, 10) || 'Just now'}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => navigateTo('dashboard')}
                  className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                >
                  View in Dashboard
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    navigateTo('verification', {
                      verificationId: latestResult?.previewId,
                    })
                  }
                  className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <SparklesIcon className="h-4 w-4 text-emerald-600" />
                  AI Pre-Screen Demo
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-xs leading-relaxed text-slate-600 shadow-xs">
              <p className="font-display text-sm font-bold text-slate-900">
                No Donations Submitted Yet
              </p>
              <p className="mt-1.5">
                {user
                  ? 'Your submitted medicine donations and their live database statuses will appear here.'
                  : 'Sign in and submit the form to store your donation record in Supabase.'}
              </p>
            </div>
          )}

          {/* Clinical Authority Notice */}
          <div className="rounded-2xl border border-clinical-100 bg-clinical-50/70 p-5">
            <div className="flex items-start gap-3">
              <ShieldCheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-clinical-700" />
              <div className="text-xs leading-relaxed text-slate-700">
                <p className="font-semibold text-clinical-900">
                  Verified Organization Oversight
                </p>
                <p className="mt-1">
                  Submitted donations remain pending until physically inspected and cleared by a
                  licensed pharmacist or accredited partner facility.
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
