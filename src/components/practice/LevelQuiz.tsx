import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  RotateCcw,
  Star,
  XCircle,
} from 'lucide-react';
import { PracticeQuestion } from '../../data/practiceSyllabus';
import { NextLevelStatus, PracticeLevel } from '../../data/practiceLevels';
import { starsForScore } from '../../data/practiceLevelQuestions';
import { POINTS_PER_CORRECT } from '../../utils/practiceProgress';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

interface LevelQuizProps {
  level: PracticeLevel;
  accent: string;
  questions: PracticeQuestion[];
  passMark: number;
  nextStatus: NextLevelStatus;
  isSignedIn: boolean;
  onAnswer: (correct: boolean) => void;
  onFinish: (correct: number, total: number) => void;
  onContinue: () => void;
  onExit: () => void;
  onGuestGate: () => void;
  onSaveGuestProgress: () => void;
}

export const LevelQuiz: React.FC<LevelQuizProps> = ({
  level,
  accent,
  questions,
  passMark,
  nextStatus,
  isSignedIn,
  onAnswer,
  onFinish,
  onContinue,
  onExit,
  onGuestGate,
  onSaveGuestProgress,
}) => {
  const total = questions.length;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [results, setResults] = useState<boolean[]>([]);
  const [finalScore, setFinalScore] = useState<number | null>(null);
  const promptRef = useRef<HTMLHeadingElement>(null);

  const question = questions[currentIndex];
  const wasCorrect = checked && selectedIndex === question.answerIndex;

  useEffect(() => {
    if (finalScore !== null) return;
    promptRef.current?.focus({ preventScroll: true });
  }, [currentIndex, finalScore]);

  const handleSelect = (index: number) => {
    if (checked) return;
    setSelectedIndex(index);
  };

  const handleCheck = () => {
    if (selectedIndex === null || checked) return;
    const isCorrect = selectedIndex === question.answerIndex;
    setChecked(true);
    setResults((prev) => [...prev, isCorrect]);
    onAnswer(isCorrect);
  };

  const handleNext = () => {
    if (!checked) return;
    if (currentIndex < total - 1) {
      setCurrentIndex((index) => index + 1);
      setSelectedIndex(null);
      setChecked(false);
      return;
    }
    const correct = results.filter(Boolean).length;
    setFinalScore(correct);
    onFinish(correct, total);
  };

  const handleRetry = () => {
    setCurrentIndex(0);
    setSelectedIndex(null);
    setChecked(false);
    setResults([]);
    setFinalScore(null);
  };

  if (finalScore !== null) {
    const percent = total > 0 ? Math.round((finalScore / total) * 100) : 0;
    const passed = finalScore >= passMark;
    const stars = starsForScore(finalScore, total);
    const xp = finalScore * POINTS_PER_CORRECT;
    const canAdvance = passed && nextStatus === 'available';
    const needsAccount = passed && nextStatus === 'guest-gate';
    const nextPending = passed && (nextStatus === 'coming-soon' || nextStatus === 'none');

    return (
      <section
        aria-labelledby="level-summary-title"
        className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#0B111E] p-6 text-center sm:p-10"
        style={{ boxShadow: `inset 0 1px 0 0 rgba(255,255,255,0.04), 0 24px 60px -30px ${accent}66` }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-56"
          style={{ background: `radial-gradient(ellipse at top, ${accent}24, transparent 70%)` }}
        />

        <div className="relative">
          <div className="flex items-center justify-center gap-3" aria-hidden="true">
            {[0, 1, 2].map((slot) => {
              const earned = slot < stars;
              return (
                <Star
                  key={slot}
                  className={`level-star h-11 w-11 sm:h-14 sm:w-14 ${earned ? 'level-star-earned' : ''}`}
                  style={{
                    animationDelay: `${slot * 140}ms`,
                    color: earned ? '#FBBF24' : '#1E293B',
                    fill: earned ? '#FBBF24' : 'transparent',
                  }}
                  strokeWidth={earned ? 1.5 : 2}
                />
              );
            })}
          </div>
          <p className="sr-only">
            {`${stars} out of 3 stars earned.`}
          </p>

          <p
            className="mt-5 text-[11px] font-bold uppercase tracking-[0.18em]"
            style={{ color: passed ? accent : '#94A3B8' }}
          >
            {passed ? 'Level complete' : 'Not passed yet'}
          </p>
          <h2
            id="level-summary-title"
            className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl text-balance"
          >
            <span className="font-mono text-xl text-slate-400 sm:text-2xl">{level.code}</span>
            {' · '}
            {level.title}
          </h2>

          <div className="mx-auto mt-6 grid max-w-sm grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-4">
              <p className="font-display text-3xl font-extrabold tabular-nums text-white">
                {finalScore}/{total}
              </p>
              <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Correct ({percent}%)
              </p>
            </div>
            <div className="rounded-2xl border px-4 py-4" style={{ borderColor: `${accent}40`, backgroundColor: `${accent}14` }}>
              <p className="font-display text-3xl font-extrabold tabular-nums" style={{ color: accent }}>
                +{xp}
              </p>
              <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider" style={{ color: `${accent}CC` }}>
                XP earned
              </p>
            </div>
          </div>

          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-slate-300 text-pretty">
            {passed
              ? canAdvance
                ? 'Nice work. The next level is unlocked and waiting on your path.'
                : needsAccount
                  ? 'You cleared the free trial level. Sign in or create a free account to unlock the next level and keep your stars.'
                  : nextStatus === 'coming-soon'
                    ? 'Nice work. The next level is not released yet — it will show as a locked node on your path until its release date.'
                    : 'You have cleared every level on the path. Well done.'
              : `You need at least ${passMark} out of ${total} to unlock the next level. Review the explanations and give it another go.`}
          </p>

          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            {canAdvance ? (
              <button
                type="button"
                onClick={onContinue}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-indigo-500 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 sm:w-auto"
              >
                <span>Continue to Next Level</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : needsAccount ? (
              <button
                type="button"
                onClick={onGuestGate}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-indigo-500 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 sm:w-auto"
              >
                <span>Sign in to continue</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : nextPending ? (
              <button
                type="button"
                onClick={onExit}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-indigo-500 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 sm:w-auto"
              >
                <span>Back to the map</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-indigo-500 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 sm:w-auto"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Retry Level</span>
              </button>
            )}

            {needsAccount || nextPending ? (
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.03] px-6 py-3 text-sm font-semibold text-slate-200 transition-colors hover:border-white/30 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 sm:w-auto"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Retry Level</span>
              </button>
            ) : canAdvance ? (
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.03] px-6 py-3 text-sm font-semibold text-slate-200 transition-colors hover:border-white/30 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 sm:w-auto"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Retry Level</span>
              </button>
            ) : passed ? (
              <button
                type="button"
                onClick={onExit}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.03] px-6 py-3 text-sm font-semibold text-slate-200 transition-colors hover:border-white/30 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 sm:w-auto"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back to the map</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onExit}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.03] px-6 py-3 text-sm font-semibold text-slate-200 transition-colors hover:border-white/30 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 sm:w-auto"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back to the map</span>
              </button>
            )}
          </div>

          {!isSignedIn && (
            <p className="mt-5 text-xs text-slate-400">
              Guest trial progress is not saved.{' '}
              <button
                type="button"
                onClick={onSaveGuestProgress}
                className="font-semibold text-indigo-300 underline decoration-indigo-300/40 underline-offset-2 transition-colors hover:text-indigo-200"
              >
                Sign in to save your stars
              </button>
            </p>
          )}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="level-question-title"
      className="rounded-3xl border border-white/10 bg-[#0B111E] shadow-[0_30px_80px_-50px_rgba(0,0,0,0.9)]"
    >
      <div className="border-b border-white/10 px-5 pb-5 pt-5 sm:px-8">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Question {currentIndex + 1} of {total}
          </p>
          <span className="text-[11px] font-medium text-slate-500 tabular-nums">
            {results.filter(Boolean).length} correct so far
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Level progress"
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={currentIndex + 1}
          className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/[0.07]"
        >
          <div
            className="h-full rounded-full transition-all duration-500 ease-out"
            style={{ width: `${((currentIndex + (checked ? 1 : 0.35)) / total) * 100}%`, backgroundColor: accent }}
          />
        </div>
      </div>

      <div className="space-y-5 px-5 py-6 sm:px-8 sm:py-8">
        <h3
          ref={promptRef}
          id="level-question-title"
          tabIndex={-1}
          className="text-lg font-semibold leading-relaxed text-white focus:outline-none sm:text-xl text-pretty"
        >
          {question.prompt}
        </h3>

        <ul className="space-y-2.5" role="list">
          {question.options.map((option, index) => {
            const isSelected = selectedIndex === index;
            const isCorrectOption = index === question.answerIndex;

            let optionClasses =
              'border-white/10 bg-white/[0.03] text-slate-200 hover:border-indigo-400/60 hover:bg-white/[0.06]';
            let letterClasses = 'border-white/15 bg-white/[0.06] text-slate-300';

            if (!checked && isSelected) {
              optionClasses = 'border-indigo-400 bg-indigo-500/15 text-white ring-1 ring-indigo-400';
              letterClasses = 'border-indigo-400 bg-indigo-500 text-white';
            } else if (checked && isCorrectOption) {
              optionClasses = 'border-emerald-400/80 bg-emerald-400/10 text-white';
              letterClasses = 'border-emerald-400 bg-emerald-400 text-[#06131A]';
            } else if (checked && isSelected) {
              optionClasses = 'border-rose-400/80 bg-rose-500/10 text-white';
              letterClasses = 'border-rose-400 bg-rose-400 text-[#1A060A]';
            } else if (checked) {
              optionClasses = 'border-white/5 bg-white/[0.015] text-slate-500';
              letterClasses = 'border-white/10 bg-white/[0.03] text-slate-500';
            }

            return (
              <li key={option}>
                <button
                  type="button"
                  disabled={checked}
                  aria-pressed={isSelected}
                  onClick={() => handleSelect(index)}
                  className={`flex w-full items-start gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm font-medium leading-relaxed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-default ${optionClasses}`}
                >
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border text-[11px] font-bold ${letterClasses}`}
                  >
                    {OPTION_LETTERS[index]}
                  </span>
                  <span className="flex-1">{option}</span>
                  {checked && isCorrectOption && (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true" />
                  )}
                  {checked && isSelected && !isCorrectOption && (
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" aria-hidden="true" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        <div role="status" aria-live="polite">
          {checked && (
            <div
              className={`rounded-2xl border p-4 ${
                wasCorrect
                  ? 'border-emerald-400/40 bg-emerald-400/10'
                  : 'border-rose-400/40 bg-rose-500/10'
              }`}
            >
              <p
                className={`flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider ${
                  wasCorrect ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {wasCorrect ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Correct · +{POINTS_PER_CORRECT} XP</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Not quite</span>
                  </>
                )}
              </p>
              {!wasCorrect && (
                <p className="mt-1.5 text-sm font-semibold text-white">
                  Correct answer: {OPTION_LETTERS[question.answerIndex]} · {question.options[question.answerIndex]}
                </p>
              )}
              <p className="mt-2 text-sm leading-relaxed text-slate-300">{question.explanation}</p>
            </div>
          )}
        </div>

        <div className="flex justify-end pt-1">
          {checked ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-indigo-500 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
            >
              <span>{currentIndex < total - 1 ? 'Next question' : 'See results'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCheck}
              disabled={selectedIndex === null}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-indigo-500 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-slate-500"
            >
              <span>Check answer</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
