import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { normalizeUsername, validateUsername } from '../../lib/studentProfile';

export interface SignupDraft {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  password: string;
  gradeLevel: string;
  requestNote: string;
}

export const GRADE_OPTIONS = [
  'Year 10 / IGCSE',
  'Year 11 / IGCSE',
  'Year 12 / AS Level',
  'Year 13 / A2 Level',
  'O Level Candidate',
];

export const createSignupDraft = (gradeLevel = GRADE_OPTIONS[1]): SignupDraft => ({
  firstName: '',
  lastName: '',
  username: '',
  email: '',
  password: '',
  gradeLevel,
  requestNote: '',
});

/** Client-side checks before sign-up hits Supabase. Uniqueness is verified by the database. */
export function validateSignupDraft(draft: SignupDraft): string | null {
  if (!draft.firstName.trim()) return 'Enter your first name.';
  if (!draft.lastName.trim()) return 'Enter your last name.';
  const usernameCheck = validateUsername(draft.username);
  if (!usernameCheck.valid) return usernameCheck.error ?? 'Choose a valid username.';
  if (!draft.email.trim()) return 'Enter your email address.';
  if (draft.password.length < 8) return 'Password must be at least 8 characters long.';
  return null;
}

type UsernameAvailability = 'empty' | 'invalid' | 'checking' | 'available' | 'taken';

interface SignupFieldsProps {
  idPrefix: string;
  draft: SignupDraft;
  onChange: (patch: Partial<SignupDraft>) => void;
  disabled?: boolean;
  inputClass: string;
}

export const SignupFields: React.FC<SignupFieldsProps> = ({
  idPrefix,
  draft,
  onChange,
  disabled = false,
  inputClass,
}) => {
  const [availability, setAvailability] = useState<UsernameAvailability>('empty');
  const normalizedUsername = normalizeUsername(draft.username);
  const usernameCheck = validateUsername(draft.username);

  useEffect(() => {
    if (!normalizedUsername) {
      setAvailability('empty');
      return;
    }
    if (!usernameCheck.valid) {
      setAvailability('invalid');
      return;
    }

    let cancelled = false;
    setAvailability('checking');
    const timer = window.setTimeout(async () => {
      const { data, error } = await supabase.rpc('is_username_available', { candidate: usernameCheck.username });
      if (cancelled) return;
      if (error) {
        setAvailability('empty');
        return;
      }
      setAvailability(data === false ? 'taken' : 'available');
    }, 400);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [normalizedUsername, usernameCheck.valid, usernameCheck.username]);

  const fieldId = (name: string) => `${idPrefix}-reg-${name}`;

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor={fieldId('first-name')} className="block text-xs font-semibold text-slate-900 dark:text-slate-200">
            First name
          </label>
          <input
            id={fieldId('first-name')}
            type="text"
            required
            autoComplete="given-name"
            disabled={disabled}
            value={draft.firstName}
            onChange={(event) => onChange({ firstName: event.target.value })}
            placeholder="e.g. Taha"
            className={inputClass}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor={fieldId('last-name')} className="block text-xs font-semibold text-slate-900 dark:text-slate-200">
            Last name
          </label>
          <input
            id={fieldId('last-name')}
            type="text"
            required
            autoComplete="family-name"
            disabled={disabled}
            value={draft.lastName}
            onChange={(event) => onChange({ lastName: event.target.value })}
            placeholder="e.g. Siddiqui"
            className={inputClass}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor={fieldId('username')} className="block text-xs font-semibold text-slate-900 dark:text-slate-200">
          Username
        </label>
        <div className="relative">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400"
          >
            @
          </span>
          <input
            id={fieldId('username')}
            type="text"
            required
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={24}
            disabled={disabled}
            value={draft.username}
            onChange={(event) => onChange({ username: event.target.value })}
            placeholder="taha.studies"
            aria-describedby={`${fieldId('username')}-status`}
            className={`${inputClass} pl-8`}
          />
        </div>
        <p
          id={`${fieldId('username')}-status`}
          aria-live="polite"
          className={`flex min-h-4 items-center gap-1.5 text-[11px] ${
            availability === 'taken' || availability === 'invalid'
              ? 'text-amber-600 dark:text-amber-400'
              : availability === 'available'
                ? 'text-teal-600 dark:text-teal-400'
                : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {availability === 'empty' && <span>3–24 characters: lowercase letters, numbers, dots and underscores.</span>}
          {availability === 'invalid' && <span>{usernameCheck.error}</span>}
          {availability === 'checking' && (
            <>
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              <span>Checking @{normalizedUsername}…</span>
            </>
          )}
          {availability === 'available' && (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>@{normalizedUsername} is available</span>
            </>
          )}
          {availability === 'taken' && (
            <>
              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>@{normalizedUsername} is already taken — try another.</span>
            </>
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor={fieldId('email')} className="block text-xs font-semibold text-slate-900 dark:text-slate-200">
            Email address
          </label>
          <input
            id={fieldId('email')}
            type="email"
            required
            autoComplete="email"
            disabled={disabled}
            value={draft.email}
            onChange={(event) => onChange({ email: event.target.value })}
            placeholder="student@gmail.com"
            className={inputClass}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor={fieldId('password')} className="block text-xs font-semibold text-slate-900 dark:text-slate-200">
            Create password
          </label>
          <input
            id={fieldId('password')}
            type="password"
            required
            autoComplete="new-password"
            disabled={disabled}
            value={draft.password}
            onChange={(event) => onChange({ password: event.target.value })}
            placeholder="At least 8 characters"
            className={inputClass}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor={fieldId('grade')} className="block text-xs font-semibold text-slate-900 dark:text-slate-200">
          Academic grade / exam target
        </label>
        <select
          id={fieldId('grade')}
          value={draft.gradeLevel}
          disabled={disabled}
          onChange={(event) => onChange({ gradeLevel: event.target.value })}
          className={inputClass}
        >
          {GRADE_OPTIONS.map((grade) => (
            <option key={grade} value={grade}>{grade}</option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <label htmlFor={fieldId('note')} className="block text-xs font-semibold text-slate-900 dark:text-slate-200">
          Request course / note to Abdullah (optional)
        </label>
        <textarea
          id={fieldId('note')}
          rows={2}
          disabled={disabled}
          value={draft.requestNote}
          onChange={(event) => onChange({ requestNote: event.target.value })}
          placeholder="e.g. Interested in IGCSE Mathematics Extended paper drills..."
          className={`${inputClass} text-xs`}
        />
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        Disposable and placeholder domains (@example.com, @test.com) are rejected. Please use your legitimate personal or school email.
      </p>
    </>
  );
};
