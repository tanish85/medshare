import { useState } from 'react';
import { useMedShare } from '../hooks/useMedShare';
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

const PARTNER_FACILITIES = [
  'St. Jude Community Hospital Pharmacy (Austin, TX)',
  'CareBridge Relief NGO (Chicago, IL)',
  'Mercy Regional Dispensary (Seattle, WA)',
  'HarborHealth Outreach Pharmacy (Boston, MA)',
  'Riverview Medical Center (Chicago, IL)',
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
  manufacturer: '',
  batchNumber: '',
  expiryDate: '',
  quantity: '2',
  unitLabel: 'sealed boxes',
  targetPartner: PARTNER_FACILITIES[0],
  imagePreviewUrl: '',
  imageFileName: '',
  safetyConfirmed: false,
};

/**
 * Donation intake form with packaging image upload and live simulated verification status.
 */
export function DonateMedicinesPage() {
  const { donations, addDonation, navigateTo } = useMedShare();
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState('');
  const [latestSubmission, setLatestSubmission] = useState(null);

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
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (
      !form.medicineName.trim() ||
      !form.manufacturer.trim() ||
      !form.batchNumber.trim() ||
      !form.expiryDate ||
      Number(form.quantity) < 1
    ) {
      setFormError('Please complete all required medicine, batch, expiry, and quantity fields.');
      return;
    }
    if (!form.safetyConfirmed) {
      setFormError('Please confirm the prototype safety acknowledgment before submitting.');
      return;
    }

    const created = addDonation(form);
    setLatestSubmission(created);
    setForm(INITIAL_FORM);
  };

  const highlightedDonation = latestSubmission || donations[0];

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
          Log unopened, unexpired medicine details for simulated pre-screening and verified
          partner drop-off review. No peer-to-peer transfers or payments occur.
        </p>
      </div>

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
              Demo Intake Form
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
                Medicine Name &amp; Strength *
              </label>
              <input
                id="med-name"
                type="text"
                value={form.medicineName}
                onChange={handleFieldChange('medicineName')}
                placeholder="e.g., Metformin Hydrochloride 500mg"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="med-manufacturer"
                className="block text-xs font-semibold text-slate-700"
              >
                Manufacturer *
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
                Batch / Lot Number *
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

            <div>
              <label htmlFor="med-expiry" className="block text-xs font-semibold text-slate-700">
                Expiry Date *
              </label>
              <input
                id="med-expiry"
                type="date"
                value={form.expiryDate}
                onChange={handleFieldChange('expiryDate')}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="med-quantity"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Quantity *
                </label>
                <input
                  id="med-quantity"
                  type="number"
                  min={1}
                  max={500}
                  value={form.quantity}
                  onChange={handleFieldChange('quantity')}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="med-unit" className="block text-xs font-semibold text-slate-700">
                  Packaging Unit
                </label>
                <select
                  id="med-unit"
                  value={form.unitLabel}
                  onChange={handleFieldChange('unitLabel')}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2.5 text-sm text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                >
                  <option value="sealed boxes">Sealed boxes</option>
                  <option value="blister packs">Blister packs</option>
                  <option value="unopened bottles">Bottles</option>
                </select>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="med-partner" className="block text-xs font-semibold text-slate-700">
                Verified Drop-Off / Review Partner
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

          {/* Packaging Image Upload */}
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="med-image" className="block text-xs font-semibold text-slate-700">
                Medicine Packaging Image (Front / Batch Label)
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
                  <div className="flex items-center justify-center gap-3 text-xs">
                    <span className="font-medium text-slate-700">{form.imageFileName}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          imagePreviewUrl: '',
                          imageFileName: '',
                        }))
                      }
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
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={form.safetyConfirmed}
              onChange={handleFieldChange('safetyConfirmed')}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <span>
              I confirm this submission uses demonstration data, involves zero payment or
              peer-to-peer transfer, and requires licensed pharmacist inspection before any
              redistribution.
            </span>
          </label>

          <button
            type="submit"
            className="w-full cursor-pointer rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700"
          >
            Submit for Simulated Pre-Screening
          </button>
        </form>

        {/* Right: Verification Status Panel */}
        <aside className="space-y-6 lg:col-span-5">
          {latestSubmission && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
              <div className="flex items-start gap-3">
                <CheckCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Submission Logged in Prototype
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">
                    <strong>{latestSubmission.medicineName}</strong> has undergone initial
                    simulated pre-screening and is now queued for partner verification.
                  </p>
                </div>
              </div>
            </div>
          )}

          {highlightedDonation && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-clinical-700 uppercase">
                    <FileCheckIcon className="h-4 w-4" />
                    Verification Status
                  </span>
                  <h2 className="mt-1 font-display text-lg font-bold text-slate-900">
                    {highlightedDonation.medicineName}
                  </h2>
                </div>
                <StatusBadge label={highlightedDonation.verificationStatus} />
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-slate-500">Batch Number</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {highlightedDonation.batchNumber}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-slate-500">Expiry Date</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {highlightedDonation.expiryDate}
                  </dd>
                </div>
                <div className="col-span-2 rounded-xl bg-slate-50 p-3">
                  <dt className="text-slate-500">Assigned Verification Partner</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {highlightedDonation.targetPartner}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-4">
                <p className="text-xs font-semibold text-slate-800">
                  Simulated Pre-Screening Snapshot
                </p>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">Name Matching</span>
                  <StatusBadge label={highlightedDonation.simulatedChecks.nameMatch.status} />
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">Expiry Threshold Check</span>
                  <StatusBadge label={highlightedDonation.simulatedChecks.expiryCheck.status} />
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">Packaging Completeness</span>
                  <StatusBadge label={highlightedDonation.simulatedChecks.packagingCheck.status} />
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">Prescription Classification</span>
                  <StatusBadge
                    label={highlightedDonation.simulatedChecks.prescriptionStatus.status}
                  />
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={() =>
                    navigateTo('verification', { verificationId: highlightedDonation.id })
                  }
                  className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-clinical-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-clinical-800"
                >
                  <SparklesIcon className="h-4 w-4 text-emerald-400" />
                  Inspect in AI Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('dashboard')}
                  className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  User Dashboard
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Clinical Authority Notice */}
          <div className="rounded-2xl border border-clinical-100 bg-clinical-50/70 p-5">
            <div className="flex items-start gap-3">
              <ShieldCheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-clinical-700" />
              <div className="text-xs leading-relaxed text-slate-700">
                <p className="font-semibold text-clinical-900">
                  Simulated Pre-Screening Only
                </p>
                <p className="mt-1">
                  Automated checks help organize intake records. They cannot verify medicine
                  authenticity, storage integrity, or medical suitability. Physical inspection by
                  a licensed pharmacist is mandatory.
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
