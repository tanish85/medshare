import { BrandMark } from '../common/BrandMark';
import { useMedShare } from '../../hooks/useMedShare';

/**
 * Multi-column SaaS healthcare footer with navigation links and safety reminders.
 */
export function Footer() {
  const { navigateTo } = useMedShare();

  return (
    <footer className="border-t border-slate-200 bg-slate-50/70">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2.5">
              <BrandMark className="h-8 w-8" />
              <span className="font-display text-lg font-bold text-slate-900">
                Med<span className="text-emerald-600">Share</span>
              </span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600">
              An AI-assisted medicine donation and assistance demonstration connecting
              communities with verified hospitals, licensed pharmacies, and accredited NGOs to
              reduce medicine wastage safely.
            </p>
            <p className="mt-3 inline-block rounded-lg border border-clinical-100 bg-clinical-50 px-3 py-1.5 text-xs font-medium text-clinical-900">
              Demo Prototype — Zero real transactions, payments, or P2P transfers.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-slate-900 uppercase">
              Platform Views
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('home')}
                  className="cursor-pointer transition-colors hover:text-emerald-700"
                >
                  Home Overview
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('find')}
                  className="cursor-pointer transition-colors hover:text-emerald-700"
                >
                  Find Medicines
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('donate')}
                  className="cursor-pointer transition-colors hover:text-emerald-700"
                >
                  Donate Medicines
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('verification')}
                  className="cursor-pointer transition-colors hover:text-emerald-700"
                >
                  AI Verification Dashboard
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('register-organization')}
                  className="cursor-pointer transition-colors hover:text-emerald-700"
                >
                  Register Organization
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('org-workspace')}
                  className="cursor-pointer transition-colors hover:text-emerald-700"
                >
                  Organization Workspace
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('dashboard')}
                  className="cursor-pointer transition-colors hover:text-emerald-700"
                >
                  User Dashboard
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-slate-900 uppercase">
              Governance &amp; Safety
            </h3>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
              <li>• Verified hospitals, pharmacies &amp; NGOs only</li>
              <li>• No commercial medicine pricing or sales</li>
              <li>• AI pre-screening does not confirm authenticity</li>
              <li>• Licensed pharmacist sign-off always required</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>MedShare Healthcare Technology Prototype (Educational Use)</p>
          <p>All listings, verification scores, and accounts shown use mock data.</p>
        </div>
      </div>
    </footer>
  );
}
