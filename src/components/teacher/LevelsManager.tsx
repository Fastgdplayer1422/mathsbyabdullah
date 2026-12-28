import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  CheckCircle2,
  Cloud,
  CloudOff,
  Eye,
  EyeOff,
  FileText,
  HelpCircle,
  Loader2,
  Lock,
  LockOpen,
  Pencil,
  Plus,
  Send,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { BIOMES, BIOME_LOOKUP, type BiomeAvailability } from '../../data/biomes';
import type { BiomesSyncState } from '../../hooks/useBiomes';
import {
  LEVEL_OPTION_COUNT,
  LEVEL_QUESTION_COUNT,
  PracticeLevel,
  SEED_LEVEL_IDS,
  comingSoonLabel,
  formatReleaseDate,
  isLevelReleased,
  normalizeDateString,
  orderLevels,
} from '../../data/practiceLevels';
import { PracticeQuestion, StrandId } from '../../data/practiceSyllabus';
import { LevelsSyncState } from '../../hooks/usePracticeLevels';
import { uploadAssignmentFileToStorage } from '../../hooks/usePortalStore';
import { PracticePreviewRole, UploadedFileMeta } from '../../types/portal';
import { readFileAsDataUrl } from '../../utils/fileHelpers';
import { normalizeExternalUrl } from '../../utils/formatters';

