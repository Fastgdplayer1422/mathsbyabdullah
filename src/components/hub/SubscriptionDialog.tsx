import React, { useEffect, useRef } from 'react';
import { ArrowRight, Check, GraduationCap, Sparkles, X } from 'lucide-react';

interface SubscriptionDialogProps {
  onClose: () => void;
  onUpgrade: () => void;
}

const FREE_FEATURES = [
  'All 9 biomes and 29 practice levels',
  '2 video unlocks and 2 worksheet unlocks every week',
  'Stars, XP and your practice summary',
];

const PAID_FEATURES = [
  'Everything in the Free plan',
  'Classroom workspace: dashboard, timetable and assignments',
  'Photo-to-PDF worksheet scanner',
  'Live small-group classes with Abdullah',
];

export const SubscriptionDialog: React.FC<SubscriptionDialogProps> = ({ onClose, onUpgrade }) => {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="subscription-dialog-title"
        tabIndex={-1}
        className="my-auto w-full max-w-2xl focus:outline-none"
      >
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
          <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-5 dark:border-slate-800 sm:px-7">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                Subscriptions
              </p>
              <h2
                id="subscription-dialog-title"
                className="mt-1 font-display text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 text-balance"
              >
                Unlock the Classroom Workspace
              </h2>
              <p className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400 text-pretty">
                Practice stays free for everyone. Paid plans add your classes, timetable and marked work.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close subscriptions"
              className="rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </header>

          <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-7">
            <div className="rounded-2xl border border-slate-200 p-5 dark:border-slate-800">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Free</span>
              </span>
              <p className="mt-2 font-display text-2xl font-extrabold text-slate-900 dark:text-slate-100">$0</p>
              <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {FREE_FEATURES.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative rounded-2xl border border-indigo-300 bg-indigo-50/60 p-5 dark:border-indigo-500/40 dark:bg-indigo-500/10">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Paid plan</span>
              </span>
              <p className="mt-2 font-display text-2xl font-extrabold text-slate-900 dark:text-slate-100">
                Full access
              </p>
              <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                {PAID_FEATURES.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-300" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <footer className="flex flex-col gap-2 border-t border-slate-200 px-5 py-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Requesting an upgrade sends a note to Abdullah. Your account switches to paid once payment is arranged.
            </p>
            <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center rounded-full border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-400 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                Keep practising free
              </button>
              <button
                type="button"
                onClick={onUpgrade}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
              >
                <span>Upgrade Plan</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </footer>
        </section>
      </div>
    </div>
  );
};
