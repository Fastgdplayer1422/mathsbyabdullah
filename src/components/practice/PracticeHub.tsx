import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BIOME_LOOKUP, BIOMES } from '../../data/biomes';
import {
  NextLevelStatus,
  PracticeLevel,
  buildPracticePath,
  isLevelReleased,
  orderLevels,
} from '../../data/practiceLevels';
import { passMarkFor } from '../../data/practiceLevelQuestions';
import { StrandId } from '../../data/practiceSyllabus';
import { PracticeSummary } from '../../utils/practiceProgress';
import { useLevelProgress } from '../../hooks/useLevelProgress';
import { BiomeMap } from './BiomeMap';
import { LevelView } from './LevelView';
import { PracticeHero } from './PracticeHero';

interface PracticeHubProps {
  isSignedIn: boolean;
  /** Teacher "preview as" mode: never reads or writes a student's saved progress. */
  previewMode?: boolean;
  studentId?: string | null;
  levels: PracticeLevel[];
  levelsLoading: boolean;
  /** Teacher-controlled biome availability from public.biomes. */
  biomeAvailability: Record<string, boolean>;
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
  onSignIn: () => void;
}

export const PracticeHub: React.FC<PracticeHubProps> = ({
  isSignedIn,
  previewMode = false,
  studentId,
  levels,
  levelsLoading,
  biomeAvailability,
  summary,
  pointsTotal,
  onGuestAnswer,
  onCompleteSet,
  onSaveGuestProgress,
  onGuestGate,
  onSignIn,
}) => {
  const persist = isSignedIn && !previewMode && Boolean(studentId);
  const progress = useLevelProgress({ levels, persist, studentId });
  const { mergeHistory, recordResult } = progress;
  const [activeLevelId, setActiveLevelId] = useState<string | null>(null);

  const ordered = useMemo(() => orderLevels(levels), [levels]);

  const path = useMemo(
    () =>
      buildPracticePath(ordered, progress.levels, {
        isGuest: !isSignedIn,
        availability: biomeAvailability,
      }),
    [ordered, progress.levels, isSignedIn, biomeAvailability],
  );

  // Returning students keep any level they already passed in saved practice history.
  useEffect(() => {
    if (!isSignedIn || previewMode || !summary) return;
    const entries: Record<string, { correct: number; total: number }> = {};
    for (const [levelId, record] of Object.entries(summary.byTopic)) {
      entries[levelId] = { correct: record.bestCorrect, total: record.bestTotal };
    }
    if (Object.keys(entries).length > 0) mergeHistory(entries);
  }, [isSignedIn, previewMode, summary, mergeHistory]);

  const trialLevel = useMemo(
    () => ordered.find((level) => level.id === path.trialLevelId) ?? null,
    [ordered, path.trialLevelId],
  );
  const currentLevel = useMemo(
    () => ordered.find((level) => level.id === path.currentLevelId) ?? null,
    [ordered, path.currentLevelId],
  );

  const exitLevel = useCallback(() => {
    setActiveLevelId(null);
    window.scrollTo({ top: 0 });
  }, []);

  const openLevel = useCallback(
    (levelId: string) => {
      if (!isSignedIn && levelId !== path.trialLevelId) {
        onGuestGate();
        return;
      }
      if (!progress.isLevelUnlocked(levelId)) return;
      setActiveLevelId(levelId);
      window.scrollTo({ top: 0 });
    },
    [isSignedIn, onGuestGate, path.trialLevelId, progress],
  );

  const scrollToPath = useCallback(() => {
    document.getElementById('practice-path')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleHeroStart = useCallback(() => {
    if (!isSignedIn) {
      if (path.trialLevelId) {
        setActiveLevelId(path.trialLevelId);
        window.scrollTo({ top: 0 });
      } else {
        onGuestGate();
      }
      return;
    }
    if (path.currentLevelId) {
      setActiveLevelId(path.currentLevelId);
      window.scrollTo({ top: 0 });
      return;
    }
    scrollToPath();
  }, [isSignedIn, onGuestGate, path.currentLevelId, path.trialLevelId, scrollToPath]);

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
      : biomeAvailability[nextLevel.biomeId] &&
          isLevelReleased(nextLevel) &&
          progress.isLevelUnlocked(nextLevel.id)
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
  const levelsLive = useMemo(
    () =>
      ordered.filter(
        (level) => isLevelReleased(level) && Boolean(biomeAvailability[level.biomeId]),
      ).length,
    [ordered, biomeAvailability],
  );
  const biomesLive = useMemo(
    () => BIOMES.filter((biome) => biomeAvailability[biome.id]).length,
    [biomeAvailability],
  );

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
        <>
          <PracticeHero
            isGuest={!isSignedIn}
            xp={xp}
            biomesLive={biomesLive}
            biomesTotal={BIOMES.length}
            levelsLive={levelsLive}
            levelsCleared={progress.levelsCompleted}
            trialLevelLabel={trialLevel ? `${trialLevel.code} · ${trialLevel.title}` : null}
            currentLevelLabel={currentLevel ? `${currentLevel.code} · ${currentLevel.title}` : null}
            onStart={handleHeroStart}
            onSignIn={onSignIn}
            onExplore={scrollToPath}
          />
          <BiomeMap
            levels={ordered}
            levelsLoading={levelsLoading}
            path={path}
            progress={progress}
            xp={xp}
            isGuest={!isSignedIn}
            onOpenLevel={openLevel}
            onGuestGate={onGuestGate}
            onSignIn={onSignIn}
          />
        </>
      )}
    </div>
  );
};
