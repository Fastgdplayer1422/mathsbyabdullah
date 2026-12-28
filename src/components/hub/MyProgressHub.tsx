import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  Loader2,
  LockKeyhole,
  ShieldCheck,
  Star,
  Target,
} from 'lucide-react';
import { Student, StudentTab } from '../../types/portal';
import { SubscriptionDialog } from './SubscriptionDialog';
import { VerifiedBadge } from '../VerifiedBadge';
import { PRACTICE_TOPICS, STRANDS, TOTAL_QUESTIONS } from '../../data/practiceSyllabus';
import {
  PracticeSummary,
  formatPracticeTimestamp,
  topicTitle,
} from '../../utils/practiceProgress';

interface MyProgressHubProps {
  activeStudent: Student;
  summary: PracticeSummary;
  isPaid: boolean;
  studentTab: StudentTab;
  onStudentTabChange: (tab: StudentTab) => void;
  onGoToPractice: () => void;
  onUpgradePlan: () => void;
  onRequestVerification: () => Promise<void>;
  children: React.ReactNode;
}

const WORKSPACE_TABS: { id: StudentTab; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'assignments', label: 'Assignments' },
  { id: 'photo-to-pdf', label: 'Photo to PDF' },
];

export const MyProgressHub: React.FC<MyProgressHubProps> = ({
  activeStudent,
  summary,
  isPaid,
  studentTab,
  onStudentTabChange,
  onGoToPractice,
  onUpgradePlan,
  onRequestVerification,
  children,
}) => {
  const [showPlans, setShowPlans] = useState(false);
  const [requestingVerification, setRequestingVerification] = useState(false);
  const firstName = activeStudent.name.split(' ')[0] || 'student';
  const topicsPracticed = Object.keys(summary.byTopic).length;

  const handleRequestVerification = async () => {
    if (requestingVerification) return;
    setRequestingVerification(true);
    try {
      await onRequestVerification();
    } finally {
      setRequestingVerification(false);
    }
  };

  const workspaceTabs = (
    <div
      role="tablist"
      aria-label="Classroom workspace sections"
      className="flex gap-2 overflow-x-auto pb-1"
    >
      {WORKSPACE_TABS.map((tab) => {
        const active = studentTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onStudentTabChange(tab.id)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              active
                ? 'bg-slate-900 text-white dark:bg-indigo-600 dark:text-white'
                : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-600'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );

  const stats = [
    { label: 'Points', value: activeStudent.points, icon: Star, accent: 'text-indigo-600 dark:text-indigo-400' },
    { label: 'Questions answered', value: summary.questionsAttempted, icon: BookOpen, accent: 'text-teal-600 dark:text-teal-400' },
    { label: 'Accuracy', value: `${summary.accuracy}%`, icon: Target, accent: 'text-indigo-600 dark:text-indigo-400' },
    { label: 'Topics practised', value: `${topicsPracticed}/${PRACTICE_TOPICS.length}`, icon: CheckCircle2, accent: 'text-teal-600 dark:text-teal-400' },
  ];

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-10 px-4 py-8 sm:px-6 lg:py-10">
      <header className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
          My Progress
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="font-display text-3xl font-extrabold leading-[1.1] tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl text-balance">
            Welcome back, {firstName}.
          </h1>
          {activeStudent.verificationStatus === 'verified' && (
            <VerifiedBadge status="verified" className="mt-1" />
          )}
        </div>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {activeStudent.username && (
            <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
              @{activeStudent.username}
            </span>
          )}
          <span className="text-pretty">
            Your practice points, topic mastery and classroom work in one place
            {activeStudent.gradeLevel ? ` · ${activeStudent.gradeLevel}` : ''}.
          </span>
        </p>
        <p className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
          {TOTAL_QUESTIONS} questions across {PRACTICE_TOPICS.length} IGCSE 0580 topics · points save automatically when you finish a set.
        </p>
      </header>

      {activeStudent.verificationStatus === 'unverified' && (
        <section
          aria-labelledby="verification-heading"
          className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between sm:p-6"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="verification-heading" className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Get your account verified
              </h2>
              <p className="mt-0.5 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-400 text-pretty">
                Request verification and Abdullah will review your account. Once approved, a Verified checkmark
                appears next to your name everywhere in the study hub.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => { void handleRequestVerification(); }}
            disabled={requestingVerification}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-wait disabled:opacity-60 dark:bg-indigo-600 dark:hover:bg-indigo-500"
          >
            {requestingVerification ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{requestingVerification ? 'Sending request...' : 'Request Verification'}</span>
          </button>
        </section>
      )}

      {activeStudent.verificationStatus === 'pending' && (
        <section
          aria-labelledby="verification-pending-heading"
          className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200 sm:p-5"
        >
          <Clock3 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <h2 id="verification-pending-heading" className="font-display text-base font-bold">
              Verification Pending
            </h2>
            <p className="mt-0.5 text-sm leading-relaxed text-amber-800 dark:text-amber-300 text-pretty">
              Abdullah is reviewing your account. The Verified checkmark appears next to your name as soon as it is approved.
            </p>
          </div>
        </section>
      )}

      {/* Practice summary */}
      <section aria-labelledby="practice-summary-heading" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="practice-summary-heading" className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Practice summary
          </h2>
          <button
            type="button"
            onClick={onGoToPractice}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            <span>Practise more topics</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {stat.label}
                  </p>
                  <Icon className={`h-4 w-4 shrink-0 ${stat.accent}`} aria-hidden="true" />
                </div>
                <p className="mt-2 font-display text-2xl font-extrabold tabular-nums text-slate-900 dark:text-slate-100 sm:text-3xl">
                  {stat.value}
                </p>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Mastery by strand */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Mastery by strand
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Accuracy across every question you have answered in each strand.
            </p>

            <ul className="mt-5 space-y-4">
              {STRANDS.map((strand) => {
                const strandProgress = summary.byStrand[strand.id];
                const attempts = strandProgress?.questionsAttempted ?? 0;
                const accuracy = strandProgress?.accuracy ?? 0;
                const correct = strandProgress?.questionsCorrect ?? 0;

                return (
                  <li key={strand.id}>
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="flex min-w-0 items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded bg-slate-100 dark:bg-slate-800 px-1 font-mono text-[10px] font-bold text-slate-500 dark:text-slate-400">
                          {strand.code}
                        </span>
                        <span className="truncate">{strand.name}</span>
                      </span>
                      <span className="shrink-0 text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                        {attempts > 0 ? `${correct}/${attempts} · ${accuracy}%` : 'Not practised yet'}
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label={`${strand.name} mastery`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={accuracy}
                      className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          accuracy >= 80 ? 'bg-teal-500' : 'bg-indigo-600 dark:bg-indigo-500'
                        }`}
                        style={{ width: `${accuracy}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Recent practice */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Recent practice
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Your latest completed sets. Each correct answer earns 10 points.
            </p>

            {summary.recent.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center">
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  No practice sessions saved yet
                </p>
                <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Pick any IGCSE 0580 topic, answer the set and your score will appear here.
                </p>
                <button
                  type="button"
                  onClick={onGoToPractice}
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-slate-900 dark:bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:hover:bg-indigo-500"
                >
                  <span>Start practising</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                {summary.recent.map((entry, index) => (
                  <li
                    key={`${entry.topicId}-${entry.timestamp}-${index}`}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {entry.title || topicTitle(entry.topicId)}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {entry.correct}/{entry.total} correct · {formatPracticeTimestamp(entry.timestamp)}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-teal-50 dark:bg-teal-950/50 px-2.5 py-0.5 text-[11px] font-bold text-teal-700 dark:text-teal-300 tabular-nums">
                      +{entry.points} pts
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Existing classroom workspace */}
      <section aria-labelledby="workspace-heading" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="workspace-heading" className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Classroom workspace
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Your enrolled batches, timetable, assignments and the Photo-to-PDF scanner.
            </p>
          </div>
          {!isPaid && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
              <LockKeyhole className="h-3 w-3" aria-hidden="true" />
              <span>Paid plan</span>
            </span>
          )}
        </div>

        {isPaid ? (
          <>
            {workspaceTabs}
            <div>{children}</div>
          </>
        ) : (
          <div className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800">
            <div aria-hidden="true" inert className="pointer-events-none select-none opacity-70 blur-[7px]">
              <div className="p-4 sm:p-5">
                {workspaceTabs}
                <div className="mt-5">{children}</div>
              </div>
            </div>

            <div className="absolute inset-0 flex items-center justify-center bg-slate-100/40 p-4 backdrop-blur-[3px] dark:bg-[#05080F]/55">
              <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white/95 p-6 text-center shadow-2xl sm:p-8 dark:border-slate-700/80 dark:bg-slate-900/95">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                  <LockKeyhole className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
                  Classroom Workspace is locked
                </h3>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-600 dark:text-slate-400 text-pretty">
                  The dashboard, timetable, assignments and Photo-to-PDF scanner are part of our paid plans.
                  Your practice path and progress summary stay free.
                </p>
                <button
                  type="button"
                  onClick={() => setShowPlans(true)}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
                >
                  <span>View Subscriptions</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}

        {showPlans && (
          <SubscriptionDialog
            onClose={() => setShowPlans(false)}
            onUpgrade={() => {
              setShowPlans(false);
              onUpgradePlan();
            }}
          />
        )}
      </section>
    </div>
  );
};
