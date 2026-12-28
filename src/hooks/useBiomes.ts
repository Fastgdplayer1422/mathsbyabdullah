import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import {
  BIOMES,
  DEFAULT_BIOME_AVAILABILITY,
  withBiomeAvailability,
  type AvailableBiome,
  type BiomeAvailability,
} from '../data/biomes';
import { StrandId } from '../data/practiceSyllabus';

export type BiomesSyncState = 'loading' | 'cloud' | 'error';

interface BiomeRow {
  id: string;
  is_available: boolean | null;
}

function availabilityFromRows(rows: BiomeRow[]): BiomeAvailability {
  const next: BiomeAvailability = { ...DEFAULT_BIOME_AVAILABILITY };
  for (const row of rows) {
    if (row && typeof row.id === 'string' && row.id in next) {
      next[row.id as StrandId] = Boolean(row.is_available);
    }
  }
  return next;
}

/**
 * Teacher-controlled biome availability from public.biomes. Every biome stays in the
 * student scroll path; the flag only decides whether it is playable or frosted.
 */
export function useBiomes() {
  const [availability, setAvailability] = useState<BiomeAvailability>(() => ({
    ...DEFAULT_BIOME_AVAILABILITY,
  }));
  const [sync, setSync] = useState<BiomesSyncState>('loading');

  const reload = useCallback(async (): Promise<boolean> => {
    setSync('loading');
    try {
      const { data, error } = await supabase.from('biomes').select('id,is_available');
      if (error) throw error;
      setAvailability(availabilityFromRows(Array.isArray(data) ? (data as BiomeRow[]) : []));
      setSync('cloud');
      return true;
    } catch (error) {
      console.warn('[useBiomes] Unable to load biomes from Supabase:', error);
      setSync('error');
      return false;
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const setBiomeAvailability = useCallback(async (biomeId: StrandId, isAvailable: boolean): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('biomes')
        .update({ is_available: isAvailable })
        .eq('id', biomeId);
      if (error) throw error;
      setAvailability((prev) => ({ ...prev, [biomeId]: isAvailable }));
      setSync('cloud');
      return true;
    } catch (error) {
      console.warn('[useBiomes] Unable to update biome availability in Supabase:', error);
      setSync('error');
      return false;
    }
  }, []);

  const biomes: AvailableBiome[] = useMemo(() => withBiomeAvailability(availability), [availability]);

  return {
    biomes,
    availability,
    sync,
    loading: sync === 'loading',
    allBiomes: BIOMES,
    setBiomeAvailability,
    reload,
  };
}

export type BiomeStore = ReturnType<typeof useBiomes>;
