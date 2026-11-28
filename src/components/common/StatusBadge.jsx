const TONE_CLASSES = {
  emerald: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  blue: 'border-clinical-100 bg-clinical-50 text-clinical-800',
  amber: 'border-amber-200 bg-amber-50 text-amber-800',
  slate: 'border-slate-200 bg-slate-100 text-slate-700',
};

const STATUS_TO_TONE = {
  available: 'emerald',
  passed: 'emerald',
  matched: 'emerald',
  approved: 'emerald',
  verified: 'emerald',
  active: 'emerald',
  accepted: 'emerald',
  fulfilled: 'emerald',
  cleared: 'emerald',
  'cleared by partner pharmacist': 'emerald',
  'approved for partner pickup': 'emerald',
  hospital: 'blue',
  pharmacy: 'emerald',
  ngo: 'blue',
  pending: 'blue',
  submitted: 'blue',
  under_review: 'blue',
  in_review: 'blue',
  'pre-screened — awaiting pharmacist': 'blue',
  'under partner review': 'blue',
  'submitted (demo)': 'blue',
  'otc / pharmacist review': 'blue',
  'low stock': 'amber',
  warning: 'amber',
  flagged: 'amber',
  rejected: 'amber',
  suspended: 'amber',
  'flagged for expiry review': 'amber',
  'needs review': 'amber',
  'pending manual intake review': 'amber',
  'prescription required': 'slate',
  'strict rx required': 'amber',
};

/**
 * Consistent semantic status pill for availability, organization roles, and DB/demo statuses.
 */
export function StatusBadge({ label, tone, className = '' }) {
  const normalizedKey = typeof label === 'string' ? label.trim().toLowerCase() : '';
  const resolvedTone = tone || STATUS_TO_TONE[normalizedKey] || 'slate';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONE_CLASSES[resolvedTone]} ${className}`}
    >
      {label}
    </span>
  );
}
