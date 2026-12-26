import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Loader2,
  Lock,
  Mail,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { AuthGateIntent } from '../../types/portal';
import { validateStudentEmail } from '../../utils/formatters';
import { BrandMonogram } from '../BrandMonogram';

interface AuthModalProps {
  mode: 'signin' | 'signup';
  intent: AuthGateIntent;
  trialCourse?: string;
  guestPoints?: number;
  onClose: () => void;
  onStudentLogin: (email: string, password: string) => Promise<{ error?: string }>;
  onStudentRegister: (data: {
    name: string;
    email: string;
    password: string;
    gradeLevel: string;
    requestNote?: string;
  }) => Promise<{ success: boolean; error?: string; confirmationRequired?: boolean }>;
  onOpenTeacherLogin: () => void;
}

const GRADE_OPTIONS = [
  'Year 10 / IGCSE',
  'Year 11 / IGCSE',
  'Year 12 / AS Level',
  'Year 13 / A2 Level',
  'O Level Candidate',
];

function getIntentNote(intent: AuthGateIntent, guestPoints: number, trialCourse?: string): string | null {
  switch (intent) {
    case 'progress':
      return 'Sign in to see your points, topic mastery and upcoming classes.';
    case 'save-progress':
      return guestPoints > 0
        ? `You've earned ${guestPoints} points as a guest. Sign in or create a free account to keep them.`
        : 'Create a free account to save your points and track progress across every topic.';
    case 'continue':
      return 'Sign in or create a free account to unlock the next level on your path and keep your stars.';
    case 'trial':
      return trialCourse
        ? `Request a free trial for ${trialCourse}. Sign in or create a student account and Abdullah will confirm your spot.`
        : 'Request a free trial class. Sign in or create a student account and Abdullah will confirm your spot.';
    case 'live':
      return 'Sign in to join the live classroom and see your upcoming classes.';
    default:
      return null;
  }
}

