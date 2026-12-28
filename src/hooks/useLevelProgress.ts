import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { isLevelReleased, orderLevels, PracticeLevel } from '../data/practiceLevels';
import { passMarkFor, starsForScore } from '../data/practiceLevelQuestions';
import { POINTS_PER_CORRECT } from '../utils/practiceProgress';

export const WEEKLY_VIDEO_QUOTA = 2;
export const WEEKLY_WORKSHEET_QUOTA = 2;

export interface LevelRecord {
  bestCorrect: number;
  bestTotal: number;
  stars: number;
  completed: boolean;
  attempts: number;
}

interface WeeklyQuota {
  weekKey: string;
  videosUsed: number;
  worksheetsUsed: number;
}

interface ProgressState {
  levels: Record<string, LevelRecord>;
  unlockedVideos: string[];
  unlockedWorksheets: string[];
  quota: WeeklyQuota;
}

interface ProgressRow {
  student_id: string;
  levels: unknown;
  unlocked_videos: string[] | null;
  unlocked_worksheets: string[] | null;
  week_key: string | null;
  videos_used: number | null;
  worksheets_used: number | null;
}

export type UnlockOutcome = 'unlocked' | 'already-unlocked' | 'weekly-limit';
export type ProgressSyncState = 'guest' | 'loading' | 'cloud' | 'error';

function startOfWeek(date: Date): Date {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const daysSinceMonday = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - daysSinceMonday);
  return start;
}

function weekKeyFor(date: Date): string {
  const start = startOfWeek(date);
  const month = `${start.getMonth() + 1}`.padStart(2, '0');
  const day = `${start.getDate()}`.padStart(2, '0');
  return `${start.getFullYear()}-${month}-${day}`;
}

function emptyState(now = new Date()): ProgressState {
  return {
    levels: {},
    unlockedVideos: [],
    unlockedWorksheets: [],
    quota: { weekKey: weekKeyFor(now), videosUsed: 0, worksheetsUsed: 0 },
  };
}

function normalizeWeek(state: ProgressState, now = new Date()): ProgressState {
  const currentKey = weekKeyFor(now);
  if (state.quota.weekKey === currentKey) return state;
  return {
    ...state,
    quota: { weekKey: currentKey, videosUsed: 0, worksheetsUsed: 0 },
  };
}

function sanitizeLevels(value: unknown): Record<string, LevelRecord> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const result: Record<string, LevelRecord> = {};
  for (const [levelId, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!raw || typeof raw !== 'object') continue;
    const record = raw as Partial<LevelRecord>;
    result[levelId] = {
      bestCorrect: Number(record.bestCorrect) || 0,
      bestTotal: Number(record.bestTotal) || 0,
      stars: Math.min(3, Math.max(0, Number(record.stars) || 0)),
      completed: Boolean(record.completed),
      attempts: Number(record.attempts) || 0,
    };
  }
  return result;
}

function hydrateState(row: ProgressRow | null, now = new Date()): ProgressState {
  const base = emptyState(now);
  if (!row) return base;
  const sameWeek = row.week_key === base.quota.weekKey;
  return {
    levels: sanitizeLevels(row.levels),
    unlockedVideos: Array.isArray(row.unlocked_videos) ? row.unlocked_videos.filter((id) => typeof id === 'string') : [],
    unlockedWorksheets: Array.isArray(row.unlocked_worksheets)
      ? row.unlocked_worksheets.filter((id) => typeof id === 'string')
      : [],
    quota: {
      weekKey: base.quota.weekKey,
      videosUsed: sameWeek ? Math.max(0, Number(row.videos_used) || 0) : 0,
      worksheetsUsed: sameWeek ? Math.max(0, Number(row.worksheets_used) || 0) : 0,
    },
  };
}

interface UseLevelProgressOptions {
  levels: PracticeLevel[];
  /** Only signed-in students keep progress in Supabase; guests and previews always start from zero. */
  persist: boolean;
  studentId?: string | null;
}

