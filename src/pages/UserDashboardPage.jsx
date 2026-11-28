import { useState } from 'react';
import { useMedShare } from '../hooks/useMedShare';
import {
  AlertTriangleIcon,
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

const CLEARED_STATUSES = new Set([
  'verified',
  'approved',
  'cleared',
  'cleared by partner pharmacist',
]);

function isDonationCleared(status) {
  return typeof status === 'string' && CLEARED_STATUSES.has(status.trim().toLowerCase());
}

function formatCreatedAtDate(value) {
  if (!value) return 'Recently submitted';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return String(value).slice(0, 10);
  }
  return parsed.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * User Dashboard summarizing profile details, actual Supabase public.donations and
 * public.assistance_requests records, verification progress, and live activity.
 */
export function UserDashboardPage() {
  const {
    user,
    userDisplayName,
    authLoading,
    profile,
    profileLoading,
    profileError,
    refreshProfile,
    updateProfileDisplayName,
    signOut,
    setIsLoginModalOpen,
    donations,
    donationsLoading,
    donationsError,
    refreshDonations,
    requests,
    requestsLoading,
    requestsError,
    myRequestHistory,
    refreshRequests,
    organizations,
    isAdmin,
    activityLog,
    navigateTo,
  } = useMedShare();

  const [activeTab, setActiveTab] = useState('overview');
  const [draftDisplayName, setDraftDisplayName] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [updateError, setUpdateError] = useState('');
  const [updateSuccess, setUpdateSuccess] = useState('');

  const displayNameInput = draftDisplayName ?? profile?.display_name ?? '';

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setUpdateError('');
    setUpdateSuccess('');

    if (!displayNameInput.trim()) {
      setUpdateError('Please enter a display name before saving.');
      return;
    }

    setSavingProfile(true);
    try {
      const result = await updateProfileDisplayName(displayNameInput);
      if (result.error) {
        setUpdateError(result.error);
        return;
      }
      setDraftDisplayName(null);
      setUpdateSuccess('Display name updated and refreshed.');
    } finally {
      setSavingProfile(false);
    }
  };

  const clearedCount = donations.filter((d) => isDonationCleared(d.status)).length;
  const awaitingCount = donations.length - clearedCount;

  const headerName = authLoading
    ? 'Checking session...'
    : user
      ? profileLoading
        ? 'Loading profile...'
        : profile?.display_name || userDisplayName
      : 'Guest Preview Mode';

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header & Active Authenticated User */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
        <div>
          <span className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
            Account &amp; Activity Workspace
          </span>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
            User Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your profile, submitted Supabase donations, partner assistance requests, and
            verification status.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-clinical-100 text-clinical-700">
            <UserIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900">{headerName}</p>
            <p className="truncate text-xs text-slate-500">
              {user ? `${user.email} · Standard Member` : 'Sign in or create an account'}
            </p>
          </div>
          {user ? (
            <button
              type="button"
              onClick={() => signOut()}
              className="ml-2 cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            >
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              disabled={authLoading}
              onClick={() => setIsLoginModalOpen(true)}
              className="ml-2 cursor-pointer rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
            >
              Login
            </button>
          )}
        </div>
      </div>

      {/* Authenticated Profile Section */}
      {user && (
        <section
          aria-labelledby="profile-settings-heading"
          className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
        >
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
            <div className="max-w-xl">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="profile-settings-heading"
                  className="font-display text-base font-bold text-slate-900"
                >
                  Account Profile
                </h2>
                {profileLoading ? (
                  <StatusBadge label="Loading profile..." tone="blue" />
                ) : profile ? (
                  <StatusBadge label="Profile Synced" tone="emerald" />
                ) : (
                  <StatusBadge label="Profile Missing" tone="amber" />
                )}
              </div>

              {profileLoading ? (
                <p className="mt-1.5 text-xs text-slate-500">
                  Fetching your profile details from Supabase...
                </p>
              ) : profileError ? (
                <div
                  role="alert"
                  className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950"
                >
                  <AlertTriangleIcon className="h-4 w-4 shrink-0 text-amber-700" />
                  <span className="flex-1">{profileError}</span>
                  <button
                    type="button"
                    onClick={() => refreshProfile()}
                    className="cursor-pointer rounded-lg border border-amber-300 bg-white px-2.5 py-1 font-semibold text-amber-900 hover:bg-amber-100"
                  >
                    Retry
                  </button>
                </div>
              ) : !profile ? (
                <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-950">
                  <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <p>
                    No profile row was found in <code className="font-mono">public.profiles</code>{' '}
                    for your account yet. Displaying fallback identity{' '}
                    <strong>{userDisplayName}</strong> safely without disruption.
                  </p>
                </div>
              ) : (
                <p className="mt-1 text-xs text-slate-600">
                  Signed in as <strong className="text-slate-900">{profile.display_name}</strong>.
                  Update your display name below.
                </p>
              )}
            </div>

            {/* Update Display Name Form */}
            <form onSubmit={handleProfileUpdate} className="w-full max-w-md space-y-2.5">
              <label
                htmlFor="profile-display-name"
                className="block text-xs font-semibold text-slate-700"
              >
                Display Name
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="profile-display-name"
                  type="text"
                  value={displayNameInput}
                  onChange={(e) => {
                    setDraftDisplayName(e.target.value);
                    if (updateError) setUpdateError('');
                    if (updateSuccess) setUpdateSuccess('');
                  }}
                  disabled={profileLoading || savingProfile || !profile}
                  placeholder="Enter display name"
                  className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500"
                />
                <button
                  type="submit"
                  disabled={profileLoading || savingProfile || !profile}
                  className="shrink-0 cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {savingProfile ? 'Saving...' : 'Save Name'}
                </button>
              </div>

              {updateError && (
                <p role="alert" className="flex items-center gap-1.5 text-xs text-amber-800">
                  <AlertTriangleIcon className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                  {updateError}
                </p>
              )}

              {updateSuccess && (
                <p role="status" className="flex items-center gap-1.5 text-xs text-emerald-700">
                  <CheckCircleIcon className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  {updateSuccess}
                </p>
              )}
            </form>
          </div>
        </section>
      )}

      {/* Summary Metric Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Donated Medicines</span>
            <PillIcon className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900">
            {donationsLoading ? '—' : donations.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {user ? 'Saved in public.donations' : 'Sign in to view your donations'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Requests Submitted</span>
            <FileCheckIcon className="h-4 w-4 text-clinical-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900">
            {requestsLoading ? '—' : requests.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {user ? 'Saved in public.assistance_requests' : 'Sign in to view your requests'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Verified / Cleared</span>
            <CheckCircleIcon className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-emerald-700">
            {donationsLoading ? '—' : clearedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {user ? `${awaitingCount} awaiting clinical review` : 'Requires authentication'}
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
                <span className="text-xs text-slate-500">Session activity log</span>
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
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Your Recent Donations
                  </h2>
                  {user && (
                    <button
                      type="button"
                      onClick={() => refreshDonations()}
                      className="cursor-pointer text-xs font-semibold text-clinical-700 hover:underline"
                    >
                      Refresh
                    </button>
                  )}
                </div>

                {!user ? (
                  <p className="mt-3 text-xs leading-relaxed text-slate-600">
                    Sign in to fetch your submitted donations and database verification statuses.
                  </p>
                ) : donationsLoading ? (
                  <p className="mt-3 text-xs text-slate-500">Loading your donations...</p>
                ) : donationsError ? (
                  <p className="mt-3 text-xs text-amber-800">{donationsError}</p>
                ) : donations.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-500">
                    No donations recorded for your account yet.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {donations.slice(0, 3).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-900">
                            {item.medicine_name} {item.strength}
                          </p>
                          <p className="truncate text-[11px] text-slate-500">
                            {item.dosage_form} · Qty {item.quantity} · Exp {item.expiry_date}
                          </p>
                        </div>
                        <StatusBadge label={item.status || 'pending'} className="shrink-0" />
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => navigateTo('verification')}
                  className="mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-clinical-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-clinical-800"
                >
                  <SparklesIcon className="h-4 w-4 text-emerald-400" />
                  Open AI Verification Demo
                </button>
              </div>

              <div className="rounded-2xl border border-clinical-100 bg-clinical-50/70 p-5 text-xs leading-relaxed text-slate-700">
                <p className="font-bold text-clinical-900">
                  Represent a Hospital, Pharmacy, or NGO?
                </p>
                <p className="mt-1">
                  Submit an organization registration for platform administrator verification.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => navigateTo('register-organization')}
                    className="cursor-pointer rounded-xl border border-clinical-200 bg-white px-3.5 py-2 text-xs font-semibold text-clinical-800 transition-colors hover:bg-clinical-100/60"
                  >
                    Register Organization &rarr;
                  </button>
                  {organizations.length > 0 && (
                    <button
                      type="button"
                      onClick={() => navigateTo('org-workspace')}
                      className="cursor-pointer rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                    >
                      Org Workspace &rarr;
                    </button>
                  )}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => navigateTo('admin')}
                      className="cursor-pointer rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
                    >
                      Admin Console &rarr;
                    </button>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-5 text-xs leading-relaxed text-slate-700">
                <div className="flex items-center gap-2 font-bold text-emerald-900">
                  <ShieldCheckIcon className="h-4 w-4 text-emerald-700" />
                  Safety Boundaries Active
                </div>
                <p className="mt-1.5">
                  No medicine sales, payments, or direct peer-to-peer transfers are enabled.
                  Donations require accredited partner pharmacist verification.
                </p>
              </div>
            </aside>
          </div>
        )}

        {activeTab === 'donations' && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Donated Medicines ({donations.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Live records fetched from <code className="font-mono">public.donations</code>
                </p>
              </div>
              <div className="flex items-center gap-2">
                {user && (
                  <button
                    type="button"
                    onClick={() => refreshDonations()}
                    className="cursor-pointer rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Refresh
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigateTo('donate')}
                  className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  + Donate Medicine
                </button>
              </div>
            </div>

            {!user ? (
              <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center">
                <p className="text-sm font-semibold text-slate-900">
                  Sign in to view your submitted donations
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Donation records are scoped strictly to your authenticated Supabase user ID.
                </p>
                <button
                  type="button"
                  onClick={() => setIsLoginModalOpen(true)}
                  className="mt-4 cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Sign In
                </button>
              </div>
            ) : donationsLoading ? (
              <p className="mt-5 text-sm text-slate-500">Loading your donations from Supabase...</p>
            ) : donationsError ? (
              <div
                role="alert"
                className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950"
              >
                <AlertTriangleIcon className="h-4 w-4 shrink-0 text-amber-700" />
                <span className="flex-1">{donationsError}</span>
                <button
                  type="button"
                  onClick={() => refreshDonations()}
                  className="cursor-pointer rounded-lg border border-amber-300 bg-white px-3 py-1 font-semibold text-amber-900 hover:bg-amber-100"
                >
                  Retry
                </button>
              </div>
            ) : donations.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center">
                <p className="text-sm font-semibold text-slate-900">No donations submitted yet</p>
                <p className="mt-1 text-xs text-slate-600">
                  Submit a medicine donation on the Donate Medicines page to track it here.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {donations.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200/80 p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-base font-bold text-slate-900">
                          {item.medicine_name}{' '}
                          <span className="font-semibold text-emerald-700">{item.strength}</span>
                        </h3>
                        <StatusBadge label={item.status || 'pending'} />
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        Dosage Form: {item.dosage_form} · Quantity: {item.quantity} · Expiry:{' '}
                        {item.expiry_date}
                      </p>
                      {item.created_at && (
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Submitted {item.created_at.slice(0, 10)}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => navigateTo('verification')}
                      className="shrink-0 cursor-pointer rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
                    >
                      AI Pre-Screen Demo
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'requests' && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Requests Submitted ({requests.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Live records fetched from{' '}
                  <code className="font-mono">public.assistance_requests</code>
                </p>
              </div>
              <div className="flex items-center gap-2">
                {user && (
                  <button
                    type="button"
                    onClick={() => refreshRequests()}
                    className="cursor-pointer rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Refresh
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigateTo('find')}
                  className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Browse Medicines
                </button>
              </div>
            </div>

            {!user ? (
              <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center">
                <p className="text-sm font-semibold text-slate-900">
                  Sign in to view your assistance requests
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Assistance request records are scoped strictly to your authenticated Supabase
                  user ID.
                </p>
                <button
                  type="button"
                  onClick={() => setIsLoginModalOpen(true)}
                  className="mt-4 cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Sign In
                </button>
              </div>
            ) : requestsLoading ? (
              <p className="mt-5 text-sm text-slate-500">
                Loading your assistance requests from Supabase...
              </p>
            ) : requestsError ? (
              <div
                role="alert"
                className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950"
              >
                <AlertTriangleIcon className="h-4 w-4 shrink-0 text-amber-700" />
                <span className="flex-1">{requestsError}</span>
                <button
                  type="button"
                  onClick={() => refreshRequests()}
                  className="cursor-pointer rounded-lg border border-amber-300 bg-white px-3 py-1 font-semibold text-amber-900 hover:bg-amber-100"
                >
                  Retry
                </button>
              </div>
            ) : requests.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center">
                <p className="text-sm font-semibold text-slate-900">
                  No assistance requests submitted yet
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Browse available listings on Find Medicines to submit a request.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {requests.map((req) => {
                  const reqHistory = myRequestHistory.filter((h) => h.request_id === req.id);
                  return (
                    <div
                      key={req.id}
                      className="rounded-xl border border-slate-200/80 p-4"
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-base font-bold text-slate-900">
                              {req.medicine_name}
                              {req.strength ? (
                                <span className="ml-1.5 font-semibold text-emerald-700">
                                  {req.strength}
                                </span>
                              ) : null}
                            </h3>
                            <StatusBadge label={req.status || 'submitted'} />
                          </div>
                          <p className="mt-1 text-xs text-slate-600">
                            Quantity: <strong>{req.quantity}</strong> · Submitted{' '}
                            {formatCreatedAtDate(req.created_at)}
                          </p>
                        </div>
                      </div>

                      {reqHistory.length > 0 && (
                        <div className="mt-3 border-t border-slate-100 pt-2.5">
                          <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                            Organization Review History
                          </p>
                          <ul className="mt-1.5 space-y-1 text-xs text-slate-600">
                            {reqHistory.map((h) => (
                              <li key={h.history_id} className="flex flex-wrap items-center gap-2">
                                <StatusBadge label={h.action} />
                                <span className="font-medium text-slate-800">
                                  {h.organization_name}
                                </span>
                                <span>· {formatCreatedAtDate(h.created_at)}</span>
                                {h.notes && <span className="text-slate-500">— {h.notes}</span>}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'verification' && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Donation Verification Status
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Database verification statuses recorded in <code className="font-mono">public.donations</code>{' '}
              for your account.
            </p>

            {!user ? (
              <p className="mt-5 text-xs text-slate-600">
                Sign in to inspect the verification status of your submitted donations.
              </p>
            ) : donationsLoading ? (
              <p className="mt-5 text-xs text-slate-500">Loading verification statuses...</p>
            ) : donations.length === 0 ? (
              <p className="mt-5 text-xs text-slate-500">
                No donation records found for your account yet.
              </p>
            ) : (
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {donations.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-sm font-bold text-slate-900">
                          {item.medicine_name} {item.strength}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {item.dosage_form} · Qty {item.quantity}
                        </p>
                      </div>
                      <StatusBadge label={item.status || 'pending'} />
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-lg bg-white p-2.5">
                        <span className="text-slate-500">Expiry Date</span>
                        <p className="mt-0.5 font-semibold text-slate-900">{item.expiry_date}</p>
                      </div>
                      <div className="rounded-lg bg-white p-2.5">
                        <span className="text-slate-500">Database Status</span>
                        <p className="mt-0.5 font-semibold text-slate-900">
                          {item.status || 'pending'}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
