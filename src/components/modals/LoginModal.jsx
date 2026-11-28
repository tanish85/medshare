import { useState } from 'react';
import { useMedShare } from '../../hooks/useMedShare';
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  CloseIcon,
  ShieldCheckIcon,
  UserIcon,
} from '../common/Icons';

/**
 * Supabase Email Authentication modal supporting sign-up (with display_name),
 * sign-in, email verification notices, and active session sign-out.
 */
export function LoginModal() {
  const {
    isLoginModalOpen,
    setIsLoginModalOpen,
    user,
    userDisplayName,
    authLoading,
    signUpWithEmail,
    signInWithEmail,
    signOut,
    navigateTo,
  } = useMedShare();

  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [awaitingEmailConfirmation, setAwaitingEmailConfirmation] = useState(false);

  if (!isLoginModalOpen) return null;

  const resetFeedback = () => {
    setErrorMessage('');
    setSuccessMessage('');
    setAwaitingEmailConfirmation(false);
  };

  const handleClose = () => {
    resetFeedback();
    setIsLoginModalOpen(false);
  };

  const handleSwitchMode = (nextMode) => {
    setMode(nextMode);
    resetFeedback();
  };

  const handleSignIn = async (e) => {
    e.preventDefault();
    resetFeedback();
    setSubmitting(true);

    try {
      const result = await signInWithEmail({ email, password });
      if (result.error) {
        setErrorMessage(result.error);
        return;
      }
      setPassword('');
      setIsLoginModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    resetFeedback();

    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await signUpWithEmail({ email, password, displayName });
      if (result.error) {
        setErrorMessage(result.error);
        return;
      }

      if (result.needsEmailConfirmation) {
        setAwaitingEmailConfirmation(true);
        setSuccessMessage(
          `Verification email sent to ${email.trim()}. Please verify your email address from your inbox before signing in.`
        );
        setPassword('');
      } else {
        setSuccessMessage('Account created and signed in.');
        setPassword('');
        setIsLoginModalOpen(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    resetFeedback();
    setSubmitting(true);
    try {
      const result = await signOut();
      if (result.error) {
        setErrorMessage(result.error);
        return;
      }
      setIsLoginModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close authentication modal"
          className="absolute top-4 right-4 cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
        >
          <CloseIcon className="h-5 w-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <ShieldCheckIcon className="h-5 w-5" />
          </div>
          <div>
            <h2 id="auth-modal-title" className="font-display text-lg font-bold text-slate-900">
              {user ? 'Your MedShare Account' : mode === 'signin' ? 'Sign In to MedShare' : 'Create MedShare Account'}
            </h2>
            <p className="text-xs text-slate-500">
              {user
                ? 'Authenticated session via Supabase'
                : 'Standard member email authentication'}
            </p>
          </div>
        </div>

        {/* Feedback Alerts */}
        {errorMessage && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950"
          >
            <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-950"
          >
            <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <div>
              <p className="font-semibold">
                {awaitingEmailConfirmation ? 'Email Verification Required' : 'Success'}
              </p>
              <p className="mt-0.5 leading-relaxed">{successMessage}</p>
              {awaitingEmailConfirmation && (
                <button
                  type="button"
                  onClick={() => handleSwitchMode('signin')}
                  className="mt-2 cursor-pointer font-semibold text-emerald-800 underline hover:text-emerald-900"
                >
                  Proceed to Sign In after verifying
                </button>
              )}
            </div>
          </div>
        )}

        {authLoading ? (
          <div className="mt-6 rounded-xl border border-slate-100 bg-slate-50 p-6 text-center text-sm text-slate-500">
            Checking authentication session...
          </div>
        ) : user ? (
          /* Authenticated Account View */
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-emerald-700 shadow-xs">
                  <UserIcon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-900">{userDisplayName}</p>
                  <p className="truncate text-xs text-slate-600">{user.email}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span className="rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-emerald-800">
                      Standard Member
                    </span>
                    {user.email_confirmed_at && (
                      <span className="rounded-full border border-clinical-100 bg-clinical-50 px-2.5 py-0.5 text-[11px] font-medium text-clinical-800">
                        Email Verified
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  navigateTo('dashboard');
                }}
                className="flex-1 cursor-pointer rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                Open Dashboard
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSignOut}
                className="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? 'Signing out...' : 'Sign Out'}
              </button>
            </div>
          </div>
        ) : (
          /* Sign In / Sign Up Tabs */
          <div className="mt-5">
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => handleSwitchMode('signin')}
                className={`cursor-pointer rounded-lg py-2 text-xs font-semibold transition-all ${
                  mode === 'signin'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode('signup')}
                className={`cursor-pointer rounded-lg py-2 text-xs font-semibold transition-all ${
                  mode === 'signup'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Create Account
              </button>
            </div>

            {mode === 'signin' ? (
              <form onSubmit={handleSignIn} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="signin-email" className="block text-xs font-semibold text-slate-700">
                    Email Address
                  </label>
                  <input
                    id="signin-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.org"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="signin-password" className="block text-xs font-semibold text-slate-700">
                    Password
                  </label>
                  <input
                    id="signin-password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full cursor-pointer rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? 'Signing in...' : 'Sign In'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleSignUp} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="signup-name" className="block text-xs font-semibold text-slate-700">
                    Display Name
                  </label>
                  <input
                    id="signup-name"
                    type="text"
                    required
                    autoComplete="name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g., Amina Patel"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="signup-email" className="block text-xs font-semibold text-slate-700">
                    Email Address
                  </label>
                  <input
                    id="signup-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.org"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="signup-password" className="block text-xs font-semibold text-slate-700">
                    Password
                  </label>
                  <input
                    id="signup-password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                  />
                </div>

                <p className="rounded-xl border border-clinical-100 bg-clinical-50/70 p-3 text-[11px] leading-relaxed text-slate-600">
                  New registrations create standard member accounts only. Organization verification
                  privileges are managed separately by platform administrators.
                </p>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full cursor-pointer rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? 'Creating account...' : 'Create Account'}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
