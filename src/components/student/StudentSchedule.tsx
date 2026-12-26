import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Calendar,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  List,
  Lock,
  Radio,
  Video,
  VideoOff,
} from 'lucide-react';
import { Course, PortalState, ScheduleSession, SessionStatus, Student } from '../../types/portal';
import { getLiveAccess } from '../../lib/studentProfile';
import {
  addDays,
  DAY_OPTIONS,
  determineSessionStatus,
  formatEndTime,
  formatReadableDate,
  formatShortDay,
  formatWeeklySlots,
  getStartOfWeekMonday,
  parseDurationMinutes,
  toIsoDateString,
} from '../../utils/formatters';

interface StudentScheduleProps {
  state: PortalState;
  activeStudent: Student | null;
  selectedCourseFilter: string;
  onCourseFilterChange: (courseId: string) => void;
  onLogActivity: (studentId: string, action: string, details?: string) => void;
  onSwitchToTeacher: () => void;
  onJoinLive: (detail?: string) => void;
  onRequestTrial: (courseTitle?: string) => void;
  onRequestPaidAccess: () => void;
}

const STATUS_BADGE: Record<
  SessionStatus,
  { icon: React.ReactNode; className: string; label: string }
> = {
  Live: {
    icon: <Radio className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" aria-hidden="true" />,
    className: 'bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800',
    label: 'Live',
  },
  Upcoming: {
    icon: <Clock className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />,
    className: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
    label: 'Upcoming',
  },
  Completed: {
    icon: <CheckCircle2 className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />,
    className: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700',
    label: 'Completed',
  },
};

