import React, { useMemo } from 'react';
import {
  ArrowRight,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Clock,
  Lock,
  Radio,
  Send,
  Users,
  Video,
} from 'lucide-react';
import { PortalState, Student } from '../../types/portal';
import { formatReadableDate, formatWeeklySlots, normalizeExternalUrl } from '../../utils/formatters';
import { getLiveAccess } from '../../lib/studentProfile';

interface LiveClassesHubProps {
  state: PortalState;
  activeStudent: Student | null;
  onRequestTrial: (courseTitle?: string) => void;
  onRequestPaidAccess: () => void;
  onJoinLive: () => void;
}

const STEPS = [
  {
    icon: Send,
    title: 'Request a free trial',
    copy: 'Tell Abdullah your level and target paper. No payment details needed.',
  },
  {
    icon: Users,
    title: 'Meet your batch',
    copy: 'We match you to a small weekly group that fits your timetable.',
  },
  {
    icon: Video,
    title: 'Join weekly live classes',
    copy: 'One permanent classroom link, structured timetables and marked PDF work.',
  },
];

export const LiveClassesHub: React.FC<LiveClassesHubProps> = ({
  state,
  activeStudent,
  onRequestTrial,
  onRequestPaidAccess,
  onJoinLive,
}) => {
  const enrolledCourseIds = activeStudent?.enrolledCourseIds ?? [];

  const liveHero = state.liveHero;
  const heroMeetingUrl = normalizeExternalUrl(liveHero?.meetingUrl || state.meetingUrl || '');
  const isLiveNow = liveHero?.status === 'live';
  const liveAccess = activeStudent ? getLiveAccess(activeStudent) : null;
  const canRequestTrial = !activeStudent || Boolean(liveAccess?.needsTrialRequest);
  const accessBadgeClass = liveAccess?.state === 'trial-used'
    ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300'
    : liveAccess?.state === 'trial-pending' || liveAccess?.state === 'trial-available'
      ? 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-300'
      : 'border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-900/60 dark:bg-teal-950/40 dark:text-teal-300';

  const courseLookup = useMemo(() => {
    const map: Record<string, string> = {};
    for (const course of state.courses) {
      map[course.id] = course.title;
    }
    return map;
  }, [state.courses]);

  const heroCourseTitle = liveHero?.courseId ? courseLookup[liveHero.courseId] : undefined;

  const upcomingSessions = useMemo(() => {
    if (!activeStudent) return [];
    return state.sessions
      .filter((session) => session.status !== 'Completed' && enrolledCourseIds.includes(session.courseId))
      .sort((a, b) => `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`))
      .slice(0, 4);
  }, [state.sessions, activeStudent, enrolledCourseIds]);

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-10 px-4 py-8 sm:px-6 lg:py-10">
      {/* Intro */}
      <section className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl space-y-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
            Live Classes
          </p>
          <h1 className="font-display text-3xl font-extrabold leading-[1.1] tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl text-balance">
            Live IGCSE 0580 classes, every week.
          </h1>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 sm:text-base text-pretty">
            Small-group live sessions with fixed weekly timetables and a permanent classroom link.
            Request a free trial to see how a batch fits your level and schedule.
          </p>
        </div>

        {canRequestTrial && (
          <div className="flex shrink-0 flex-col items-start gap-2 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => onRequestTrial()}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-slate-900 dark:bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:hover:bg-indigo-500"
            >
              <span>Request a free trial</span>
              <ArrowRight className="h-4 w-4 text-teal-300" aria-hidden="true" />
            </button>
            {!activeStudent && (
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Free to request · no payment details
              </span>
            )}
          </div>
        )}
      </section>

      {/* Live classroom status */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm sm:p-7">
        {liveHero ? (
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-3">
              <span
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${
                  isLiveNow
                    ? 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300'
                    : 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${isLiveNow ? 'bg-red-500 animate-pulse' : 'bg-indigo-500'}`}
                />
                {liveHero.badgeLabel || (isLiveNow ? 'Live now' : 'Upcoming class')}
              </span>

              <div>
                <h2 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
                  {liveHero.classTitle}
                </h2>
                <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {liveHero.batchName}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" aria-hidden="true" />
                  {liveHero.dateLabel}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
                  {liveHero.timeLabel}
                  {liveHero.timezone ? ` · ${liveHero.timezone}` : ''}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
              {activeStudent && liveAccess ? (
                <>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${accessBadgeClass}`}
                  >
                    {liveAccess.badge}
                  </span>
                  <div
                    className="group relative flex flex-col items-start gap-2 sm:items-end"
                    tabIndex={liveAccess.canJoin || liveAccess.needsTrialRequest ? undefined : 0}
                  >
                    {liveAccess.canJoin ? (
                      heroMeetingUrl ? (
                        <button
                          type="button"
                          onClick={onJoinLive}
                          aria-describedby="live-access-detail"
                          className="inline-flex items-center justify-center gap-2 rounded-full bg-slate-900 dark:bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                        >
                          <Radio className="h-4 w-4" aria-hidden="true" />
                          <span>
                            {liveAccess.state === 'trial-approved'
                              ? liveAccess.joinLabel
                              : isLiveNow
                                ? 'Join live class'
                                : 'Open classroom link'}
                          </span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          The classroom link will appear here when Abdullah publishes it.
                        </span>
                      )
                    ) : liveAccess.needsTrialRequest ? (
                      <>
                        <button
                          type="button"
                          aria-describedby="live-access-detail"
                          onClick={() => onRequestTrial(heroCourseTitle)}
                          className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-5 py-2.5 text-sm font-semibold text-slate-500 dark:text-slate-400"
                        >
                          <Lock className="h-4 w-4" aria-hidden="true" />
                          <span>Join live class</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestTrial(heroCourseTitle)}
                          aria-describedby="live-access-detail"
                          className="inline-flex items-center justify-center gap-2 rounded-full bg-slate-900 dark:bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                        >
                          <span>{liveAccess.joinLabel}</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled
                          aria-disabled="true"
                          aria-describedby="live-access-detail"
                          className="inline-flex cursor-not-allowed items-center justify-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-5 py-2.5 text-sm font-semibold text-slate-500 dark:text-slate-400"
                        >
                          <Lock className="h-4 w-4" aria-hidden="true" />
                          <span>{liveAccess.joinLabel}</span>
                        </button>
                        {liveAccess.state === 'trial-used' && (
                          <button
                            type="button"
                            onClick={onRequestPaidAccess}
                            className="text-xs font-semibold text-indigo-600 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-indigo-400"
                          >
                            Request paid access
                          </button>
                        )}
                      </>
                    )}
                    <div
                      id="live-access-detail"
                      role="tooltip"
                      className="pointer-events-none absolute right-0 top-full z-20 mt-2 w-64 translate-y-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-left text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 opacity-0 shadow-lg transition duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100"
                    >
                      {liveAccess.detail}
                    </div>
                  </div>
                </>
              ) : (
                <div className="group relative" tabIndex={0}>
                  <button
                    type="button"
                    aria-describedby="live-access-detail"
                    onClick={onJoinLive}
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-5 py-2.5 text-sm font-semibold text-slate-500 dark:text-slate-400"
                  >
                    <Lock className="h-4 w-4" aria-hidden="true" />
                    <span>Join live class</span>
                  </button>
                  <div
                    id="live-access-detail"
                    role="tooltip"
                    className="pointer-events-none absolute right-0 top-full z-20 mt-2 w-64 translate-y-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-left text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 opacity-0 shadow-lg transition duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100"
                  >
                    Sign in to your student account to check whether your plan includes live classes. Guests cannot open the meeting link.
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                <CalendarDays className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  No live class is published right now
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  New sessions appear here as batches are scheduled. Request a free trial to be placed in the next available group.
                </p>
              </div>
            </div>
            {canRequestTrial && (
              <button
                type="button"
                onClick={() => onRequestTrial()}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-5 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors hover:border-slate-400 dark:hover:border-slate-600"
              >
                <span>Request a free trial</span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Member view: their upcoming sessions */}
      {activeStudent && (
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Your upcoming classes
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Scheduled sessions for the batches you are enrolled in.
              </p>
            </div>
          </div>

          {upcomingSessions.length > 0 ? (
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {upcomingSessions.map((session) => (
                <li
                  key={session.id}
                  className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      {formatReadableDate(session.date)} · {session.startTime}–{session.endTime}
                    </p>
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {session.topic}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {courseLookup[session.courseId] || 'Your batch'}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      session.status === 'Live'
                        ? 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {session.status}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              No upcoming sessions are scheduled for your batches yet. Request a free trial or check back after your timetable is published.
            </div>
          )}
        </section>
      )}

      {/* Active batches */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Active batches &amp; timetables
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Small-group IGCSE 0580 batches currently taking students.
          </p>
        </div>

        {state.courses.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              New IGCSE 0580 batches are being timetabled
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Send a free trial request and Abdullah will let you know as soon as a group matches your level and schedule.
            </p>
            {canRequestTrial && (
              <button
                type="button"
                onClick={() => onRequestTrial()}
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-slate-900 dark:bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:hover:bg-indigo-500"
              >
                <span>Request a free trial</span>
                <ArrowRight className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {state.courses.map((course) => {
              const scheduleText = course.weeklySlots?.length
                ? formatWeeklySlots(course.weeklySlots)
                : course.scheduleCadence || 'Weekly schedule';
              const classesPerWeek = course.classesPerWeek || course.weeklySlots?.length || 1;

              return (
                <article
                  key={course.id}
                  className="flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      {course.code || 'IGCSE'}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {classesPerWeek} {classesPerWeek === 1 ? 'class' : 'classes'} / week
                    </span>
                  </div>

                  <div className="mt-3">
                    <h3 className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">
                      {course.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{course.batchName}</p>
                  </div>

                  <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400 line-clamp-3">
                    {course.description || 'Complete IGCSE 0580 syllabus coverage, weekly problem sets and past-paper technique.'}
                  </p>

                  <div className="mt-3 flex items-start gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                    <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" aria-hidden="true" />
                    <span>{scheduleText}</span>
                  </div>

                  {canRequestTrial ? (
                    <button
                      type="button"
                      onClick={() => onRequestTrial(course.title)}
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors hover:border-slate-400 dark:hover:border-slate-600"
                    >
                      <span>Request a free trial</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : liveAccess?.state === 'trial-used' ? (
                    <button
                      type="button"
                      onClick={onRequestPaidAccess}
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50 dark:bg-indigo-950/40 px-4 py-2.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 transition-colors hover:border-indigo-300 dark:hover:border-indigo-800"
                    >
                      <span>Request paid access</span>
                    </button>
                  ) : liveAccess?.state === 'trial-pending' ? (
                    <span className="mt-4 inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-4 py-2.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Trial pending approval</span>
                    </span>
                  ) : (
                    <span className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full border border-teal-200 dark:border-teal-900/60 bg-teal-50 dark:bg-teal-950/40 px-4 py-2.5 text-xs font-semibold text-teal-700 dark:text-teal-300">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Included in your access</span>
                    </span>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* How it works */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
        <div className="mb-5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <CheckCircle2 className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
          <span>How a free trial works</span>
        </div>
        <ol className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <li key={step.title} className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Step {index + 1}
                  </p>
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">{step.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{step.copy}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
};
