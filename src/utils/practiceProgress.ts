import { StudentActivityLog } from '../types/portal';
import { PRACTICE_TOPICS, STRANDS, STRAND_LOOKUP, TOPIC_LOOKUP } from '../data/practiceSyllabus';

export const PRACTICE_ACTION = 'Practice session';
export const POINTS_PER_CORRECT = 10;

export interface PracticeLogEntry {
  topicId: string;
  correct: number;
  total: number;
  points: number;
  timestamp: string;
  /** Display metadata for teacher-created levels that are not in the built-in syllabus. */
  title?: string;
  strandId?: string;
}

export interface TopicProgress {
  attempts: number;
  bestCorrect: number;
  bestTotal: number;
  points: number;
  lastPracticedAt: string;
}

export interface StrandProgress {
  strandId: string;
  attempts: number;
  questionsAttempted: number;
  questionsCorrect: number;
  points: number;
  accuracy: number;
  topicsPracticed: number;
  totalTopics: number;
}

export interface PracticeSummary {
  points: number;
  sessions: number;
  questionsAttempted: number;
  questionsCorrect: number;
  accuracy: number;
  byTopic: Record<string, TopicProgress>;
  byStrand: Record<string, StrandProgress>;
  recent: PracticeLogEntry[];
}

export function formatPracticeDetails(
  topicId: string,
  correct: number,
  total: number,
  points: number,
  meta?: { title?: string; strandId?: string },
): string {
  let details = `topic=${topicId};correct=${correct};total=${total};points=${points}`;
  if (meta?.title) details += `;title=${encodeURIComponent(meta.title)}`;
  if (meta?.strandId) details += `;strand=${encodeURIComponent(meta.strandId)}`;
  return details;
}

function safeDecode(value: string | null): string | undefined {
  if (!value) return undefined;
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function parsePracticeLog(log: StudentActivityLog): PracticeLogEntry | null {
  if (log.action !== PRACTICE_ACTION) return null;
  const details = log.details || '';
  const readValue = (key: string) => {
    const match = details.match(new RegExp(`(?:^|;)${key}=([^;]+)`));
    return match ? match[1] : null;
  };

  const topicId = readValue('topic');
  if (!topicId) return null;

  const correct = Number(readValue('correct') ?? 0);
  const total = Number(readValue('total') ?? 0);
  const points = Number(readValue('points') ?? 0);
  if (!Number.isFinite(correct) || !Number.isFinite(total) || !Number.isFinite(points)) return null;
  if (total <= 0) return null;

  return {
    topicId,
    correct,
    total,
    points,
    timestamp: log.timestamp,
    title: safeDecode(readValue('title')),
    strandId: safeDecode(readValue('strand')),
  };
}

export function emptyPracticeSummary(): PracticeSummary {
  const byStrand: Record<string, StrandProgress> = {};
  for (const strand of STRANDS) {
    byStrand[strand.id] = {
      strandId: strand.id,
      attempts: 0,
      questionsAttempted: 0,
      questionsCorrect: 0,
      points: 0,
      accuracy: 0,
      topicsPracticed: 0,
      totalTopics: PRACTICE_TOPICS.filter((topic) => topic.strandId === strand.id).length,
    };
  }
  return {
    points: 0,
    sessions: 0,
    questionsAttempted: 0,
    questionsCorrect: 0,
    accuracy: 0,
    byTopic: {},
    byStrand,
    recent: [],
  };
}

export function summarizePractice(logs: StudentActivityLog[], studentId?: string): PracticeSummary {
  const summary = emptyPracticeSummary();
  if (!studentId) return summary;

  const entries = logs
    .filter((log) => log.studentId.toLowerCase() === studentId.toLowerCase())
    .map(parsePracticeLog)
    .filter((entry): entry is PracticeLogEntry => entry !== null)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const practicedByStrand: Record<string, Set<string>> = {};

  for (const entry of entries) {
    const topic = TOPIC_LOOKUP[entry.topicId];
    summary.sessions += 1;
    summary.points += entry.points;
    summary.questionsAttempted += entry.total;
    summary.questionsCorrect += entry.correct;

    const topicProgress = summary.byTopic[entry.topicId] ?? {
      attempts: 0,
      bestCorrect: 0,
      bestTotal: 0,
      points: 0,
      lastPracticedAt: entry.timestamp,
    };
    topicProgress.attempts += 1;
    topicProgress.points += entry.points;
    if (!topicProgress.lastPracticedAt || entry.timestamp > topicProgress.lastPracticedAt) {
      topicProgress.lastPracticedAt = entry.timestamp;
    }
    if (entry.correct > topicProgress.bestCorrect || (entry.correct === topicProgress.bestCorrect && entry.total > topicProgress.bestTotal)) {
      topicProgress.bestCorrect = entry.correct;
      topicProgress.bestTotal = entry.total;
    }
    summary.byTopic[entry.topicId] = topicProgress;

    const strandId = entry.strandId || topic?.strandId;
    const strandProgress = strandId ? summary.byStrand[strandId] : undefined;
    if (strandProgress && strandId) {
      strandProgress.attempts += 1;
      strandProgress.questionsAttempted += entry.total;
      strandProgress.questionsCorrect += entry.correct;
      strandProgress.points += entry.points;
      if (!practicedByStrand[strandId]) practicedByStrand[strandId] = new Set<string>();
      practicedByStrand[strandId].add(entry.topicId);
    }
  }

  for (const strandId of Object.keys(summary.byStrand)) {
    const strandProgress = summary.byStrand[strandId];
    strandProgress.accuracy = strandProgress.questionsAttempted > 0
      ? Math.round((strandProgress.questionsCorrect / strandProgress.questionsAttempted) * 100)
      : 0;
    strandProgress.topicsPracticed = practicedByStrand[strandId]?.size ?? 0;
  }

  summary.accuracy = summary.questionsAttempted > 0
    ? Math.round((summary.questionsCorrect / summary.questionsAttempted) * 100)
    : 0;
  summary.recent = entries.slice(0, 6);

  return summary;
}

export function topicTitle(topicId: string): string {
  return TOPIC_LOOKUP[topicId]?.title || topicId;
}

export function strandName(strandId: string): string {
  return STRAND_LOOKUP[strandId]?.name || strandId;
}

export function formatPracticeTimestamp(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return timestamp;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
