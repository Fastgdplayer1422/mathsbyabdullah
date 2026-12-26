import React, { useState } from 'react';
import { ArrowLeft, CirclePlay, Clock, FileText, Lock } from 'lucide-react';
import { Biome } from '../../data/biomes';
import { NextLevelStatus, PracticeLevel } from '../../data/practiceLevels';
import { PracticeQuestion } from '../../data/practiceSyllabus';
import { LevelProgress } from '../../hooks/useLevelProgress';
import { LevelQuiz } from './LevelQuiz';
import { LevelVideoModal, LevelWorksheetModal } from './LevelMediaModals';

interface LevelViewProps {
  level: PracticeLevel;
  biome: Biome;
  questions: PracticeQuestion[];
  passMark: number;
  nextStatus: NextLevelStatus;
  isSignedIn: boolean;
  progress: LevelProgress;
  onExit: () => void;
  onContinue: () => void;
  onGuestGate: () => void;
  onAnswer: (correct: boolean) => void;
  onFinish: (correct: number, total: number) => void;
  onSaveGuestProgress: () => void;
}

type PillState = 'unlocked' | 'available' | 'blocked';

export const LevelView: React.FC<LevelViewProps> = ({
  level,
  biome,
  questions,
  passMark,
  nextStatus,
  isSignedIn,
  progress,
  onExit,
  onContinue,
  onGuestGate,
  onAnswer,
  onFinish,
  onSaveGuestProgress,
}) => {
  const [videoOpen, setVideoOpen] = useState(false);
  const [worksheetOpen, setWorksheetOpen] = useState(false);
  const BiomeIcon = biome.icon;

  const videoUnlocked = progress.isVideoUnlocked(level.id);
  const worksheetUnlocked = progress.isWorksheetUnlocked(level.id);
  const videosLeft = progress.videosLeft;
  const worksheetsLeft = progress.worksheetsLeft;

  const videoState: PillState = videoUnlocked ? 'unlocked' : videosLeft > 0 ? 'available' : 'blocked';
  const worksheetState: PillState = worksheetUnlocked
    ? 'unlocked'
    : worksheetsLeft > 0
      ? 'available'
      : 'blocked';

  const handleVideoClick = () => {
    if (videoUnlocked) {
      setVideoOpen(true);
      return;
    }
    if (videosLeft <= 0) return;
    const outcome = progress.unlockVideo(level.id);
    if (outcome === 'weekly-limit') return;
    setVideoOpen(true);
  };

  const handleWorksheetClick = () => {
    if (worksheetUnlocked) {
      setWorksheetOpen(true);
      return;
    }
    if (worksheetsLeft <= 0) return;
    const outcome = progress.unlockWorksheet(level.id);
    if (outcome === 'weekly-limit') return;
    setWorksheetOpen(true);
  };

  const limitReached = videoState === 'blocked' || worksheetState === 'blocked';
  const resetLabel = `resets in ${progress.daysUntilReset} ${progress.daysUntilReset === 1 ? 'day' : 'days'}`;

  const pillBase =
    'inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-not-allowed';

  const pillClass = (state: PillState) => {
    if (state === 'blocked') return `${pillBase} border-white/10 bg-white/[0.02] text-slate-500`;
    if (state === 'unlocked') return `${pillBase} bg-white/[0.04] text-white`;
    return `${pillBase} border-white/15 bg-white/[0.04] text-slate-100 hover:border-indigo-400/70 hover:bg-white/[0.08]`;
  };

  const chipText = (state: PillState, left: number) => {
    if (state === 'unlocked') return 'Unlocked';
    if (state === 'blocked') return 'Limit reached';
    return `${left} left`;
  };

  return (
    <div className="mx-auto w-full max-w-[920px] px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
      <header className="mb-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to map</span>
          </button>

          <div className="min-w-0 flex-1">
            <p
              className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em]"
              style={{ color: biome.accent }}
            >
              <BiomeIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                Biome {biome.order + 1} · {biome.name}
              </span>
            </p>
            <h1 className="mt-1 font-display text-xl font-extrabold tracking-tight text-white sm:text-2xl text-balance">
              <span className="font-mono text-lg text-slate-300 sm:text-xl">{level.code}</span>
              {' · '}
              {level.title}
            </h1>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleVideoClick}
            disabled={videoState === 'blocked'}
            aria-label={
              videoState === 'blocked'
                ? 'Watch 5-min video, weekly limit reached'
                : videoState === 'unlocked'
                  ? 'Watch 5-min video, already unlocked'
                  : `Watch 5-min video, uses one of ${videosLeft} weekly unlocks`
            }
            className={pillClass(videoState)}
            style={videoState === 'unlocked' ? { borderColor: `${biome.accent}66` } : undefined}
          >
            {videoState === 'blocked' ? (
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <CirclePlay
                className="h-3.5 w-3.5"
                style={{ color: videoState === 'unlocked' ? biome.accent : undefined }}
                aria-hidden="true"
              />
            )}
            <span>Watch 5-min video</span>
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
              style={
                videoState === 'unlocked'
                  ? { backgroundColor: `${biome.accent}1F`, color: biome.accent }
                  : { backgroundColor: 'rgba(255,255,255,0.07)', color: '#94A3B8' }
              }
            >
              {chipText(videoState, videosLeft)}
            </span>
          </button>

          <button
            type="button"
            onClick={handleWorksheetClick}
            disabled={worksheetState === 'blocked'}
            aria-label={
              worksheetState === 'blocked'
                ? 'Practice worksheet, weekly limit reached'
                : worksheetState === 'unlocked'
                  ? 'Practice worksheet, already unlocked'
                  : `Practice worksheet, uses one of ${worksheetsLeft} weekly unlocks`
            }
            className={pillClass(worksheetState)}
            style={worksheetState === 'unlocked' ? { borderColor: `${biome.accent}66` } : undefined}
          >
            {worksheetState === 'blocked' ? (
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <FileText
                className="h-3.5 w-3.5"
                style={{ color: worksheetState === 'unlocked' ? biome.accent : undefined }}
                aria-hidden="true"
              />
            )}
            <span>Practice worksheet</span>
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
              style={
                worksheetState === 'unlocked'
                  ? { backgroundColor: `${biome.accent}1F`, color: biome.accent }
                  : { backgroundColor: 'rgba(255,255,255,0.07)', color: '#94A3B8' }
              }
            >
              {chipText(worksheetState, worksheetsLeft)}
            </span>
          </button>
        </div>

        {limitReached && (
          <p
            role="status"
            className="mt-3 inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1.5 text-[11px] font-semibold text-amber-200"
          >
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Weekly limit reached — {resetLabel}</span>
          </p>
        )}
      </header>

      <LevelQuiz
        key={level.id}
        level={level}
        accent={biome.accent}
        questions={questions}
        passMark={passMark}
        nextStatus={nextStatus}
        isSignedIn={isSignedIn}
        onAnswer={onAnswer}
        onFinish={onFinish}
        onContinue={onContinue}
        onExit={onExit}
        onGuestGate={onGuestGate}
        onSaveGuestProgress={onSaveGuestProgress}
      />

      {videoOpen && (
        <LevelVideoModal level={level} accent={biome.accent} onClose={() => setVideoOpen(false)} />
      )}
      {worksheetOpen && (
        <LevelWorksheetModal level={level} accent={biome.accent} onClose={() => setWorksheetOpen(false)} />
      )}
    </div>
  );
};
