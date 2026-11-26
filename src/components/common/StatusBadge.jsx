const TONE_CLASSES = {
  emerald: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  blue: 'border-clinical-100 bg-clinical-50 text-clinical-800',
  amber: 'border-amber-200 bg-amber-50 text-amber-800',
  slate: 'border-slate-200 bg-slate-100 text-slate-700',
};

const STATUS_TO_TONE = {
  Available: 'emerald',
  Passed: 'emerald',
  Matched: 'emerald',
  'Cleared by Partner Pharmacist': 'emerald',
  'Approved for Partner Pickup': 'emerald',
  Hospital: 'blue',
  Pharmacy: 'emerald',
  NGO: 'blue',
  'Pre-Screened — Awaiting Pharmacist': 'blue',
  'Under Partner Review': 'blue',
  'Submitted (Demo)': 'blue',
  'OTC / Pharmacist Review': 'blue',
  'Low Stock': 'amber',
  Warning: 'amber',
  'Flagged for Expiry Review': 'amber',
  'Needs Review': 'amber',
  'Pending Manual Intake Review': 'amber',
  'Prescription Required': 'slate',
  'Strict Rx Required': 'amber',
};

/**
 * Consistent semantic status pill for availability, organization roles, and checks.
 */
export function StatusBadge({ label, tone, className = '' }) {
  const resolvedTone = tone || STATUS_TO_TONE[label] || 'slate';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONE_CLASSES[resolvedTone]} ${className}`}
    >
      {label}
    </span>
  );
}
