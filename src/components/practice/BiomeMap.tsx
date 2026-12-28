import React, { useMemo, useState } from 'react';
import {
  Check,
  CircleHelp,
  CirclePlay,
  FileText,
  Lock,
  LogIn,
  Search,
  Star,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { Biome } from '../../data/biomes';
import {
  BiomePath,
  PathNode,
  PracticeLevel,
  PracticePath,
  isLevelReleased,
} from '../../data/practiceLevels';
import {
  LevelProgress,
  WEEKLY_VIDEO_QUOTA,
  WEEKLY_WORKSHEET_QUOTA,
} from '../../hooks/useLevelProgress';

const NODE_SIZE = 76;
const ROW_HEIGHT = 156;
const TOP_PADDING = 48;
const BOTTOM_PADDING = 64;
const COLUMN_OFFSETS = [0, 16, 0, -16];

interface BiomeMapProps {
  levels: PracticeLevel[];
  levelsLoading: boolean;
  path: PracticePath;
  progress: LevelProgress;
  xp: number;
  isGuest: boolean;
  onOpenLevel: (levelId: string) => void;
  onGuestGate: () => void;
  onSignIn: () => void;
}

interface PathPoint {
  node: PathNode;
  x: number;
  y: number;
}

function buildSpine(points: { x: number; y: number }[]): string {
  if (points.length < 2) return '';
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i += 1) {
    const from = points[i - 1];
    const to = points[i];
    const midY = (from.y + to.y) / 2;
    d += ` C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${to.y}`;
  }
  return d;
}

function layoutPoints(nodes: PathNode[]): { points: PathPoint[]; height: number } {
  const points: PathPoint[] = nodes.map((node, index) => ({
    node,
    x: 50 + COLUMN_OFFSETS[index % COLUMN_OFFSETS.length],
    y: TOP_PADDING + index * ROW_HEIGHT,
  }));
  const lastY = points.length > 0 ? points[points.length - 1].y : TOP_PADDING;
  return { points, height: lastY + NODE_SIZE / 2 + BOTTOM_PADDING };
}

const STAR_SLOTS = [0, 1, 2];

interface PathNodeViewProps {
  point: PathPoint;
  biome: Biome;
  isGuest: boolean;
  onOpen: (levelId: string) => void;
  onGuestGate: () => void;
}

