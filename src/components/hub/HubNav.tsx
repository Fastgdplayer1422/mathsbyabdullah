import React, { useState } from 'react';
import { Loader2, Lock, LogIn, LogOut, Moon, Sun } from 'lucide-react';
import { HubTab, Student } from '../../types/portal';
import { BrandMonogram } from '../BrandMonogram';
import { useTheme } from '../../hooks/useTheme';

interface HubNavProps {
  activeTab: HubTab;
  onSelectTab: (tab: HubTab) => void;
  isSignedIn: boolean;
  activeStudent?: Student | null;
  onSignIn: () => void;
  onSignOut: () => Promise<void> | void;
}

const HUB_TABS: { id: HubTab; label: string }[] = [
  { id: 'practice', label: 'Practice' },
  { id: 'live', label: 'Live Classes' },
  { id: 'progress', label: 'My Progress' },
];

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
};

export const HubNav: React.FC<HubNavProps> = ({
  activeTab,
  onSelectTab,
  isSignedIn,
  activeStudent,
  onSignIn,
  onSignOut,
}) => {
  const { theme, toggleTheme } = useTheme();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState(false);

  const handleSignOutClick = async () => {
    setIsSigningOut(true);
    setSignOutError(false);
    try {
      await onSignOut();
    } catch {
      setSignOutError(true);
    } finally {
      setIsSigningOut(false);
    }
  };

  const tabButton = (tab: { id: HubTab; label: string }, variant: 'desktop' | 'mobile') => {
    const active = activeTab === tab.id;
    const locked = !isSignedIn && tab.id === 'progress';
    const handleClick = () => onSelectTab(tab.id);

    if (variant === 'mobile') {
      return (
        <button
          key={tab.id}
          type="button"
          onClick={handleClick}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
            active
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <span>{tab.label}</span>
          {locked && <Lock className="h-3 w-3 opacity-70" aria-hidden="true" />}
          {locked && <span className="sr-only"> (sign in required)</span>}
        </button>
      );
    }

    return (
      <button
        key={tab.id}
        type="button"
        onClick={handleClick}
        title={locked ? 'Sign in to view your progress' : undefined}
        className={`relative inline-flex items-center gap-1.5 py-1.5 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded ${
          active
            ? 'text-slate-900 dark:text-slate-100 font-semibold'
            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
        }`}
      >
        <span>{tab.label}</span>
        {locked && <Lock className="h-3 w-3 opacity-60" aria-hidden="true" />}
        {locked && <span className="sr-only"> (sign in required)</span>}
        {active && (
          <span
            aria-hidden="true"
            className="absolute inset-x-0 -bottom-[13px] h-[2px] bg-indigo-600 dark:bg-indigo-400"
          />
        )}
      </button>
    );
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md transition-colors">
      <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:gap-6">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onSelectTab('practice')}
          className="flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          aria-label="MathsByAbdullah — go to Practice"
        >
          <BrandMonogram size="sm" />
          <span className="flex flex-col items-start leading-none">
            <span className="font-display text-[17px] font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
              MathsByAbdullah
            </span>
            <span className="mt-0.5 hidden text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 sm:inline">
              IGCSE 0580 Study Hub
            </span>
          </span>
        </button>

        {/* Desktop Tabs */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7">
          {HUB_TABS.map((tab) => tabButton(tab, 'desktop'))}
        </nav>

        {/* Right Controls */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors shadow-2xs"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-indigo-300" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-slate-600" aria-hidden="true" />
            )}
          </button>

          {isSignedIn ? (
            <>
              <div
                className="flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 py-1 pl-1.5 pr-1.5 sm:pr-3 shrink-0"
                title={activeStudent ? `${activeStudent.name} (${activeStudent.gradeLevel})` : 'Student'}
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 dark:bg-indigo-500 text-[11px] font-bold text-white">
                  {activeStudent ? getInitials(activeStudent.name) : 'ST'}
                </span>
                <span className="hidden sm:inline max-w-[110px] truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                  {activeStudent ? activeStudent.name : 'Student'}
                </span>
              </div>

              {signOutError && (
                <span role="alert" className="max-w-24 text-[10px] font-medium text-red-600 dark:text-red-400">
                  Sign-out failed
                </span>
              )}

              <button
                type="button"
                onClick={handleSignOutClick}
                disabled={isSigningOut}
                aria-busy={isSigningOut}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 disabled:cursor-wait disabled:opacity-50"
              >
                {isSigningOut ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" aria-hidden="true" />
                ) : (
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">{isSigningOut ? 'Signing out…' : 'Sign Out'}</span>
                <span className="sr-only sm:hidden">{isSigningOut ? 'Signing out' : 'Sign out'}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 dark:bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Tabs */}
      <nav
        aria-label="Mobile navigation"
        className="flex lg:hidden items-center gap-2 overflow-x-auto border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2"
      >
        {HUB_TABS.map((tab) => tabButton(tab, 'mobile'))}
      </nav>
    </header>
  );
};
