import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Loader2,
  Lock,
  Mail,
  Sparkles,
  X,
} from 'lucide-react';
import { AuthGateIntent } from '../../types/portal';
import { validateStudentEmail } from '../../utils/formatters';
import { BrandMonogram } from '../BrandMonogram';
import { SignupFields, createSignupDraft, validateSignupDraft, type SignupDraft } from '../auth/SignupFields';

interface AuthModalProps {
  mode: 'signin' | 'signup';
  intent: AuthGateIntent;
  trialCourse?: string;
  guestPoints?: number;
  onClose: () => void;
  onStudentLogin: (email: string, password: string) => Promise<{ error?: string }>;
  onStudentRegister: (data: SignupDraft) => Promise<{ success: boolean; error?: string; confirmationRequired?: boolean }>;
  onOpenTeacherLogin: () => void;
}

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

  const [reg, setReg] = useState<SignupDraft>(() => createSignupDraft());
  const updateReg = React.useCallback((patch: Partial<SignupDraft>) => {
    setReg((prev) => ({ ...prev, ...patch }));
  }, []);

  useEffect(() => {
    if (intent === 'trial' && trialCourse) {
      setReg((prev) => ({ ...prev, requestNote: prev.requestNote || `I'd like to request a free trial for ${trialCourse}.` }));
    }
  }, [intent, trialCourse]);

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
          updateReg({ email: studentEmail.trim().toLowerCase(), password: studentPassword });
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

    const draftError = validateSignupDraft(reg);
    if (draftError) {
      setErrorMessage(draftError);
      return;
    }

    const emailCheck = validateStudentEmail(reg.email);
    if (!emailCheck.valid) {
      setErrorMessage(emailCheck.error || 'Please enter a valid personal or school email.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await onStudentRegister({
        ...reg,
        firstName: reg.firstName.trim(),
        lastName: reg.lastName.trim(),
        username: reg.username.trim().toLowerCase(),
        email: reg.email.trim().toLowerCase(),
        gradeLevel: reg.gradeLevel.trim(),
        requestNote: reg.requestNote.trim(),
      });

      if (!res.success) {
        setErrorMessage(res.error || 'Unable to create your account. Please try again.');
        return;
      }

      if (res.confirmationRequired) {
        setSuccessMessage('Check your email to confirm your account, then sign in.');
        setStudentMode('signin');
      }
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
              <SignupFields
                idPrefix="modal"
                draft={reg}
                onChange={updateReg}
                disabled={isSubmitting}
                inputClass={plainInputClass}
              />

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-slate-900 dark:bg-indigo-600 py-3 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:hover:bg-indigo-500 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-white" aria-hidden="true" />
                    <span>Creating your account...</span>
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