const PathNodeView: React.FC<PathNodeViewProps> = ({ point, biome, isGuest, onOpen, onGuestGate }) => {
  const { node, x, y } = point;
  const { level, state, stars } = node;

  const nodeStyle: React.CSSProperties =
    state === 'completed'
      ? {
          backgroundColor: biome.accent,
          borderColor: biome.accent,
          color: '#06101C',
          boxShadow: `0 12px 26px -12px ${biome.accent}B3, inset 0 -3px 0 rgba(0,0,0,0.18)`,
        }
      : state === 'active'
        ? {
            backgroundColor: '#0E1626',
            borderColor: biome.accent,
            color: '#FFFFFF',
            boxShadow: `0 0 0 5px ${biome.accent}1F, 0 0 34px ${biome.accent}59`,
          }
        : state === 'coming-soon'
          ? {
              backgroundColor: 'rgba(255,255,255,0.02)',
              borderColor: 'rgba(148,163,184,0.35)',
              color: '#94A3B8',
              borderStyle: 'dashed',
            }
          : state === 'guest-gate'
            ? {
                backgroundColor: '#0B1220',
                borderColor: `${biome.accent}80`,
                color: biome.accent,
                boxShadow: `0 0 0 5px ${biome.accent}12`,
              }
            : {
                backgroundColor: '#0B1220',
                borderColor: 'rgba(255,255,255,0.08)',
                color: '#475569',
              };

  const ariaLabel =
    state === 'completed'
      ? `${level.code} ${level.title}, completed with ${stars} of 3 stars. Replay this level.`
      : state === 'active'
        ? isGuest
          ? `${level.code} ${level.title}, free trial level. Try it now.`
          : `${level.code} ${level.title}, ready to start.`
        : state === 'coming-soon'
          ? `${node.caption ?? 'Coming soon'}. This level is not available yet.`
          : state === 'guest-gate'
            ? `${level.code} ${level.title}. Sign in or create a free account to continue.`
            : `${level.code} ${level.title}, locked. Pass the previous level to unlock.`;

  const handleClick = () => {
    if (state === 'completed' || state === 'active') {
      onOpen(level.id);
      return;
    }
    if (state === 'guest-gate') onGuestGate();
  };

  const interactive = state === 'completed' || state === 'active' || state === 'guest-gate';

  return (
    <li
      className="absolute flex w-[180px] -translate-x-1/2 flex-col items-center"
      style={{ left: `${x}%`, top: `${y - NODE_SIZE / 2}px` }}
    >
      <button
        type="button"
        disabled={!interactive}
        aria-label={ariaLabel}
        onClick={handleClick}
        className={`relative flex h-[76px] w-[76px] items-center justify-center rounded-full border-2 transition-transform duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070B14] ${
          interactive ? 'hover:scale-105 active:scale-95' : 'cursor-not-allowed'
        }`}
        style={nodeStyle}
      >
        {state === 'active' && (
          <span
            aria-hidden="true"
            className="level-node-ping pointer-events-none absolute -inset-1 rounded-full border-2"
            style={{ borderColor: `${biome.accent}66` }}
          />
        )}
        {state === 'completed' && <Check className="h-8 w-8" strokeWidth={3} aria-hidden="true" />}
        {state === 'active' && (
          <span className="font-mono text-sm font-bold tracking-tight">{level.code}</span>
        )}
        {state === 'locked' && <Lock className="h-5 w-5" aria-hidden="true" />}
        {state === 'coming-soon' && <CircleHelp className="h-7 w-7" aria-hidden="true" />}
        {state === 'guest-gate' && <LogIn className="h-6 w-6" aria-hidden="true" />}
      </button>

      {state === 'completed' && (
        <span className="mt-1.5 flex items-center gap-0.5" aria-hidden="true">
          {STAR_SLOTS.map((slot) => {
            const earned = slot < stars;
            return (
              <Star
                key={slot}
                className="h-3 w-3"
                style={{
                  color: earned ? '#FBBF24' : '#334155',
                  fill: earned ? '#FBBF24' : 'transparent',
                }}
              />
            );
          })}
        </span>
      )}
      {state === 'active' && (
        <span
          className="mt-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#06101C]"
          style={{ backgroundColor: biome.accent }}
        >
          {isGuest ? 'Try it' : 'Start'}
        </span>
      )}
      {state === 'locked' && (
        <span className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-600">
          Locked
        </span>
      )}

      {state === 'coming-soon' ? (
        <span className="mt-2 inline-flex max-w-[172px] items-center justify-center rounded-full border border-white/10 bg-white/[0.02] px-3 py-1 text-center text-[11px] font-semibold leading-snug text-slate-400">
          {node.caption ?? 'Coming soon'}
        </span>
      ) : state === 'guest-gate' ? (
        <span
          className="mt-2 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em]"
          style={{ backgroundColor: `${biome.accent}1F`, color: biome.accent }}
        >
          {node.caption ?? 'Sign in to continue'}
        </span>
      ) : (
        <span
          className={`mt-1.5 line-clamp-2 text-center text-[11px] leading-snug ${
            state === 'active'
              ? 'font-semibold text-slate-100'
              : state === 'completed'
                ? 'font-medium text-slate-300'
                : 'font-medium text-slate-500'
          }`}
        >
          <span className="font-mono">{level.code}</span> · {level.title}
        </span>
      )}
    </li>
  );
};

interface BiomeSectionProps {
  entry: BiomePath;
  isGuest: boolean;
  visibleNodes: PathNode[];
  onOpenLevel: (levelId: string) => void;
  onGuestGate: () => void;
  onSignIn: () => void;
}