interface LevelsManagerProps {
  levels: PracticeLevel[];
  sync: LevelsSyncState;
  onSaveLevel: (level: PracticeLevel) => Promise<{ remote: boolean }>;
  onDeleteLevel: (level: PracticeLevel) => Promise<boolean | void>;
  onMoveLevel: (level: PracticeLevel, direction: -1 | 1) => Promise<boolean>;
  biomeAvailability: BiomeAvailability;
  biomesSync: BiomesSyncState;
  onSetBiomeAvailability: (biomeId: StrandId, available: boolean) => Promise<boolean>;
  onPreviewPractice: (role: PracticePreviewRole) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

interface QuestionDraft {
  id: string;
  prompt: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

interface EditorDraft {
  id: string;
  isNew: boolean;
  code: string;
  title: string;
  biomeId: StrandId;
  summary: string;
  questions: QuestionDraft[];
  videoUrl: string;
  worksheetUrl: string;
  releaseDate: string;
  published: boolean;
  sortOrder: number;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

const PREVIEW_ROLES: { id: PracticePreviewRole; label: string; detail: string }[] = [
  {
    id: 'guest',
    label: 'Guest',
    detail: 'Visitors get one free trial level, then the next node is a sign-in gate. Nothing is saved.',
  },
  {
    id: 'free',
    label: 'Free',
    detail: 'Signed-in free students keep account progress; the classroom workspace stays locked.',
  },
  {
    id: 'signed-in',
    label: 'Signed-In',
    detail: 'Signed-in students with full classroom workspace access.',
  },
];

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function blankQuestion(): QuestionDraft {
  return {
    id: createId('q'),
    prompt: '',
    options: Array.from({ length: LEVEL_OPTION_COUNT }, () => ''),
    answerIndex: 0,
    explanation: '',
  };
}

function suggestCode(levels: PracticeLevel[], biomeId: StrandId): string {
  const biome = BIOME_LOOKUP[biomeId];
  if (!biome) return 'N1';
  const inBiome = levels.filter((level) => level.biomeId === biomeId);
  const used = new Set(inBiome.map((level) => level.code.toUpperCase()));
  let index = inBiome.length + 1;
  while (used.has(`${biome.code}${index}`.toUpperCase())) index += 1;
  return `${biome.code}${index}`;
}

function draftFromLevel(level: PracticeLevel): EditorDraft {
  return {
    id: level.id,
    isNew: false,
    code: level.code,
    title: level.title,
    biomeId: level.biomeId,
    summary: level.summary,
    questions: Array.from({ length: LEVEL_QUESTION_COUNT }, (_, index) => {
      const question = level.questions[index];
      return {
        id: question?.id ?? createId('q'),
        prompt: question?.prompt ?? '',
        options: Array.from({ length: LEVEL_OPTION_COUNT }, (_, optionIndex) => question?.options[optionIndex] ?? ''),
        answerIndex: question?.answerIndex ?? 0,
        explanation: question?.explanation ?? '',
      };
    }),
    videoUrl: level.videoUrl,
    worksheetUrl: level.worksheetUrl,
    releaseDate: level.releaseDate ?? '',
    published: level.published,
    sortOrder: level.sortOrder,
  };
}

function blankDraft(levels: PracticeLevel[], defaultBiome: StrandId): EditorDraft {
  return {
    id: createId('level'),
    isNew: true,
    code: suggestCode(levels, defaultBiome),
    title: '',
    biomeId: defaultBiome,
    summary: '',
    questions: Array.from({ length: LEVEL_QUESTION_COUNT }, blankQuestion),
    videoUrl: '',
    worksheetUrl: '',
    releaseDate: '',
    published: true,
    sortOrder: 0,
  };
}

function buildLevelFromDraft(
  draft: EditorDraft,
  levels: PracticeLevel[],
): { level: PracticeLevel } | { error: string } {
  const code = draft.code.trim();
  const title = draft.title.trim();
  if (!code) return { error: 'Give the level a code, for example N4.' };
  if (!title) return { error: 'Give the level a title.' };
  if (draft.questions.length !== LEVEL_QUESTION_COUNT) {
    return { error: `A level needs exactly ${LEVEL_QUESTION_COUNT} questions.` };
  }

  const questions: PracticeQuestion[] = [];
  for (let index = 0; index < draft.questions.length; index += 1) {
    const question = draft.questions[index];
    const prompt = question.prompt.trim();
    const options = question.options.map((option) => option.trim());
    const explanation = question.explanation.trim();
    if (!prompt) return { error: `Question ${index + 1} needs a prompt.` };
    if (options.some((option) => !option)) {
      return { error: `Question ${index + 1} needs all four options filled in.` };
    }
    if (question.answerIndex < 0 || question.answerIndex >= options.length) {
      return { error: `Question ${index + 1} needs a correct answer selected.` };
    }
    if (!explanation) return { error: `Question ${index + 1} needs an explanation.` };
    questions.push({
      id: question.id || `${draft.id}-q${index + 1}`,
      prompt,
      options,
      answerIndex: question.answerIndex,
      explanation,
    });
  }

  const videoUrl = draft.videoUrl.trim() ? normalizeExternalUrl(draft.videoUrl) : '';
  if (draft.videoUrl.trim() && !videoUrl) return { error: 'The video link is not a valid web address.' };

  const worksheetUrl = draft.worksheetUrl.trim() ? normalizeExternalUrl(draft.worksheetUrl) : '';
  if (draft.worksheetUrl.trim() && !worksheetUrl) {
    return { error: 'The worksheet link is not a valid web address.' };
  }

  const releaseDate = normalizeDateString(draft.releaseDate);
  if (draft.releaseDate.trim() && !releaseDate) {
    return { error: 'The release date must look like YYYY-MM-DD.' };
  }

  const sortOrder = draft.isNew
    ? Math.max(0, ...levels.filter((level) => level.biomeId === draft.biomeId).map((level) => level.sortOrder)) + 1
    : draft.sortOrder;

  return {
    level: {
      id: draft.id,
      code,
      title,
      biomeId: draft.biomeId,
      summary: draft.summary.trim(),
      questions,
      videoUrl,
      worksheetUrl,
      releaseDate,
      published: draft.published,
      sortOrder,
      isCustom: !SEED_LEVEL_IDS.has(draft.id),
    },
  };
}

function statusFor(level: PracticeLevel): { label: string; className: string } {
  if (!level.published) {
    return { label: 'Draft', className: 'border-slate-300 text-slate-600 dark:border-slate-600 dark:text-slate-300' };
  }
  if (isLevelReleased(level)) {
    return {
      label: 'Live',
      className: 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300',
    };
  }
  return {
    label: 'Scheduled',
    className: 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300',
  };
}

const inputClass =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100';
const labelClass = 'block text-xs font-semibold text-slate-700 dark:text-slate-300';

export const LevelsManager: React.FC<LevelsManagerProps> = ({
  levels,
  sync,
  onSaveLevel,
  onDeleteLevel,
  onMoveLevel,
  biomeAvailability,
  biomesSync,
  onSetBiomeAvailability,
  onPreviewPractice,
  onNotify,
}) => {
  const [draft, setDraft] = useState<EditorDraft | null>(null);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<'video' | 'worksheet' | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [previewRole, setPreviewRole] = useState<PracticePreviewRole>('guest');
  const [nextDate, setNextDate] = useState('');
  const [releaseBusy, setReleaseBusy] = useState(false);
  const [biomeBusy, setBiomeBusy] = useState<StrandId | null>(null);
  const [movingLevelId, setMovingLevelId] = useState<string | null>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const worksheetInputRef = useRef<HTMLInputElement>(null);

  const ordered = useMemo(() => orderLevels(levels), [levels]);

  const nextPending = useMemo(
    () => ordered.find((level) => !isLevelReleased(level)) ?? null,
    [ordered],
  );

  const defaultBiome = useMemo<StrandId>(() => {
    const current = ordered.find((level) => isLevelReleased(level)) ?? ordered[0];
    return current?.biomeId ?? 'number';
  }, [ordered]);

  useEffect(() => {
    setNextDate(nextPending?.releaseDate ?? '');
  }, [nextPending?.id, nextPending?.releaseDate]);

  useEffect(() => {
    if (!draft) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) {
        setDraft(null);
        setEditorError(null);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [draft, saving]);

  const grouped = useMemo(
    () =>
      BIOMES.map((biome) => ({
        biome,
        levels: ordered.filter((level) => level.biomeId === biome.id),
      })).filter((entry) => entry.levels.length > 0),
    [ordered],
  );

  const openNewLevel = () => {
    setEditorError(null);
    setDraft(blankDraft(levels, defaultBiome));
  };

  const openEditLevel = (level: PracticeLevel) => {
    setEditorError(null);
    setDraft(draftFromLevel(level));
  };

  const closeEditor = () => {
    if (saving) return;
    setDraft(null);
    setEditorError(null);
  };

  const updateQuestion = (questionIndex: number, patch: Partial<QuestionDraft>) => {
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            questions: prev.questions.map((question, index) =>
              index === questionIndex ? { ...question, ...patch } : question,
            ),
          }
        : prev,
    );
  };