export const StudentSchedule: React.FC<StudentScheduleProps> = ({
  state,
  activeStudent,
  selectedCourseFilter,
  onCourseFilterChange,
  onLogActivity,
  onSwitchToTeacher,
  onJoinLive,
  onRequestTrial,
  onRequestPaidAccess,
}) => {
  const [viewMode, setViewMode] = useState<'list' | 'week'>('list');
  const [statusFilter, setStatusFilter] = useState<'All' | SessionStatus>('All');
  const [weekAnchor, setWeekAnchor] = useState<Date>(() =>
    getStartOfWeekMonday(new Date())
  );

  const enrolledCourseIds = activeStudent?.enrolledCourseIds ?? [];

  const liveAccess = useMemo(
    () => getLiveAccess({ plan: activeStudent?.plan, trialStatus: activeStudent?.trialStatus }),
    [activeStudent?.plan, activeStudent?.trialStatus],
  );
  const canJoinLive = Boolean(activeStudent) && liveAccess.canJoin;

  const enrolledCourses = useMemo(() => {
    return state.courses.filter((c) => enrolledCourseIds.includes(c.id));
  }, [state.courses, enrolledCourseIds]);

  const courseLookup = useMemo(() => {
    const map: Record<string, Course> = {};
    for (const c of state.courses) {
      map[c.id] = c;
    }
    return map;
  }, [state.courses]);

  // Automatically synthesize recurring sessions from enrolled courses' weekly timetable slots
  const synthesizedSessions = useMemo(() => {
    const result: ScheduleSession[] = [];
    const refNow = new Date();

    // In list view, generate 4 weeks starting from weekAnchor so student has a rich schedule view.
    // In week view, generate for the currently viewed 7-day weekAnchor.
    const weeksToGenerate = viewMode === 'list' ? 4 : 1;

    for (let w = 0; w < weeksToGenerate; w++) {
      const mondayForWeek = addDays(weekAnchor, w * 7);

      for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
        const dayDate = addDays(mondayForWeek, dayOffset);
        const isoDate = toIsoDateString(dayDate);
        const dayName = DAY_OPTIONS[dayOffset];

        for (const course of enrolledCourses) {
          const slots = course.weeklySlots || [];
          for (const slot of slots) {
            if (slot.day === dayName && slot.startTime) {
              const durationMin =
                slot.durationMinutes || parseDurationMinutes(slot.duration || '1 hour');
              const endT = formatEndTime(slot.startTime, durationMin);
              const status = determineSessionStatus(isoDate, slot.startTime, durationMin, refNow);

              result.push({
                id: `auto-${course.id}-${isoDate}-${slot.startTime.replace(/[^a-zA-Z0-9]/g, '')}`,
                courseId: course.id,
                topic: `${course.title} · Live Lecture`,
                date: isoDate,
                startTime: slot.startTime,
                endTime: endT,
                status,
                meetingUrl: state.meetingUrl || '',
              });
            }
          }
        }
      }
    }

    return result;
  }, [enrolledCourses, weekAnchor, viewMode, state.meetingUrl]);

  // Merge manual sessions and synthesized recurring weekly slots (manual entries take priority)
  const studentSessions = useMemo(() => {
    const manual = state.sessions.filter((s) => enrolledCourseIds.includes(s.courseId));
    const manualKeys = new Set(
      manual.map((s) => `${s.courseId}-${s.date}-${s.startTime.trim().toLowerCase()}`)
    );

    const nonDuplicateSynthesized = synthesizedSessions.filter(
      (s) => !manualKeys.has(`${s.courseId}-${s.date}-${s.startTime.trim().toLowerCase()}`)
    );

    return [...manual, ...nonDuplicateSynthesized];
  }, [state.sessions, enrolledCourseIds, synthesizedSessions]);

  const filteredSessions = useMemo(() => {
    return [...studentSessions]
      .filter((s) =>
        selectedCourseFilter === 'all' ? true : s.courseId === selectedCourseFilter
      )
      .filter((s) => (statusFilter === 'All' ? true : s.status === statusFilter))
      .sort((a, b) => `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`));
  }, [studentSessions, selectedCourseFilter, statusFilter]);

  const todayIso = toIsoDateString(new Date());

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(weekAnchor, i);
      const iso = toIsoDateString(d);
      return {
        iso,
        weekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
        dayNum: d.getDate(),
        month: d.toLocaleDateString('en-US', { month: 'short' }),
        isToday: iso === todayIso,
      };
    });
  }, [weekAnchor, todayIso]);

  const sessionsByDate = useMemo(() => {
    const map: Record<string, ScheduleSession[]> = {};
    for (const s of filteredSessions) {
      if (!map[s.date]) map[s.date] = [];
      map[s.date].push(s);
    }
    return map;
  }, [filteredSessions]);

  const weekRangeLabel = `${weekDays[0].month} ${weekDays[0].dayNum} – ${weekDays[6].month} ${weekDays[6].dayNum}, ${weekAnchor.getFullYear()}`;

  const renderLockedScheduleAction = () => {
    if (liveAccess.needsTrialRequest) {
      return (
        <button
          type="button"
          onClick={() => onRequestTrial()}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#18181B] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#27272A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{liveAccess.joinLabel}</span>
        </button>
      );
    }
    return (
      <div className="flex flex-col items-start gap-1.5 sm:items-end">
        <button
          type="button"
          disabled
          className="inline-flex shrink-0 cursor-not-allowed items-center gap-1.5 whitespace-nowrap rounded-full border border-[#E7E5E4] bg-[#F8F7F4] px-4 py-2 text-xs font-semibold text-[#71717A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
        >
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{liveAccess.joinLabel}</span>
        </button>
        {liveAccess.state === 'trial-used' && (
          <button
            type="button"
            onClick={onRequestPaidAccess}
            className="text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            Request paid access
          </button>
        )}
      </div>
    );
  };

  if (!activeStudent) {
    return (
      <div className="rounded-2xl border border-[#E7E5E4] dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-900 px-6 py-14 text-center">
        <Calendar className="mx-auto h-8 w-8 text-[#A1A1AA]" />
        <p className="mt-3 text-sm font-semibold text-[#18181B] dark:text-slate-100">No student profile selected</p>
        <p className="mt-1 text-xs text-[#71717A] dark:text-slate-400">
          Create a student profile in Teacher Admin to view class schedules.
        </p>
        <button
          type="button"
          onClick={onSwitchToTeacher}
          className="mt-4 rounded-lg bg-[#18181B] px-4 py-2 text-xs font-semibold text-white"
        >
          Go to Teacher Admin
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#18181B] dark:text-slate-100">
            Class Schedule
          </h1>
          <p className="text-sm text-[#52525B] dark:text-slate-300">
            Weekly recurring lectures, timings, and direct classroom links for your enrolled courses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Course Filter */}
          <label className="sr-only" htmlFor="schedule-course-filter">
            Filter by course
          </label>
          <select
            id="schedule-course-filter"
            value={selectedCourseFilter}
            onChange={(e) => onCourseFilterChange(e.target.value)}
            disabled={enrolledCourses.length === 0}
            className="rounded-lg border border-[#E7E5E4] dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-[#18181B] dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
          >
            <option value="all">
              {enrolledCourses.length === 0 ? 'No Enrolled Courses' : 'All My Courses'}
            </option>
            {enrolledCourses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} · {c.batchName}
              </option>
            ))}
          </select>

          {/* List vs Week View Toggle */}
          <div
            role="group"
            aria-label="Schedule layout view"
            className="flex items-center rounded-lg border border-[#E7E5E4] dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-900 p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'list'
                  ? 'bg-[#18181B] text-white'
                  : 'text-[#52525B] dark:text-slate-300 hover:text-[#18181B] dark:text-slate-100'
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'week'
                  ? 'bg-[#18181B] text-white'
                  : 'text-[#52525B] dark:text-slate-300 hover:text-[#18181B] dark:text-slate-100'
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Week</span>
            </button>
          </div>
        </div>
      </div>

      {/* Recurring Weekly Timetable Overview Card */}
      {enrolledCourses.length > 0 && (
        <div className="rounded-2xl border border-[#E7E5E4] dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-900 p-5 shadow-xs">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#F4F4F5] pb-4">
            <div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#4338CA]" />
                <h2 className="font-display text-sm font-bold text-[#18181B] dark:text-slate-100">
                  Weekly Recurring Timetable
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-[#71717A] dark:text-slate-400">
                Structured class slots populated directly from your enrolled batch timetables.
              </p>
            </div>

            {canJoinLive && state.meetingUrl ? (
              <button
                type="button"
                onClick={() => onJoinLive('Permanent classroom room · schedule overview')}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#18181B] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#27272A] whitespace-nowrap shrink-0 self-start sm:self-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <Video className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
                <span>Join Permanent Room</span>
                <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
              </button>
            ) : !canJoinLive && liveAccess.needsTrialRequest ? (
              <button
                type="button"
                onClick={() => onRequestTrial()}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#18181B] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#27272A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 self-start sm:self-auto"
              >
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{liveAccess.joinLabel}</span>
              </button>
            ) : !canJoinLive ? (
              <div className="flex flex-col items-start gap-1 sm:items-end">
                <span className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-full border border-[#E7E5E4] bg-[#F8F7F4] px-3.5 py-1.5 text-xs font-semibold text-[#71717A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{liveAccess.joinLabel}</span>
                </span>
                {liveAccess.state === 'trial-used' && (
                  <button
                    type="button"
                    onClick={onRequestPaidAccess}
                    className="text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    Request paid access
                  </button>
                )}
              </div>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                Permanent Room Pending
              </span>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {enrolledCourses.map((c) => {
              const formattedSchedule =
                c.weeklySlots && c.weeklySlots.length > 0
                  ? formatWeeklySlots(c.weeklySlots)
                  : c.scheduleCadence || 'Schedule to be announced';

              return (
                <div
                  key={c.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                      {c.code}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      {c.classesPerWeek || c.weeklySlots?.length || 1}{' '}
                      {c.classesPerWeek === 1 ? 'class' : 'classes'} / wk
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 line-clamp-1">{c.title}</h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{c.batchName}</p>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                    <Clock className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                    <span className="truncate">{formattedSchedule}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Status Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E5E4] dark:border-slate-700 pb-4">
        <div role="group" aria-label="Filter by session status" className="flex flex-wrap gap-1.5">
          {(['All', 'Live', 'Upcoming', 'Completed'] as const).map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#4338CA] text-white'
                    : 'bg-[#FFFFFF] dark:bg-slate-900 text-[#52525B] dark:text-slate-300 border border-[#E7E5E4] dark:border-slate-700 hover:text-[#18181B] dark:text-slate-100'
                }`}
              >
                {status}
              </button>
            );
          })}
        </div>

        <p className="text-xs font-medium text-[#71717A] dark:text-slate-400 tabular-nums">
          Showing {filteredSessions.length}{' '}
          {filteredSessions.length === 1 ? 'session' : 'sessions'}
        </p>
      </div>

      {/* Content */}
      {viewMode === 'list' ? (
        filteredSessions.length === 0 ? (
          <div className="rounded-2xl border border-[#E7E5E4] dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-900 px-6 py-14 text-center">
            <Calendar className="mx-auto h-8 w-8 text-[#A1A1AA]" />
            <p className="mt-3 text-sm font-semibold text-[#18181B] dark:text-slate-100">
              No classes match your current schedule view
            </p>
            <p className="mt-1 text-xs text-[#71717A] dark:text-slate-400">
              {enrolledCourses.length === 0
                ? 'You have not been enrolled in any courses yet. Ask your tutor to add you to a batch.'
                : 'Upcoming lecture dates and Google Meet / Zoom links will appear once course schedule slots are configured.'}
            </p>
            {selectedCourseFilter !== 'all' || statusFilter !== 'All' ? (
              <button
                type="button"
                onClick={() => {
                  onCourseFilterChange('all');
                  setStatusFilter('All');
                }}
                className="mt-4 rounded-lg border border-[#E7E5E4] dark:border-slate-700 bg-[#F8F7F4] dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-[#18181B] dark:text-slate-100 hover:bg-[#E7E5E4]/60"
              >
                Reset Filters
              </button>
            ) : null}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredSessions.map((session) => {
              const course = courseLookup[session.courseId];
              const badge = STATUS_BADGE[session.status];
              const short = formatShortDay(session.date);
              const effectiveMeetingUrl =
                session.meetingUrl || state.meetingUrl || '';
              const hasLink = Boolean(
                effectiveMeetingUrl && effectiveMeetingUrl.trim().length > 0
              );
              const isToday = session.date === todayIso;

              return (
                <article
                  key={session.id}
                  className="flex flex-col gap-4 rounded-2xl border border-[#E7E5E4] dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-900 p-4 transition-colors duration-150 hover:border-[#D4D4D8] sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    {/* Date Tile */}
                    <div
                      className={`flex w-14 shrink-0 flex-col items-center justify-center rounded-xl border py-2 text-center tabular-nums ${
                        isToday
                          ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      <span className="text-[10px] font-semibold uppercase tracking-wider opacity-75">
                        {short.weekday}
                      </span>
                      <span className="font-display text-lg font-bold leading-tight">
                        {short.day}
                      </span>
                      <span className="text-[10px] font-medium opacity-75">{short.month}</span>
                    </div>

                    {/* Session Details */}
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${badge.className}`}
                        >
                          {badge.icon}
                          <span>{badge.label}</span>
                        </span>
                        <span className="text-xs font-medium text-[#52525B] dark:text-slate-300">
                          {course ? `${course.title} · ${course.batchName}` : 'General Session'}
                        </span>
                      </div>

                      <h2 className="font-display text-base font-bold text-[#18181B] dark:text-slate-100 leading-snug">
                        {session.topic}
                      </h2>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#71717A] dark:text-slate-400 tabular-nums">
                        <span>{formatReadableDate(session.date, false)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-medium text-[#52525B] dark:text-slate-300">
                          {session.startTime} – {session.endTime}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Join Action */}
                  <div className="flex shrink-0 items-center pl-[72px] sm:pl-0">
                    {!canJoinLive ? (
                      renderLockedScheduleAction()
                    ) : session.status === 'Completed' ? (
                      hasLink ? (
                        <button
                          type="button"
                          onClick={() => onJoinLive(session.topic)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E5E4] dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-900 px-4 py-2 text-xs font-semibold text-[#52525B] dark:text-slate-300 transition-colors hover:border-[#18181B] hover:text-[#18181B] dark:text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        >
                          <span>Room Link</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : (
                        <span className="text-xs font-medium text-[#71717A] dark:text-slate-400">Session ended</span>
                      )
                    ) : hasLink ? (
                      <button
                        type="button"
                        onClick={() => onJoinLive(session.topic)}
                        className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                          session.status === 'Live'
                            ? 'bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400'
                            : 'bg-[#18181B] text-white hover:bg-[#27272A]'
                        }`}
                      >
                        <Video className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Join Meeting</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-full border border-[#E7E5E4] dark:border-slate-700 bg-[#F8F7F4] dark:bg-slate-800 px-4 py-2 text-xs font-medium text-[#71717A] dark:text-slate-400 whitespace-nowrap shrink-0"
                      >
                        <VideoOff className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Link not posted yet</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : (
        /* Interactive Weekly Grid View */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E7E5E4] dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-900 px-5 py-3.5">
            <h2 className="font-display text-sm font-bold text-[#18181B] dark:text-slate-100 tabular-nums">
              Week of {weekRangeLabel}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setWeekAnchor(getStartOfWeekMonday(new Date()))
                }
                className="rounded-lg border border-[#E7E5E4] dark:border-slate-700 bg-[#F8F7F4] dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-[#18181B] dark:text-slate-100 hover:bg-[#E7E5E4]/60"
              >
                Current Week
              </button>
              <button
                type="button"
                aria-label="Previous week"
                onClick={() => setWeekAnchor((prev) => addDays(prev, -7))}
                className="rounded-lg border border-[#E7E5E4] dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-900 p-1.5 text-[#18181B] dark:text-slate-100 hover:bg-[#F8F7F4] dark:bg-slate-800"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next week"
                onClick={() => setWeekAnchor((prev) => addDays(prev, 7))}
                className="rounded-lg border border-[#E7E5E4] dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-900 p-1.5 text-[#18181B] dark:text-slate-100 hover:bg-[#F8F7F4] dark:bg-slate-800"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
            {weekDays.map((day) => {
              const daySessions = sessionsByDate[day.iso] ?? [];
              return (
                <div
                  key={day.iso}
                  className={`flex min-h-[190px] flex-col rounded-2xl border bg-[#FFFFFF] dark:bg-slate-900 p-3.5 ${
                    day.isToday ? 'border-indigo-600 dark:border-indigo-400' : 'border-[#E7E5E4] dark:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-[#F4F4F5] pb-2.5">
                    <span className="text-xs font-semibold text-[#71717A] dark:text-slate-400">{day.weekday}</span>
                    <span
                      className={`font-display text-sm font-bold tabular-nums ${
                        day.isToday
                          ? 'rounded-md bg-indigo-600 px-2 py-0.5 text-white dark:bg-indigo-500'
                          : 'text-[#18181B] dark:text-slate-100'
                      }`}
                    >
                      {day.dayNum}
                    </span>
                  </div>

                  <div className="mt-3 flex-1 space-y-2.5">
                    {daySessions.length === 0 ? (
                      <p className="pt-6 text-center text-[11px] text-[#A1A1AA]">No classes</p>
                    ) : (
                      daySessions.map((sess) => {
                        const course = courseLookup[sess.courseId];
                        const badge = STATUS_BADGE[sess.status];
                        const effectiveMeetingUrl =
                          sess.meetingUrl || state.meetingUrl || '';
                        const hasLink = Boolean(
                          effectiveMeetingUrl && effectiveMeetingUrl.trim().length > 0
                        );

                        return (
                          <div
                            key={sess.id}
                            className="space-y-1.5 rounded-xl border border-[#E7E5E4] dark:border-slate-700 bg-[#F8F7F4] dark:bg-slate-800 p-2.5"
                          >
                            <div className="flex items-center justify-between gap-1 text-[10px] font-semibold">
                              <span className="font-mono text-[#52525B] dark:text-slate-300 tabular-nums">
                                {sess.startTime}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[#18181B] dark:text-slate-100">
                                {badge.icon}
                                {badge.label}
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-[#18181B] dark:text-slate-100 leading-snug line-clamp-2">
                              {sess.topic}
                            </p>
                            <p className="text-[11px] text-[#71717A] dark:text-slate-400 truncate">
                              {course?.code ?? 'Class'}
                            </p>
                            {sess.status !== 'Completed' && canJoinLive && hasLink ? (
                              <button
                                type="button"
                                onClick={() => onJoinLive(sess.topic)}
                                className="mt-1 inline-flex w-full items-center justify-center gap-1 rounded-lg bg-[#18181B] px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-[#27272A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                              >
                                <span>Join</span>
                                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                              </button>
                            ) : sess.status !== 'Completed' && !canJoinLive ? (
                              liveAccess.needsTrialRequest ? (
                                <button
                                  type="button"
                                  onClick={() => onRequestTrial()}
                                  className="mt-1 inline-flex w-full items-center justify-center gap-1 rounded-lg bg-[#18181B] px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-[#27272A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                >
                                  <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                                  <span>Request trial</span>
                                </button>
                              ) : (
                                <span
                                  title={liveAccess.joinLabel}
                                  className="mt-1 inline-flex w-full cursor-not-allowed items-center justify-center gap-1 rounded-lg border border-[#E7E5E4] dark:border-slate-700 bg-[#F8F7F4] dark:bg-slate-800 px-2 py-1.5 text-center text-[10px] font-semibold leading-tight text-[#71717A] dark:text-slate-400"
                                >
                                  <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                                  <span>{liveAccess.joinLabel}</span>
                                </span>
                              )
                            ) : null}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
