import { useEffect, useState } from 'react';
import { useMedShare } from '../hooks/useMedShare';
import {
  AlertTriangleIcon,
  BuildingIcon,
  CheckCircleIcon,
  ShieldCheckIcon,
  UserIcon,
} from '../components/common/Icons';
import { StatusBadge } from '../components/common/StatusBadge';

const FILTER_OPTIONS = [
  { id: 'pending', label: 'Pending Review' },
  { id: 'verified', label: 'Verified' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'all', label: 'All Organizations' },
];

function formatDate(value) {
  if (!value) return 'Recently';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value).slice(0, 10);
  return parsed.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Platform Administrator console for reviewing pending organization applications
 * and independently managing member activation statuses.
 */
export function AdminVerificationPage() {
  const {
    user,
    authLoading,
    isAdmin,
    setIsLoginModalOpen,
    adminOrganizations,
    adminOrgsLoading,
    adminOrgsError,
    loadAdminOrganizations,
    reviewOrganization,
    updateMembershipStatus,
  } = useMedShare();

  const [statusFilter, setStatusFilter] = useState('pending');
  const [busyKey, setBusyKey] = useState('');
  const [actionFeedback, setActionFeedback] = useState(null);

  useEffect(() => {
    if (!user || !isAdmin) return;
    loadAdminOrganizations(statusFilter === 'all' ? null : statusFilter);
  }, [user, isAdmin, statusFilter, loadAdminOrganizations]);

  if (authLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-slate-500 sm:px-6 lg:px-8">
        Checking administrator session...
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <ShieldCheckIcon className="mt-0.5 h-6 w-6 shrink-0 text-amber-700" />
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900">
                Administrator Access Required
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                Only accounts explicitly added to{' '}
                <code className="font-mono">public.platform_admins</code> in Supabase can view
                pending organization applications or approve organizations and memberships.
              </p>
              {!user && (
                <button
                  type="button"
                  onClick={() => setIsLoginModalOpen(true)}
                  className="mt-4 cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Sign In
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const activeFilterArg = statusFilter === 'all' ? null : statusFilter;

  const handleOrgDecision = async (organizationId, decision) => {
    const key = `org-${organizationId}-${decision}`;
    setBusyKey(key);
    setActionFeedback(null);
    try {
      const result = await reviewOrganization({
        organizationId,
        decision,
        statusFilter: activeFilterArg,
      });
      if (result.error) {
        setActionFeedback({ type: 'error', text: result.error });
      } else {
        setActionFeedback({
          type: 'success',
          text: `Organization "${result.organization?.name}" marked as ${result.organization?.verification_status}. Remember to activate its member(s) separately if needed.`,
        });
      }
    } finally {
      setBusyKey('');
    }
  };

  const handleMembershipUpdate = async (organizationId, memberUserId, membershipStatus) => {
    const key = `mem-${organizationId}-${memberUserId}-${membershipStatus}`;
    setBusyKey(key);
    setActionFeedback(null);
    try {
      const result = await updateMembershipStatus({
        organizationId,
        memberUserId,
        membershipStatus,
        statusFilter: activeFilterArg,
      });
      if (result.error) {
        setActionFeedback({ type: 'error', text: result.error });
      } else {
        setActionFeedback({
          type: 'success',
          text: `Membership status updated to ${result.membership?.membership_status}.`,
        });
      }
    } finally {
      setBusyKey('');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <span className="text-xs font-semibold tracking-wider text-clinical-700 uppercase">
            Platform Governance Console
          </span>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
            Admin Organization Verification
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
            Review pending hospital, pharmacy, and NGO applications. Organization verification
            and member activation are managed as separate explicit steps.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadAdminOrganizations(activeFilterArg)}
          disabled={adminOrgsLoading}
          className="cursor-pointer self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 sm:self-auto"
        >
          {adminOrgsLoading ? 'Refreshing...' : 'Refresh List'}
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setStatusFilter(opt.id)}
            className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
              statusFilter === opt.id
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {actionFeedback && (
        <div
          role={actionFeedback.type === 'error' ? 'alert' : 'status'}
          className={`mt-5 flex items-start gap-2.5 rounded-xl border p-4 text-xs ${
            actionFeedback.type === 'error'
              ? 'border-amber-200 bg-amber-50 text-amber-950'
              : 'border-emerald-200 bg-emerald-50 text-emerald-950'
          }`}
        >
          {actionFeedback.type === 'error' ? (
            <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          ) : (
            <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          )}
          <span>{actionFeedback.text}</span>
        </div>
      )}

      {/* List Content */}
      <div className="mt-6">
        {adminOrgsLoading ? (
          <p className="text-sm text-slate-500">Loading organization applications...</p>
        ) : adminOrgsError ? (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950"
          >
            <AlertTriangleIcon className="h-4 w-4 shrink-0 text-amber-700" />
            <span className="flex-1">{adminOrgsError}</span>
            <button
              type="button"
              onClick={() => loadAdminOrganizations(activeFilterArg)}
              className="cursor-pointer rounded-lg border border-amber-300 bg-white px-3 py-1 font-semibold text-amber-900"
            >
              Retry
            </button>
          </div>
        ) : adminOrganizations.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-10 text-center">
            <p className="text-sm font-semibold text-slate-900">
              No organizations match the selected filter
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Switch filters above to inspect verified or rejected organizations.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {adminOrganizations.map((org) => {
              const members = Array.isArray(org.members) ? org.members : [];
              return (
                <article
                  key={org.organization_id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
                >
                  <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 md:flex-row md:items-center">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-clinical-100 text-clinical-700">
                        <BuildingIcon className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-lg font-bold text-slate-900">
                            {org.name}
                          </h2>
                          <StatusBadge label={org.organization_type} />
                          <StatusBadge label={org.verification_status} />
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          Registered {formatDate(org.created_at)} · ID{' '}
                          <span className="font-mono">{org.organization_id.slice(0, 8)}</span>
                        </p>
                      </div>
                    </div>

                    {/* Organization Verification Actions */}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={
                          Boolean(busyKey) || org.verification_status === 'verified'
                        }
                        onClick={() => handleOrgDecision(org.organization_id, 'verified')}
                        className="cursor-pointer rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {busyKey === `org-${org.organization_id}-verified`
                          ? 'Approving...'
                          : 'Approve Organization'}
                      </button>
                      <button
                        type="button"
                        disabled={
                          Boolean(busyKey) || org.verification_status === 'rejected'
                        }
                        onClick={() => handleOrgDecision(org.organization_id, 'rejected')}
                        className="cursor-pointer rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {busyKey === `org-${org.organization_id}-rejected`
                          ? 'Rejecting...'
                          : 'Reject'}
                      </button>
                    </div>
                  </div>

                  {/* Separate Membership Activation Controls */}
                  <div className="mt-4">
                    <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                      Associated Memberships ({members.length})
                    </h3>
                    {members.length === 0 ? (
                      <p className="mt-2 text-xs text-slate-500">No members listed.</p>
                    ) : (
                      <div className="mt-2.5 space-y-2">
                        {members.map((member) => (
                          <div
                            key={`${org.organization_id}-${member.user_id}`}
                            className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 sm:flex-row sm:items-center"
                          >
                            <div className="flex items-center gap-2.5">
                              <UserIcon className="h-4 w-4 text-clinical-700" />
                              <div className="text-xs">
                                <span className="font-semibold text-slate-900">
                                  {member.display_name || `User ${member.user_id.slice(0, 8)}`}
                                </span>{' '}
                                <span className="text-slate-500">({member.member_role})</span>
                              </div>
                              <StatusBadge label={member.membership_status} />
                            </div>

                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={
                                  Boolean(busyKey) || member.membership_status === 'active'
                                }
                                onClick={() =>
                                  handleMembershipUpdate(
                                    org.organization_id,
                                    member.user_id,
                                    'active'
                                  )
                                }
                                className="cursor-pointer rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                Activate Member
                              </button>
                              <button
                                type="button"
                                disabled={
                                  Boolean(busyKey) || member.membership_status === 'suspended'
                                }
                                onClick={() =>
                                  handleMembershipUpdate(
                                    org.organization_id,
                                    member.user_id,
                                    'suspended'
                                  )
                                }
                                className="cursor-pointer rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                Suspend
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
