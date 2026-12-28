import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Eye } from 'lucide-react';
import { ToastBanner } from './components/ToastBanner';
import { TopNav } from './components/TopNav';
import { AuthPage } from './components/auth/AuthPage';
const PhotoToPdfScanner = lazy(() =>
  import('./components/student/PhotoToPdfScanner').then(({ PhotoToPdfScanner }) => ({ default: PhotoToPdfScanner })),
);
import { PendingApprovalPage } from './components/auth/PendingApprovalPage';
import { ResetPasswordPage } from './components/auth/ResetPasswordPage';
import { type SignupDraft } from './components/auth/SignupFields';
import { StudentAssignments } from './components/student/StudentAssignments';
import { StudentDashboard } from './components/student/StudentDashboard';
import { StudentSchedule } from './components/student/StudentSchedule';
import { TeacherAdmin } from './components/teacher/TeacherAdmin';
import { HubNav } from './components/hub/HubNav';
import { HubFooter } from './components/hub/HubFooter';
import { AuthModal } from './components/hub/AuthModal';
import { LiveClassesHub } from './components/hub/LiveClassesHub';
import { MyProgressHub } from './components/hub/MyProgressHub';
import { PracticeHub } from './components/practice/PracticeHub';
import { usePortalStore } from './hooks/usePortalStore';
import { usePracticeLevels } from './hooks/usePracticeLevels';
import { useBiomes } from './hooks/useBiomes';
import { PracticePreviewRole, AuthGateIntent, HubTab, Student, StudentPlan, StudentStatus, StudentTab, TeacherTab, TrialStatus, UploadedFileMeta, UserSession, VerificationStatus } from './types/portal';
import { StrandId } from './data/practiceSyllabus';
import { supabase, supabaseHost } from './lib/supabase';
import { selectWithOptionalColumns } from './lib/supabase-schema';
import { getLiveAccess, normalizePlan, normalizeTrialStatus, normalizeVerificationStatus, StudentProfileDetailsInput, WORKSHEET_COMPLETION_POINTS } from './lib/studentProfile';
import { normalizeExternalUrl } from './utils/formatters';
import { POINTS_PER_CORRECT, PRACTICE_ACTION, formatPracticeDetails, summarizePractice } from './utils/practiceProgress';

const PREVIEW_ROLE_OPTIONS: { id: PracticePreviewRole; label: string }[] = [
  { id: 'guest', label: 'Guest' },
  { id: 'free', label: 'Free' },
  { id: 'signed-in', label: 'Signed-In' },
];

const PREVIEW_ROLE_LABEL: Record<PracticePreviewRole, string> = {
  guest: 'Guest',
  free: 'Free student',
  'signed-in': 'Signed-in student',
};

interface GuestTopicProgress {
  correct: number;
  total: number;
  points: number;
}

interface AuthModalState {
  mode: 'signin' | 'signup';
  intent: AuthGateIntent;
  trialCourse?: string;
}

const PROFILE_SELECT_COLUMNS = 'id,role,status,full_name,first_name,last_name,username,email,verification_status,grade_level,notes,request_note,created_at,points,plan,trial_status';

interface ProfileRow {
  id?: string | null;
  role?: string | null;
  status?: string | null;
  full_name?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  username?: string | null;
  email?: string | null;
  verification_status?: unknown;
  grade_level?: string | null;
  notes?: string | null;
  request_note?: string | null;
  created_at?: string | null;
  points?: unknown;
  plan?: unknown;
  trial_status?: unknown;
}

function buildStudentFromProfile(
  profile: ProfileRow,
  fallback: { id: string; email?: string | null; fullName?: string | null; gradeLevel?: string | null; requestNote?: string | null },
): Student {
  const userEmail = fallback.email?.trim().toLowerCase();
  const fullName = profile.full_name
    || [profile.first_name, profile.last_name].filter(Boolean).join(' ')
    || fallback.fullName
    || (userEmail ? userEmail.split('@')[0] : 'Student');
  const studentStatus = (profile.status || '').trim().toLowerCase();

  return {
    id: profile.id || fallback.id,
    name: fullName,
    firstName: profile.first_name || undefined,
    lastName: profile.last_name || undefined,
    username: profile.username || undefined,
    email: profile.email || userEmail || '',
    status: (studentStatus === 'rejected' ? 'rejected' : 'approved') as StudentStatus,
    verificationStatus: normalizeVerificationStatus(profile.verification_status),
    gradeLevel: profile.grade_level || fallback.gradeLevel || '',
    notes: profile.notes ?? undefined,
    requestNote: profile.request_note || fallback.requestNote || undefined,
    enrolledCourseIds: [],
    createdAt: profile.created_at || new Date().toISOString(),
    points: Number(profile.points) || 0,
    plan: normalizePlan(profile.plan),
    trialStatus: normalizeTrialStatus(profile.trial_status),
  };
}

const TEACHER_EMAIL = 'aa6993248@gmail.com';

/** Exact Supabase error text so sign-in failures are surfaced instead of swallowed. */
function describeSupabaseError(error: unknown): string {
  if (!error) return 'Unknown Supabase error';
  if (typeof error === 'string') return error;
  const record = error as { message?: unknown; details?: unknown; code?: unknown; status?: unknown };
  const message = typeof record.message === 'string' && record.message ? record.message : 'Unknown Supabase error';
  const details = typeof record.details === 'string' && record.details ? record.details : '';
  const meta = [
    record.code ? `code ${String(record.code)}` : '',
    typeof record.status === 'number' ? `HTTP ${record.status}` : '',
  ].filter(Boolean).join(', ');
  return [message, details, meta].filter(Boolean).join(' · ');
}

