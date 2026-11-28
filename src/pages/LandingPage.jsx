import { useState } from 'react';
import {
  HOW_IT_WORKS_STEPS,
  TRUST_SAFETY_PILLARS,
} from '../constants/mockData';
import { useMedShare } from '../hooks/useMedShare';
import {
  ArrowRightIcon,
  BuildingIcon,
  HeartHandshakeIcon,
  SearchIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from '../components/common/Icons';
import { MedicineCard } from '../components/medicines/MedicineCard';
import { RequestAssistanceModal } from '../components/medicines/RequestAssistanceModal';

const QUICK_SEARCH_TERMS = ['Metformin', 'Salbutamol', 'Omeprazole', 'Amlodipine'];

/**
 * Landing page presenting MedShare's vision, search entry, workflow, featured listings,
 * and trust/safety commitments.
 */
export function LandingPage() {
  const { listings, listingsSource, navigateTo } = useMedShare();
  const [heroSearch, setHeroSearch] = useState('');
  const [selectedListing, setSelectedListing] = useState(null);

  const featuredListings = listings.slice(0, 3);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    navigateTo('find', { search: heroSearch.trim() });
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(16,185,129,0.09),_transparent_45%),radial-gradient(circle_at_bottom_left,_rgba(37,99,235,0.06),_transparent_45%)]"
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-800">
              <ShieldCheckIcon className="h-4 w-4 text-emerald-600" />
              Verified Hospitals, Pharmacies &amp; NGOs Only
            </div>

            <h1 className="mt-5 font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Connecting surplus medicine with{' '}
              <span className="text-emerald-600">verified community care.</span>
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              MedShare helps reduce medicine wastage by routing surplus donations through
              simulated AI pre-screening and mandatory licensed pharmacist review before verified
              hospitals, pharmacies, and NGOs allocate assistance.
            </p>

            {/* Hero Medicine Search Bar */}
            <form
              onSubmit={handleHeroSearch}
              className="mt-8 flex flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  placeholder="Search available medicines (e.g., Metformin, Inhaler, Amoxicillin)..."
                  aria-label="Search for medicines"
                  className="w-full rounded-xl py-3 pr-4 pl-11 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                Find Medicines
                <ArrowRightIcon className="h-4 w-4" />
              </button>
            </form>

            {/* Quick Suggestions */}
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>Popular searches:</span>
              {QUICK_SEARCH_TERMS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => navigateTo('find', { search: term })}
                  className="cursor-pointer rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-medium text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>

          {/* Clinical Trust Snapshot Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-md">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-clinical-700 uppercase">
                    Platform Architecture Snapshot
                  </p>
                  <h2 className="mt-1 font-display text-lg font-bold text-slate-900">
                    Safety-First Redistribution
                  </h2>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  Demo Active
                </span>
              </div>

              <div className="mt-5 space-y-4">
                <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                    <SparklesIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Simulated AI Pre-Screening
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                      Demonstrates automated name, expiry, and packaging checks to assist partner
                      intake teams.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-clinical-100 text-clinical-700">
                    <BuildingIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Institutional Verification Gate
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                      All donations route strictly through licensed hospitals, pharmacies, and NGOs
                      — never direct peer-to-peer handoffs.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={() => navigateTo('donate')}
                  className="cursor-pointer rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-center text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
                >
                  Donate Medicines
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('verification')}
                  className="cursor-pointer rounded-xl border border-clinical-100 bg-clinical-50 px-4 py-2.5 text-center text-xs font-semibold text-clinical-800 transition-colors hover:bg-clinical-100"
                >
                  Open AI Verification
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
            Verified Workflow
          </span>
          <h2 className="mt-2 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            How MedShare works safely
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
            Every step is structured around institutional accountability so surplus stock never
            bypasses clinical oversight.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs transition-all hover:border-emerald-200 hover:shadow-sm"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 font-display text-sm font-bold text-emerald-700">
                {item.step}
              </span>
              <h3 className="mt-4 font-display text-base font-bold text-slate-900">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Medicine Assistance Listings */}
      <section className="border-y border-slate-200/80 bg-slate-50/60">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-semibold tracking-wider text-clinical-700 uppercase">
                {listingsSource === 'supabase'
                  ? 'Verified Assistance Inventory (Live)'
                  : 'Verified Assistance Inventory (Demo Reference)'}
              </span>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
                Featured medicine listings
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Held and verified by partnered hospitals, dispensaries, and relief NGOs.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigateTo('find')}
              className="inline-flex cursor-pointer items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-xs transition-colors hover:border-emerald-300 hover:text-emerald-700 sm:self-auto"
            >
              View all {listings.length} listings
              <ArrowRightIcon className="h-4 w-4" />
            </button>
          </div>

          {featuredListings.length > 0 ? (
            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredListings.map((listing) => (
                <MedicineCard
                  key={listing.id}
                  listing={listing}
                  onRequest={(item) => setSelectedListing(item)}
                />
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
              No verified organization inventory has been published yet. Verified partners can add
              medicine stock from the Organization Workspace.
            </div>
          )}
        </div>
      </section>

      {/* Trust, Safety & About Section */}
      <section id="about" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-50/70 via-white to-clinical-50/70 p-8 sm:p-10">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-emerald-800 uppercase">
                <HeartHandshakeIcon className="h-4 w-4 text-emerald-600" />
                Trust, Safety &amp; About MedShare
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
                Built around medical safety boundaries
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                MedShare is an educational healthcare-tech prototype demonstrating how technology
                can coordinate surplus medicine intake without bypassing clinical governance.
                Simulated AI tools assist workflow triage only and never establish medicine
                authenticity or medical suitability.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigateTo('verification')}
                className="cursor-pointer rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
              >
                Inspect AI Verification
              </button>
              <button
                type="button"
                onClick={() => navigateTo('donate')}
                className="cursor-pointer rounded-xl border border-emerald-300 bg-white px-5 py-3 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-50"
              >
                Try Donation Intake
              </button>
            </div>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {TRUST_SAFETY_PILLARS.map((pillar) => (
              <div
                key={pillar.title}
                className="rounded-2xl border border-white/80 bg-white/90 p-5 shadow-xs"
              >
                <h3 className="font-display text-base font-bold text-slate-900">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{pillar.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <RequestAssistanceModal
        listing={selectedListing}
        onClose={() => setSelectedListing(null)}
      />
    </div>
  );
}