const BiomeSection: React.FC<BiomeSectionProps> = ({
  entry,
  isGuest,
  visibleNodes,
  onOpenLevel,
  onGuestGate,
  onSignIn,
}) => {
  const { biome } = entry;
  const BiomeIcon = biome.icon;
  const { points, height } = layoutPoints(visibleNodes);

  const spinePoints = points.map((point) => ({ x: point.x, y: point.y }));
  const fullPath = buildSpine(spinePoints);

  let lastCompletedIndex = -1;
  points.forEach((point, index) => {
    if (point.node.state === 'completed') lastCompletedIndex = index;
  });
  const donePath = lastCompletedIndex >= 1 ? buildSpine(points.slice(0, lastCompletedIndex + 1)) : '';

  const headingId = `biome-${biome.id}-heading`;

  return (
    <section aria-labelledby={headingId} className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-72"
        style={{
          background: `radial-gradient(60% 100% at 50% 0%, ${biome.accent}1C 0%, transparent 72%)`,
        }}
      />

      <header className="relative flex flex-col items-center text-center">
        <span
          className="flex h-12 w-12 items-center justify-center rounded-2xl border"
          style={{
            borderColor: `${biome.accent}40`,
            backgroundColor: `${biome.accent}14`,
            color: biome.accent,
          }}
          aria-hidden="true"
        >
          <BiomeIcon className="h-5 w-5" />
        </span>
        <p className="mt-3 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500">
          Biome {biome.order + 1} · {biome.code}
        </p>
        <h2
          id={headingId}
          className="mt-1 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl"
        >
          {biome.name}
        </h2>
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-400 text-pretty">{biome.blurb}</p>
        <span
          className="mt-3 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold tabular-nums"
          style={{
            borderColor: `${biome.accent}33`,
            backgroundColor: `${biome.accent}14`,
            color: biome.accent,
          }}
        >
          {entry.cleared}/{Math.max(entry.totalReleased, entry.cleared)} cleared
        </span>
      </header>

      {entry.guestLocked && (
        <div className="mx-auto mt-5 flex max-w-md flex-col items-center gap-2 rounded-2xl border border-white/10 bg-[#0A1020]/80 px-5 py-4 text-center">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign in to unlock {biome.name}</span>
          </span>
          <p className="text-[11px] leading-relaxed text-slate-400">
            You&apos;re viewing as a guest, so this biome stays closed until you have an account.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:border-white/35 hover:bg-white/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign In / Sign Up</span>
          </button>
        </div>
      )}

      {visibleNodes.length > 0 && (
        <div className="relative mt-4" style={{ height }}>
          <svg
            aria-hidden="true"
            className="absolute inset-0 h-full w-full"
            viewBox={`0 0 100 ${height}`}
            preserveAspectRatio="none"
            fill="none"
          >
            <path
              d={fullPath}
              stroke={biome.accent}
              strokeOpacity={0.2}
              strokeWidth={4}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
            {donePath && (
              <path
                d={donePath}
                stroke={biome.accent}
                strokeOpacity={0.9}
                strokeWidth={4}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            )}
          </svg>

          <ol aria-label={`${biome.name} levels`}>
            {points.map((point) => (
              <PathNodeView
                key={point.node.level.id}
                point={point}
                biome={biome}
                isGuest={isGuest}
                onOpen={onOpenLevel}
                onGuestGate={onGuestGate}
              />
            ))}
          </ol>
        </div>
      )}
    </section>
  );
};

interface FrostedBiomeProps {
  entry: BiomePath;
}