type AuthUserLike = { id: string; email?: string | null; user_metadata?: Record<string, unknown> | null };

/** Keeps a signed-in user on the portal when public.profiles cannot be read. */
function buildFallbackStudentFromAuthUser(user: AuthUserLike): Student {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value : null);
  return buildStudentFromProfile({}, {
    id: user.id,
    email: user.email,
    fullName: text(meta.full_name),
    gradeLevel: text(meta.grade_level),
    requestNote: text(meta.request_note),
  });
}

export default function App() {
  const {
    state,
    loading: portalLoading,
    loadError,
    profileDebug,
    refreshPortalData,
    refreshStudentAccess,
    logActivity,
    awardPoints,
    requestTrial,
    updateStudentAccess,
    saveMeetingLink,
    registerStudent,
    approveStudent,
    rejectStudent,
    changeStudentStatus,
    publishLiveHero,
    addCourse,
    updateCourse,
    deleteCourse,
    addStudent,
    updateStudent,
    deleteStudent,
    toggleStudentEnrollment,
    addSession,
    updateSession,
    deleteSession,
    addAssignment,
    updateAssignment,
    deleteAssignment,
    submitAssignment,
    retractSubmission,
    gradeAssignment,
    addMaterial,
    deleteMaterial,
    resetAllData,
    requestVerification,
    updateStudentProfile,
    updateStudentVerificationStatus,
    sendStudentPasswordReset,
  } = usePortalStore();

  const {
    levels: practiceLevels,
    loading: levelsLoading,
    sync: levelsSync,
    saveLevel,
    deleteLevel,
    moveLevel,
  } = usePracticeLevels();

  const {
    availability: biomeAvailability,
    sync: biomesSync,
    setBiomeAvailability,
  } = useBiomes();

  const [session, setSession] = useState<UserSession>(null);
  const [sessionStudentFallback, setSessionStudentFallback] = useState<Student | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [passwordRecovery, setPasswordRecovery] = useState(false);

  const [authMode, setAuthMode] = useState<'hub' | 'student-signin' | 'student-signup' | 'teacher'>('hub');
  const [hubTab, setHubTab] = useState<HubTab>('practice');
  const [authModal, setAuthModal] = useState<AuthModalState | null>(null);
  const [guestPractice, setGuestPractice] = useState<Record<string, GuestTopicProgress>>({});
  const [practicePreview, setPracticePreview] = useState<PracticePreviewRole | null>(null);
  const [studentTab, setStudentTab] = useState<StudentTab>('dashboard');
  const [teacherTab, setTeacherTab] = useState<TeacherTab>('live-controller');
  const [scheduleCourseFilter, setScheduleCourseFilter] = useState<string>('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error'>('success');

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToastMessage(message);
    setToastType(type);
  }, []);

  const handleTeacherTabChange = useCallback((tab: TeacherTab) => {
    setTeacherTab(tab);
    if (tab === 'students-enrollments') void refreshPortalData();
  }, [refreshPortalData]);

  useEffect(() => {
    if (session?.role === 'teacher') void refreshPortalData();
  }, [session?.role, refreshPortalData]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const loadAuthenticatedRole = useCallback(async (user: AuthUserLike) => {
    const userId = user.id;
    const userEmail = user.email?.trim().toLowerCase();
    if (userEmail === TEACHER_EMAIL) {
      setSession({ role: 'teacher' });
      return;
    }

    let profile: ProfileRow | null = null;
    let profileError: unknown = null;
    try {
      const result = await selectWithOptionalColumns(
        'profiles',
        PROFILE_SELECT_COLUMNS,
        (projection) => supabase.from('profiles').select(projection).eq('id', userId).maybeSingle(),
      );
      profile = (result.data as ProfileRow | null) ?? null;
      profileError = result.error ?? null;
    } catch (thrown) {
      profileError = thrown;
    }

    if (profileError) {
      console.error('[auth] Could not load public.profiles while restoring the session', profileError);
      const message = `A session was restored, but your profile could not be loaded: ${describeSupabaseError(profileError)}`;
      notify(message, 'error');
      // Keep the active session on the portal instead of bouncing back to the login screen.
      const fallbackRecord = buildFallbackStudentFromAuthUser(user);
      setSessionStudentFallback(fallbackRecord);
      setSession({ role: 'student', studentId: fallbackRecord.id });
      return;
    }

    const isTeacher = profile?.role?.trim().toLowerCase() === 'teacher';
    if (isTeacher) {
      setSession({ role: 'teacher' });
      return;
    }

    // If no profile row exists for that user in public.profiles:
    // Let them complete registration normally without showing "waiting for approval"
    if (!profile) {
      setSession(null);
      setSessionStudentFallback(null);
      setAuthMode('student-signup');
      return;
    }

    const studentStatus = (profile.status || '').trim().toLowerCase();
    // Treat accounts without a teacher role as valid student accounts unless rejected
    if (studentStatus === 'rejected') {
      await supabase.auth.signOut();
      setSession(null);
      setSessionStudentFallback(null);
      return;
    }

    const studentRecord = buildStudentFromProfile(profile as ProfileRow, { id: userId, email: userEmail });
    setSessionStudentFallback(studentRecord);
    setSession({ role: 'student', studentId: studentRecord.id });
  }, [notify]);

  useEffect(() => {
    let active = true;
    const restore = async () => {
      const { data, error } = await supabase.auth.getSession();
      if (!active) return;
      if (error || !data.session) {
        setSession(null);
        setSessionStudentFallback(null);
        setAuthLoading(false);
        return;
      }
      try {
        await loadAuthenticatedRole(data.session.user);
      } catch (thrown) {
        console.error('[auth] Session restore failed', thrown);
        notify(`Your session could not be restored: ${describeSupabaseError(thrown)}`, 'error');
      }
      if (active) setAuthLoading(false);
    };
    const { data: authListener } = supabase.auth.onAuthStateChange((event, authSession) => {
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true);
      window.setTimeout(() => {
        if (!active) return;
        if (authSession) void loadAuthenticatedRole(authSession.user).finally(() => setAuthLoading(false));
        else {
          setSession(null);
          setSessionStudentFallback(null);
          setGuestPractice({});
          setPracticePreview(null);
          setAuthLoading(false);
        }
      }, 0);
    });
    void restore();
    return () => { active = false; authListener.subscription.unsubscribe(); };
  }, [loadAuthenticatedRole]);

  const handleSignOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setSession(null);
    setSessionStudentFallback(null);
    setAuthMode('hub');
    setAuthModal(null);
    setHubTab('practice');
    setGuestPractice({});
    setPracticePreview(null);
    notify('Signed out of MathsByAbdullah');
  }, [notify]);

  const authenticate = useCallback(async (email: string, password: string, expectedRole: 'student' | 'teacher'): Promise<{ error?: string }> => {
    const normalizedEmail = email.trim().toLowerCase();
    const fail = (message: string) => {
      console.error('[auth] Sign-in failed', { expectedRole, supabaseHost, message });
      notify(message, 'error');
      return { error: message };
    };

    let signInResult;
    try {
      signInResult = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });
    } catch (thrown) {
      return fail(`Sign-in request failed: ${describeSupabaseError(thrown)}`);
    }

    const { data, error } = signInResult;
    if (error || !data.user) {
      const detail = describeSupabaseError(error);
      const rawMessage = error?.message || '';
      if (error?.code === 'invalid_credentials' || error?.code === 'user_not_found' || /invalid login credentials/i.test(rawMessage)) {
        return fail(`Invalid email or password. (Supabase: ${detail})`);
      }
      if (error?.code === 'email_not_confirmed' || /email not confirmed/i.test(rawMessage)) {
        return fail(`Please confirm your email address before signing in. (Supabase: ${detail})`);
      }
      return fail(`Sign-in failed: ${detail}`);
    }

    const userEmail = data.user.email?.trim().toLowerCase();

    let profile: ProfileRow | null = null;
    let profileError: unknown = null;
    try {
      const result = await selectWithOptionalColumns(
        'profiles',
        PROFILE_SELECT_COLUMNS,
        (projection) => supabase.from('profiles').select(projection).eq('id', data.user.id).maybeSingle(),
      );
      profile = (result.data as ProfileRow | null) ?? null;
      profileError = result.error ?? null;
    } catch (thrown) {
      profileError = thrown;
    }

    if (profileError) {
      console.error('[auth] Could not load public.profiles after sign-in', { supabaseHost, error: profileError });
      const message = `Signed in, but your profile could not be loaded: ${describeSupabaseError(profileError)}`;
      notify(message, 'error');
      if (expectedRole === 'teacher' && userEmail === TEACHER_EMAIL) {
        setSession({ role: 'teacher' });
        setAuthLoading(false);
        return {};
      }
      // Keep the Supabase session active on the portal rather than signing the user out.
      const fallbackRecord = buildFallbackStudentFromAuthUser(data.user);
      setSessionStudentFallback(fallbackRecord);
      setSession({ role: 'student', studentId: fallbackRecord.id });
      setAuthLoading(false);
      return { error: message };
    }

    const isTeacher = userEmail === TEACHER_EMAIL || profile?.role?.trim().toLowerCase() === 'teacher';

    if (expectedRole === 'teacher') {
      if (isTeacher) {
        setSession({ role: 'teacher' });
        setAuthLoading(false);
        notify('Welcome Abdullah. Teacher Admin active.');
        return {};
      }
      await supabase.auth.signOut();
      return { error: 'This account is not configured for the selected portal. Please choose the correct sign-in option or contact your teacher.' };
    }

    // Expected role is student:
    if (isTeacher) {
      await supabase.auth.signOut();
      return { error: 'This account is configured for the Teacher Admin workspace. Please use Tutor Sign In.' };
    }

    // If no profile row exists for that user in public.profiles:
    // Let them complete registration normally without showing "waiting for approval"
    if (!profile) {
      setSession(null);
      setSessionStudentFallback(null);
      setAuthMode('student-signup');
      setAuthLoading(false);
      return {
        error: 'No student profile was found for this account. Please complete your registration below.',
      };
    }

    const studentStatus = (profile.status || '').trim().toLowerCase();
    if (studentStatus === 'rejected') {
      await supabase.auth.signOut();
      return { error: 'Your registration request could not be approved for current tutoring cohorts at this time. Please contact Abdullah (Lead Tutor) directly.' };
    }

    const studentRecord = buildStudentFromProfile(profile as ProfileRow, {
      id: data.user.id,
      email: userEmail,
      fullName: data.user.user_metadata?.full_name || null,
      gradeLevel: data.user.user_metadata?.grade_level || null,
      requestNote: data.user.user_metadata?.request_note || null,
    });
    setSessionStudentFallback(studentRecord);

    setSession({ role: 'student', studentId: studentRecord.id });
    setAuthLoading(false);

    if (studentStatus === 'approved') {
      logActivity(studentRecord.id, 'Logged In', 'Student session started');
      const displayName = studentRecord.name;
      notify(`Welcome back, ${displayName.split(' ')[0]}!`);
    } else if (studentStatus === 'pending') {
      notify('Your account is awaiting teacher approval.');
    }
    return {};
  }, [logActivity, notify]);

  const handleStudentLogin = useCallback((email: string, password: string) => authenticate(email, password, 'student'), [authenticate]);
  const handleTeacherLogin = useCallback((email: string, password: string) => authenticate(email, password, 'teacher'), [authenticate]);

  // Current logged in student
  const activeStudent = useMemo(() => {
    if (!session || session.role !== 'student') return null;
    const found = state.students.find(
      (s) => s.id.toLowerCase() === session.studentId.toLowerCase()
    );
    if (found) return found;
    if (sessionStudentFallback && sessionStudentFallback.id.toLowerCase() === session.studentId.toLowerCase()) {
      return sessionStudentFallback;
    }
    return null;
  }, [session, state.students, sessionStudentFallback]);

  // Pulls plan + trial_status straight from public.profiles so a teacher's change applies on the next click.
  const syncActiveStudentAccess = useCallback(async (studentId: string) => {
    const result = await refreshStudentAccess(studentId);
    if (result.access) {
      const access = result.access;
      setSessionStudentFallback((prev) =>
        prev && prev.id.toLowerCase() === studentId.toLowerCase()
          ? { ...prev, plan: access.plan, trialStatus: access.trialStatus, status: access.status, verificationStatus: access.verificationStatus, username: access.username || prev.username }
          : prev,
      );
    }
    return result;
  }, [refreshStudentAccess]);

  useEffect(() => {
    if (session?.role !== 'student') return;
    void syncActiveStudentAccess(session.studentId);
  }, [session, hubTab, syncActiveStudentAccess]);

  // Verification requests waiting on the teacher for the top bar badge
  const pendingRequestsCount = useMemo(() => {
    return state.students.filter((student) => student.verificationStatus === 'pending').length;
  }, [state.students]);

  const practiceSummary = useMemo(
    () => summarizePractice(state.activityLogs, activeStudent?.id),
    [state.activityLogs, activeStudent?.id],
  );

  const guestTotals = useMemo(() => {
    const entries = Object.values(guestPractice);
    return {
      points: entries.reduce((sum, entry) => sum + entry.points, 0),
      answers: entries.reduce((sum, entry) => sum + entry.total, 0),
    };
  }, [guestPractice]);

  const openAuthModal = useCallback((mode: 'signin' | 'signup', intent: AuthGateIntent = 'general', trialCourse?: string) => {
    setAuthModal({ mode, intent, trialCourse });
  }, []);

  const closeAuthModal = useCallback(() => setAuthModal(null), []);

  const handleBackToHub = useCallback(() => {
    setAuthMode('hub');
    setAuthModal(null);
  }, []);

  const openTeacherLogin = useCallback(async () => {
    setAuthModal(null);
    if (session) {
      try {
        await supabase.auth.signOut();
      } catch {
        // continue to teacher sign-in even if sign-out fails
      }
      setSession(null);
      setSessionStudentFallback(null);
      setGuestPractice({});
    }
    setAuthMode('teacher');
  }, [session]);

  const handleHubTabChange = useCallback((tab: HubTab) => {
    if (!session && tab === 'progress') {
      openAuthModal('signin', 'progress');
      return;
    }
    setHubTab(tab);
  }, [session, openAuthModal]);

  const handleModalStudentLogin = useCallback(async (email: string, password: string) => {
    const intent = authModal?.intent;
    const result = await handleStudentLogin(email, password);
    if (!result?.error) {
      setAuthModal(null);
      // A visitor who clicked My Progress should land there after signing in
      if (intent === 'progress') setHubTab('progress');
    }
    return result;
  }, [authModal?.intent, handleStudentLogin]);

  const handleModalStudentRegister = useCallback(async (data: SignupDraft) => {
    const result = await registerStudent(data);
    if (result.success && !result.confirmationRequired) setAuthModal(null);
    return result;
  }, [registerStudent]);

  // Guest practice is tallied locally, then written to the student's activity log after sign-in
  const handleGuestAnswer = useCallback((topicId: string, correct: boolean) => {
    setGuestPractice((prev) => {
      const existing = prev[topicId] ?? { correct: 0, total: 0, points: 0 };
      return {
        ...prev,
        [topicId]: {
          correct: existing.correct + (correct ? 1 : 0),
          total: existing.total + 1,
          points: existing.points + (correct ? POINTS_PER_CORRECT : 0),
        },
      };
    });
  }, []);

  const handleCompleteSet = useCallback(async (
    topicId: string,
    correct: number,
    total: number,
    meta: { title: string; strandId: StrandId },
  ) => {
    if (!activeStudent) return;
    const points = correct * POINTS_PER_CORRECT;
    logActivity(activeStudent.id, PRACTICE_ACTION, formatPracticeDetails(topicId, correct, total, points, meta));
    if (points <= 0) {
      notify('Practice set saved to My Progress');
      return;
    }
    const newTotal = await awardPoints(activeStudent.id, points);
    if (newTotal === null) {
      notify(`Practice saved, but your points total could not be updated (+${points}).`, 'error');
      return;
    }
    notify(`Practice saved · +${points} points · Total: ${newTotal} points`);
  }, [activeStudent, awardPoints, logActivity, notify]);

  const handleSubmitWorksheet = useCallback(async (
    assignmentId: string,
    studentId: string,
    submissionUrl: string,
    submissionNote: string,
    attachment?: UploadedFileMeta,
  ) => {
    const hadPriorSubmission = state.submissions.some(
      (submission) => submission.assignmentId.toLowerCase() === assignmentId.toLowerCase()
        && submission.studentId.toLowerCase() === studentId.toLowerCase(),
    );
    const result = await submitAssignment(assignmentId, studentId, submissionUrl, submissionNote, attachment);
    if (result?.success && !hadPriorSubmission) {
      const newTotal = await awardPoints(studentId, WORKSHEET_COMPLETION_POINTS);
      if (newTotal !== null) {
        notify(`Worksheet submitted · +${WORKSHEET_COMPLETION_POINTS} points · Total: ${newTotal} points`);
      }
    }
    return result;
  }, [awardPoints, notify, state.submissions, submitAssignment]);

  useEffect(() => {
    if (session?.role !== 'student' || !activeStudent || activeStudent.status.trim().toLowerCase() !== 'approved') return;
    const entries = Object.entries(guestPractice);
    if (entries.length === 0) return;
    setGuestPractice({});
    for (const [topicId, entry] of entries) {
      logActivity(activeStudent.id, PRACTICE_ACTION, formatPracticeDetails(topicId, entry.correct, entry.total, entry.points));
    }
  }, [session, activeStudent, guestPractice, logActivity]);

  const handleRequestTrial = useCallback(async (courseTitle?: string, freshAccess?: { plan: StudentPlan; trialStatus: TrialStatus }) => {
    if (!activeStudent) {
      openAuthModal('signup', 'trial', courseTitle);
      return;
    }
    const access = getLiveAccess(freshAccess ?? activeStudent);
    if (access.state === 'paid') {
      notify('Your paid plan already includes live classes — open the classroom link to join.');
      return;
    }
    if (access.state === 'trial-pending') {
      notify('Your free trial request is already pending approval.');
      return;
    }
    if (access.state === 'trial-approved') {
      notify('Your free trial is approved — join your next live class.');
      return;
    }
    if (access.state === 'trial-used') {
      notify('Your free trial has been used. Upgrade to a paid plan to continue.', 'error');
      return;
    }
    const result = await requestTrial(activeStudent.id);
    if (!result.success) {
      notify(`Free trial request could not be saved: ${result.error}`, 'error');
      return;
    }
    logActivity(activeStudent.id, 'Requested Free Trial', courseTitle ? `Batch: ${courseTitle}` : 'General trial request');
    notify(courseTitle
      ? `Free trial requested for ${courseTitle}. You will be notified once it is approved.`
      : 'Free trial requested. You will be notified once it is approved.');
  }, [activeStudent, logActivity, notify, openAuthModal, requestTrial]);

  const handleJoinLive = useCallback(async (detail?: string) => {
    if (!activeStudent) {
      openAuthModal('signin', 'live');
      return;
    }
    const studentId = activeStudent.id;
    const fresh = await syncActiveStudentAccess(studentId);
    if (!fresh.access) {
      notify('We could not verify your live-class access right now. Please refresh and try again.', 'error');
      return;
    }
    if (fresh.access.status !== 'approved') {
      notify('Your account is not approved for live classes.', 'error');
      return;
    }
    const access = getLiveAccess({ plan: fresh.access.plan, trialStatus: fresh.access.trialStatus });
    if (!access.canJoin) {
      if (access.needsTrialRequest) {
        const heroCourseTitle = state.courses.find((course) => course.id === state.liveHero?.courseId)?.title;
        void handleRequestTrial(heroCourseTitle, { plan: fresh.access.plan, trialStatus: fresh.access.trialStatus });
      } else {
        notify(access.detail, 'error');
      }
      return;
    }
    const url = normalizeExternalUrl(state.liveHero?.meetingUrl || state.meetingUrl || '');
    if (!url) {
      notify('No classroom link has been published yet.', 'error');
      return;
    }
    logActivity(
      studentId,
      access.state === 'trial-approved' ? 'Joined Live Class (Free Trial)' : 'Joined Live Class',
      detail || state.liveHero?.classTitle || 'Live classroom link opened',
    );
    window.open(url, '_blank', 'noopener,noreferrer');
  }, [activeStudent, handleRequestTrial, logActivity, notify, openAuthModal, state.courses, state.liveHero?.classTitle, state.liveHero?.courseId, state.liveHero?.meetingUrl, state.meetingUrl, syncActiveStudentAccess]);

  const handleRequestPaidAccess = useCallback(async () => {
    if (!activeStudent) {
      openAuthModal('signin', 'general');
      return;
    }
    const studentId = activeStudent.id;
    const fresh = await syncActiveStudentAccess(studentId);
    if (fresh.access?.plan === 'paid') {
      notify('Your paid plan is already active — every live class and paid resource is unlocked.');
      return;
    }
    logActivity(studentId, 'Requested Paid Access', 'Student asked to upgrade to the paid plan');
    notify('Paid access request sent to Abdullah. Your account will be upgraded once payment is arranged.');
  }, [activeStudent, logActivity, notify, openAuthModal, syncActiveStudentAccess]);

  // Log dashboard view for approved student
  useEffect(() => {
    if (
      session?.role === 'student' &&
      activeStudent?.status.trim().toLowerCase() === 'approved' &&
      hubTab === 'progress' &&
      studentTab === 'dashboard'
    ) {
      logActivity(activeStudent.id, 'Viewed Dashboard', 'Overview page opened');
    }
  }, [session?.role, activeStudent?.status, activeStudent?.id, hubTab, studentTab, logActivity]);

  const handleRequestVerification = useCallback(async () => {
    if (!activeStudent) return;
    const result = await requestVerification(activeStudent.id);
    if (!result.success) {
      notify(result.error || 'Unable to send your verification request.', 'error');
      return;
    }
    if (result.status === 'pending') {
      logActivity(activeStudent.id, 'Requested Verification', 'Student asked Abdullah to verify their account');
      notify('Verification request sent. Abdullah will review it shortly.');
    } else {
      notify('Your account is already verified.');
    }
  }, [activeStudent, logActivity, notify, requestVerification]);

  const handleUpdateStudentProfile = useCallback(async (studentId: string, details: StudentProfileDetailsInput) => {
    const result = await updateStudentProfile(studentId, details);
    if (result.success) notify('Student profile updated.');
    else notify(result.error || 'Unable to update this student.', 'error');
    return result;
  }, [notify, updateStudentProfile]);

  const handleUpdateStudentVerification = useCallback(async (studentId: string, status: VerificationStatus) => {
    const result = await updateStudentVerificationStatus(studentId, status);
    if (result.success) {
      notify(status === 'verified' ? 'Student verified.' : 'Verification reset to unverified.');
    } else {
      notify(result.error || 'Unable to update verification status.', 'error');
    }
    return result;
  }, [notify, updateStudentVerificationStatus]);

  const handleSendStudentPasswordReset = useCallback(async (email: string) => {
    const result = await sendStudentPasswordReset(email);
    if (result.success) notify(`Password reset email sent to ${email}.`);
    else notify(result.error || 'Unable to send the password reset email.', 'error');
    return result;
  }, [notify, sendStudentPasswordReset]);

  const handlePasswordResetComplete = useCallback(() => {
    setPasswordRecovery(false);
    notify('Your password has been updated.');
  }, [notify]);

  const handlePasswordResetCancel = useCallback(async () => {
    setPasswordRecovery(false);
    try {
      await supabase.auth.signOut();
    } catch {
      // The visitor can still sign in again from the hub.
    }
    setSession(null);
    setSessionStudentFallback(null);
    setAuthMode('hub');
  }, []);

  const handleRefreshStudentApproval = useCallback(() => {
    if (!activeStudent) return;
    const status = activeStudent.status.trim().toLowerCase();
    if (status === 'approved') {
      notify('Congratulations! Your account has been approved.');
    } else if (status === 'pending') {
      notify('Still awaiting teacher verification. Please check back shortly.');
    } else {
      notify('Your registration was not approved.');
    }
  }, [activeStudent, notify]);

  const handleSelectCourseForSchedule = useCallback((courseId: string) => {
    setScheduleCourseFilter(courseId);
    setStudentTab('schedule');
  }, []);

  if (authLoading) {
    return (
      <main role="status" aria-live="polite" className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-600 dark:bg-[#0B0F17] dark:text-slate-300">
        <span className="flex items-center gap-3 rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-medium shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span aria-hidden="true" className="size-5 animate-spin rounded-full border-2 border-indigo-600/25 border-t-indigo-600 dark:border-indigo-400/25 dark:border-t-indigo-400" />
          Restoring your secure session…
        </span>
      </main>
    );
  }

  if (passwordRecovery) {
    return (
      <>
        <ResetPasswordPage onComplete={handlePasswordResetComplete} onCancel={handlePasswordResetCancel} />
        <ToastBanner message={toastMessage} type={toastType} onDismiss={() => setToastMessage(null)} />
      </>
    );
  }

  // 1. Logged out: the open study hub is the default landing
  if (!session) {
    if (authMode !== 'hub') {
      return (
        <>
          <AuthPage
            key={authMode}
            state={state}
            initialMode={authMode}
            onBackToLanding={handleBackToHub}
            onStudentLogin={handleStudentLogin}
            onStudentRegister={registerStudent}
            onTeacherLogin={handleTeacherLogin}
          />
          <ToastBanner message={toastMessage} type={toastType} onDismiss={() => setToastMessage(null)} />
        </>
      );
    }

    return (
      <>
        <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 antialiased selection:bg-indigo-500/20 transition-colors">
          <HubNav
            activeTab={hubTab}
            onSelectTab={handleHubTabChange}
            isSignedIn={false}
            onSignIn={() => openAuthModal('signin', 'general')}
            onSignOut={handleSignOut}
          />

          <main className="flex-1">
            {hubTab === 'practice' && (
              <PracticeHub
                key="guest"
                isSignedIn={false}
                levels={practiceLevels}
                levelsLoading={levelsLoading}
                biomeAvailability={biomeAvailability}
                summary={null}
                onGuestAnswer={handleGuestAnswer}
                onCompleteSet={handleCompleteSet}
                onSaveGuestProgress={() => openAuthModal('signup', 'save-progress')}
                onGuestGate={() => openAuthModal('signup', 'continue')}
                onSignIn={() => openAuthModal('signin', 'general')}
              />
            )}

            {hubTab === 'live' && (
              <LiveClassesHub
                state={state}
                activeStudent={null}
                onRequestTrial={handleRequestTrial}
                onRequestPaidAccess={handleRequestPaidAccess}
                onJoinLive={handleJoinLive}
              />
            )}
          </main>

          <HubFooter onTutorSignIn={openTeacherLogin} />
        </div>

        {authModal && (
          <AuthModal
            key={`${authModal.mode}-${authModal.intent}`}
            mode={authModal.mode}
            intent={authModal.intent}
            trialCourse={authModal.trialCourse}
            guestPoints={guestTotals.points}
            onClose={closeAuthModal}
            onStudentLogin={handleModalStudentLogin}
            onStudentRegister={handleModalStudentRegister}
            onOpenTeacherLogin={openTeacherLogin}
          />
        )}

        <ToastBanner message={toastMessage} type={toastType} onDismiss={() => setToastMessage(null)} />
      </>
    );
  }

  // 2. If logged in as student
  if (session.role === 'student') {
    // If student record was deleted by teacher in another tab or profile does not exist
    if (!activeStudent) {
      return (
        <>
          <AuthPage
            state={state}
            initialMode="student-signup"
            onBackToLanding={handleBackToHub}
            onStudentLogin={handleStudentLogin}
            onStudentRegister={registerStudent}
            onTeacherLogin={handleTeacherLogin}
          />
          <ToastBanner
            message="No registration profile was found for this account. Please complete your registration below."
            type="error"
            onDismiss={() => setToastMessage(null)}
          />
        </>
      );
    }

    // Only show "waiting for approval" if the signed-in user's profile in public.profiles actually has status === 'pending'
    if (activeStudent.status === 'pending') {
      return (
        <>
          <PendingApprovalPage
            student={activeStudent}
            onRefreshStatus={handleRefreshStudentApproval}
            onSignOut={handleSignOut}
          />
          <ToastBanner message={toastMessage} type={toastType} onDismiss={() => setToastMessage(null)} />
        </>
      );
    }

    if (activeStudent.status !== 'approved') {
      return (
        <>
          <AuthPage
            state={state}
            initialMode="student-signup"
            onBackToLanding={handleBackToHub}
            onStudentLogin={handleStudentLogin}
            onStudentRegister={registerStudent}
            onTeacherLogin={handleTeacherLogin}
          />
          <ToastBanner message={toastMessage} type={toastType} onDismiss={() => setToastMessage(null)} />
        </>
      );
    }

    // Approved student: open study hub with My Progress hosting the classroom workspace
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 antialiased selection:bg-indigo-500/20 transition-colors">
        <HubNav
          activeTab={hubTab}
          onSelectTab={handleHubTabChange}
          isSignedIn
          activeStudent={activeStudent}
          onSignIn={() => {}}
          onSignOut={handleSignOut}
        />

        <main className="flex-1">
          {hubTab === 'practice' && (
            <PracticeHub
              key={activeStudent.id}
              isSignedIn
              studentId={activeStudent.id}
              levels={practiceLevels}
              levelsLoading={levelsLoading}
              biomeAvailability={biomeAvailability}
              summary={practiceSummary}
              pointsTotal={activeStudent.points}
              onGuestAnswer={handleGuestAnswer}
              onCompleteSet={handleCompleteSet}
              onSaveGuestProgress={() => openAuthModal('signup', 'save-progress')}
              onGuestGate={() => openAuthModal('signup', 'continue')}
              onSignIn={() => openAuthModal('signin', 'general')}
            />
          )}

          {hubTab === 'live' && (
            <LiveClassesHub
              state={state}
              activeStudent={activeStudent}
              onRequestTrial={handleRequestTrial}
              onRequestPaidAccess={handleRequestPaidAccess}
              onJoinLive={handleJoinLive}
            />
          )}

          {hubTab === 'progress' && (
            <MyProgressHub
              activeStudent={activeStudent}
              summary={practiceSummary}
              isPaid={activeStudent.plan === 'paid'}
              studentTab={studentTab}
              onStudentTabChange={setStudentTab}
              onGoToPractice={() => setHubTab('practice')}
              onUpgradePlan={() => {
                void handleRequestPaidAccess();
              }}
              onRequestVerification={handleRequestVerification}
            >
              {studentTab === 'dashboard' && (
                <StudentDashboard
                  state={state}
                  activeStudent={activeStudent}
                  onNavigateTab={setStudentTab}
                  onSelectCourseForSchedule={handleSelectCourseForSchedule}
                  onLogActivity={logActivity}
                  onSwitchToTeacher={() => {}}
                  onJoinLive={handleJoinLive}
                  onRequestTrial={handleRequestTrial}
                  onRequestPaidAccess={handleRequestPaidAccess}
                  onRequestVerification={handleRequestVerification}
                />
              )}

              {studentTab === 'schedule' && (
                <StudentSchedule
                  state={state}
                  activeStudent={activeStudent}
                  selectedCourseFilter={scheduleCourseFilter}
                  onCourseFilterChange={setScheduleCourseFilter}
                  onLogActivity={logActivity}
                  onSwitchToTeacher={() => {}}
                  onJoinLive={handleJoinLive}
                  onRequestTrial={handleRequestTrial}
                  onRequestPaidAccess={handleRequestPaidAccess}
                />
              )}

              {studentTab === 'photo-to-pdf' && (
                <Suspense fallback={<div role="status" className="flex min-h-[40vh] items-center justify-center text-sm text-slate-500 dark:text-slate-400">Loading photo scanner…</div>}>
                  <PhotoToPdfScanner
                    state={state}
                    activeStudent={activeStudent}
                    onSubmitAssignment={handleSubmitWorksheet}
                    onNotify={notify}
                    onNavigateTab={setStudentTab}
                  />
                </Suspense>
              )}

              {studentTab === 'assignments' && (
                <StudentAssignments
                  state={state}
                  activeStudent={activeStudent}
                  onSubmitAssignment={handleSubmitWorksheet}
                  onRetractSubmission={retractSubmission}
                  onNotify={notify}
                  onSwitchToTeacher={() => {}}
                  onNavigateTab={setStudentTab}
                />
              )}
            </MyProgressHub>
          )}
        </main>

        <HubFooter onTutorSignIn={openTeacherLogin} signedInName={activeStudent.name} />

        <ToastBanner message={toastMessage} type={toastType} onDismiss={() => setToastMessage(null)} />
      </div>
    );
  }

  // 2b. Teacher previewing the practice path as a Guest, Free or Signed-In student
  if (practicePreview) {
    const previewIsGuest = practicePreview === 'guest';
    return (
      <div className="min-h-screen w-full bg-[#070B14]">
        <div className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0B111E]/95 px-4 py-3 backdrop-blur-sm sm:px-6">
          <p className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <Eye className="h-4 w-4 text-teal-400" aria-hidden="true" />
            <span>Teacher preview — viewing as {PREVIEW_ROLE_LABEL[practicePreview]}</span>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1" role="group" aria-label="Preview role">
              {PREVIEW_ROLE_OPTIONS.map((role) => {
                const active = practicePreview === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPracticePreview(role.id)}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                      active ? 'bg-teal-500 text-[#04141A]' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {role.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setPracticePreview(null)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-[11px] font-semibold text-slate-200 transition-colors hover:border-white/30 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Exit preview</span>
            </button>
          </div>
        </div>

        <PracticeHub
          key={`preview-${practicePreview}`}
          isSignedIn={!previewIsGuest}
          previewMode
          levels={practiceLevels}
          levelsLoading={levelsLoading}
          biomeAvailability={biomeAvailability}
          summary={null}
          pointsTotal={0}
          onGuestAnswer={() => {}}
          onCompleteSet={() => notify('Preview only — student progress is not saved.')}
          onSaveGuestProgress={() => notify('Preview only — students would create an account here.')}
          onSignIn={() =>
            notify(
              previewIsGuest
                ? 'Guest preview — students see the Sign In dialog here.'
                : 'Signed-in preview — students are already signed in here.',
            )
          }
          onGuestGate={() =>
            notify(
              previewIsGuest
                ? 'Guest gate — students are asked to sign in or sign up at this node.'
                : 'Preview only — this node is open for signed-in students.',
            )
          }
        />
      </div>
    );
  }

  // 3. If logged in as Teacher: Full Teacher Admin Workspace
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 transition-colors">
      <TopNav
        role="teacher"
        teacherTab={teacherTab}
        onTeacherTabChange={handleTeacherTabChange}
        pendingRequestsCount={pendingRequestsCount}
        onSignOut={handleSignOut}
      />

      <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 py-8 sm:px-6 lg:py-10">
        {loadError && (
          <div role="alert" className="mb-5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-800 dark:text-red-300">
            Supabase save/load error: {loadError}
          </div>
        )}
        <TeacherAdmin
          state={state}
          profileDebug={profileDebug}
          activeTab={teacherTab}
          onTabChange={handleTeacherTabChange}
          onSaveMeetingLink={saveMeetingLink}
          onPublishHero={publishLiveHero}
          onAddCourse={addCourse}
          onUpdateCourse={updateCourse}
          onDeleteCourse={deleteCourse}
          onApproveStudent={approveStudent}
          onRejectStudent={rejectStudent}
          onChangeStudentStatus={changeStudentStatus}
          onAddStudent={addStudent}
          onUpdateStudent={updateStudent}
          onDeleteStudent={deleteStudent}
          onToggleEnrollment={toggleStudentEnrollment}
          onUpdateStudentAccess={updateStudentAccess}
          onUpdateStudentProfile={handleUpdateStudentProfile}
          onUpdateStudentVerification={handleUpdateStudentVerification}
          onSendPasswordReset={handleSendStudentPasswordReset}
          onAddSession={addSession}
          onUpdateSession={updateSession}
          onDeleteSession={deleteSession}
          onAddAssignment={addAssignment}
          onUpdateAssignment={updateAssignment}
          onGradeAssignment={gradeAssignment}
          onDeleteAssignment={deleteAssignment}
          onAddMaterial={addMaterial}
          onDeleteMaterial={deleteMaterial}
          onResetAllData={resetAllData}
          onNotify={notify}
          practiceLevels={practiceLevels}
          levelsSync={levelsSync}
          onSaveLevel={saveLevel}
          onDeleteLevel={deleteLevel}
          onMoveLevel={moveLevel}
          biomeAvailability={biomeAvailability}
          biomesSync={biomesSync}
          onSetBiomeAvailability={setBiomeAvailability}
          onPreviewPractice={setPracticePreview}
        />
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-colors">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-2 px-4 py-5 text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>MathsByAbdullah · Teacher &amp; Lead Tutor Workspace</p>
          <div className="flex items-center gap-3">
            {pendingRequestsCount > 0 && (
              <button
                type="button"
                onClick={() => handleTeacherTabChange('students-enrollments')}
                className="font-semibold text-teal-600 dark:text-teal-400 hover:underline"
              >
                {pendingRequestsCount} pending verification request(s)
              </button>
            )}
            <span>Logged in as Abdullah (Lead Tutor)</span>
          </div>
        </div>
      </footer>

      <ToastBanner message={toastMessage} type={toastType} onDismiss={() => setToastMessage(null)} />
    </div>
  );
}
