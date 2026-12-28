import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import {
  PracticeLevel,
  PracticeLevelRow,
  SEED_LEVEL_IDS,
  levelToRow,
  mergeLevels,
  orderLevels,
} from '../data/practiceLevels';

export type LevelsSyncState = 'loading' | 'cloud' | 'error';

/**
 * Teacher-managed practice levels backed by public.practice_levels. Rows override the
 * built-in question sets by id; the built-in sets only fill in until the first fetch lands.
 */
export function usePracticeLevels() {
  const [rows, setRows] = useState<PracticeLevelRow[]>([]);
  const [sync, setSync] = useState<LevelsSyncState>('loading');

  const reload = useCallback(async (): Promise<boolean> => {
    setSync('loading');
    try {
      const { data, error } = await supabase.from('practice_levels').select('*');
      if (error) throw error;
      setRows(Array.isArray(data) ? (data as PracticeLevelRow[]) : []);
      setSync('cloud');
      return true;
    } catch (error) {
      console.warn('[usePracticeLevels] Unable to load practice levels from Supabase:', error);
      setSync('error');
      return false;
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const levels = useMemo(() => {
    try {
      const merged = mergeLevels(Array.isArray(rows) ? rows : []);
      return Array.isArray(merged) ? merged : [];
    } catch (error) {
      console.warn('[usePracticeLevels] Unable to merge practice levels, falling back to built-ins:', error);
      return mergeLevels([]);
    }
  }, [rows]);

  const applyRows = useCallback((incoming: PracticeLevelRow[]) => {
    if (incoming.length === 0) return;
    setRows((prev) => {
      const next = prev.filter((item) => !incoming.some((row) => row.id === item.id));
      return [...next, ...incoming];
    });
  }, []);

  const upsertRows = useCallback(
    async (payload: PracticeLevelRow[]): Promise<boolean> => {
      try {
        const { error } = await supabase.from('practice_levels').upsert(payload, { onConflict: 'id' });
        if (error) throw error;
        applyRows(payload);
        setSync('cloud');
        return true;
      } catch (error) {
        console.warn('[usePracticeLevels] Unable to save practice level to Supabase:', error);
        setSync('error');
        return false;
      }
    },
    [applyRows],
  );

  const saveLevel = useCallback(
    async (level: PracticeLevel): Promise<{ remote: boolean }> => {
      const remote = await upsertRows([levelToRow(level)]);
      return { remote };
    },
    [upsertRows],
  );

  const deleteLevel = useCallback(
    async (level: PracticeLevel): Promise<boolean> => {
      if (SEED_LEVEL_IDS.has(level.id)) {
        return upsertRows([levelToRow(level, true)]);
      }
      try {
        const { error } = await supabase.from('practice_levels').delete().eq('id', level.id);
        if (error) throw error;
        setRows((prev) => prev.filter((item) => item.id !== level.id));
        setSync('cloud');
        return true;
      } catch (error) {
        console.warn('[usePracticeLevels] Unable to delete practice level from Supabase:', error);
        setSync('error');
        return false;
      }
    },
    [upsertRows],
  );

  const moveLevel = useCallback(
    async (level: PracticeLevel, direction: -1 | 1): Promise<boolean> => {
      const siblings = orderLevels(levels.filter((item) => item.biomeId === level.biomeId));
      const from = siblings.findIndex((item) => item.id === level.id);
      const to = from + direction;
      if (from < 0 || to < 0 || to >= siblings.length) return false;

      const reordered = [...siblings];
      [reordered[from], reordered[to]] = [reordered[to], reordered[from]];

      const payload: PracticeLevelRow[] = [];
      reordered.forEach((item, index) => {
        const sortOrder = index + 1;
        if (sortOrder !== siblings[index].sortOrder) {
          payload.push(levelToRow({ ...item, sortOrder }));
        }
      });
      if (payload.length === 0) return true;
      return upsertRows(payload);
    },
    [levels, upsertRows],
  );

  return {
    levels,
    sync,
    loading: sync === 'loading',
    saveLevel,
    deleteLevel,
    moveLevel,
    reload,
  };
}

export type PracticeLevelStore = ReturnType<typeof usePracticeLevels>;
