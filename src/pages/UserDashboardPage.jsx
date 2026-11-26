import { useState } from 'react';
import { useMedShare } from '../hooks/useMedShare';
import {
  CheckCircleIcon,
  ClockIcon,
  FileCheckIcon,
  PillIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UserIcon,
} from '../components/common/Icons';
import { StatusBadge } from '../components/common/StatusBadge';

const DASHBOARD_TABS = [
  { id: 'overview', label: 'Activity Overview' },
  { id: 'donations', label: 'Donated Medicines' },
  { id: 'requests', label: 'Requests Submitted' },
  { id: 'verification', label: 'Verification Status' },
];

/**
 * User Dashboard summarizing donated medicines, submitted assistance requests,
 * verification progress, and live prototype activity.
 */
export function UserDashboardPage() {
  const {
    demoUser,
    setIsLoginModalOpen,
    donations,
    requests,
    activityLog,
    navigateTo,
  } = useMedShare();
  const [activeTab, setActiveTab] = useState('overview');

  const clearedCount = donations.filter(
    (d) => d.verificationStatus === 'Cleared by Partner Pharmacist'
  ).length;
  const awaitingCount = donations.length - clearedCount;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header & Active Demo Persona */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
        <div>
          <span className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
            Demonstration Workspace
          </span>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
            User Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track mock medicine donations, partner assistance requests, and verification checks.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-clinical-100 text-clinical-700">
            <UserIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900">
              {demoUser ? demoUser.name : 'Guest Preview Mode'}
            </p>
            <p className="truncate text-xs text-slate-500">
              {demoUser ? demoUser.role : 'Sign in to choose a demo persona'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsLoginModalOpen(true)}
            className="ml-2 cursor-pointer rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            {demoUser ? 'Switch' : 'Login'}
          </button>
        </div>
      </div>

      {/* Summary Metric Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Donated Medicines</span>
            <PillIcon className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900">{donations.length}</p>
          <p className="mt-1 text-xs text-slate-500">Logged in demo intake queue</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Requests Submitted</span>
            <FileCheckIcon className="h-4 w-4 text-clinical-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900">{requests.length}</p>
          <p className="mt-1 text-xs text-slate-500">Routed to verified partners</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Pharmacist Cleared</span>
            <CheckCircleIcon className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-emerald-700">{clearedCount}</p>
          <p className="mt-1 text-xs text-slate-500">
            {awaitingCount} awaiting clinical review
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Recent Activity Events</span>
            <ClockIcon className="h-4 w-4 text-clinical-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900">
            {activityLog.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Updates live across views</p>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {DASHBOARD_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                isActive
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {activeTab === 'overview' && (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Activity Timeline */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Activity Overview
                </h2>
                <span className="text-xs text-slate-500">Chronological demo log</span>
              </div>
              <ol className="mt-4 space-y-4">
                {activityLog.map((event) => (
                  <li
                    key={event.id}
                    className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                  >
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-600" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-clinical-700">
                          {event.category}
                        </span>
                        <span className="text-[11px] text-slate-500">{event.timestamp}</span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-slate-900">{event.title}</p>
                      <p className="mt-0.5 text-xs text-slate-600">{event.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            {/* Quick Summary Cards */}
            <aside className="space-y-6 lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Latest Verification Status
                </h2>
                <div className="mt-4 space-y-3">
                  {donations.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900">
                          {item.medicineName}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {item.targetPartner}
                        </p>
                      </div>
                      <StatusBadge label={item.verificationStatus} className="shrink-0" />
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('verification')}
                  className="mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-clinical-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-clinical-800"
                >
                  <SparklesIcon className="h-4 w-4 text-emerald-400" />
                  Open AI Verification Dashboard
                </button>
              </div>

              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-5 text-xs leading-relaxed text-slate-700">
                <div className="flex items-center gap-2 font-bold text-emerald-900">
                  <ShieldCheckIcon className="h-4 w-4 text-emerald-700" />
                  Prototype Boundaries Active
                </div>
                <p className="mt-1.5">
                  All donations and assistance requests shown here are demonstration records. No
                  financial transactions, real prescriptions, or direct peer-to-peer transfers are
                  performed.
                </p>
              </div>
            </aside>
          </div>
        )}

        {activeTab === 'donations' && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Donated Medicines ({donations.length})
              </h2>
              <button
                type="button"
                onClick={() => navigateTo('donate')}
                className="cursor-pointer self-start rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 sm:self-auto"
              >
                + Donate Another Medicine
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {donations.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200/80 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-bold text-slate-900">
                        {item.medicineName}
                      </h3>
                      <StatusBadge label={item.verificationStatus} />
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {item.manufacturer} · Batch {item.batchNumber} · Exp {item.expiryDate} ·{' '}
                      {item.quantity} {item.unitLabel}
                    </p>
                    <p className="mt-0.5 text-xs text-clinical-700">
                      Assigned Partner: {item.targetPartner}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigateTo('verification', { verificationId: item.id })}
                    className="shrink-0 cursor-pointer rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
                  >
                    Inspect AI Checks
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'requests' && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Requests Submitted ({requests.length})
              </h2>
              <button
                type="button"
                onClick={() => navigateTo('find')}
                className="cursor-pointer self-start rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 sm:self-auto"
              >
                Browse Medicines
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {requests.map((req) => (
                <div
                  key={req.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-bold text-slate-900">
                        {req.medicineName}
                      </h3>
                      <StatusBadge label={req.status} />
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      Partner: <strong>{req.organizationName}</strong> ({req.location}) · Qty:{' '}
                      {req.quantityRequested}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {req.prescriptionStatus} · Submitted {req.submittedAt}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'verification' && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Verification Status Breakdown
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Distinguishing automated pre-screening outputs from licensed pharmacist sign-off.
            </p>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {donations.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-slate-900">
                      {item.medicineName}
                    </h3>
                    <StatusBadge label={item.verificationStatus} />
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-white p-2.5">
                      <span className="text-slate-500">Name Match</span>
                      <div className="mt-1">
                        <StatusBadge label={item.simulatedChecks.nameMatch.status} />
                      </div>
                    </div>
                    <div className="rounded-lg bg-white p-2.5">
                      <span className="text-slate-500">Expiry Check</span>
                      <div className="mt-1">
                        <StatusBadge label={item.simulatedChecks.expiryCheck.status} />
                      </div>
                    </div>
                    <div className="rounded-lg bg-white p-2.5">
                      <span className="text-slate-500">Packaging</span>
                      <div className="mt-1">
                        <StatusBadge label={item.simulatedChecks.packagingCheck.status} />
                      </div>
                    </div>
                    <div className="rounded-lg bg-white p-2.5">
                      <span className="text-slate-500">Prescription</span>
                      <div className="mt-1">
                        <StatusBadge label={item.simulatedChecks.prescriptionStatus.status} />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
