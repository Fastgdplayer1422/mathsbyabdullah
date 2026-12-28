import {
  Box,
  ChartColumn,
  ChartLine,
  Compass,
  Dices,
  Hash,
  LucideIcon,
  Move,
  Shapes,
  Sigma,
} from 'lucide-react';
import { PRACTICE_TOPICS, STRAND_LOOKUP, StrandId } from './practiceSyllabus';

export interface Biome {
  id: StrandId;
  order: number;
  code: string;
  name: string;
  blurb: string;
  accent: string;
  icon: LucideIcon;
}

interface BiomeVisual {
  accent: string;
  icon: LucideIcon;
}

const BIOME_VISUALS: Record<StrandId, BiomeVisual> = {
  number: { accent: '#38BDF8', icon: Hash },
  algebra: { accent: '#818CF8', icon: Sigma },
  coordinate: { accent: '#2DD4BF', icon: ChartLine },
  geometry: { accent: '#FBBF24', icon: Shapes },
  mensuration: { accent: '#34D399', icon: Box },
  trigonometry: { accent: '#FB7185', icon: Compass },
  transformations: { accent: '#C084FC', icon: Move },
  probability: { accent: '#FB923C', icon: Dices },
  statistics: { accent: '#A3E635', icon: ChartColumn },
};

const BIOME_ORDER: StrandId[] = [
  'number',
  'algebra',
  'coordinate',
  'geometry',
  'mensuration',
  'trigonometry',
  'transformations',
  'probability',
  'statistics',
];

export const BIOMES: Biome[] = BIOME_ORDER.map((id, order) => {
  const strand = STRAND_LOOKUP[id];
  const visual = BIOME_VISUALS[id];
  return {
    id,
    order,
    code: strand.code,
    name: strand.name,
    blurb: strand.blurb,
    accent: visual.accent,
    icon: visual.icon,
  };
});

export const BIOME_LOOKUP: Record<string, Biome> = Object.fromEntries(
  BIOMES.map((biome) => [biome.id, biome]),
);

export type BiomeAvailability = Record<StrandId, boolean>;

/** Fallback used before the `biomes` table answers: only the first biome is open. */
export const DEFAULT_BIOME_AVAILABILITY: BiomeAvailability = {
  number: true,
  algebra: false,
  coordinate: false,
  geometry: false,
  mensuration: false,
  trigonometry: false,
  transformations: false,
  probability: false,
  statistics: false,
};

export interface AvailableBiome extends Biome {
  isAvailable: boolean;
}

export function withBiomeAvailability(availability: Partial<Record<string, boolean>>): AvailableBiome[] {
  return BIOMES.map((biome) => ({ ...biome, isAvailable: Boolean(availability[biome.id]) }));
}

export function topicsForBiome(biomeId: StrandId) {
  return PRACTICE_TOPICS.filter((topic) => topic.strandId === biomeId);
}

/** Every level in strict play order: biome by biome, top to bottom. */
export const LEVEL_SEQUENCE = BIOMES.flatMap((biome) => topicsForBiome(biome.id));

export const LEVEL_INDEX: Record<string, number> = Object.fromEntries(
  LEVEL_SEQUENCE.map((topic, index) => [topic.id, index]),
);

export function nextLevelId(topicId: string): string | null {
  const index = LEVEL_INDEX[topicId];
  if (index === undefined) return null;
  return LEVEL_SEQUENCE[index + 1]?.id ?? null;
}

export function biomeOfTopic(topicId: string): Biome | null {
  const topic = LEVEL_SEQUENCE.find((item) => item.id === topicId);
  return topic ? BIOME_LOOKUP[topic.strandId] ?? null : null;
}
