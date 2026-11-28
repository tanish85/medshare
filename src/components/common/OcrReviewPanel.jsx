import { StatusBadge } from './StatusBadge';

/**
 * Shared human-in-the-loop OCR review panel displaying extracted label text,
 * editable fields for manual correction, and mandatory clinical safety disclaimer.
 */
export function OcrReviewPanel({
  ocrResult,
  ocrDraft,
  onDraftChange,
  actionLabel,
  onAction,
  actionNote = '',
}) {
  if (!ocrResult) return null;

  return (
    <div className="mt-4 space-y-3 rounded-2xl border border-clinical-100 bg-clinical-50/70 p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-bold text-clinical-900">{ocrResult.providerLabel}</span>
        <div className="flex items-center gap-2">
          {ocrResult.confidence !== null && (
            <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-clinical-800">
              Confidence: {ocrResult.confidence}%
            </span>
          )}
          <StatusBadge label="Human Review Mandatory" tone="amber" />
        </div>
      </div>

      {ocrResult.rawText && (
        <p className="rounded-lg border border-slate-200 bg-white p-2.5 font-mono text-[11px] text-slate-700">
          {ocrResult.rawText}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-[11px] font-semibold text-slate-600">
            Medicine Name (Review / Correct)
          </label>
          <input
            type="text"
            value={ocrDraft.medicineName}
            onChange={(e) => onDraftChange('medicineName', e.target.value)}
            placeholder="Medicine name"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600">
            Strength (Review / Correct)
          </label>
          <input
            type="text"
            value={ocrDraft.strength}
            onChange={(e) => onDraftChange('strength', e.target.value)}
            placeholder="e.g., 500 mg"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600">
            Batch / Lot Number
          </label>
          <input
            type="text"
            value={ocrDraft.batchNumber}
            onChange={(e) => onDraftChange('batchNumber', e.target.value)}
            placeholder="Batch code"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600">
            Expiry Date
          </label>
          <input
            type="date"
            value={ocrDraft.expiryDate}
            onChange={(e) => onDraftChange('expiryDate', e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
        </div>
      </div>

      <p className="text-[11px] leading-relaxed text-amber-900">{ocrResult.disclaimer}</p>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={onAction}
          className="cursor-pointer rounded-lg bg-clinical-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-clinical-800"
        >
          {actionLabel}
        </button>
        {actionNote && <span className="font-semibold text-emerald-700">{actionNote}</span>}
      </div>
    </div>
  );
}
