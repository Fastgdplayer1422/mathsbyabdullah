import React from 'react';
import { BadgeCheck, Clock3 } from 'lucide-react';
import { VerificationStatus } from '../types/portal';

interface VerifiedBadgeProps {
  status: VerificationStatus;
  /** Renders the icon alone for tight spaces such as the nav bar. */
  compact?: boolean;
  className?: string;
}

/** Verified checkmark / pending pill shared by the student area and teacher lists. */
export const VerifiedBadge: React.FC<VerifiedBadgeProps> = ({ status, compact = false, className = '' }) => {
  if (status === 'verified') {
    if (compact) {
      return (
        <span className={`inline-flex shrink-0 items-center text-teal-600 dark:text-teal-400 ${className}`} title="Verified student">
          <BadgeCheck className="h-4 w-4" aria-hidden="true" />
          <span className="sr-only">Verified student</span>
        </span>
      );
    }
    return (
      <span
        className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700 dark:border-teal-900/60 dark:bg-teal-950/50 dark:text-teal-300 ${className}`}
      >
        <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Verified</span>
      </span>
    );
  }

  if (status === 'pending') {
    if (compact) return null;
    return (
      <span
        className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300 ${className}`}
      >
        <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Verification Pending</span>
      </span>
    );
  }

  if (compact) return null;
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 ${className}`}
    >
      Unverified
    </span>
  );
};
