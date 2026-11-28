import { useState } from 'react';
import { useMedShare } from '../hooks/useMedShare';
import {
  AlertTriangleIcon,
  BuildingIcon,
  CheckCircleIcon,
  ShieldCheckIcon,
} from '../components/common/Icons';
import { StatusBadge } from '../components/common/StatusBadge';

const ORGANIZATION_TYPES = [
  { value: 'hospital', label: 'Hospital' },
  { value: 'pharmacy', label: 'Pharmacy' },
  { value: 'ngo', label: 'NGO' },
];

const ORG_TYPE_LABELS = {
  hospital: 'Hospital',
  pharmacy: 'Pharmacy',
  ngo: 'NGO',
};

function formatDate(value) {
  if (!value) return 'Just now';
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
 * Authenticated organization registration page powered by secure Supabase RPCs.
 */
export function OrganizationRegisterPage() {
  const {
    user,
    authLoading,
    setIsLoginModalOpen,
    organizations,
    organizationsLoading,
    organizationsError,
    refreshOrganizations,
    registerOrganization,
    navigateTo,
  } = useMedShare();

  const [name, setName] = useState('');
  const [organizationType, setOrganizationType] = useState('hospital');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [latestRegistration, setLatestRegistration] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError('');
    setLatestRegistration(null);

    if (!user) {
      setFormError('Please sign in to register an organization.');
      setIsLoginModalOpen(true);
      return;
    }

    const trimmedName = name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 150) {
      setFormError('Organization name must be between 2 and 150 characters.');
      return;
    }

    if (!['hospital', 'pharmacy', 'ngo'].includes(organizationType)) {
      setFormError('Please choose a valid organization type.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await registerOrganization({
        name: trimmedName,
        organizationType,
      });

      if (result.error) {
        setFormError(result.error);
        return;
      }

      setLatestRegistration(result.organization);
      setName('');
      setOrganizationType('hospital');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6">
        <span className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
          Verified Partner Onboarding
        </span>
        <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
          Register an Organization
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
          Submit a hospital, pharmacy, or NGO for administrator verification. All new
          registrations remain pending until reviewed by a MedShare administrator.
        </p>
      </div>

      {/* Authentication Gate Notice */}
      {!authLoading && !user && (
        <div className="mt-6 flex flex-col justify-between gap-3 rounded-2xl border border-clinical-100 bg-clinical-50/80 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <ShieldCheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-clinical-700" />
            <div className="text-xs text-slate-700">
              <p className="font-bold text-clinical-900">Authentication Required</p>
              <p className="mt-0.5">
                Only signed-in users can register an organization. Sign in with your account to
                submit a registration.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsLoginModalOpen(true)}
            className="shrink-0 cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            Sign In / Create Account
          </button>
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Left: Organization Registration Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-6"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Organization Details
            </h2>
            <span className="rounded-full bg-clinical-50 px-2.5 py-1 text-xs font-medium text-clinical-800">
              Admin Verification Required
            </span>
          </div>

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950"
            >
              <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span>{formError}</span>
            </div>
          )}

          {latestRegistration && (
            <div
              role="status"
              className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 text-xs text-emerald-950"
            >
              <CheckCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
              <div>
                <p className="font-bold text-slate-900">
                  Registration Submitted — Pending Admin Verification
                </p>
                <p className="mt-1 leading-relaxed">
                  <strong>{latestRegistration.name}</strong> (
                  {ORG_TYPE_LABELS[latestRegistration.organization_type] ||
                    latestRegistration.organization_type}
                  ) has been registered with verification status{' '}
                  <strong>{latestRegistration.verification_status}</strong> and your owner
                  membership status <strong>{latestRegistration.membership_status}</strong>. It
                  will remain pending until verified by a platform administrator.
                </p>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label htmlFor="org-name" className="block text-xs font-semibold text-slate-700">
                Organization Name *
              </label>
              <input
                id="org-name"
                type="text"
                required
                minLength={2}
                maxLength={150}
                value={name}
                disabled={submitting || !user || authLoading}
                onChange={(e) => {
                  setName(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="e.g., St. Jude Community Hospital"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>

            <div>
              <label htmlFor="org-type" className="block text-xs font-semibold text-slate-700">
                Organization Type *
              </label>
              <select
                id="org-type"
                required
                value={organizationType}
                disabled={submitting || !user || authLoading}
                onChange={(e) => {
                  setOrganizationType(e.target.value);
                  if (formError) setFormError('');
                }}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500"
              >
                {ORGANIZATION_TYPES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-clinical-100 bg-clinical-50/60 p-4 text-xs leading-relaxed text-slate-700">
            <p className="font-semibold text-clinical-900">Verification &amp; Security Policy</p>
            <p className="mt-1">
              Submitting this form registers your organization in a <strong>pending</strong> state
              and assigns your account as a <strong>pending owner</strong>. Only platform
              administrators can mark an organization as verified.
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting || !user || authLoading}
            className="w-full cursor-pointer rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-55"
          >
            {submitting ? 'Submitting registration...' : 'Submit Organization Registration'}
          </button>
        </form>

        {/* Right: Authenticated User's Organization Registrations */}
        <aside className="space-y-6 lg:col-span-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Your Organization Registrations ({organizations.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Only visible to your authenticated memberships (including pending &amp;
                  rejected)
                </p>
              </div>
              {user && (
                <button
                  type="button"
                  onClick={() => refreshOrganizations()}
                  className="cursor-pointer self-start rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:self-auto"
                >
                  Refresh
                </button>
              )}
            </div>

            {!user ? (
              <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center">
                <p className="text-sm font-semibold text-slate-900">
                  Sign in to view your organization registrations
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Pending and rejected organizations are private to their registered members.
                </p>
              </div>
            ) : organizationsLoading ? (
              <p className="mt-5 text-sm text-slate-500">
                Loading your organization registrations...
              </p>
            ) : organizationsError ? (
              <div
                role="alert"
                className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950"
              >
                <AlertTriangleIcon className="h-4 w-4 shrink-0 text-amber-700" />
                <span className="flex-1">{organizationsError}</span>
                <button
                  type="button"
                  onClick={() => refreshOrganizations()}
                  className="cursor-pointer rounded-lg border border-amber-300 bg-white px-3 py-1 font-semibold text-amber-900 hover:bg-amber-100"
                >
                  Retry
                </button>
              </div>
            ) : organizations.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center">
                <p className="text-sm font-semibold text-slate-900">
                  No organization registrations yet
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Submit the form to register a hospital, pharmacy, or NGO for admin review.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {organizations.map((org) => (
                  <div
                    key={org.organization_id}
                    className="rounded-xl border border-slate-200/90 bg-slate-50/50 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-clinical-100 text-clinical-700">
                          <BuildingIcon className="h-4 w-4" />
                        </div>
                        <div>
                          <h3 className="font-display text-base font-bold text-slate-900">
                            {org.name}
                          </h3>
                          <p className="text-xs text-slate-500">
                            {ORG_TYPE_LABELS[org.organization_type] || org.organization_type} ·
                            Submitted {formatDate(org.created_at)}
                          </p>
                        </div>
                      </div>
                      <StatusBadge label={org.organization_type} />
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-lg bg-white p-2.5">
                        <span className="text-slate-500">Organization Verification</span>
                        <div className="mt-1">
                          <StatusBadge label={org.verification_status} />
                        </div>
                      </div>
                      <div className="rounded-lg bg-white p-2.5">
                        <span className="text-slate-500">
                          Membership ({org.member_role})
                        </span>
                        <div className="mt-1">
                          <StatusBadge label={org.membership_status} />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 border-t border-slate-100 pt-4 text-right">
              <button
                type="button"
                onClick={() => navigateTo('dashboard')}
                className="cursor-pointer text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
              >
                Back to User Dashboard &rarr;
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
