import { useState } from 'react';
import { DEMO_ACCOUNTS } from '../../constants/mockData';
import { useMedShare } from '../../hooks/useMedShare';
import { CloseIcon, ShieldCheckIcon, UserIcon } from '../common/Icons';

/**
 * Demonstration sign-in modal allowing persona selection without real authentication.
 */
export function LoginModal() {
  const { isLoginModalOpen, setIsLoginModalOpen, demoUser, loginDemoUser, logoutDemoUser } =
    useMedShare();
  const [emailInput, setEmailInput] = useState('');

  if (!isLoginModalOpen) return null;

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    if (!emailInput.trim()) return;
    loginDemoUser(emailInput.trim());
    setEmailInput('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-login-title"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <button
          type="button"
          onClick={() => setIsLoginModalOpen(false)}
          aria-label="Close login modal"
          className="absolute top-4 right-4 cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
        >
          <CloseIcon className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <ShieldCheckIcon className="h-5 w-5" />
          </div>
          <div>
            <h2 id="demo-login-title" className="font-display text-lg font-bold text-slate-900">
              {demoUser ? 'Demo Account Session' : 'Sign In to MedShare'}
            </h2>
            <p className="text-xs text-slate-500">
              Simulated prototype access — no real credentials or data stored
            </p>
          </div>
        </div>

        {demoUser && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
            <p className="text-xs font-semibold text-emerald-800">Currently Active Demo User</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">{demoUser.name}</p>
            <p className="text-xs text-slate-600">
              {demoUser.role} · {demoUser.organization}
            </p>
            <button
              type="button"
              onClick={() => {
                logoutDemoUser();
                setIsLoginModalOpen(false);
              }}
              className="mt-3 cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Sign Out of Demo Session
            </button>
          </div>
        )}

        <div className="mt-5">
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Quick Demo Profiles
          </p>
          <div className="mt-2.5 space-y-2">
            {DEMO_ACCOUNTS.map((account) => {
              const isSelected = demoUser?.id === account.id;
              return (
                <button
                  key={account.id}
                  type="button"
                  onClick={() => loginDemoUser(account)}
                  className={`flex w-full cursor-pointer items-start gap-3 rounded-xl border p-3 text-left transition-all ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-50/60'
                      : 'border-slate-200 hover:border-emerald-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-clinical-50 text-clinical-700">
                    <UserIcon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900">{account.name}</p>
                    <p className="text-xs font-medium text-emerald-700">{account.role}</p>
                    <p className="truncate text-xs text-slate-500">{account.organization}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleCustomSubmit} className="mt-5 border-t border-slate-100 pt-4">
          <label htmlFor="demo-email" className="block text-xs font-medium text-slate-700">
            Or enter any demo email
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              id="demo-email"
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="name@example.org"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
            />
            <button
              type="submit"
              className="shrink-0 cursor-pointer rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
            >
              Continue
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
