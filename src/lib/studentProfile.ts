import { supabase } from './supabase';
import { selectWithOptionalColumns } from './supabase-schema';
import { StudentPlan, StudentStatus, TrialStatus, VerificationStatus } from '../types/portal';

export const WORKSHEET_COMPLETION_POINTS = 20;

export const normalizePlan = (value: unknown): StudentPlan =>
  String(value ?? '').trim().toLowerCase() === 'paid' ? 'paid' : 'free';

const TRIAL_STATUSES: TrialStatus[] = ['available', 'pending', 'approved', 'used'];

export const normalizeTrialStatus = (value: unknown): TrialStatus => {
  const normalized = String(value ?? '').trim().toLowerCase();
  return (TRIAL_STATUSES as string[]).includes(normalized) ? (normalized as TrialStatus) : 'available';
};

export const TRIAL_STATUS_LABELS: Record<TrialStatus, string> = {
  available: 'Available',
  pending: 'Pending',
  approved: 'Approved',
  used: 'Used',
};

const VERIFICATION_STATUSES: VerificationStatus[] = ['unverified', 'pending', 'verified'];

export const normalizeVerificationStatus = (value: unknown): VerificationStatus => {
  const normalized = String(value ?? '').trim().toLowerCase();
  return (VERIFICATION_STATUSES as string[]).includes(normalized) ? (normalized as VerificationStatus) : 'unverified';
};

export const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  unverified: 'Unverified',
  pending: 'Verification Pending',
  verified: 'Verified',
};

const USERNAME_PATTERN = /^[a-z0-9][a-z0-9_.]*[a-z0-9]$/;

/** Usernames are stored lowercase with no spaces. */
export function normalizeUsername(value: string): string {
  return value.replace(/\s+/g, '').trim().toLowerCase();
}

export function validateUsername(value: string): { valid: boolean; username: string; error?: string } {
  const username = normalizeUsername(value);
  if (!username) return { valid: false, username, error: 'Choose a username.' };
  if (username.length < 3) return { valid: false, username, error: 'Username must be at least 3 characters.' };
  if (username.length > 24) return { valid: false, username, error: 'Username must be 24 characters or fewer.' };
  if (!USERNAME_PATTERN.test(username) || username.includes('..')) {
    return { valid: false, username, error: 'Use only lowercase letters, numbers, dots and underscores (start and end with a letter or number).' };
  }
  return { valid: true, username };
}

export interface AccessProfile {
  plan?: StudentPlan | string | null;
  trialStatus?: TrialStatus | string | null;
}

/**
 * Single source of truth for live-class access: a paid plan, or an approved free trial.
 * Everything that opens a meeting link must go through this check.
 */
export function canJoinLiveClass(profile: AccessProfile | null | undefined): boolean {
  return normalizePlan(profile?.plan) === 'paid' || normalizeTrialStatus(profile?.trialStatus) === 'approved';
}

export interface FreshProfileAccess {
  plan: StudentPlan;
  trialStatus: TrialStatus;
  status: StudentStatus;
  verificationStatus: VerificationStatus;
  username?: string;
}

/** Reads the latest plan / trial / verification status straight from public.profiles. */
export async function fetchFreshProfileAccess(studentId: string): Promise<{ access?: FreshProfileAccess; error?: string }> {
  try {
    const { data, error } = await selectWithOptionalColumns(
      'profiles',
      'id,status,plan,trial_status,verification_status,username',
      (projection) => supabase.from('profiles').select(projection).eq('id', studentId).maybeSingle(),
    );
    if (error) return { error: formatSupabaseError(error) };
    if (!data) return { error: 'Student profile was not found.' };
    const row = data as { status?: unknown; plan?: unknown; trial_status?: unknown; verification_status?: unknown; username?: unknown };
    const rawStatus = String(row.status ?? '').trim().toLowerCase();
    return {
      access: {
        plan: normalizePlan(row.plan),
        trialStatus: normalizeTrialStatus(row.trial_status),
        status: rawStatus === 'rejected' ? 'rejected' : 'approved',
        verificationStatus: normalizeVerificationStatus(row.verification_status),
        username: typeof row.username === 'string' && row.username ? row.username : undefined,
      },
    };
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Unable to verify student access.' };
  }
}

export type LiveAccessState = 'paid' | 'trial-approved' | 'trial-pending' | 'trial-available' | 'trial-used';

export interface LiveAccess {
  state: LiveAccessState;
  canJoin: boolean;
  needsTrialRequest: boolean;
  badge: string;
  detail: string;
  joinLabel: string;
}

export function getLiveAccess(student: { plan?: StudentPlan | null; trialStatus?: TrialStatus | null }): LiveAccess {
  const canJoin = canJoinLiveClass(student);
  if (normalizePlan(student.plan) === 'paid') {
    return {
      state: 'paid',
      canJoin,
      needsTrialRequest: false,
      badge: 'Paid plan',
      detail: 'Your paid plan includes direct access to every live class in your batches.',
      joinLabel: 'Join live class',
    };
  }

  switch (normalizeTrialStatus(student.trialStatus)) {
    case 'approved':
      return {
        state: 'trial-approved',
        canJoin,
        needsTrialRequest: false,
        badge: '1 Free Trial Approved',
        detail: 'Your free trial is approved. Join one live class to use your free trial session.',
        joinLabel: 'Join free trial class',
      };
    case 'pending':
      return {
        state: 'trial-pending',
        canJoin,
        needsTrialRequest: false,
        badge: 'Free Trial Pending Approval',
        detail: 'Your free trial request is waiting for teacher approval. Joining unlocks as soon as it is approved.',
        joinLabel: 'Trial Pending Approval (Locked)',
      };
    case 'used':
      return {
        state: 'trial-used',
        canJoin,
        needsTrialRequest: false,
        badge: 'Free Trial Used',
        detail: 'Your 1 free trial class has been used. Upgrade to a paid plan to keep joining live classes.',
        joinLabel: 'Free Trial Used — Upgrade Required',
      };
    default:
      return {
        state: 'trial-available',
        canJoin,
        needsTrialRequest: true,
        badge: '1 Free Trial Available',
        detail: 'You have 1 free trial class available. Request it and Abdullah will approve your spot.',
        joinLabel: 'Request 1 Free Trial',
      };
  }
}

