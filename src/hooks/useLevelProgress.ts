import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isLevelReleased, orderLevels, PracticeLevel } from '../data/practiceLevels';
import { passMarkFor, starsForScore } from '../data/practiceLevelQuestions';
import { POINTS_PER_CORRECT } from '../utils/practiceProgress';

export const WEEKLY_VIDEO_QUOTA = 2;
export const WEEKLY_WORKSHEET_QUOTA = 2;

/** Every practice progress key (legacy guest key, per-student keys) starts with this prefix. */
export const PRACTICE_PROGRESS_KEY_PREFIX = 'mba-practice-progress';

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

interface StoredState {
  levels: Record<string, LevelRecord>;
  unlockedVideos: string[];
  unlockedWorksheets: string[];
  quota: WeeklyQuota;
}

export type UnlockOutcome = 'unlocked' | 'already-unlocked' | 'weekly-limit';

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

function emptyState(now = new Date()): StoredState {
  return {
    levels: {},
    unlockedVideos: [],
    unlockedWorksheets: [],
    quota: { weekKey: weekKeyFor(now), videosUsed: 0, worksheetsUsed: 0 },
  };
}

function normalizeWeek(state: StoredState, now = new Date()): StoredState {
  const currentKey = weekKeyFor(now);
  if (state.quota.weekKey === currentKey) return state;
  return {
    ...state,
    quota: { weekKey: currentKey, videosUsed: 0, worksheetsUsed: 0 },
  };
}

function loadState(storageKey: string | null): StoredState {
  if (!storageKey || typeof window === 'undefined') return emptyState();
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw) as Partial<StoredState> | null;
    if (!parsed || typeof parsed !== 'object') return emptyState();
    const base = emptyState();
    const quota = parsed.quota && typeof parsed.quota === 'object' ? parsed.quota : base.quota;
    return normalizeWeek({
      levels: parsed.levels && typeof parsed.levels === 'object' ? parsed.levels : {},
      unlockedVideos: Array.isArray(parsed.unlockedVideos) ? parsed.unlockedVideos : [],
      unlockedWorksheets: Array.isArray(parsed.unlockedWorksheets) ? parsed.unlockedWorksheets : [],
      quota: {
        weekKey: typeof quota.weekKey === 'string' ? quota.weekKey : base.quota.weekKey,
        videosUsed: Number(quota.videosUsed) || 0,
        worksheetsUsed: Number(quota.worksheetsUsed) || 0,
      },
    });
  } catch {
    return emptyState();
  }
}

function persistState(storageKey: string | null, state: StoredState) {
  if (!storageKey || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // Storage can be unavailable (private mode, quota). Progress stays in memory.
  }
}

/** Wipes guest + cached account progress so a signed-out session always restarts at zero. */
export function clearStoredPracticeProgress() {
  if (typeof window === 'undefined') return;
  try {
    const keys: string[] = [];
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index);
      if (key && key.startsWith(PRACTICE_PROGRESS_KEY_PREFIX)) keys.push(key);
    }
    keys.forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // Nothing to clear when storage is unavailable.
  }
}

interface UseLevelProgressOptions {
  levels: PracticeLevel[];
  /** Only signed-in students keep progress; guests always start from zero. */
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

  const storageKey = persist && studentId ? `${PRACTICE_PROGRESS_KEY_PREFIX}:${studentId}` : null;
  const [state, setState] = useState<StoredState>(() => loadState(storageKey));
  const storageKeyRef = useRef(storageKey);
  // Re-evaluated whenever the level queue changes so scheduled releases unlock on their date.
  const now = useMemo(() => new Date(), [ordered]);

  useEffect(() => {
    if (storageKeyRef.current !== storageKey) {
      storageKeyRef.current = storageKey;
      setState(loadState(storageKey));
      return;
    }
    persistState(storageKey, state);
  }, [storageKey, state]);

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
