/**
 * Isolated OCR integration service for medicine packaging images.
 *
 * Security & clinical safety rules:
 * - Never embeds private API keys or server secrets in the frontend bundle.
 * - Falls back to a clearly labeled demo/manual-review provider when VITE_OCR_ENDPOINT is unset.
 * - OCR output is strictly an assistive draft for human review and never proves authenticity,
 *   potency, storage integrity, or medical suitability.
 */

const OCR_ENDPOINT = (import.meta.env.VITE_OCR_ENDPOINT || '').trim();

const DEMO_LABEL_HINTS = [
  {
    keyword: 'metformin',
    medicineName: 'Metformin Hydrochloride',
    strength: '500 mg',
    dosageForm: 'Tablets',
    batchNumber: 'MF-90214C',
    expiryDate: '2027-11-30',
    rawText: 'DEMO LABEL TEXT: Metformin Hydrochloride 500 mg · Film-Coated Tablets · Batch MF-90214C · EXP 2027-11-30',
  },
  {
    keyword: 'omeprazole',
    medicineName: 'Omeprazole Gastro-Resistant',
    strength: '20 mg',
    dosageForm: 'Capsules',
    batchNumber: 'OM-3319A',
    expiryDate: '2028-01-20',
    rawText: 'DEMO LABEL TEXT: Omeprazole 20 mg · Gastro-Resistant Capsules · Batch OM-3319A · EXP 2028-01-20',
  },
  {
    keyword: 'amoxicillin',
    medicineName: 'Amoxicillin Trihydrate',
    strength: '500 mg',
    dosageForm: 'Capsules',
    batchNumber: 'AMX-1094',
    expiryDate: '2027-06-15',
    rawText: 'DEMO LABEL TEXT: Amoxicillin 500 mg · Capsules · Batch AMX-1094 · EXP 2027-06-15',
  },
  {
    keyword: 'salbutamol',
    medicineName: 'Salbutamol Sulfate',
    strength: '100 mcg',
    dosageForm: 'Inhaler',
    batchNumber: 'SB-4412K',
    expiryDate: '2027-09-10',
    rawText: 'DEMO LABEL TEXT: Salbutamol 100 mcg · Metered-Dose Inhaler · Batch SB-4412K · EXP 2027-09-10',
  },
];

export const OCR_SAFETY_DISCLAIMER =
  'OCR extraction is an assistive draft only. It never verifies medicine authenticity, storage safety, or clinical suitability, and never auto-approves a donation. Human review is required.';

export function isOcrApiConfigured() {
  return Boolean(OCR_ENDPOINT);
}

function buildNormalizedResult({
  providerMode,
  providerLabel,
  medicineName = '',
  strength = '',
  dosageForm = '',
  batchNumber = '',
  expiryDate = '',
  confidence = null,
  rawText = '',
  needsManualEntry = false,
}) {
  return {
    providerMode,
    providerLabel,
    extracted: {
      medicineName,
      strength,
      dosageForm,
      batchNumber,
      expiryDate,
    },
    confidence,
    rawText,
    needsManualEntry,
    requiresHumanReview: true,
    provesAuthenticity: false,
    autoApproved: false,
    disclaimer: OCR_SAFETY_DISCLAIMER,
  };
}

/**
 * Extract candidate medicine label details from an uploaded packaging image.
 * Falls back to a clearly labeled demo/manual provider if VITE_OCR_ENDPOINT is not set.
 */
export async function extractMedicineLabelFromImage({ fileName = '', dataUrl = '' }) {
  if (!dataUrl && !fileName) {
    throw new Error('Please upload a medicine packaging image before running OCR.');
  }

  if (OCR_ENDPOINT) {
    const response = await fetch(OCR_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fileName, imageDataUrl: dataUrl }),
    });

    if (!response.ok) {
      throw new Error(`OCR service returned HTTP ${response.status}. Enter details manually.`);
    }

    const data = await response.json();
    return buildNormalizedResult({
      providerMode: 'external-endpoint',
      providerLabel: 'Configured OCR Service (Human Review Required)',
      medicineName: data.medicineName || data.medicine_name || '',
      strength: data.strength || '',
      dosageForm: data.dosageForm || data.dosage_form || '',
      batchNumber: data.batchNumber || data.batch_number || '',
      expiryDate: data.expiryDate || data.expiry_date || '',
      confidence: typeof data.confidence === 'number' ? data.confidence : null,
      rawText: data.rawText || data.raw_text || '',
      needsManualEntry: !data.medicineName && !data.medicine_name,
    });
  }

  // Clearly labeled demo/manual fallback when no external OCR credentials/proxy exist
  await new Promise((resolve) => setTimeout(resolve, 250));
  const normalizedName = fileName.toLowerCase();
  const isSampleLabel = normalizedName.includes('sample_sealed_pack_demo');
  const matchedHint = isSampleLabel
    ? DEMO_LABEL_HINTS[0]
    : DEMO_LABEL_HINTS.find((hint) => normalizedName.includes(hint.keyword));

  if (matchedHint) {
    return buildNormalizedResult({
      providerMode: 'demo-fallback',
      providerLabel: 'Demo OCR Fallback (No External OCR API Configured)',
      medicineName: matchedHint.medicineName,
      strength: matchedHint.strength,
      dosageForm: matchedHint.dosageForm,
      batchNumber: matchedHint.batchNumber,
      expiryDate: matchedHint.expiryDate,
      confidence: isSampleLabel ? 92 : 84,
      rawText: matchedHint.rawText,
      needsManualEntry: false,
    });
  }

  return buildNormalizedResult({
    providerMode: 'manual-fallback',
    providerLabel: 'Manual Verification Fallback (No External OCR API Configured)',
    medicineName: '',
    strength: '',
    dosageForm: '',
    batchNumber: '',
    expiryDate: '',
    confidence: null,
    rawText: `Uploaded file "${fileName || 'packaging_image'}". No external OCR API is configured; please inspect the packaging photo and enter the label fields manually.`,
    needsManualEntry: true,
  });
}
