import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BIOME_LOOKUP } from '../../data/biomes';
import {
  NextLevelStatus,
  PracticeLevel,
  isLevelReleased,
  orderLevels,
} from '../../data/practiceLevels';
import { passMarkFor } from '../../data/practiceLevelQuestions';
import { StrandId } from '../../data/practiceSyllabus';
import { PracticeSummary } from '../../utils/practiceProgress';
import { useLevelProgress } from '../../hooks/useLevelProgress';
import { BiomeMap } from './BiomeMap';
import { LevelView } from './LevelView';

interface PracticeHubProps {
  isSignedIn: boolean;
  /** Teacher "preview as" mode: never reads or writes a student's saved progress. */
  previewMode?: boolean;
  studentId?: string | null;
  levels: PracticeLevel[];
  levelsLoading: boolean;
  summary: PracticeSummary | null;
  pointsTotal?: number;
  onGuestAnswer: (levelId: string, correct: boolean) => void;
  onCompleteSet: (
    levelId: string,
    correct: number,
    total: number,
    meta: { title: string; strandId: StrandId },
  ) => void;
  onSaveGuestProgress: () => void;
  onGuestGate: () => void;
}

export const PracticeHub: React.FC<PracticeHubProps> = ({
  isSignedIn,
  previewMode = false,
  studentId,
  levels,
  levelsLoading,
  summary,
  pointsTotal,
  onGuestAnswer,
  onCompleteSet,
  onSaveGuestProgress,
  onGuestGate,
}) => {
  const persist = isSignedIn && !previewMode && Boolean(studentId);
  const progress = useLevelProgress({ levels, persist, studentId });
  const { mergeHistory, recordResult } = progress;
  const [activeLevelId, setActiveLevelId] = useState<string | null>(null);

  const ordered = useMemo(() => orderLevels(levels), [levels]);

  // Returning students keep any level they already passed in saved practice history.
  useEffect(() => {
    if (!isSignedIn || previewMode || !summary) return;
    const entries: Record<string, { correct: number; total: number }> = {};
    for (const [levelId, record] of Object.entries(summary.byTopic)) {
      entries[levelId] = { correct: record.bestCorrect, total: record.bestTotal };
    }
    if (Object.keys(entries).length > 0) mergeHistory(entries);
  }, [isSignedIn, previewMode, summary, mergeHistory]);

  const trialLevelId = useMemo(
    () => ordered.find((level) => isLevelReleased(level))?.id ?? null,
    [ordered],
  );

  const openLevel = useCallback(
    (levelId: string) => {
      if (!isSignedIn && levelId !== trialLevelId) {
        onGuestGate();
        return;
      }
      if (!progress.isLevelUnlocked(levelId)) return;
      setActiveLevelId(levelId);
      window.scrollTo({ top: 0 });
    },
    [isSignedIn, onGuestGate, progress, trialLevelId],
  );

  const exitLevel = useCallback(() => {
    setActiveLevelId(null);
    window.scrollTo({ top: 0 });
  }, []);

  const activeLevel = activeLevelId
    ? ordered.find((level) => level.id === activeLevelId) ?? null
    : null;
  const activeBiome = activeLevel ? BIOME_LOOKUP[activeLevel.biomeId] ?? null : null;
  const playable = Boolean(activeLevel && activeBiome && activeLevel.questions.length > 0);

  const nextLevel = useMemo(() => {
    if (!activeLevel) return null;
    const index = ordered.findIndex((level) => level.id === activeLevel.id);
    return index >= 0 ? ordered[index + 1] ?? null : null;
  }, [activeLevel, ordered]);

  const nextStatus: NextLevelStatus = !nextLevel
    ? 'none'
    : !isSignedIn
      ? 'guest-gate'
      : isLevelReleased(nextLevel)
        ? 'available'
        : 'coming-soon';

  const handleAnswer = useCallback(
    (correct: boolean) => {
      if (!isSignedIn && activeLevelId) onGuestAnswer(activeLevelId, correct);
    },
    [activeLevelId, isSignedIn, onGuestAnswer],
  );

  const handleFinish = useCallback(
    (correct: number, total: number) => {
      if (!activeLevel) return;
      recordResult(activeLevel.id, correct, total);
      onCompleteSet(activeLevel.id, correct, total, {
        title: activeLevel.title,
        strandId: activeLevel.biomeId,
      });
    },
    [activeLevel, onCompleteSet, recordResult],
  );

  const handleContinue = useCallback(() => {
    if (nextStatus === 'guest-gate') {
      onGuestGate();
      return;
    }
    if (nextStatus === 'available' && nextLevel) {
      setActiveLevelId(nextLevel.id);
      window.scrollTo({ top: 0 });
      return;
    }
    exitLevel();
  }, [exitLevel, nextLevel, nextStatus, onGuestGate]);

  const xp = isSignedIn && !previewMode ? pointsTotal ?? summary?.points ?? progress.localXp : progress.localXp;

  return (
    <div className="min-h-[calc(100vh-64px)] w-full bg-[#070B14] text-slate-100 antialiased selection:bg-indigo-500/30">
      {playable && activeLevel && activeBiome ? (
        <LevelView
          key={activeLevel.id}
          level={activeLevel}
          biome={activeBiome}
          questions={activeLevel.questions}
          passMark={passMarkFor(activeLevel.questions.length)}
          nextStatus={nextStatus}
          isSignedIn={isSignedIn}
          progress={progress}
          onExit={exitLevel}
          onContinue={handleContinue}
          onGuestGate={onGuestGate}
          onAnswer={handleAnswer}
          onFinish={handleFinish}
          onSaveGuestProgress={onSaveGuestProgress}
        />
      ) : (
        <BiomeMap
          levels={ordered}
          levelsLoading={levelsLoading}
          progress={progress}
          xp={xp}
          isGuest={!isSignedIn}
          onOpenLevel={openLevel}
          onGuestGate={onGuestGate}
        />
      )}
    </div>
  );
};
