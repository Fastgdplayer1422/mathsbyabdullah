import { BIOMES, BIOME_LOOKUP, Biome } from './biomes';
import { PRACTICE_TOPICS, PracticeQuestion, PracticeTopic, StrandId } from './practiceSyllabus';
import { getLevelQuestions } from './practiceLevelQuestions';

export const LEVEL_QUESTION_COUNT = 5;
export const LEVEL_OPTION_COUNT = 4;

export interface PracticeLevel {
  id: string;
  code: string;
  title: string;
  biomeId: StrandId;
  summary: string;
  questions: PracticeQuestion[];
  videoUrl: string;
  worksheetUrl: string;
  releaseDate: string | null;
  published: boolean;
  sortOrder: number;
  isCustom: boolean;
}

const BIOME_INDEX: Record<string, number> = Object.fromEntries(
  BIOMES.map((biome) => [biome.id, biome.order]),
);

const BIOME_IDS = new Set<string>(BIOMES.map((biome) => biome.id));

/** The built-in IGCSE 0580 question sets, exposed as the teacher's starting queue. */
export const SEED_LEVELS: PracticeLevel[] = (() => {
  const perBiome: Record<string, number> = {};
  return PRACTICE_TOPICS.map((topic) => {
    const sortOrder = perBiome[topic.strandId] ?? 0;
    perBiome[topic.strandId] = sortOrder + 1;
    return {
      id: topic.id,
      code: topic.code,
      title: topic.title,
      biomeId: topic.strandId,
      summary: topic.summary,
      questions: getLevelQuestions(topic),
      videoUrl: '',
      worksheetUrl: '',
      releaseDate: null,
      published: true,
      sortOrder,
      isCustom: false,
    };
  });
})();

export const SEED_LEVEL_IDS = new Set(SEED_LEVELS.map((level) => level.id));

export function orderLevels(levels: PracticeLevel[]): PracticeLevel[] {
  return [...levels].sort((a, b) => {
    const biomeDiff = (BIOME_INDEX[a.biomeId] ?? 99) - (BIOME_INDEX[b.biomeId] ?? 99);
    if (biomeDiff !== 0) return biomeDiff;
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.code.localeCompare(b.code, undefined, { numeric: true });
  });
}

export function levelToTopic(level: PracticeLevel): PracticeTopic {
  return {
    id: level.id,
    code: level.code,
    strandId: level.biomeId,
    title: level.title,
    summary: level.summary,
    questions: level.questions,
  };
}

export function todayISO(now = new Date()): string {
  const month = `${now.getMonth() + 1}`.padStart(2, '0');
  const day = `${now.getDate()}`.padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export function normalizeDateString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  return match ? `${match[1]}-${match[2]}-${match[3]}` : null;
}

export function isLevelReleased(level: PracticeLevel, now = new Date()): boolean {
  if (!level.published) return false;
  const release = normalizeDateString(level.releaseDate);
  if (!release) return true;
  return release <= todayISO(now);
}

export function formatReleaseDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function comingSoonLabel(level: PracticeLevel, now = new Date()): string {
  const release = normalizeDateString(level.releaseDate);
  if (level.published && release && release > todayISO(now)) {
    return `Coming on ${formatReleaseDate(release)}`;
  }
  return 'Coming soon';
}

export interface LevelRecordLite {
  completed: boolean;
  stars: number;
}

/** What sits directly after the level a student is looking at. */
export type NextLevelStatus = 'available' | 'guest-gate' | 'coming-soon' | 'none';

export type PathNodeState = 'completed' | 'active' | 'locked' | 'coming-soon' | 'guest-gate';

export interface PathNode {
  level: PracticeLevel;
  state: PathNodeState;
  stars: number;
  caption?: string;
}

export interface PracticePath {
  biome: Biome;
  nodes: PathNode[];
  cleared: number;
  totalReleased: number;
}

/**
 * Builds the single continuous path for the biome the student is currently working through.
 * Only the active biome is returned — future biomes are never leaked below the fade.
 */
