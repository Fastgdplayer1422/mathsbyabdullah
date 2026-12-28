import React from 'react';
import { ArrowDown, Layers, LogIn, Play, Sparkles, Zap } from 'lucide-react';

interface PracticeHeroProps {
  isGuest: boolean;
  xp: number;
  biomesLive: number;
  biomesTotal: number;
  levelsLive: number;
  levelsCleared: number;
  trialLevelLabel: string | null;
  currentLevelLabel: string | null;
  onStart: () => void;
  onSignIn: () => void;
  onExplore: () => void;
}

const GRID_STYLE: React.CSSProperties = {
  backgroundImage:
    'linear-gradient(to right, rgba(148,163,184,0.09) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.09) 1px, transparent 1px)',
  backgroundSize: '56px 56px',
  maskImage: 'radial-gradient(ellipse 75% 85% at 50% 0%, black 25%, transparent 78%)',
  WebkitMaskImage: 'radial-gradient(ellipse 75% 85% at 50% 0%, black 25%, transparent 78%)',
};

export const PracticeHero: React.FC<PracticeHeroProps> = ({
  isGuest,
  xp,
  biomesLive,
  biomesTotal,
  levelsLive,
  levelsCleared,
  trialLevelLabel,
  currentLevelLabel,
  onStart,
  onSignIn,
  onExplore,
}) => {
  const startLabel = isGuest
    ? 'Start Free Trial Level'
    : currentLevelLabel
      ? `Continue at ${currentLevelLabel}`
      : 'Start your first level';

  const stats = [
    { label: 'biomes live', value: `${biomesLive}/${biomesTotal}`, icon: Layers, tone: 'text-sky-300' },
    { label: 'levels live', value: `${levelsLive}`, icon: Sparkles, tone: 'text-indigo-300' },
    {
      label: isGuest ? 'xp this session' : 'xp earned',
      value: `${xp}`,
      icon: Zap,
      tone: 'text-amber-300',
    },
  ];

  return (
    <section
      aria-labelledby="practice-hero-title"
      className="relative isolate overflow-hidden border-b border-white/[0.06]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={GRID_STYLE}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[440px] w-[820px] -translate-x-1/2 rounded-full opacity-70 blur-3xl"
        style={{
          background:
            'radial-gradient(closest-side, rgba(99,102,241,0.30), rgba(56,189,248,0.12) 55%, transparent 75%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-32 bg-gradient-to-t from-[#070B14] to-transparent"
      />

      <div className="mx-auto w-full max-w-[960px] px-4 pb-12 pt-14 text-center sm:px-6 sm:pb-16 sm:pt-20">
        <p className="inline-flex items-center gap-2 rounded-full border border-indigo-400/25 bg-indigo-400/[0.08] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-indigo-200">
          <span className="font-mono text-[10px] text-indigo-300/80">0580</span>
          <span>MathsByAbdullah · Cambridge IGCSE Mathematics</span>
        </p>

        <h1
          id="practice-hero-title"
          className="mx-auto mt-5 max-w-3xl font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl text-balance"
        >
          Climb the path.{' '}
          <span className="bg-gradient-to-r from-indigo-300 via-sky-300 to-teal-300 bg-clip-text text-transparent">
            Own every mark.
          </span>
        </h1>

        <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-slate-400 sm:text-base text-pretty">
          Short 5-question mastery levels, tutor-curated 5-minute videos and practice worksheets — laid
          out as one path through every biome of the IGCSE 0580 syllabus. Clear a level to unlock the
          next stop.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onStart}
            className="inline-flex items-center gap-2 rounded-full bg-indigo-500 px-5 py-3 text-sm font-semibold text-white shadow-[0_18px_40px_-16px_rgba(99,102,241,0.9)] transition-colors hover:bg-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070B14]"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>{startLabel}</span>
          </button>

          {isGuest && (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 py-3 text-sm font-semibold text-slate-100 transition-colors hover:border-white/30 hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070B14]"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>Sign In</span>
            </button>
          )}

          <button
            type="button"
            onClick={onExplore}
            className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-slate-300 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070B14]"
          >
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
            <span>Explore Path</span>
          </button>
        </div>

        {isGuest && trialLevelLabel && (
          <p className="mt-4 text-xs font-medium text-slate-400">
            Free trial: try{' '}
            <span className="font-mono font-semibold text-slate-200">{trialLevelLabel}</span> — sign in to
            unlock the rest of the path.
          </p>
        )}

        <dl className="mx-auto mt-10 grid max-w-xl grid-cols-3 divide-x divide-white/[0.07] rounded-2xl border border-white/[0.07] bg-[#0A1020]/70 backdrop-blur-sm">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="flex flex-col items-center gap-1 px-3 py-4 sm:px-5">
                <dt className="order-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  {stat.label}
                </dt>
                <dd className="order-1 flex items-center gap-1.5 font-display text-xl font-extrabold tabular-nums text-white sm:text-2xl">
                  <Icon className={`h-4 w-4 ${stat.tone}`} aria-hidden="true" />
                  {stat.value}
                </dd>
              </div>
            );
          })}
        </dl>

        {!isGuest && levelsCleared > 0 && (
          <p className="mt-4 text-xs font-medium text-slate-400">
            {levelsCleared} {levelsCleared === 1 ? 'level' : 'levels'} cleared so far — keep climbing.
          </p>
        )}
      </div>
    </section>
  );
};
