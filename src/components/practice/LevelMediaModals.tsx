import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CirclePlay,
  Download,
  ExternalLink,
  FileText,
  Pause,
  Play,
  X,
} from 'lucide-react';
import { levelToTopic, PracticeLevel } from '../../data/practiceLevels';
import { buildIntroSlides, buildResourceDocument } from '../../data/practiceResources';
import { downloadDataUrl } from '../../utils/fileHelpers';
import { normalizeExternalUrl } from '../../utils/formatters';

const SLIDE_MS = 6000;

type VideoSource = { kind: 'iframe' | 'file'; src: string };

function resolveVideoSource(rawUrl: string): VideoSource | null {
  const clean = normalizeExternalUrl(rawUrl);
  if (!clean) return null;
  try {
    const parsed = new URL(clean);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be' || host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const id =
        host === 'youtu.be'
          ? parsed.pathname.slice(1)
          : parsed.searchParams.get('v') || parsed.pathname.split('/').filter(Boolean).pop() || '';
      if (id) return { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` };
    }
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const id = parsed.pathname.split('/').filter(Boolean).pop();
      if (id) return { kind: 'iframe', src: `https://player.vimeo.com/video/${encodeURIComponent(id)}` };
    }
    if (/\.(mp4|m4v|webm|ogv|mov)$/i.test(parsed.pathname)) {
      return { kind: 'file', src: clean };
    }
    return { kind: 'iframe', src: clean };
  } catch {
    return null;
  }
}

function isEmbeddableWorksheet(url: string): boolean {
  return /\.pdf($|\?)/i.test(url) || url.includes('/storage/v1/') || /docs\.google\.com/i.test(url);
}

const DialogOverlay: React.FC<{
  labelledBy: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ labelledBy, onClose, children }) => {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/80 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className="my-auto w-full focus:outline-none"
      >
        {children}
      </div>
    </div>
  );
};

interface VideoModalProps {
  level: PracticeLevel;
  accent: string;
  onClose: () => void;
}