export function useLevelProgress({ levels, persist, studentId }: UseLevelProgressOptions) {
  const ordered = useMemo(() => orderLevels(levels), [levels]);
  const levelIndex = useMemo(() => {
    const map: Record<string, number> = {};
    ordered.forEach((level, index) => {
      map[level.id] = index;
    });
    return map;
  }, [ordered]);

  const studentKey = persist && studentId ? studentId : null;
  const studentKeyRef = useRef<string | null>(studentKey);
  const loadedRef = useRef(false);

  const [state, setState] = useState<ProgressState>(() => emptyState());
  const [sync, setSync] = useState<ProgressSyncState>(studentKey ? 'loading' : 'guest');
  // Re-evaluated whenever the level queue changes so scheduled releases unlock on their date.
  const now = useMemo(() => new Date(), [ordered]);

  // Load the signed-in student's row; wipe in-memory progress whenever the identity changes.
  useEffect(() => {
    studentKeyRef.current = studentKey;
    loadedRef.current = false;
    setState(emptyState());

    if (!studentKey) {
      setSync('guest');
      return;
    }

    let cancelled = false;
    setSync('loading');
    (async () => {
      try {
        const { data, error } = await supabase
          .from('student_progress')
          .select('*')
          .eq('student_id', studentKey)
          .maybeSingle();
        if (error) throw error;
        if (cancelled) return;
        loadedRef.current = true;
        setState(hydrateState((data as ProgressRow | null) ?? null));
        setSync('cloud');
      } catch (error) {
        if (cancelled) return;
        console.warn('[useLevelProgress] Unable to load progress from Supabase:', error);
        setSync('error');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [studentKey]);

  // Persist every change once the row has loaded, so a failed load can never wipe saved progress.
  useEffect(() => {
    if (!studentKey || !loadedRef.current) return;
    const snapshot = normalizeWeek(state);
    let cancelled = false;
    (async () => {
      try {
        const { error } = await supabase.from('student_progress').upsert(
          {
            student_id: studentKey,
            levels: snapshot.levels,
            unlocked_videos: snapshot.unlockedVideos,
            unlocked_worksheets: snapshot.unlockedWorksheets,
            week_key: snapshot.quota.weekKey,
            videos_used: snapshot.quota.videosUsed,
            worksheets_used: snapshot.quota.worksheetsUsed,
          },
          { onConflict: 'student_id' },
        );
        if (error) throw error;
        if (!cancelled && studentKeyRef.current === studentKey) setSync('cloud');
      } catch (error) {
        if (cancelled) return;
        console.warn('[useLevelProgress] Unable to save progress to Supabase:', error);
        if (studentKeyRef.current === studentKey) setSync('error');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [state, studentKey]);

  const current = useMemo(() => normalizeWeek(state), [state]);

  const isCompleted = useCallback(
    (levelId: string) => current.levels[levelId]?.completed ?? false,
    [current.levels],
  );

  const levelRecord = useCallback(
    (levelId: string) => current.levels[levelId],
    [current.levels],
  );

  const isLevelUnlocked = useCallback(
    (levelId: string) => {
      const index = levelIndex[levelId];
      if (index === undefined) return false;
      const level = ordered[index];
      if (!level || !isLevelReleased(level, now)) return false;
      if (index === 0) return true;
      return current.levels[ordered[index - 1].id]?.completed ?? false;
    },
    [current.levels, levelIndex, now, ordered],
  );

  const videosLeft = Math.max(0, WEEKLY_VIDEO_QUOTA - current.quota.videosUsed);
  const worksheetsLeft = Math.max(0, WEEKLY_WORKSHEET_QUOTA - current.quota.worksheetsUsed);

  const daysUntilReset = useMemo(() => {
    const reference = new Date();
    const nextWeek = startOfWeek(reference);
    nextWeek.setDate(nextWeek.getDate() + 7);
    const msLeft = nextWeek.getTime() - reference.getTime();
    return Math.max(1, Math.ceil(msLeft / 86_400_000));
  }, [current.quota.weekKey]);

  const isVideoUnlocked = useCallback(
    (levelId: string) => current.unlockedVideos.includes(levelId),
    [current.unlockedVideos],
  );

  const isWorksheetUnlocked = useCallback(
    (levelId: string) => current.unlockedWorksheets.includes(levelId),
    [current.unlockedWorksheets],
  );

  const unlockVideo = useCallback(
    (levelId: string): UnlockOutcome => {
      if (current.unlockedVideos.includes(levelId)) return 'already-unlocked';
      if (current.quota.videosUsed >= WEEKLY_VIDEO_QUOTA) return 'weekly-limit';
      setState((prev) => {
        const normalized = normalizeWeek(prev);
        if (normalized.unlockedVideos.includes(levelId)) return normalized;
        if (normalized.quota.videosUsed >= WEEKLY_VIDEO_QUOTA) return normalized;
        return {
          ...normalized,
          unlockedVideos: [...normalized.unlockedVideos, levelId],
          quota: { ...normalized.quota, videosUsed: normalized.quota.videosUsed + 1 },
        };
      });
      return 'unlocked';
    },
    [current],
  );

  const unlockWorksheet = useCallback(
    (levelId: string): UnlockOutcome => {
      if (current.unlockedWorksheets.includes(levelId)) return 'already-unlocked';
      if (current.quota.worksheetsUsed >= WEEKLY_WORKSHEET_QUOTA) return 'weekly-limit';
      setState((prev) => {
        const normalized = normalizeWeek(prev);
        if (normalized.unlockedWorksheets.includes(levelId)) return normalized;
        if (normalized.quota.worksheetsUsed >= WEEKLY_WORKSHEET_QUOTA) return normalized;
        return {
          ...normalized,
          unlockedWorksheets: [...normalized.unlockedWorksheets, levelId],
          quota: { ...normalized.quota, worksheetsUsed: normalized.quota.worksheetsUsed + 1 },
        };
      });
      return 'unlocked';
    },
    [current],
  );

  const recordResult = useCallback((levelId: string, correct: number, total: number) => {
    setState((prev) => {
      const normalized = normalizeWeek(prev);
      const existing = normalized.levels[levelId];
      const passed = total > 0 && correct >= passMarkFor(total);
      const record: LevelRecord = {
        bestCorrect: Math.max(existing?.bestCorrect ?? 0, correct),
        bestTotal: existing?.bestTotal && existing.bestTotal > total ? existing.bestTotal : total,
        stars: Math.max(existing?.stars ?? 0, starsForScore(correct, total)),
        completed: (existing?.completed ?? false) || passed,
        attempts: (existing?.attempts ?? 0) + 1,
      };
      return { ...normalized, levels: { ...normalized.levels, [levelId]: record } };
    });
  }, []);

  /** Carries over levels already passed in saved practice history (account-backed progress). */
  const mergeHistory = useCallback(
    (entries: Record<string, { correct: number; total: number }>) => {
      setState((prev) => {
        const normalized = normalizeWeek(prev);
        const merged = { ...normalized.levels };
        let changed = false;
        for (const [levelId, entry] of Object.entries(entries)) {
          if (levelIndex[levelId] === undefined || entry.total <= 0) continue;
          const existing = merged[levelId];
          const passed = entry.correct >= passMarkFor(entry.total);
          const stars = starsForScore(entry.correct, entry.total);
          if (existing) {
            const completed = existing.completed || passed;
            const bestCorrect = Math.max(existing.bestCorrect, entry.correct);
            const bestTotal = Math.max(existing.bestTotal, entry.total);
            const bestStars = Math.max(existing.stars, stars);
            if (
              completed === existing.completed &&
              bestCorrect === existing.bestCorrect &&
              bestTotal === existing.bestTotal &&
              bestStars === existing.stars
            ) {
              continue;
            }
            merged[levelId] = { ...existing, completed, bestCorrect, bestTotal, stars: bestStars };
          } else {
            merged[levelId] = {
              bestCorrect: entry.correct,
              bestTotal: entry.total,
              stars,
              completed: passed,
              attempts: 1,
            };
          }
          changed = true;
        }
        return changed ? { ...normalized, levels: merged } : prev;
      });
    },
    [levelIndex],
  );

  const levelsCompleted = useMemo(
    () => ordered.filter((level) => current.levels[level.id]?.completed).length,
    [ordered, current.levels],
  );

  const localXp = useMemo(
    () =>
      ordered.reduce(
        (sum, level) => sum + (current.levels[level.id]?.bestCorrect ?? 0) * POINTS_PER_CORRECT,
        0,
      ),
    [ordered, current.levels],
  );

  return {
    levels: current.levels,
    levelsCompleted,
    totalLevels: ordered.length,
    localXp,
    sync,
    isCompleted,
    levelRecord,
    isLevelUnlocked,
    videosLeft,
    worksheetsLeft,
    daysUntilReset,
    isVideoUnlocked,
    isWorksheetUnlocked,
    unlockVideo,
    unlockWorksheet,
    recordResult,
    mergeHistory,
  };
}

export type LevelProgress = ReturnType<typeof useLevelProgress>;
