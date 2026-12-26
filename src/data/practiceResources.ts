import { PracticeQuestion, PracticeTopic } from './practiceSyllabus';

export type ResourceTier = 'free' | 'paid';

export type ResourceKind =
  | 'intro-video'
  | 'starter-worksheet'
  | 'worked-solutions'
  | 'worksheet-pack'
  | 'walkthroughs';

export interface TopicResource {
  id: string;
  kind: ResourceKind;
  tier: ResourceTier;
  title: string;
  description: string;
  meta: string;
}

const OPTION_LETTERS = 'ABCDEF';

export function getTopicResources(topic: PracticeTopic): TopicResource[] {
  return [
    {
      id: `${topic.id}-intro-video`,
      kind: 'intro-video',
      tier: 'free',
      title: 'Intro video',
      description: `A short guided run-through of ${topic.title.toLowerCase()} with worked warm-up questions.`,
      meta: 'Free preview',
    },
    {
      id: `${topic.id}-starter-worksheet`,
      kind: 'starter-worksheet',
      tier: 'free',
      title: 'Worksheet 1 — Starter',
      description: 'A one-page warm-up worksheet you can open, print and download.',
      meta: 'Free preview',
    },
    {
      id: `${topic.id}-worked-solutions`,
      kind: 'worked-solutions',
      tier: 'paid',
      title: 'Worked Solutions',
      description: 'Full step-by-step solutions for every question in this topic.',
      meta: 'Paid plan',
    },
    {
      id: `${topic.id}-worksheet-pack`,
      kind: 'worksheet-pack',
      tier: 'paid',
      title: 'Full Worksheet Pack',
      description: 'The complete worksheet set for this topic with a separate answer key.',
      meta: 'Paid plan',
    },
    {
      id: `${topic.id}-walkthroughs`,
      kind: 'walkthroughs',
      tier: 'paid',
      title: 'Full Walkthroughs',
      description: 'Guided walkthrough notes for every exam-style question in this topic.',
      meta: 'Paid plan',
    },
  ];
}

export interface IntroSlide {
  kicker: string;
  title: string;
  body?: string;
  bullets?: string[];
}