export function buildPracticePath(
  levels: PracticeLevel[],
  records: Record<string, LevelRecordLite>,
  options: { isGuest: boolean; now?: Date },
): PracticePath | null {
  const now = options.now ?? new Date();
  const queue = orderLevels(levels);
  if (queue.length === 0) return null;

  const released = queue.filter((level) => isLevelReleased(level, now));
  const current = released.find((level) => !records[level.id]?.completed) ?? null;
  const anchor = current ?? released[released.length - 1] ?? queue[0];
  const activeBiomeId = anchor.biomeId;
  const biome = BIOME_LOOKUP[activeBiomeId] ?? BIOMES[0];
  const biomeLevels = queue.filter((level) => level.biomeId === activeBiomeId);
  const releasedInBiome = biomeLevels.filter((level) => isLevelReleased(level, now));
  const cleared = biomeLevels.filter((level) => records[level.id]?.completed).length;

  if (options.isGuest) {
    const trial = released[0] ?? null;
    const nodes: PathNode[] = [];
    if (trial && trial.biomeId === activeBiomeId) {
      const record = records[trial.id];
      nodes.push({
        level: trial,
        state: record?.completed ? 'completed' : 'active',
        stars: record?.stars ?? 0,
      });
      const nextInBiome = biomeLevels[biomeLevels.indexOf(biomeLevels.find((l) => l.id === trial.id) ?? trial) + 1];
      if (nextInBiome) {
        nodes.push({ level: nextInBiome, state: 'guest-gate', stars: 0, caption: 'Sign in to continue' });
      }
    }
    return { biome, nodes, cleared, totalReleased: releasedInBiome.length };
  }

  const nodes: PathNode[] = [];
  let waitingForRelease = false;

  for (const level of biomeLevels) {
    if (waitingForRelease) break;
    const record = records[level.id];
    if (!isLevelReleased(level, now)) {
      nodes.push({ level, state: 'coming-soon', stars: 0, caption: comingSoonLabel(level, now) });
      waitingForRelease = true;
    } else if (record?.completed) {
      nodes.push({ level, state: 'completed', stars: record.stars });
    } else if (current && level.id === current.id) {
      nodes.push({ level, state: 'active', stars: 0 });
    } else {
      nodes.push({ level, state: 'locked', stars: 0 });
    }
  }

  if (!waitingForRelease) {
    const nextInQueue = queue[queue.indexOf(biomeLevels[biomeLevels.length - 1]) + 1];
    if (nextInQueue && !isLevelReleased(nextInQueue, now)) {
      nodes.push({
        level: nextInQueue,
        state: 'coming-soon',
        stars: 0,
        caption: comingSoonLabel(nextInQueue, now),
      });
    }
  }

  return { biome, nodes, cleared, totalReleased: releasedInBiome.length };
}

/** Row shape mirrored by public.practice_levels in Supabase. */
export interface PracticeLevelRow {
  id: string;
  code: string;
  title: string;
  biome_id: string;
  summary?: string | null;
  questions?: unknown;
  video_url?: string | null;
  worksheet_url?: string | null;
  release_date?: string | null;
  published?: boolean | null;
  sort_order?: number | null;
  deleted?: boolean | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeQuestions(value: unknown): PracticeQuestion[] {
  if (!Array.isArray(value)) return [];
  const questions: PracticeQuestion[] = [];
  for (const raw of value) {
    if (!isRecord(raw)) continue;
    const prompt = typeof raw.prompt === 'string' ? raw.prompt.trim() : '';
    const explanation = typeof raw.explanation === 'string' ? raw.explanation.trim() : '';
    const options = Array.isArray(raw.options)
      ? raw.options.filter((option): option is string => typeof option === 'string').map((option) => option.trim())
      : [];
    const answerIndex = Number(raw.answerIndex);
    if (!prompt || options.length < 2 || !Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex >= options.length) {
      continue;
    }
    const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `q-${questions.length + 1}`;
    questions.push({ id, prompt, options, answerIndex, explanation });
  }
  return questions;
}

export function rowToLevel(row: PracticeLevelRow): PracticeLevel | null {
  if (!row || typeof row.id !== 'string' || !row.id.trim()) return null;
  const biomeId = (BIOME_IDS.has(row.biome_id) ? row.biome_id : 'number') as StrandId;
  const sortOrder = Number.isFinite(Number(row.sort_order)) ? Number(row.sort_order) : 0;
  return {
    id: row.id.trim(),
    code: typeof row.code === 'string' && row.code.trim() ? row.code.trim() : 'L',
    title: typeof row.title === 'string' && row.title.trim() ? row.title.trim() : 'Untitled level',
    biomeId,
    summary: typeof row.summary === 'string' ? row.summary : '',
    questions: sanitizeQuestions(row.questions),
    videoUrl: typeof row.video_url === 'string' ? row.video_url : '',
    worksheetUrl: typeof row.worksheet_url === 'string' ? row.worksheet_url : '',
    releaseDate: normalizeDateString(row.release_date),
    published: row.published !== false,
    sortOrder,
    isCustom: !SEED_LEVEL_IDS.has(row.id),
  };
}

export function levelToRow(level: PracticeLevel, deleted = false): PracticeLevelRow {
  return {
    id: level.id,
    code: level.code,
    title: level.title,
    biome_id: level.biomeId,
    summary: level.summary,
    questions: level.questions,
    video_url: level.videoUrl,
    worksheet_url: level.worksheetUrl,
    release_date: level.releaseDate,
    published: level.published,
    sort_order: level.sortOrder,
    deleted,
  };
}

/** Merges teacher overrides + custom levels on top of the built-in question sets. */
export function mergeLevels(rows: PracticeLevelRow[]): PracticeLevel[] {
  const map = new Map<string, PracticeLevel>();
  for (const seed of SEED_LEVELS) map.set(seed.id, seed);

  for (const row of rows) {
    if (!row || typeof row.id !== 'string') continue;
    if (row.deleted) {
      if (SEED_LEVEL_IDS.has(row.id)) map.delete(row.id);
      continue;
    }
    const level = rowToLevel(row);
    if (!level) continue;
    const seed = SEED_LEVEL_IDS.has(row.id) ? SEED_LEVELS.find((item) => item.id === row.id) : undefined;
    if (level.questions.length === 0) {
      level.questions = seed?.questions ?? [];
    }
    if (!level.summary && seed) level.summary = seed.summary;
    map.set(level.id, level);
  }

  return orderLevels([...map.values()]);
}
