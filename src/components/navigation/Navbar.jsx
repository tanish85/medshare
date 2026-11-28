import { useState } from 'react';
import { BrandMark } from '../common/BrandMark';
import { CloseIcon, MenuIcon, SparklesIcon, UserIcon } from '../common/Icons';
import { useMedShare } from '../../hooks/useMedShare';

const BASE_NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'find', label: 'Find Medicines' },
  { id: 'donate', label: 'Donate Medicines' },
  { id: 'verification', label: 'AI Verification' },
  { id: 'register-organization', label: 'Register Org' },
  { id: 'about', label: 'About' },
];

/**
 * Responsive SaaS healthcare navigation bar with direct page switching and Supabase auth access.
 */
export function Navbar() {
  const {
    activePage,
    navigateTo,
    user,
    userDisplayName,
    authLoading,
    organizations,
    isAdmin,
    setIsLoginModalOpen,
  } = useMedShare();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    ...BASE_NAV_ITEMS,
    ...(user && organizations.length > 0
      ? [{ id: 'org-workspace', label: 'Org Workspace' }]
      : []),
    ...(user && isAdmin ? [{ id: 'admin', label: 'Admin' }] : []),
  ];

  const handleNavClick = (itemId) => {
    setMobileMenuOpen(false);
    if (itemId === 'about') {
      navigateTo('home', { sectionId: 'about' });
      return;
    }
    navigateTo(itemId);
  };

  const firstName = userDisplayName ? userDisplayName.split(' ')[0] : '';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="flex cursor-pointer items-center gap-2.5 text-left transition-opacity hover:opacity-90"
        >
          <BrandMark className="h-9 w-9 shrink-0" />
          <div>
            <span className="block font-display text-lg font-bold tracking-tight text-slate-900">
              Med<span className="text-emerald-600">Share</span>
            </span>
            <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
              Verified Medicine Network
            </span>
          </div>
        </button>

        {/* Desktop Links */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => {
            const isActive = item.id !== 'about' && activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {item.id === 'verification' && (
                  <SparklesIcon className="h-3.5 w-3.5 text-emerald-600" />
                )}
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Desktop Actions: Dashboard + Login/Account */}
        <div className="hidden items-center gap-2.5 lg:flex">
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-medium transition-all ${
              activePage === 'dashboard'
                ? 'border-clinical-600 bg-clinical-50 text-clinical-800'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            <UserIcon className="h-4 w-4 text-clinical-600" />
            {user ? `${firstName}'s Dashboard` : 'Dashboard'}
          </button>

          <button
            type="button"
            disabled={authLoading}
            onClick={() => setIsLoginModalOpen(true)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-all hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:cursor-wait disabled:opacity-75"
          >
            {user && <span className="h-2 w-2 rounded-full bg-emerald-200" aria-hidden="true" />}
            {authLoading ? 'Loading...' : user ? 'Account' : 'Login'}
          </button>
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-label="Toggle navigation menu"
          className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
        >
          {mobileMenuOpen ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-lg lg:hidden">
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => {
              const isActive = item.id !== 'about' && activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.id === 'verification' && (
                    <span className="rounded-full bg-clinical-50 px-2 py-0.5 text-[11px] font-medium text-clinical-700">
                      Simulated
                    </span>
                  )}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => handleNavClick('dashboard')}
              className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                activePage === 'dashboard'
                  ? 'bg-clinical-50 text-clinical-800'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>User Dashboard</span>
            </button>

            <div className="mt-3 border-t border-slate-100 pt-3">
              <button
                type="button"
                disabled={authLoading}
                onClick={() => {
                  setMobileMenuOpen(false);
                  setIsLoginModalOpen(true);
                }}
                className="w-full cursor-pointer rounded-lg bg-emerald-600 px-4 py-2.5 text-center text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-75"
              >
                {authLoading
                  ? 'Checking session...'
                  : user
                    ? `Account: ${userDisplayName}`
                    : 'Login / Sign Up'}
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
