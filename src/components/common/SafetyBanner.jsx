/**
 * Non-intrusive educational prototype and clinical safety boundary banner.
 */
export function SafetyBanner() {
  return (
    <div
      role="note"
      aria-label="Educational prototype safety notice"
      className="border-b border-emerald-100 bg-gradient-to-r from-emerald-50/90 via-white to-clinical-50/90"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2.5 px-4 py-2 text-center text-xs text-slate-700 sm:px-6 lg:px-8">
        <span
          className="inline-block h-2 w-2 shrink-0 rounded-full bg-emerald-600"
          aria-hidden="true"
        />
        <p className="leading-relaxed">
          <span className="font-semibold text-clinical-900">Functional Demo Prototype:</span>{' '}
          Uses mock data only. No medicine sales, payments, or peer-to-peer transfers. Simulated AI
          checks never replace licensed pharmacist verification.
        </p>
      </div>
    </div>
  );
}