export const LevelVideoModal: React.FC<VideoModalProps> = ({ level, accent, onClose }) => {
  const topic = useMemo(() => levelToTopic(level), [level]);
  const slides = useMemo(() => buildIntroSlides(topic), [topic]);
  const source = useMemo(() => (level.videoUrl ? resolveVideoSource(level.videoUrl) : null), [level.videoUrl]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    setElapsed(0);
  }, [index]);

  useEffect(() => {
    if (source || !playing) return;
    const interval = window.setInterval(() => {
      setElapsed((prev) => Math.min(prev + 100, SLIDE_MS));
    }, 100);
    return () => window.clearInterval(interval);
  }, [playing, index, source]);

  useEffect(() => {
    if (source || elapsed < SLIDE_MS) return;
    setIndex((prev) => (prev + 1) % slides.length);
  }, [elapsed, slides.length, source]);

  const goTo = (nextIndex: number) => setIndex((nextIndex + slides.length) % slides.length);
  const slide = slides[index];
  const progress = Math.min(100, Math.round((elapsed / SLIDE_MS) * 100));

  if (source) {
    return (
      <DialogOverlay labelledBy="level-video-title" onClose={onClose}>
        <section className="mx-auto max-w-3xl overflow-hidden rounded-3xl border border-white/10 bg-[#0B111E] shadow-2xl">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
            <h2 id="level-video-title" className="flex min-w-0 items-center gap-2 text-sm font-semibold text-white">
              <CirclePlay className="h-4 w-4 shrink-0" style={{ color: accent }} aria-hidden="true" />
              <span className="truncate">
                <span className="font-mono text-slate-400">{level.code}</span> · {level.title} — 5-minute video
              </span>
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close video"
              className="rounded-full p-2 text-slate-400 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="relative aspect-video w-full bg-black">
            {source.kind === 'file' ? (
              <video
                className="h-full w-full"
                src={source.src}
                controls
                playsInline
                preload="metadata"
                aria-label={`${level.title} video lesson`}
              />
            ) : (
              <iframe
                title={`${level.title} video lesson`}
                src={source.src}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            )}
          </div>
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
            <span className="text-[11px] font-medium text-slate-400">Lesson video attached by your tutor.</span>
            <a
              href={source.src}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300 underline decoration-indigo-300/40 underline-offset-2 hover:text-indigo-200"
            >
              <span>Open in new tab</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </section>
      </DialogOverlay>
    );
  }

  return (
    <DialogOverlay labelledBy="level-video-title" onClose={onClose}>
      <section className="mx-auto max-w-3xl overflow-hidden rounded-3xl border border-white/10 bg-[#0B111E] shadow-2xl">
        <style>{`@keyframes levelSlideIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } } .level-video-slide { animation: levelSlideIn 0.35s ease; }`}</style>
        <div className="relative aspect-video w-full overflow-hidden bg-[#05080F]">
          <h2 id="level-video-title" className="sr-only">
            {level.title} · 5-minute video
          </h2>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(ellipse at top right, ${accent}2E, transparent 55%), radial-gradient(ellipse at bottom left, #6366F126, transparent 55%)`,
            }}
          />

          <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#0B111E]/85 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-200">
            <CirclePlay className="h-3.5 w-3.5" style={{ color: accent }} aria-hidden="true" />
            <span>5-min video · {level.code}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close video"
            className="absolute right-4 top-4 rounded-full bg-[#0B111E]/85 p-2 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>

          <div key={index} className="level-video-slide relative flex h-full flex-col justify-center gap-3 px-6 pb-8 pt-14 sm:gap-4 sm:px-12">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: accent }}>
              {slide.kicker}
            </p>
            <h3 className="font-display text-xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl text-balance">
              {slide.title}
            </h3>
            {slide.body && (
              <p className="max-w-2xl text-xs leading-relaxed text-slate-300 sm:text-base">{slide.body}</p>
            )}
            {slide.bullets && (
              <ul className="grid max-w-xl gap-1.5 sm:gap-2">
                {slide.bullets.map((bullet) => (
                  <li
                    key={bullet}
                    className="flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-200 sm:text-sm"
                  >
                    <span
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: accent }}
                      aria-hidden="true"
                    />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 border-t border-white/10 px-4 py-3 sm:gap-3 sm:px-5">
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            aria-label="Previous slide"
            className="rounded-full p-2 text-slate-400 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setPlaying((prev) => !prev)}
            aria-label={playing ? 'Pause video' : 'Play video'}
            className="rounded-full bg-indigo-500 p-2 text-white transition-colors hover:bg-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={() => goTo(index + 1)}
            aria-label="Next slide"
            className="rounded-full p-2 text-slate-400 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <div
            role="progressbar"
            aria-label="Video progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            className="mx-1 h-1.5 flex-1 overflow-hidden rounded-full bg-white/10 sm:mx-2"
          >
            <div
              className="h-full rounded-full transition-[width] duration-100"
              style={{ width: `${progress}%`, backgroundColor: accent }}
            />
          </div>
          <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
            {index + 1} / {slides.length}
          </span>
        </div>
      </section>
    </DialogOverlay>
  );
};

interface WorksheetModalProps {
  level: PracticeLevel;
  accent: string;
  onClose: () => void;
}

export const LevelWorksheetModal: React.FC<WorksheetModalProps> = ({ level, accent, onClose }) => {
  const topic = useMemo(() => levelToTopic(level), [level]);
  const doc = useMemo(() => buildResourceDocument(topic, 'starter-worksheet'), [topic]);
  const worksheetUrl = useMemo(
    () => (level.worksheetUrl ? normalizeExternalUrl(level.worksheetUrl) : ''),
    [level.worksheetUrl],
  );

  return (
    <DialogOverlay labelledBy="level-worksheet-title" onClose={onClose}>
      <section className="mx-auto flex h-[min(88vh,860px)] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#0B111E] shadow-2xl">
        <header className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
              <FileText className="h-3 w-3" style={{ color: accent }} aria-hidden="true" />
              <span>Practice worksheet · {level.code}</span>
            </p>
            <h2
              id="level-worksheet-title"
              className="truncate font-display text-base font-bold tracking-tight text-white"
            >
              {level.title}
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {worksheetUrl ? (
              <>
                <a
                  href={worksheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-slate-100 transition-colors hover:border-white/30 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Open</span>
                </a>
                <a
                  href={worksheetUrl}
                  download
                  className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download</span>
                </a>
              </>
            ) : (
              <button
                type="button"
                onClick={() => void downloadDataUrl(doc.dataUrl, doc.fileName)}
                className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close worksheet"
              className="rounded-full p-2 text-slate-400 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>
        {worksheetUrl ? (
          isEmbeddableWorksheet(worksheetUrl) ? (
            <iframe
              title={`${level.title} practice worksheet`}
              src={worksheetUrl}
              className="min-h-0 flex-1 bg-white"
            />
          ) : (
            <div className="flex min-h-0 flex-1 items-center justify-center p-6">
              <div className="max-w-sm rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-center">
                <span
                  className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl"
                  style={{ backgroundColor: `${accent}1F`, color: accent }}
                >
                  <FileText className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-3 font-display text-base font-bold text-white">
                  Worksheet attached by your tutor
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  This worksheet opens in a new tab.
                </p>
                <a
                  href={worksheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-indigo-500 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-400"
                >
                  <span>Open worksheet</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          )
        ) : (
          <iframe
            title={`${level.title} practice worksheet`}
            srcDoc={doc.html}
            className="min-h-0 flex-1 bg-white"
          />
        )}
      </section>
    </DialogOverlay>
  );
};