export const AuthModal: React.FC<AuthModalProps> = ({
  mode,
  intent,
  trialCourse,
  guestPoints = 0,
  onClose,
  onStudentLogin,
  onStudentRegister,
  onOpenTeacherLogin,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const [studentMode, setStudentMode] = useState<'signin' | 'signup'>(mode);

  const [studentEmail, setStudentEmail] = useState('');
  const [studentPassword, setStudentPassword] = useState('');
  const [studentRememberMe, setStudentRememberMe] = useState(true);

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regGrade, setRegGrade] = useState('Year 11 / IGCSE');
  const [regNote, setRegNote] = useState(
    intent === 'trial' && trialCourse ? `I'd like to request a free trial for ${trialCourse}.` : '',
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [onClose]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsSubmitting(true);
    try {
      const result = await onStudentLogin(studentEmail.trim().toLowerCase(), studentPassword);
      if (result.error) {
        setErrorMessage(result.error);
        const lower = result.error.toLowerCase();
        if (lower.includes('no student profile') || lower.includes('complete your registration')) {
          setRegEmail(studentEmail.trim().toLowerCase());
          setRegPassword(studentPassword);
          setStudentMode('signup');
        }
      }
    } catch {
      setErrorMessage('Unable to sign in right now. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!regName.trim() || !regEmail.trim() || !regPassword.trim()) {
      setErrorMessage('Please fill in all required fields.');
      return;
    }

    const emailCheck = validateStudentEmail(regEmail);
    if (!emailCheck.valid) {
      setErrorMessage(emailCheck.error || 'Please enter a valid personal or school email.');
      return;
    }

    if (regPassword.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await onStudentRegister({
        name: regName.trim(),
        email: regEmail.trim().toLowerCase(),
        password: regPassword,
        gradeLevel: regGrade.trim(),
        requestNote: regNote.trim(),
      });

      if (!res.success) {
        setErrorMessage(res.error || 'Unable to submit registration. Please try again.');
        return;
      }

      setSuccessMessage(
        res.confirmationRequired
          ? 'Check your email to confirm your account. Once confirmed, sign in to see your approval status.'
          : 'Registration submitted. Your account is pending teacher approval.',
      );
      setStudentMode('signin');
    } catch {
      setErrorMessage('Registration could not be completed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const intentNote = getIntentNote(intent, guestPoints, trialCourse);
  const inputClass =
    'w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-600 focus:bg-white dark:focus:bg-slate-900 focus:outline-none disabled:opacity-50';
  const plainInputClass =
    'w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-600 focus:bg-white dark:focus:bg-slate-900 focus:outline-none disabled:opacity-50';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        tabIndex={-1}
        className="relative my-auto w-full max-w-[460px] overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl transition-colors focus:outline-none"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-6 pt-5 sm:px-7">
          <div className="flex items-center gap-2.5">
            <BrandMonogram size="sm" />
            <div className="leading-tight">
              <p className="font-display text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">
                MathsByAbdullah
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">IGCSE 0580 Open Study Hub</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="-mr-1.5 rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 px-6 pb-6 pt-4 sm:px-7">
          {intentNote && (
            <div className="flex items-start gap-2.5 rounded-xl border border-indigo-100 dark:border-indigo-900/60 bg-indigo-50 dark:bg-indigo-950/40 p-3 text-xs leading-relaxed text-indigo-800 dark:text-indigo-200">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <p>{intentNote}</p>
            </div>
          )}

          <div className="flex items-end justify-between gap-3">
            <div className="space-y-1">
              <h2
                id="auth-modal-title"
                className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100"
              >
                {studentMode === 'signin' ? 'Sign in to your account' : 'Create your free account'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {studentMode === 'signin'
                  ? 'Save your points, track mastery and join live classes.'
                  : 'Free to join. Keep your points and progress across visits.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setStudentMode(studentMode === 'signin' ? 'signup' : 'signin');
                setErrorMessage(null);
              }}
              className="shrink-0 whitespace-nowrap text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              {studentMode === 'signin' ? 'New student?' : 'Have an account?'}
            </button>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p className="leading-snug">{errorMessage}</p>
            </div>
          )}
          {successMessage && (
            <div
              role="status"
              className="rounded-xl border border-teal-200 dark:border-teal-900/60 bg-teal-50 dark:bg-teal-950/40 p-3 text-xs leading-relaxed text-teal-800 dark:text-teal-300"
            >
              {successMessage}
            </div>
          )}

          {studentMode === 'signin' ? (
            <form onSubmit={handleSignIn} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="modal-login-email" className="block text-xs font-semibold text-slate-900 dark:text-slate-200">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <input
                    id="modal-login-email"
                    type="email"
                    required
                    autoComplete="email"
                    disabled={isSubmitting}
                    value={studentEmail}
                    onChange={(e) => setStudentEmail(e.target.value)}
                    placeholder="e.g. yourname@gmail.com"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="modal-login-password" className="block text-xs font-semibold text-slate-900 dark:text-slate-200">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <input
                    id="modal-login-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    disabled={isSubmitting}
                    value={studentPassword}
                    onChange={(e) => setStudentPassword(e.target.value)}
                    placeholder="••••••••"
                    className={inputClass}
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                <input
                  type="checkbox"
                  checked={studentRememberMe}
                  onChange={(e) => setStudentRememberMe(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600 dark:border-slate-600"
                />
                <span className="select-none font-medium text-slate-800 dark:text-slate-200">
                  Remember me on this device
                </span>
              </label>

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-slate-900 dark:bg-indigo-600 py-3 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:hover:bg-indigo-500 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-white" aria-hidden="true" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSignUp} className="space-y-3.5">
              <div className="space-y-1.5">
                <label htmlFor="modal-reg-name" className="block text-xs font-semibold text-slate-900 dark:text-slate-200">
                  Full name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <input
                    id="modal-reg-name"
                    type="text"
                    required
                    autoComplete="name"
                    disabled={isSubmitting}
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="e.g. Taha Siddiqui"
                    className={plainInputClass + ' pl-10'}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="modal-reg-email" className="block text-xs font-semibold text-slate-900 dark:text-slate-200">
                    Email address
                  </label>
                  <input
                    id="modal-reg-email"
                    type="email"
                    required
                    autoComplete="email"
                    disabled={isSubmitting}
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="student@gmail.com"
                    className={plainInputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="modal-reg-password" className="block text-xs font-semibold text-slate-900 dark:text-slate-200">
                    Create password
                  </label>
                  <input
                    id="modal-reg-password"
                    type="password"
                    required
                    autoComplete="new-password"
                    disabled={isSubmitting}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className={plainInputClass}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="modal-reg-grade" className="block text-xs font-semibold text-slate-900 dark:text-slate-200">
                  Academic grade / exam target
                </label>
                <select
                  id="modal-reg-grade"
                  value={regGrade}
                  disabled={isSubmitting}
                  onChange={(e) => setRegGrade(e.target.value)}
                  className={plainInputClass}
                >
                  {GRADE_OPTIONS.map((grade) => (
                    <option key={grade} value={grade}>{grade}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="modal-reg-note" className="block text-xs font-semibold text-slate-900 dark:text-slate-200">
                  Request course / note to Abdullah (optional)
                </label>
                <textarea
                  id="modal-reg-note"
                  rows={2}
                  disabled={isSubmitting}
                  value={regNote}
                  onChange={(e) => setRegNote(e.target.value)}
                  placeholder="e.g. Interested in IGCSE Mathematics Extended paper drills..."
                  className={plainInputClass + ' text-xs'}
                />
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Disposable and placeholder domains (@example.com, @test.com) are rejected. Please use your legitimate personal or school email.
              </p>

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-slate-900 dark:bg-indigo-600 py-3 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:hover:bg-indigo-500 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-white" aria-hidden="true" />
                    <span>Submitting registration...</span>
                  </>
                ) : (
                  <>
                    <span>Create Free Account</span>
                    <ArrowRight className="h-4 w-4 text-teal-300" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>
          )}
        </div>

        {/* Tutor entry stays quiet inside the student modal */}
        <div className="flex flex-col items-center gap-1.5 border-t border-slate-100 dark:border-slate-800 px-6 py-4 sm:px-7">
          <p className="text-center text-[11px] text-slate-400 dark:text-slate-500">
            Student accounts power your points, progress and live classes.
          </p>
          <button
            type="button"
            onClick={onOpenTeacherLogin}
            className="inline-flex items-center gap-1 rounded text-[11px] font-medium text-slate-400 dark:text-slate-500 transition-colors hover:text-slate-600 dark:hover:text-slate-300 hover:underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <Lock className="h-3 w-3" aria-hidden="true" />
            <span>Tutor Sign In</span>
          </button>
        </div>
      </div>
    </div>
  );
};
