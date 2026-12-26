import React from 'react';
import { Lock } from 'lucide-react';

interface HubFooterProps {
  onTutorSignIn: () => void;
  signedInName?: string | null;
}

export const HubFooter: React.FC<HubFooterProps> = ({ onTutorSignIn, signedInName }) => {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-colors">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-3 px-4 py-5 text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-0.5">
          <p className="font-medium text-slate-600 dark:text-slate-300">
            MathsByAbdullah · Free IGCSE 0580 Study Hub
          </p>
          <p className="text-[11px] text-slate-400 dark:text-slate-500">
            Open practice for everyone. Live classes and saved progress for members.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {signedInName && (
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              Signed in as {signedInName}
            </span>
          )}
          <button
            type="button"
            onClick={onTutorSignIn}
            className="inline-flex items-center gap-1 rounded text-[11px] font-medium text-slate-400 dark:text-slate-500 transition-colors hover:text-slate-600 dark:hover:text-slate-300 hover:underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <Lock className="h-3 w-3" aria-hidden="true" />
            <span>Tutor Sign In</span>
          </button>
        </div>
      </div>
    </footer>
  );
};