function formatSupabaseError(error: { message?: string; code?: string } | null | undefined) {
  const message = error?.message?.trim() || 'Unknown Supabase error';
  return error?.code ? `${message} (code: ${error.code})` : message;
}

export async function addUserPoints(pointsToAdd: number): Promise<{ total?: number; error?: string }> {
  const { data, error } = await supabase.rpc('add_user_points', { points_to_add: pointsToAdd });
  if (error) return { error: formatSupabaseError(error) };
  const total = typeof data === 'number' ? data : Number(data);
  if (!Number.isFinite(total)) return { error: 'add_user_points did not return a numeric points total.' };
  return { total };
}

export async function requestFreeTrialRpc(): Promise<{ status?: TrialStatus; error?: string }> {
  const { data, error } = await supabase.rpc('request_free_trial');
  if (error) return { error: formatSupabaseError(error) };
  const returned = typeof data === 'string'
    ? data
    : data && typeof data === 'object'
      ? (data as { trial_status?: unknown }).trial_status
      : undefined;
  return { status: returned === undefined ? 'pending' : normalizeTrialStatus(returned) };
}

export interface ProfileAccessUpdate {
  plan?: StudentPlan;
  trialStatus?: TrialStatus;
}

export async function updateProfileAccess(studentId: string, updates: ProfileAccessUpdate): Promise<{ success: boolean; error?: string }> {
  const row: { plan?: StudentPlan; trial_status?: TrialStatus } = {};
  if (updates.plan) row.plan = updates.plan;
  if (updates.trialStatus) row.trial_status = updates.trialStatus;
  if (Object.keys(row).length === 0) return { success: true };

  const { data, error } = await supabase.from('profiles').update(row).eq('id', studentId).select('id');
  if (error) return { success: false, error: formatSupabaseError(error) };
  if (!data?.length) {
    return { success: false, error: 'No profile row was updated — the teacher account may not have permission to edit this student.' };
  }
  return { success: true };
}

const isUniqueViolation = (error: { code?: string } | null | undefined) => error?.code === '23505';

/** Student taps "Request Verification": unverified -> pending. */
export async function requestVerificationRpc(): Promise<{ status?: VerificationStatus; error?: string }> {
  const { data, error } = await supabase.rpc('request_verification');
  if (error) return { error: formatSupabaseError(error) };
  return { status: normalizeVerificationStatus(data) };
}

export interface StudentProfileDetailsInput {
  username: string;
  firstName: string;
  lastName: string;
}

/** Teacher-side edit of a student's username and legal name. */
export async function updateStudentProfileDetails(
  studentId: string,
  input: StudentProfileDetailsInput,
): Promise<{ success: boolean; error?: string }> {
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  if (!firstName) return { success: false, error: 'First name is required.' };

  const usernameCheck = validateUsername(input.username);
  if (!usernameCheck.valid) return { success: false, error: usernameCheck.error };

  const { data, error } = await supabase
    .from('profiles')
    .update({
      username: usernameCheck.username,
      first_name: firstName,
      last_name: lastName,
      full_name: [firstName, lastName].filter(Boolean).join(' '),
    })
    .eq('id', studentId)
    .select('id');

  if (error) {
    if (isUniqueViolation(error)) {
      return { success: false, error: `@${usernameCheck.username} is already taken. Choose a different username.` };
    }
    return { success: false, error: formatSupabaseError(error) };
  }
  if (!data?.length) {
    return { success: false, error: 'No profile row was updated — the teacher account may not have permission to edit this student.' };
  }
  return { success: true };
}

/** Teacher-side verification decision: verified, or reset back to unverified. */
export async function updateStudentVerification(
  studentId: string,
  status: VerificationStatus,
): Promise<{ success: boolean; error?: string }> {
  const { data, error } = await supabase
    .from('profiles')
    .update({ verification_status: status })
    .eq('id', studentId)
    .select('id');
  if (error) return { success: false, error: formatSupabaseError(error) };
  if (!data?.length) {
    return { success: false, error: 'No profile row was updated — the teacher account may not have permission to verify this student.' };
  }
  return { success: true };
}

/** Emails the student a Supabase password-recovery link. */
export async function sendPasswordResetEmail(email: string): Promise<{ success: boolean; error?: string }> {
  const target = email.trim().toLowerCase();
  if (!target) return { success: false, error: 'This student has no email address on file.' };
  const redirectTo = import.meta.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL || `${window.location.origin}/`;
  const { error } = await supabase.auth.resetPasswordForEmail(target, { redirectTo });
  if (error) return { success: false, error: formatSupabaseError(error) };
  return { success: true };
}