const FrostedBiome: React.FC<FrostedBiomeProps> = ({ entry }) => {
  const { biome } = entry;
  const BiomeIcon = biome.icon;
  const headingId = `biome-${biome.id}-heading`;
  const previewNodes = entry.nodes.slice(0, 3);

  return (
    <section
      aria-labelledby={headingId}
      className="relative overflow-hidden rounded-3xl border border-white/[0.06] bg-[#080D18]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none select-none px-6 pb-10 pt-8 blur-md saturate-50"
      >
        <div className="flex flex-col items-center text-center">
          <span
            className="flex h-12 w-12 items-center justify-center rounded-2xl border"
            style={{
              borderColor: `${biome.accent}40`,
              backgroundColor: `${biome.accent}14`,
              color: biome.accent,
            }}
          >
            <BiomeIcon className="h-5 w-5" />
          </span>
          <p className="mt-3 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500">
            Biome {biome.order + 1} · {biome.code}
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            {biome.name}
          </p>
        </div>
        <div className="mt-8 space-y-7">
          {previewNodes.map((node, index) => (
            <div
              key={node.level.id}
              className={`flex items-center gap-3 ${index % 2 === 0 ? 'justify-center' : 'justify-center pl-10'}`}
            >
              <span
                className="flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-full border-2 border-white/10 bg-[#0B1220] font-mono text-sm font-bold text-slate-500"
                style={{ borderColor: `${biome.accent}40` }}
              >
                {node.level.code}
              </span>
              <span className="text-xs font-medium text-slate-500">{node.level.title}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#070B14]/55 px-6 text-center">
        <span
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-[#0B1220] text-slate-300"
          aria-hidden="true"
        >
          <Lock className="h-5 w-5" />
        </span>
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500">
          Biome {biome.order + 1} · {biome.code}
        </p>
        <h2
          id={headingId}
          className="font-display text-2xl font-extrabold tracking-tight text-slate-200 sm:text-3xl"
        >
          {biome.name}
        </h2>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-[11px] font-semibold text-slate-300">
          <Lock className="h-3 w-3" aria-hidden="true" />
          <span>Coming soon — locked by your tutor</span>
        </span>
        <p className="max-w-xs text-[11px] leading-relaxed text-slate-500">
          This biome opens the moment your tutor makes it available. It stays on the path so you can
          see where you&apos;re heading.
        </p>
      </div>
    </section>
  );
};

export const BiomeMap: React.FC<BiomeMapProps> = ({
  levels,
  levelsLoading,
  path,
  progress,
  xp,
  isGuest,
  onOpenLevel,
  onGuestGate,
  onSignIn,
}) => {
  const [query, setQuery] = useState('');
  const normalizedQuery = query.trim().toLowerCase();
  const isFiltering = normalizedQuery.length > 0;

  const releasedTotal = useMemo(
    () => levels.filter((level) => isLevelReleased(level)).length,
    [levels],
  );

  const sections = useMemo(
    () =>
      path.biomes.map((entry) => {
        const visibleNodes = isFiltering
          ? entry.nodes.filter((node) =>
              [node.level.code, node.level.title, node.level.summary, entry.biome.name].some((text) =>
                text.toLowerCase().includes(normalizedQuery),
              ),
            )
          : entry.nodes;
        return { entry, visibleNodes };
      }),
    [path.biomes, isFiltering, normalizedQuery],
  );

  const playableSections = sections.filter(
    ({ entry }) => !entry.locked && !entry.guestLocked && entry.nodes.length > 0,
  );
  const matchCount = playableSections.reduce((sum, { visibleNodes }) => sum + visibleNodes.length, 0);
  const hasAnyLevels = path.biomes.some((entry) => entry.totalLevels > 0);

  const videosLeft = progress.videosLeft;
  const worksheetsLeft = progress.worksheetsLeft;

  return (
    <div className="mx-auto w-full max-w-[960px] px-4 pb-24 sm:px-6">
      {/* HUD */}
      <header className="-mx-4 border-b border-white/[0.06] bg-[#070B14]/85 px-4 sm:-mx-6 sm:px-6">
        <div className="flex max-w-[912px] flex-wrap items-center gap-2.5 py-3.5 sm:gap-3">
          <div className="relative min-w-[200px] flex-1">
            <label htmlFor="practice-search" className="sr-only">
              Search levels across the path
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
              aria-hidden="true"
            />
            <input
              id="practice-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search levels across the path"
              className="w-full rounded-full border border-white/10 bg-white/[0.04] py-2.5 pl-10 pr-9 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus:border-indigo-400/70 focus:outline-none focus:ring-1 focus:ring-indigo-400/60"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/25 bg-indigo-400/10 px-3 py-1.5 text-[11px] font-bold text-indigo-200 tabular-nums">
              <Zap className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{xp} XP</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold text-slate-200 tabular-nums">
              <Trophy className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              <span>
                {Math.min(progress.levelsCompleted, releasedTotal)}/{releasedTotal} levels
              </span>
            </span>
            <span
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px] font-semibold tabular-nums ${
                videosLeft === 0
                  ? 'border-amber-400/30 bg-amber-400/10 text-amber-200'
                  : 'border-white/10 bg-white/[0.04] text-slate-300'
              }`}
            >
              <CirclePlay className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                Videos: {videosLeft}/{WEEKLY_VIDEO_QUOTA} left this week
              </span>
            </span>
            <span
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px] font-semibold tabular-nums ${
                worksheetsLeft === 0
                  ? 'border-amber-400/30 bg-amber-400/10 text-amber-200'
                  : 'border-white/10 bg-white/[0.04] text-slate-300'
              }`}
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                Worksheets: {worksheetsLeft}/{WEEKLY_WORKSHEET_QUOTA} left this week
              </span>
            </span>
          </div>
        </div>
      </header>

      <div id="practice-path" className="scroll-mt-24 pt-8 text-center sm:pt-10">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-indigo-300/80">
          Cambridge IGCSE Mathematics 0580
        </p>
        <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl text-balance">
          Your practice path
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-400 text-pretty">
          Five quick questions per level. Score at least 4 to clear a level and unlock the next stop on
          the path.
        </p>
      </div>

      {progress.sync === 'error' && (
        <p
          role="status"
          className="mx-auto mt-5 max-w-md rounded-2xl border border-amber-400/25 bg-amber-400/[0.08] px-4 py-2.5 text-center text-[11px] font-medium text-amber-200"
        >
          We couldn&apos;t reach your saved progress just now. Answers still work on this screen, but
          this session may not sync until the connection returns.
        </p>
      )}

      {isFiltering && matchCount === 0 ? (
        <div className="mx-auto mt-10 max-w-md rounded-3xl border border-white/[0.08] bg-[#0A0F1B] px-6 py-12 text-center">
          <h2 className="font-display text-lg font-bold text-white">No levels match that search</h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-slate-400">
            Try a different keyword — for example &ldquo;circle&rdquo;, &ldquo;ratio&rdquo; or a level code.
          </p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-white/30 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear search</span>
          </button>
        </div>
      ) : !hasAnyLevels ? (
        <div className="mx-auto mt-10 max-w-md rounded-3xl border border-white/[0.08] bg-[#0A0F1B] px-6 py-12 text-center">
          <h2 className="font-display text-lg font-bold text-white">
            {levelsLoading ? 'Loading your path…' : 'The path is being prepared'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-slate-400">
            {levelsLoading
              ? 'Fetching the levels your tutor has published.'
              : 'Your tutor has not published any levels yet. Check back soon.'}
          </p>
        </div>
      ) : (
        <div id="practice-path-sections" className="mt-10 space-y-16 sm:mt-12 sm:space-y-20">
          {isGuest && !path.trialLevelId && (
            <p className="mx-auto max-w-md rounded-full border border-white/10 bg-white/[0.03] px-4 py-1.5 text-center text-[11px] font-medium text-slate-400">
              No trial level is open right now — sign in to be ready when your tutor opens the first biome.
            </p>
          )}

          {sections.map(({ entry, visibleNodes }) => {
            if (entry.locked) {
              if (isFiltering) return null;
              return <FrostedBiome key={entry.biome.id} entry={entry} />;
            }
            if (isFiltering && (entry.guestLocked || visibleNodes.length === 0)) return null;
            if (entry.nodes.length === 0) return null;

            return (
              <BiomeSection
                key={entry.biome.id}
                entry={entry}
                isGuest={isGuest}
                visibleNodes={visibleNodes}
                onOpenLevel={onOpenLevel}
                onGuestGate={onGuestGate}
                onSignIn={onSignIn}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};
