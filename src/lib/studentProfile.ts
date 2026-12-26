import { supabase } from './supabase';
import { selectWithOptionalColumns } from './supabase-schema';
import { StudentPlan, StudentStatus, TrialStatus } from '../types/portal';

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
}

/** Reads the latest plan / trial status straight from public.profiles. */
export async function fetchFreshProfileAccess(studentId: string): Promise<{ access?: FreshProfileAccess; error?: string }> {
  try {
    const { data, error } = await selectWithOptionalColumns(
      'profiles',
      'id,status,plan,trial_status',
      (projection) => supabase.from('profiles').select(projection).eq('id', studentId).maybeSingle(),
    );
    if (error) return { error: formatSupabaseError(error) };
    if (!data) return { error: 'Student profile was not found.' };
    const row = data as { status?: unknown; plan?: unknown; trial_status?: unknown };
    const rawStatus = String(row.status ?? '').trim().toLowerCase();
    return {
      access: {
        plan: normalizePlan(row.plan),
        trialStatus: normalizeTrialStatus(row.trial_status),
        status: rawStatus === 'approved' ? 'approved' : rawStatus === 'rejected' ? 'rejected' : 'pending',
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