  const updateOption = (questionIndex: number, optionIndex: number, value: string) => {
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            questions: prev.questions.map((question, index) =>
              index === questionIndex
                ? {
                    ...question,
                    options: question.options.map((option, idx) => (idx === optionIndex ? value : option)),
                  }
                : question,
            ),
          }
        : prev,
    );
  };

  const handleSave = async () => {
    if (!draft) return;
    const result = buildLevelFromDraft(draft, levels);
    if ('error' in result) {
      setEditorError(result.error);
      return;
    }
    setSaving(true);
    setEditorError(null);
    try {
      const saved = await onSaveLevel(result.level);
      onNotify(
        saved.remote
          ? `${result.level.code} saved to the practice path`
          : `${result.level.code} could not be saved to Supabase — check your connection and try again.`,
        saved.remote ? 'success' : 'error',
      );
      if (saved.remote) setDraft(null);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (level: PracticeLevel) => {
    await onDeleteLevel(level);
    setDeleteTargetId(null);
    if (draft?.id === level.id) setDraft(null);
    onNotify(`${level.code} removed from the practice path`);
  };

  const handleToggleBiome = async (biomeId: StrandId) => {
    const biome = BIOME_LOOKUP[biomeId];
    const next = !(biomeAvailability[biomeId] ?? false);
    if (!biome) return;
    setBiomeBusy(biomeId);
    const ok = await onSetBiomeAvailability(biomeId, next);
    setBiomeBusy(null);
    if (!ok) {
      onNotify(`Could not update ${biome.name}. Check your connection and try again.`, 'error');
      return;
    }
    onNotify(
      next
        ? `${biome.name} is now open — students can play it on the path`
        : `${biome.name} is now blurred and locked for students`,
    );
  };

  const handleMoveLevel = async (level: PracticeLevel, direction: -1 | 1) => {
    setMovingLevelId(level.id);
    const ok = await onMoveLevel(level, direction);
    setMovingLevelId(null);
    if (!ok) onNotify(`Could not reorder ${level.code}. Check your connection and try again.`, 'error');
  };

  const handleUpload = async (kind: 'video' | 'worksheet', file: File) => {
    if (!draft) return;
    setUploading(kind);
    setEditorError(null);
    try {
      const fileData = await readFileAsDataUrl(file);
      const meta: UploadedFileMeta = {
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type || 'application/octet-stream',
        fileData,
        uploadedAt: new Date().toISOString(),
      };
      const uploaded = await uploadAssignmentFileToStorage(`practice-${draft.id}`, meta);
      setDraft((prev) =>
        prev
          ? {
              ...prev,
              [kind === 'video' ? 'videoUrl' : 'worksheetUrl']: uploaded.fileUrl,
            }
          : prev,
      );
      onNotify(`${kind === 'video' ? 'Video' : 'Worksheet'} uploaded`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Upload failed';
      setEditorError(
        `${kind === 'video' ? 'Video' : 'Worksheet'} upload failed — paste a direct link instead. (${message})`,
      );
    } finally {
      setUploading(null);
    }
  };

  const saveNextReleaseDate = async (mode: 'scheduled' | 'now') => {
    if (!nextPending) return;
    if (mode === 'scheduled') {
      const date = nextDate.trim() ? normalizeDateString(nextDate) : null;
      if (nextDate.trim() && !date) {
        onNotify('Use a YYYY-MM-DD date for the release.', 'error');
        return;
      }
      setReleaseBusy(true);
      try {
        const result = await onSaveLevel({ ...nextPending, published: true, releaseDate: date });
        onNotify(
          result.remote
            ? `${nextPending.code} release date saved`
            : `${nextPending.code} release date saved on this device`,
        );
      } finally {
        setReleaseBusy(false);
      }
      return;
    }
    setReleaseBusy(true);
    try {
      const result = await onSaveLevel({ ...nextPending, published: true, releaseDate: null });
      onNotify(
        result.remote
          ? `${nextPending.code} is live now`
          : `${nextPending.code} is live on this device`,
      );
    } finally {
      setReleaseBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
            Teacher Admin Control Panel · Practice Levels
          </p>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
            Build the practice path
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Every level is a node on the student path. Attach five MCQs, a 5-minute video and a worksheet,
            then publish now or schedule the release date for the next stop.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold ${
              sync === 'cloud'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300'
                : sync === 'loading'
                  ? 'border-slate-200 bg-white text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
                  : 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300'
            }`}
          >
            {sync === 'cloud' ? (
              <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
            ) : sync === 'loading' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <CloudOff className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {sync === 'cloud'
                ? 'Synced to Supabase'
                : sync === 'loading'
                  ? 'Checking cloud sync…'
                  : 'Supabase unreachable — changes not saved'}
            </span>
          </span>
          <button
            type="button"
            onClick={openNewLevel}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New Level</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Next level release controller */}
        <section
          aria-labelledby="next-release-heading"
          className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6"
        >
          <h3
            id="next-release-heading"
            className="flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-slate-100"
          >
            <CalendarClock className="h-4 w-4 text-indigo-500" aria-hidden="true" />
            <span>Next level in the queue</span>
          </h3>
          {nextPending ? (
            <>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                The first level students cannot play yet is{' '}
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  <span className="font-mono">{nextPending.code}</span> · {nextPending.title}
                </span>
                . On the map it shows as a <span className="font-mono">?</span> node reading &ldquo;
                {comingSoonLabel(nextPending)}&rdquo;.
              </p>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <label htmlFor="next-release-date" className={labelClass}>
                    Release date (optional)
                  </label>
                  <input
                    id="next-release-date"
                    type="date"
                    value={nextDate}
                    onChange={(event) => setNextDate(event.target.value)}
                    className={`${inputClass} mt-1.5`}
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={releaseBusy}
                    onClick={() => void saveNextReleaseDate('scheduled')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-400 hover:text-indigo-700 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                  >
                    {releaseBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>Save date</span>
                  </button>
                  <button
                    type="button"
                    disabled={releaseBusy}
                    onClick={() => void saveNextReleaseDate('now')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-500 disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Publish now</span>
                  </button>
                </div>
              </div>
              {nextPending.releaseDate && nextPending.published && (
                <p className="mt-3 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Scheduled for {formatReleaseDate(nextPending.releaseDate)}. Students see it automatically on
                  that date.
                </p>
              )}
            </>
          ) : (
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Every level in the queue is published and released. Add a new level to create the next &ldquo;?&rdquo;
              node.
            </p>
          )}
        </section>

        {/* Preview as role */}
        <section
          aria-labelledby="preview-role-heading"
          className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6"
        >
          <h3
            id="preview-role-heading"
            className="flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-slate-100"
          >
            <Eye className="h-4 w-4 text-teal-500" aria-hidden="true" />
            <span>Preview the path as</span>
          </h3>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Preview role">
            {PREVIEW_ROLES.map((role) => {
              const active = previewRole === role.id;
              return (
                <button
                  key={role.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPreviewRole(role.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-slate-900 text-white dark:bg-indigo-600'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300'
                  }`}
                >
                  {role.label}
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {PREVIEW_ROLES.find((role) => role.id === previewRole)?.detail}
          </p>
          <button
            type="button"
            onClick={() => onPreviewPractice(previewRole)}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-500"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open practice preview</span>
          </button>
        </section>
      </div>

      {/* Level library */}
      <section aria-labelledby="level-library-heading" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3
              id="level-library-heading"
              className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100"
            >
              Level library
            </h3>
            <p className="mt-0.5 max-w-3xl text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {ordered.length} levels across {grouped.length} {grouped.length === 1 ? 'biome' : 'biomes'}. Built-in
              levels can be edited, reordered or removed — changes sync to Supabase for every student. A biome
              you keep closed stays on the student path, blurred and locked, instead of disappearing.
            </p>
          </div>
        </div>

        {biomesSync === 'error' && (
          <p
            role="status"
            className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-[11px] font-medium text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300"
          >
            Biome availability couldn&apos;t be read from Supabase right now — the switches below may show
            defaults until the connection returns.
          </p>
        )}

        {grouped.map(({ biome, levels: biomeLevels }) => {
          const BiomeIcon = biome.icon;
          const available = biomeAvailability[biome.id] ?? false;
          const busy = biomeBusy === biome.id;
          return (
            <div
              key={biome.id}
              className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800 sm:px-5">
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-lg border"
                    style={{
                      borderColor: `${biome.accent}55`,
                      backgroundColor: `${biome.accent}1A`,
                      color: biome.accent,
                    }}
                    aria-hidden="true"
                  >
                    <BiomeIcon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                      Biome {biome.order + 1} · {biome.code}
                    </p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{biome.name}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-[11px] font-medium text-slate-500 tabular-nums dark:text-slate-400">
                    {biomeLevels.filter((level) => isLevelReleased(level)).length}/{biomeLevels.length} live
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={available}
                    aria-label={`${biome.name} available to students`}
                    disabled={busy}
                    onClick={() => void handleToggleBiome(biome.id)}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60 ${
                      available
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                        : 'border-slate-300 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300'
                    }`}
                  >
                    {busy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : available ? (
                      <LockOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{available ? 'Open to students' : 'Blurred — coming soon'}</span>
                    <span
                      aria-hidden="true"
                      className={`relative h-4 w-7 rounded-full transition-colors ${
                        available ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${
                          available ? 'left-3.5' : 'left-0.5'
                        }`}
                      />
                    </span>
                  </button>
                </div>
              </div>

              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {biomeLevels.map((level, index) => {
                  const status = statusFor(level);
                  const confirming = deleteTargetId === level.id;
                  const moving = movingLevelId === level.id;
                  return (
                    <li key={level.id} className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5">
                      <span className="inline-flex h-8 min-w-10 items-center justify-center rounded-lg bg-slate-100 px-2 font-mono text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        {level.code}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {level.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <HelpCircle className="h-3 w-3" aria-hidden="true" />
                            {level.questions.length} MCQs
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Video className="h-3 w-3" aria-hidden="true" />
                            {level.videoUrl ? 'Video attached' : 'No video'}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <FileText className="h-3 w-3" aria-hidden="true" />
                            {level.worksheetUrl ? 'Worksheet attached' : 'No worksheet'}
                          </span>
                          {level.releaseDate && (
                            <span className="inline-flex items-center gap-1">
                              <CalendarClock className="h-3 w-3" aria-hidden="true" />
                              {formatReleaseDate(level.releaseDate)}
                            </span>
                          )}
                          {!SEED_LEVEL_IDS.has(level.id) && (
                            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                              Custom
                            </span>
                          )}
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${status.className}`}
                      >
                        {level.published ? (
                          status.label === 'Live' ? (
                            <Eye className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <CalendarClock className="h-3 w-3" aria-hidden="true" />
                          )
                        ) : (
                          <EyeOff className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>{status.label}</span>
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleMoveLevel(level, -1)}
                          disabled={moving || index === 0}
                          aria-label={`Move ${level.code} earlier in the queue`}
                          className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition-colors hover:border-indigo-400 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleMoveLevel(level, 1)}
                          disabled={moving || index === biomeLevels.length - 1}
                          aria-label={`Move ${level.code} later in the queue`}
                          className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition-colors hover:border-indigo-400 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditLevel(level)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition-colors hover:border-indigo-400 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                        >
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        {confirming ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void handleDelete(level)}
                              className="rounded-lg bg-red-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-red-700"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTargetId(null)}
                              className="rounded-lg px-2 py-1.5 text-[11px] font-medium text-slate-500 hover:text-slate-800 dark:hover:text-white"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeleteTargetId(level.id)}
                            aria-label={`Remove ${level.code} ${level.title}`}
                            className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition-colors hover:border-red-300 hover:text-red-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}

        {ordered.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center dark:border-slate-700">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">No levels on the path yet</p>
            <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              Create the first level and students will see it immediately at the top of the path.
            </p>
            <button
              type="button"
              onClick={openNewLevel}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New Level</span>
            </button>
          </div>
        )}
      </section>

      {/* Editor drawer */}
      {draft && (
        <div
          className="fixed inset-0 z-[80] flex justify-end bg-slate-950/60 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeEditor();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="level-editor-title"
            className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl dark:bg-slate-900"
          >
            <header className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800 sm:px-6">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">
                  {draft.isNew ? 'New level' : 'Edit level'}
                </p>
                <h2
                  id="level-editor-title"
                  className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100"
                >
                  {draft.isNew ? 'Add a level to the path' : `${draft.code} · ${draft.title || 'Untitled level'}`}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeEditor}
                aria-label="Close level editor"
                className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </header>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                void handleSave();
              }}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="level-code" className={labelClass}>
                      Level code
                    </label>
                    <input
                      id="level-code"
                      value={draft.code}
                      onChange={(event) => setDraft({ ...draft, code: event.target.value })}
                      placeholder="N4"
                      className={`${inputClass} mt-1.5 font-mono`}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="level-title" className={labelClass}>
                      Title
                    </label>
                    <input
                      id="level-title"
                      value={draft.title}
                      onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                      placeholder="e.g. Upper & lower bounds"
                      className={`${inputClass} mt-1.5`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="level-biome" className={labelClass}>
                      Biome
                    </label>
                    <select
                      id="level-biome"
                      value={draft.biomeId}
                      onChange={(event) => {
                        const biomeId = event.target.value as StrandId;
                        setDraft((prev) =>
                          prev
                            ? {
                                ...prev,
                                biomeId,
                                code: prev.isNew ? suggestCode(levels, biomeId) : prev.code,
                              }
                            : prev,
                        );
                      }}
                      className={`${inputClass} mt-1.5`}
                    >
                      {BIOMES.map((biome) => (
                        <option key={biome.id} value={biome.id}>
                          Biome {biome.order + 1} · {biome.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="level-release" className={labelClass}>
                      Release date (optional)
                    </label>
                    <input
                      id="level-release"
                      type="date"
                      value={draft.releaseDate}
                      onChange={(event) => setDraft({ ...draft, releaseDate: event.target.value })}
                      className={`${inputClass} mt-1.5`}
                    />
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      Leave empty to publish immediately. A future date turns the node into &ldquo;Coming on …&rdquo;.
                    </p>
                  </div>
                </div>

                <div>
                  <label htmlFor="level-summary" className={labelClass}>
                    Summary (optional)
                  </label>
                  <textarea
                    id="level-summary"
                    value={draft.summary}
                    onChange={(event) => setDraft({ ...draft, summary: event.target.value })}
                    rows={2}
                    placeholder="One line on what this level covers."
                    className={`${inputClass} mt-1.5`}
                  />
                </div>

                <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 px-3.5 py-2.5 dark:border-slate-700">
                  <input
                    type="checkbox"
                    checked={draft.published}
                    onChange={(event) => setDraft({ ...draft, published: event.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600"
                  />
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Published — visible on the path
                  </span>
                </label>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                    <label htmlFor="level-video" className={`${labelClass} flex items-center gap-1.5`}>
                      <Video className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>5-minute video</span>
                    </label>
                    <input
                      id="level-video"
                      value={draft.videoUrl}
                      onChange={(event) => setDraft({ ...draft, videoUrl: event.target.value })}
                      placeholder="YouTube, Vimeo or .mp4 link"
                      className={`${inputClass} mt-1.5`}
                    />
                    <input
                      ref={videoInputRef}
                      type="file"
                      accept="video/*"
                      className="sr-only"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void handleUpload('video', file);
                        event.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      disabled={uploading !== null}
                      onClick={() => videoInputRef.current?.click()}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 transition-colors hover:border-indigo-400 hover:text-indigo-700 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                    >
                      {uploading === 'video' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{uploading === 'video' ? 'Uploading…' : 'Upload video file'}</span>
                    </button>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                    <label htmlFor="level-worksheet" className={`${labelClass} flex items-center gap-1.5`}>
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Practice worksheet</span>
                    </label>
                    <input
                      id="level-worksheet"
                      value={draft.worksheetUrl}
                      onChange={(event) => setDraft({ ...draft, worksheetUrl: event.target.value })}
                      placeholder="PDF link or file upload"
                      className={`${inputClass} mt-1.5`}
                    />
                    <input
                      ref={worksheetInputRef}
                      type="file"
                      accept=".pdf,application/pdf"
                      className="sr-only"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void handleUpload('worksheet', file);
                        event.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      disabled={uploading !== null}
                      onClick={() => worksheetInputRef.current?.click()}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 transition-colors hover:border-indigo-400 hover:text-indigo-700 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                    >
                      {uploading === 'worksheet' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{uploading === 'worksheet' ? 'Uploading…' : 'Upload PDF worksheet'}</span>
                    </button>
                  </div>
                </div>

                <fieldset className="space-y-4">
                  <legend className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    MCQ questions ({LEVEL_QUESTION_COUNT})
                  </legend>
                  {draft.questions.map((question, questionIndex) => (
                    <div
                      key={question.id}
                      className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor={`q-${questionIndex}-prompt`}
                          className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400"
                        >
                          Question {questionIndex + 1}
                        </label>
                      </div>
                      <textarea
                        id={`q-${questionIndex}-prompt`}
                        value={question.prompt}
                        onChange={(event) => updateQuestion(questionIndex, { prompt: event.target.value })}
                        rows={2}
                        placeholder="Type the question students will see."
                        className={inputClass}
                      />
                      <fieldset className="space-y-2">
                        <legend className="sr-only">Options for question {questionIndex + 1}</legend>
                        {question.options.map((option, optionIndex) => {
                          const inputId = `q-${questionIndex}-opt-${optionIndex}`;
                          const isCorrect = question.answerIndex === optionIndex;
                          return (
                            <div key={optionIndex} className="flex items-center gap-2">
                              <input
                                type="radio"
                                id={`q-${questionIndex}-correct-${optionIndex}`}
                                name={`q-${questionIndex}-correct`}
                                checked={isCorrect}
                                onChange={() => updateQuestion(questionIndex, { answerIndex: optionIndex })}
                                className="h-4 w-4 shrink-0 accent-indigo-600"
                              />
                              <label
                                htmlFor={`q-${questionIndex}-correct-${optionIndex}`}
                                className="sr-only"
                              >
                                Mark option {OPTION_LETTERS[optionIndex]} as the correct answer
                              </label>
                              <label
                                htmlFor={inputId}
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-[11px] font-bold ${
                                  isCorrect
                                    ? 'border-emerald-400 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                                    : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400'
                                }`}
                              >
                                {OPTION_LETTERS[optionIndex]}
                              </label>
                              <input
                                id={inputId}
                                value={option}
                                onChange={(event) => updateOption(questionIndex, optionIndex, event.target.value)}
                                placeholder={`Option ${OPTION_LETTERS[optionIndex]}`}
                                className={inputClass}
                              />
                            </div>
                          );
                        })}
                      </fieldset>
                      <textarea
                        aria-label={`Explanation for question ${questionIndex + 1}`}
                        value={question.explanation}
                        onChange={(event) => updateQuestion(questionIndex, { explanation: event.target.value })}
                        rows={2}
                        placeholder="Explain why the correct answer is right."
                        className={inputClass}
                      />
                    </div>
                  ))}
                </fieldset>

                {editorError && (
                  <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                    {editorError}
                  </p>
                )}
              </div>

              <footer className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800 sm:px-6">
                <button
                  type="button"
                  onClick={closeEditor}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-400 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading !== null}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-500 disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                  <span>{saving ? 'Saving…' : 'Save level'}</span>
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