export function buildIntroSlides(topic: PracticeTopic): IntroSlide[] {
  const slides: IntroSlide[] = [
    {
      kicker: `${topic.code} · Topic intro`,
      title: topic.title,
      body: topic.summary,
    },
  ];

  topic.questions.forEach((question, index) => {
    slides.push({
      kicker: `Try question ${index + 1}`,
      title: question.prompt,
      bullets: question.options.map((option, optionIndex) => `${OPTION_LETTERS[optionIndex] ?? '?'} · ${option}`),
    });
    slides.push({
      kicker: `Answer ${index + 1}`,
      title: `${OPTION_LETTERS[question.answerIndex] ?? '?'} · ${question.options[question.answerIndex] ?? ''}`,
      body: question.explanation,
    });
  });

  return slides;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function questionBlock(question: PracticeQuestion, index: number, options: { showAnswerSpace?: boolean } = {}): string {
  const optionsHtml = question.options
    .map((option, optionIndex) => `<li><span class="letter">${OPTION_LETTERS[optionIndex] ?? '?'}</span><span>${escapeHtml(option)}</span></li>`)
    .join('');
  return `
    <article class="question">
      <p class="q-number">Question ${index + 1}</p>
      <p class="prompt">${escapeHtml(question.prompt)}</p>
      <ul class="options">${optionsHtml}</ul>
      ${options.showAnswerSpace ? '<div class="answer-space"><span>Working</span></div>' : ''}
    </article>
  `;
}

function solutionBlock(question: PracticeQuestion, index: number): string {
  const answer = question.options[question.answerIndex] ?? '';
  return `
    <article class="question">
      <p class="q-number">Question ${index + 1}</p>
      <p class="prompt">${escapeHtml(question.prompt)}</p>
      <p class="answer"><strong>Answer:</strong> ${OPTION_LETTERS[question.answerIndex] ?? '?'} · ${escapeHtml(answer)}</p>
      <p class="explanation">${escapeHtml(question.explanation)}</p>
    </article>
  `;
}

function walkthroughBlock(question: PracticeQuestion, index: number): string {
  const steps = question.explanation
    .split(/(?<=[.!?])\s+/)
    .map((step) => step.trim())
    .filter(Boolean);
  const stepsHtml = steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('');
  const answer = question.options[question.answerIndex] ?? '';
  return `
    <article class="question">
      <p class="q-number">Walkthrough ${index + 1}</p>
      <p class="prompt">${escapeHtml(question.prompt)}</p>
      <ol class="steps">${stepsHtml}</ol>
      <p class="answer"><strong>Final answer:</strong> ${OPTION_LETTERS[question.answerIndex] ?? '?'} · ${escapeHtml(answer)}</p>
    </article>
  `;
}

function documentShell(topic: PracticeTopic, title: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)} · ${escapeHtml(topic.code)}</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; background: #f1f5f9; color: #0f172a; font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; line-height: 1.55; }
  .page { max-width: 760px; margin: 0 auto; padding: 40px 32px 56px; background: #ffffff; min-height: 100vh; }
  .brand { font-size: 11px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: #0d9488; margin: 0; }
  h1 { font-size: 26px; line-height: 1.15; margin: 10px 0 6px; letter-spacing: -0.01em; }
  .meta { font-size: 12px; color: #64748b; margin: 0 0 26px; }
  .question { border: 1px solid #e2e8f0; border-radius: 14px; padding: 18px 10px 20px 20px; margin: 0 0 16px; break-inside: avoid; }
  .q-number { font-size: 11px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #4f46e5; margin: 0 0 6px; }
  .prompt { font-size: 15px; font-weight: 600; margin: 0 0 10px; }
  .options { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
  .options li { display: flex; align-items: flex-start; gap: 8px; font-size: 13px; color: #334155; }
  .letter { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; flex: 0 0 20px; border-radius: 6px; border: 1px solid #cbd5e1; background: #f8fafc; font-size: 11px; font-weight: 700; color: #475569; }
  .answer-space { margin-top: 14px; border-top: 1px dashed #cbd5e1; padding-top: 10px; min-height: 56px; }
  .answer-space span { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #94a3b8; }
  .answer { margin: 10px 0 6px; font-size: 13px; color: #0f172a; }
  .explanation { margin: 0; font-size: 13px; color: #334155; }
  .steps { margin: 8px 0 10px; padding-left: 20px; font-size: 13px; color: #334155; }
  .steps li { margin-bottom: 5px; }
  .answer-key { margin-top: 30px; border-top: 2px solid #0f172a; padding-top: 16px; }
  .answer-key h2 { font-size: 14px; margin: 0 0 10px; }
  .answer-key ol { margin: 0; padding-left: 20px; font-size: 13px; color: #334155; }
  .footer { margin-top: 32px; font-size: 11px; color: #94a3b8; }
  @media print { body { background: #ffffff; } .page { padding: 0; max-width: none; } }
</style>
</head>
<body>
  <main class="page">
    <p class="brand">MathsByAbdullah · Cambridge IGCSE 0580</p>
    <h1>${escapeHtml(title)}</h1>
    <p class="meta">${escapeHtml(topic.code)} · ${escapeHtml(topic.title)}</p>
    ${body}
    <p class="footer">${escapeHtml(topic.title)} · ${escapeHtml(title)} · MathsByAbdullah</p>
  </main>
</body>
</html>`;
}

export interface ResourceDocument {
  fileName: string;
  html: string;
  dataUrl: string;
}

export function buildResourceDocument(topic: PracticeTopic, kind: ResourceKind): ResourceDocument {
  let title = '';
  let body = '';
  let slug = '';

  switch (kind) {
    case 'starter-worksheet': {
      title = 'Worksheet 1 — Starter';
      slug = 'starter-worksheet';
      const starterQuestions = topic.questions.slice(0, 2);
      body = starterQuestions
        .map((question, index) => questionBlock(question, index, { showAnswerSpace: true }))
        .join('');
      break;
    }
    case 'worked-solutions': {
      title = 'Worked Solutions';
      slug = 'worked-solutions';
      body = topic.questions.map((question, index) => solutionBlock(question, index)).join('');
      break;
    }
    case 'worksheet-pack': {
      title = 'Full Worksheet Pack';
      slug = 'full-worksheet-pack';
      const questions = topic.questions.map((question, index) => questionBlock(question, index, { showAnswerSpace: true })).join('');
      const key = topic.questions
        .map((question) => {
          const answer = question.options[question.answerIndex] ?? '';
          return `<li>${OPTION_LETTERS[question.answerIndex] ?? '?'} · ${escapeHtml(answer)}</li>`;
        })
        .join('');
      body = `${questions}<section class="answer-key"><h2>Answer key</h2><ol>${key}</ol></section>`;
      break;
    }
    case 'walkthroughs': {
      title = 'Full Walkthroughs';
      slug = 'full-walkthroughs';
      body = topic.questions.map((question, index) => walkthroughBlock(question, index)).join('');
      break;
    }
    default: {
      title = 'Worksheet 1 — Starter';
      slug = 'starter-worksheet';
      body = topic.questions.slice(0, 2).map((question, index) => questionBlock(question, index, { showAnswerSpace: true })).join('');
    }
  }

  const html = documentShell(topic, title, body);
  return {
    fileName: `${topic.code.toLowerCase()}-${slug}.html`,
    html,
    dataUrl: `data:text/html;charset=utf-8,${encodeURIComponent(html)}`,
  };
}
