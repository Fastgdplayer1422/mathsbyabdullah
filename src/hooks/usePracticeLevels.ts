import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import {
  PracticeLevel,
  PracticeLevelRow,
  SEED_LEVEL_IDS,
  levelToRow,
  mergeLevels,
} from '../data/practiceLevels';

const LOCAL_CACHE_KEY = 'mba-practice-levels-v1';

export type LevelsSyncState = 'loading' | 'cloud' | 'local';

function readLocalRows(): PracticeLevelRow[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PracticeLevelRow[]) : [];
  } catch {
    return [];
  }
}

function writeLocalRows(rows: PracticeLevelRow[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(rows));
  } catch {
    // Cache writes are best effort; the in-memory store stays authoritative for this session.
  }
}

/**
 * Teacher-managed practice levels. Rows live in public.practice_levels and override the
 * built-in question sets by id; a local cache keeps the editor usable if the table or
 * network is unavailable.
 */
export function usePracticeLevels() {
  const [rows, setRows] = useState<PracticeLevelRow[]>(() => readLocalRows());
  const [sync, setSync] = useState<LevelsSyncState>('loading');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const { data, error } = await supabase.from('practice_levels').select('*');
        if (error) throw error;
        if (!active) return;
        const fetched = (Array.isArray(data) ? data : []) as PracticeLevelRow[];
        setRows(fetched);
        writeLocalRows(fetched);
        setSync('cloud');
      } catch {
        if (active) setSync('local');
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const levels = useMemo(() => {
    try {
      const merged = mergeLevels(Array.isArray(rows) ? rows : []);
      return Array.isArray(merged) ? merged : [];
    } catch (error) {
      console.warn('[usePracticeLevels] Unable to merge practice levels, falling back to built-ins:', error);
      return mergeLevels([]);
    }
  }, [rows]);

  const upsertRow = useCallback(async (row: PracticeLevelRow): Promise<boolean> => {
    setRows((prev) => {
      const next = prev.filter((item) => item.id !== row.id);
      next.push(row);
      writeLocalRows(next);
      return next;
    });
    try {
      const { error } = await supabase.from('practice_levels').upsert(row, { onConflict: 'id' });
      if (error) throw error;
      setSync('cloud');
      return true;
    } catch {
      setSync('local');
      return false;
    }
  }, []);

  const saveLevel = useCallback(
    async (level: PracticeLevel): Promise<{ remote: boolean }> => {
      const remote = await upsertRow(levelToRow(level));
      return { remote };
    },
    [upsertRow],
  );

  const deleteLevel = useCallback(
    async (level: PracticeLevel): Promise<void> => {
      if (SEED_LEVEL_IDS.has(level.id)) {
        await upsertRow(levelToRow(level, true));
        return;
      }
      setRows((prev) => {
        const next = prev.filter((item) => item.id !== level.id);
        writeLocalRows(next);
        return next;
      });
      try {
        const { error } = await supabase.from('practice_levels').delete().eq('id', level.id);
        if (error) throw error;
        setSync('cloud');
      } catch {
        setSync('local');
      }
    },
    [upsertRow],
  );

  return {
    levels,
    sync,
    loading: sync === 'loading',
    saveLevel,
    deleteLevel,
  };
}

export type PracticeLevelStore = ReturnType<typeof usePracticeLevels>;
