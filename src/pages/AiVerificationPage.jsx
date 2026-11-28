import { useState } from 'react';
import { useMedShare } from '../hooks/useMedShare';
import { extractMedicineLabelFromImage, isOcrApiConfigured } from '../services/ocrService';
import {
  AlertTriangleIcon,
  BuildingIcon,
  CalendarIcon,
  CheckCircleIcon,
  FileCheckIcon,
  PillIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UploadIcon,
} from '../components/common/Icons';
import { StatusBadge } from '../components/common/StatusBadge';
import { OcrReviewPanel } from '../components/common/OcrReviewPanel';

/**
 * Simulated AI Verification Dashboard clearly distinguishing demo automated pre-screening
 * from mandatory licensed pharmacist and clinical verification.
 */
export function AiVerificationPage() {
  const {
    verificationQueue,
    selectedVerificationId,
    setSelectedVerificationId,
    rerunSimulatedCheck,
    navigateTo,
  } = useMedShare();

  const activeDonation =
    verificationQueue.find((item) => item.id === selectedVerificationId) ||
    verificationQueue[0];

  const [ocrUpload, setOcrUpload] = useState({ fileName: '', dataUrl: '' });
  const [ocrRunning, setOcrRunning] = useState(false);
  const [ocrError, setOcrError] = useState('');
  const [ocrOutput, setOcrOutput] = useState(null);
  const [reviewedDraft, setReviewedDraft] = useState({
    medicineName: '',
    strength: '',
    batchNumber: '',
    expiryDate: '',
  });
  const [humanConfirmed, setHumanConfirmed] = useState(false);

  if (!activeDonation) return null;

  const { simulatedChecks } = activeDonation;

  const handleOcrFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setOcrError('Please upload an image file (PNG, JPG, WEBP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setOcrUpload({
        fileName: file.name,
        dataUrl: typeof reader.result === 'string' ? reader.result : '',
      });
      setOcrError('');
      setOcrOutput(null);
      setHumanConfirmed(false);
    };
    reader.readAsDataURL(file);
  };

  const handleRunImageOcr = async () => {
    if (ocrRunning) return;
    setOcrError('');
    setHumanConfirmed(false);
    setOcrRunning(true);
    try {
      const res = await extractMedicineLabelFromImage(ocrUpload);
      setOcrOutput(res);
      setReviewedDraft({
        medicineName: res.extracted.medicineName || '',
        strength: res.extracted.strength || '',
        batchNumber: res.extracted.batchNumber || '',
        expiryDate: res.extracted.expiryDate || '',
      });
    } catch (err) {
      setOcrError(err?.message || 'OCR extraction failed.');
    } finally {
      setOcrRunning(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-clinical-700 uppercase">
            <SparklesIcon className="h-3.5 w-3.5 text-emerald-600" />
            Simulated Intake Pre-Screening Interface
          </span>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
            AI Verification Dashboard
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
            Demonstrates how automated pre-screening flags label, expiry, and packaging metadata
            before a licensed pharmacist conducts physical medical verification.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigateTo('donate')}
          className="cursor-pointer self-start rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 lg:self-auto"
        >
          + Log Another Demo Donation
        </button>
      </div>

      {/* Explicit Separation Notice: Simulated AI vs Actual Medical Verification */}
      <div className="mt-6 grid gap-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-5 md:grid-cols-2">
        <div className="flex items-start gap-3">
          <AlertTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div className="text-xs leading-relaxed text-amber-950">
            <p className="font-bold">Simulated Pre-Screening (Not Medical Proof)</p>
            <p className="mt-1">
              All scores and flags below are <strong>rule-based prototype simulations</strong>{' '}
              using mock data. AI cannot establish medicine authenticity, chemical potency,
              storage history, or medical suitability.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-clinical-100 bg-white/90 p-3.5">
          <ShieldCheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-clinical-700" />
          <div className="text-xs leading-relaxed text-slate-700">
            <p className="font-bold text-clinical-900">
              Actual Clinical Verification (Mandatory Gate)
            </p>
            <p className="mt-1">
              Final intake approval requires physical inspection of tamper seals, batch records,
              and prescription validity by a licensed pharmacist or accredited medical officer.
            </p>
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Left: Donation Queue Selector */}
        <aside className="space-y-3 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold tracking-wide text-slate-700 uppercase">
              Intake Queue ({verificationQueue.length})
            </h2>
            <span className="text-xs text-slate-500">Select to inspect</span>
          </div>

          <div className="space-y-2.5">
            {verificationQueue.map((item) => {
              const isSelected = item.id === activeDonation.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedVerificationId(item.id)}
                  className={`w-full cursor-pointer rounded-2xl border p-4 text-left transition-all ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-50/50 shadow-xs'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-display text-sm font-bold text-slate-900">
                      {item.medicineName}
                    </p>
                    <StatusBadge label={item.verificationStatus} />
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500">
                    Batch {item.batchNumber} · Exp {item.expiryDate}
                  </p>
                  <p className="mt-1 truncate text-[11px] font-medium text-clinical-700">
                    {item.targetPartner}
                  </p>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right: Detailed Verification Inspection */}
        <section className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                    SIMULATED DEMO RECORD · {activeDonation.id.toUpperCase()}
                  </span>
                  <StatusBadge label={activeDonation.verificationStatus} />
                </div>
                <h2 className="mt-2 font-display text-2xl font-bold text-slate-900">
                  {activeDonation.medicineName}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Manufacturer: <strong className="text-slate-800">{activeDonation.manufacturer}</strong>{' '}
                  · Quantity: <strong className="text-slate-800">{activeDonation.quantity} {activeDonation.unitLabel}</strong>
                </p>
              </div>

              <button
                type="button"
                onClick={() => rerunSimulatedCheck(activeDonation.id)}
                className="inline-flex cursor-pointer items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 sm:self-auto"
              >
                <SparklesIcon className="h-4 w-4 text-emerald-600" />
                Re-run Simulated Check
              </button>
            </div>

            {/* 4 Core Simulated Checks */}
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {/* 1. Medicine Name Matching */}
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-900">
                    <PillIcon className="h-4 w-4 text-emerald-600" />
                    Medicine Name Matching
                  </span>
                  <StatusBadge label={simulatedChecks.nameMatch.status} />
                </div>
                <div className="mt-3">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>Simulated label match confidence</span>
                    <span className="font-semibold text-slate-800">
                      {simulatedChecks.nameMatch.confidence}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                      style={{ width: `${simulatedChecks.nameMatch.confidence}%` }}
                    />
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-slate-600">
                  {simulatedChecks.nameMatch.detail}
                </p>
              </div>

              {/* 2. Expiry Information Checks */}
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-900">
                    <CalendarIcon className="h-4 w-4 text-clinical-600" />
                    Expiry Information Check
                  </span>
                  <StatusBadge label={simulatedChecks.expiryCheck.status} />
                </div>
                <p className="mt-3 text-xs font-semibold text-slate-800">
                  Recorded Expiry: {activeDonation.expiryDate}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {simulatedChecks.expiryCheck.detail}
                </p>
              </div>

              {/* 3. Packaging Information Checks */}
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-900">
                    <FileCheckIcon className="h-4 w-4 text-emerald-600" />
                    Packaging Information Check
                  </span>
                  <StatusBadge label={simulatedChecks.packagingCheck.status} />
                </div>
                <p className="mt-3 text-xs font-semibold text-slate-800">
                  Batch: {activeDonation.batchNumber} · File: {activeDonation.imageFileName}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {simulatedChecks.packagingCheck.detail}
                </p>
                {activeDonation.imagePreviewUrl && (
                  <img
                    src={activeDonation.imagePreviewUrl}
                    alt={`Packaging preview for ${activeDonation.medicineName}`}
                    className="mt-3 max-h-32 w-full rounded-xl border border-slate-200 bg-white object-contain p-1"
                  />
                )}
              </div>

              {/* 4. Prescription Verification Status */}
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-900">
                    <BuildingIcon className="h-4 w-4 text-clinical-600" />
                    Prescription Verification Status
                  </span>
                  <StatusBadge label={simulatedChecks.prescriptionStatus.status} />
                </div>
                <p className="mt-3 text-xs font-semibold text-slate-800">
                  Partner Gate: {activeDonation.targetPartner}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {simulatedChecks.prescriptionStatus.detail}
                </p>
              </div>
            </div>

            {/* Mandatory Human Clinical Review Boundary */}
            <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-clinical-100 bg-clinical-50/60 p-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <CheckCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-clinical-700" />
                <div className="text-xs text-slate-700">
                  <p className="font-bold text-clinical-900">
                    Clinical Oversight Status: {activeDonation.verificationStatus}
                  </p>
                  <p className="mt-0.5">
                    Simulated pre-screening outputs are advisory only. A licensed pharmacist at{' '}
                    <strong>{activeDonation.targetPartner}</strong> holds sole authority to approve
                    or reject intake.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive OCR Foundation Sandbox (Isolated Service Layer) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-col justify-between gap-2 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  OCR Label Extraction &amp; Human Review
                </h2>
                <p className="text-xs text-slate-600">
                  {isOcrApiConfigured()
                    ? 'External OCR endpoint configured. Extracted fields require human verification.'
                    : 'No external OCR credentials configured — running clearly labeled demo/manual fallback.'}
                </p>
              </div>
              <StatusBadge
                label={isOcrApiConfigured() ? 'OCR Endpoint Ready' : 'Demo / Manual Fallback'}
                tone="blue"
              />
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-100">
                <UploadIcon className="h-4 w-4 text-emerald-700" />
                <span>{ocrUpload.fileName || 'Choose Medicine Packaging Image'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleOcrFileChange}
                  className="sr-only"
                />
              </label>

              <button
                type="button"
                disabled={!ocrUpload.fileName || ocrRunning}
                onClick={handleRunImageOcr}
                className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {ocrRunning ? 'Extracting Text...' : 'Run OCR Extraction'}
              </button>
            </div>

            {ocrError && (
              <p role="alert" className="mt-3 text-xs text-amber-800">
                {ocrError}
              </p>
            )}

            <OcrReviewPanel
              ocrResult={ocrOutput}
              ocrDraft={reviewedDraft}
              onDraftChange={(field, value) =>
                setReviewedDraft((prev) => ({ ...prev, [field]: value }))
              }
              actionLabel="Mark Fields Reviewed by Human"
              onAction={() => setHumanConfirmed(true)}
              actionNote={
                humanConfirmed
                  ? 'Reviewed locally (still requires physical pharmacist inspection).'
                  : ''
              }
            />
          </div>
        </section>
      </div>
    </div>
  );
}
