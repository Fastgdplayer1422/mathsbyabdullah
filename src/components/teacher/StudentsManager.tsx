import React, { useMemo, useState } from 'react';
import type { ProfileQueryDebug } from '../../hooks/usePortalStore';
import {
  AlertCircle,
  AtSign,
  Award,
  BadgeCheck,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  FileCheck,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Star,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  Loader2,
  X,
} from 'lucide-react';
import {
  Assignment,
  Course,
  PortalState,
  Student,
  StudentStatus,
  StudentSubmission,
  TrialStatus,
  VerificationStatus,
} from '../../types/portal';
import { downloadDataUrl, formatFileSize, readFileAsDataUrl } from '../../utils/fileHelpers';
import { formatReadableDate, validateStudentEmail } from '../../utils/formatters';
import { UploadedFileMeta } from '../../types/portal';
import { PdfPreviewDialog } from '../PdfPreviewDialog';
import { VerifiedBadge } from '../VerifiedBadge';
import { supabase } from '../../lib/supabase';
import { ProfileAccessUpdate, StudentProfileDetailsInput, TRIAL_STATUS_LABELS } from '../../lib/studentProfile';

interface StudentsManagerProps {
  state: PortalState;
  profileDebug: ProfileQueryDebug;
  onApproveStudent: (studentId: string, courseIds: string[]) => void;
  onRejectStudent: (studentId: string) => Promise<{ success: boolean; error?: string }> | void;
  onChangeStudentStatus: (studentId: string, status: StudentStatus) => void;
  onAddStudent: (student: Omit<Student, 'id' | 'createdAt'>, initialPassword: string) => Promise<Student>;
  onUpdateStudent: (id: string, updates: Partial<Omit<Student, 'id' | 'createdAt'>>) => void;
  onDeleteStudent: (id: string) => void;
  onToggleEnrollment: (studentId: string, courseId: string) => void;
  onUpdateStudentAccess: (studentId: string, updates: ProfileAccessUpdate) => Promise<{ success: boolean; error?: string }>;
  onUpdateStudentProfile: (studentId: string, details: StudentProfileDetailsInput) => Promise<{ success: boolean; error?: string }>;
  onUpdateStudentVerification: (studentId: string, status: VerificationStatus) => Promise<{ success: boolean; error?: string }>;
  onSendPasswordReset: (email: string) => Promise<{ success: boolean; error?: string }>;
  onGradeAssignment: (
    assignmentId: string,
    studentId: string,
    grade: string,
    feedback: string,
    reviewAttachment?: UploadedFileMeta
  ) => Promise<boolean>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const TRIAL_TONES: Record<TrialStatus, string> = {
  available: 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
  pending: 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-300',
  approved: 'border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-900/60 dark:bg-teal-950/40 dark:text-teal-300',
  used: 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300',
};

const StudentAccessChips: React.FC<{ student: Student }> = ({ student }) => (
  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 ${
        student.plan === 'paid'
          ? 'border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-900/60 dark:bg-teal-950/40 dark:text-teal-300'
          : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
      }`}
    >
      <CreditCard className="h-3 w-3" aria-hidden="true" />
      <span>{student.plan === 'paid' ? 'Paid plan' : 'Free plan'}</span>
    </span>
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 ${TRIAL_TONES[student.trialStatus]}`}>
      <span>Trial: {TRIAL_STATUS_LABELS[student.trialStatus]}</span>
    </span>
    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-slate-600 tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
      <Star className="h-3 w-3 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
      <span>{student.points} pts</span>
    </span>
  </div>
);

const StudentAccessActions: React.FC<{
  student: Student;
  busy: boolean;
  onUpdate: (student: Student, updates: ProfileAccessUpdate) => void;
}> = ({ student, busy, onUpdate }) => {
  const baseClass = 'inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50';
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        disabled={busy || student.trialStatus === 'approved'}
        onClick={() => onUpdate(student, { trialStatus: 'approved' })}
        className={`${baseClass} border-teal-200 bg-teal-50 text-teal-700 hover:bg-teal-100 dark:border-teal-900/60 dark:bg-teal-950/40 dark:text-teal-300`}
      >
        {busy ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> : <Check className="h-3 w-3" aria-hidden="true" />}
        <span>Approve Trial</span>
      </button>
      <button
        type="button"
        disabled={busy || student.trialStatus === 'used'}
        onClick={() => onUpdate(student, { trialStatus: 'used' })}
        className={`${baseClass} border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800`}
      >
        <span>Mark Trial Used</span>
      </button>
      <button
        type="button"
        disabled={busy || student.trialStatus === 'available'}
        onClick={() => onUpdate(student, { trialStatus: 'available' })}
        className={`${baseClass} border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800`}
      >
        <RotateCcw className="h-3 w-3" aria-hidden="true" />
        <span>Decline / Reset Trial</span>
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => onUpdate(student, { plan: student.plan === 'paid' ? 'free' : 'paid' })}
        className={`${baseClass} border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-300`}
      >
        <span>{student.plan === 'paid' ? 'Set Free Plan' : 'Set Paid Plan'}</span>
      </button>
    </div>
  );
};

export const StudentsManager: React.FC<StudentsManagerProps> = ({
  state,
  profileDebug,
  onApproveStudent,
  onRejectStudent,
  onChangeStudentStatus,
  onAddStudent,
  onDeleteStudent,
  onToggleEnrollment,
  onUpdateStudentAccess,
  onUpdateStudentProfile,
  onUpdateStudentVerification,
  onSendPasswordReset,
  onGradeAssignment,
  onNotify,
}) => {
  // Search query
  const [searchQuery, setSearchQuery] = useState('');

  // Verification requests
  const [verificationBusyId, setVerificationBusyId] = useState<string | null>(null);

  const handleVerificationDecision = async (student: Student, status: VerificationStatus) => {
    setVerificationBusyId(student.id);
    try {
      await onUpdateStudentVerification(student.id, status);
    } finally {
      setVerificationBusyId(null);
    }
  };

  // Edit user modal (username + name, reset email)
  const [editStudent, setEditStudent] = useState<Student | null>(null);
  const [editUsername, setEditUsername] = useState('');
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);

  const openEditStudent = (student: Student) => {
    const [fallbackFirst = '', ...fallbackRest] = student.name.split(/\s+/);
    setEditStudent(student);
    setEditUsername(student.username ?? '');
    setEditFirstName(student.firstName || fallbackFirst);
    setEditLastName(student.lastName || fallbackRest.join(' '));
    setEditError(null);
    setResetBusy(false);
  };

  const handleSaveStudentProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editStudent || savingEdit) return;
    setSavingEdit(true);
    setEditError(null);
    try {
      const result = await onUpdateStudentProfile(editStudent.id, {
        username: editUsername,
        firstName: editFirstName,
        lastName: editLastName,
      });
      if (!result.success) {
        setEditError(result.error || 'Unable to save these changes.');
        return;
      }
      setEditStudent(null);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleSendResetEmail = async () => {
    if (!editStudent || resetBusy) return;
    setResetBusy(true);
    try {
      await onSendPasswordReset(editStudent.email);
    } finally {
      setResetBusy(false);
    }
  };

  // Plan / free-trial updates
  const [accessBusyId, setAccessBusyId] = useState<string | null>(null);

  const handleAccessUpdate = async (student: Student, updates: ProfileAccessUpdate) => {
    setAccessBusyId(student.id);
    try {
      const result = await onUpdateStudentAccess(student.id, updates);
      if (result?.success) {
        const change = updates.plan
          ? `plan set to ${updates.plan}`
          : updates.trialStatus
            ? `trial status set to ${updates.trialStatus}`
            : 'access updated';
        onNotify(`Saved ${student.name}: ${change}.`, 'success');
      } else {
        const message = result?.error || 'Supabase rejected the update.';
        console.error('[Supabase] profile access update failed', { studentId: student.id, updates, error: message });
        onNotify(`Could not update ${student.name}: ${message}`, 'error');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error ?? 'Unexpected error');
      console.error('[Supabase] profile access update exception', { studentId: student.id, updates, error });
      onNotify(`Could not update ${student.name}: ${message}`, 'error');
    } finally {
      setAccessBusyId(null);
    }
  };

  // Manual Add Student Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [addName, setAddName] = useState('');
  const [addEmail, setAddEmail] = useState('');
  const [addPassword, setAddPassword] = useState('');
  const [addGrade, setAddGrade] = useState('Year 11 / IGCSE');
  const [addNotes, setAddNotes] = useState('');
  const [addCourses, setAddCourses] = useState<string[]>([]);
  const [addEmailError, setAddEmailError] = useState<string | null>(null);
  const [isAddingStudent, setIsAddingStudent] = useState(false);

  // Approve & Enroll Modal
  const [approvingStudent, setApprovingStudent] = useState<Student | null>(null);
  const [selectedCourseIdsForApproval, setSelectedCourseIdsForApproval] = useState<string[]>([]);

  // Profile Drawer
  const [drawerStudentId, setDrawerStudentId] = useState<string | null>(null);

  // Grade Modal in drawer
  const [gradingAssignment, setGradingAssignment] = useState<Assignment | null>(null);
  const [gradingSubmission, setGradingSubmission] = useState<StudentSubmission | null>(null);
  const [gradeInput, setGradeInput] = useState('');
  const [feedbackInput, setFeedbackInput] = useState('');
  const [reviewAttachment, setReviewAttachment] = useState<UploadedFileMeta | null>(null);
  const [previewAttachment, setPreviewAttachment] = useState<UploadedFileMeta | null>(null);
  const [savingGrade, setSavingGrade] = useState(false);
  const [decliningId, setDecliningId] = useState<string | null>(null);
  const [declineErrors, setDeclineErrors] = useState<Record<string, string>>({});

  const handleDecline = async (student: Student) => {
    setDecliningId(student.id);
    setDeclineErrors((prev) => {
      const next = { ...prev };
      delete next[student.id];
      return next;
    });

    try {
      const { data, error } = await supabase.rpc('decline_and_delete_user', {
        target_user_id: student.id,
      });

      const errorMessage = error?.message
        || (data && typeof data === 'object' && ('error' in data) ? String((data as any).error) : null)
        || (data && typeof data === 'object' && ('success' in data) && !(data as any).success ? String((data as any).message || 'Decline operation failed.') : null)
        || (data === false ? 'Unable to decline and remove student.' : null);

      if (errorMessage) {
        console.error('[Supabase RPC] decline_and_delete_user error:', error || data);
        setDeclineErrors((prev) => ({ ...prev, [student.id]: errorMessage }));
        onNotify(`Failed to decline ${student.name}: ${errorMessage}`, 'error');
        return;
      }

      onDeleteStudent(student.id);
      onNotify('Registration declined and user removed.', 'success');
    } catch (err: any) {
      const msg = err?.message || 'Unexpected error while declining student registration.';
      console.error('[Supabase RPC] decline_and_delete_user exception:', err);
      setDeclineErrors((prev) => ({ ...prev, [student.id]: msg }));
      onNotify(`Failed to decline ${student.name}: ${msg}`, 'error');
    } finally {
      setDecliningId(null);
    }
  };

  const courseLookup = useMemo(() => {
    const map: Record<string, Course> = {};
    for (const c of state.courses) map[c.id] = c;
    return map;
  }, [state.courses]);

  // Split students into Pending and Approved/Others
  const pendingStudents = useMemo(() => {
    return state.students.filter((student) => student.status.trim().toLowerCase() === 'pending');
  }, [state.students]);

  const activeStudents = useMemo(() => {
    return state.students.filter((student) => student.status.trim().toLowerCase() !== 'pending');
  }, [state.students]);

  const trialRequestStudents = useMemo(() => {
    return state.students.filter((student) => student.trialStatus === 'pending');
  }, [state.students]);

  const verificationRequests = useMemo(() => {
    return state.students.filter((student) => student.verificationStatus === 'pending');
  }, [state.students]);

  const filteredActiveStudents = useMemo(() => {
    if (!searchQuery.trim()) return activeStudents;
    const q = searchQuery.toLowerCase();
    return activeStudents.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.gradeLevel.toLowerCase().includes(q) ||
        (s.username ?? '').toLowerCase().includes(q.replace(/^@/, ''))
    );
  }, [activeStudents, searchQuery]);

  const drawerStudent = useMemo(() => {
    return state.students.find((s) => s.id === drawerStudentId) || null;
  }, [state.students, drawerStudentId]);

  const studentLogs = useMemo(() => {
    if (!drawerStudent) return [];
    return state.activityLogs
      .filter((log) => log.studentId === drawerStudent.id)
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [state.activityLogs, drawerStudent]);

  const studentAssignments = useMemo(() => {
    if (!drawerStudent) return [];
    return state.assignments.filter((a) =>
      drawerStudent.enrolledCourseIds.includes(a.courseId)
    );
  }, [state.assignments, drawerStudent]);

  const studentSubmissionsMap = useMemo(() => {
    if (!drawerStudent) return {};
    const map: Record<string, StudentSubmission> = {};
    for (const sub of state.submissions) {
      if (sub.studentId === drawerStudent.id) {
        map[sub.assignmentId] = sub;
      }
    }
    return map;
  }, [state.submissions, drawerStudent]);

  // Handle open approval modal
  const openApprovalModal = (student: Student) => {
    setApprovingStudent(student);
    // Pre-select all courses if only 1-2, or keep empty
    setSelectedCourseIdsForApproval([]);
  };

  const handleConfirmApproval = (e: React.FormEvent) => {
    e.preventDefault();
    if (!approvingStudent) return;
    onApproveStudent(approvingStudent.id, selectedCourseIdsForApproval);
    onNotify(
      `Approved ${approvingStudent.name} and enrolled in ${selectedCourseIdsForApproval.length} course(s)`
    );
    setApprovingStudent(null);
  };

  const toggleApprovalCourse = (courseId: string) => {
    setSelectedCourseIdsForApproval((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId]
    );
  };

  const handleManualAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddEmailError(null);
    if (!addName.trim() || !addEmail.trim()) return;

    const emailCheck = validateStudentEmail(addEmail);
    if (!emailCheck.valid) {
      setAddEmailError(emailCheck.error || 'Please enter a valid personal or school email.');
      return;
    }

    if (addPassword.length < 8) {
      setAddEmailError('Use a temporary password with at least 8 characters.');
      return;
    }

    const emailNormalized = addEmail.trim().toLowerCase();
    const duplicate = state.students.some(
      (s) => s.email.toLowerCase() === emailNormalized
    );
    if (duplicate) {
      setAddEmailError('A student with this email address is already registered.');
      return;
    }

    setIsAddingStudent(true);
    try {
      await onAddStudent({
        name: addName.trim(),
        email: emailNormalized,
        status: 'approved',
        verificationStatus: 'unverified',
        gradeLevel: addGrade.trim(),
        notes: addNotes.trim(),
        enrolledCourseIds: [],
        points: 0,
        plan: 'free',
        trialStatus: 'available',
      }, addPassword);
    } catch (error) {
      setAddEmailError(error instanceof Error ? error.message : 'Unable to create this account.');
      return;
    } finally {
      setIsAddingStudent(false);
    }

    setAddName('');
    setAddEmail('');
    setAddPassword('');
    setAddNotes('');
    setAddCourses([]);
    setAddEmailError(null);
    setShowAddModal(false);
    onNotify(`Created a student account for ${emailNormalized}. They can sign in immediately — enroll them in a batch from the directory.`);
  };

  const openGradeModal = (asg: Assignment, currentSub?: StudentSubmission) => {
    setGradingAssignment(asg);
    setGradingSubmission(currentSub || null);
    setGradeInput(currentSub?.grade || '');
    setFeedbackInput(currentSub?.teacherFeedback || '');
    setReviewAttachment(currentSub?.reviewAttachment || null);
  };

  const handleReviewPdfSelect = async (file?: File) => {
    if (!file) return;
    if (file.size > 20 * 1024 * 1024 || (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf'))) {
      onNotify('Choose a PDF file smaller than 20 MB.');
      return;
    }
    try {
      const header = new TextDecoder().decode(await file.slice(0, 1024).arrayBuffer());
      if (!header.includes('%PDF-')) {
        onNotify('This file does not appear to be a valid PDF.');
        return;
      }
      setReviewAttachment({ fileName: file.name, fileSize: file.size, fileType: 'application/pdf', fileData: await readFileAsDataUrl(file) });
    } catch {
      onNotify('Could not read this PDF. Please choose a valid file and try again.');
    }
  };

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradingAssignment || !drawerStudent) return;
    setSavingGrade(true);
    const saved = await onGradeAssignment(gradingAssignment.id, drawerStudent.id, gradeInput, feedbackInput, reviewAttachment || undefined);
    setSavingGrade(false);
    if (!saved) {
      onNotify('Grade could not be saved. Please try again.');
      return;
    }
    onNotify(`Recorded grade for ${drawerStudent.name}`);
    setGradingAssignment(null);
  };

  const formatLogTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Banner & Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Verification Requests &amp; Student Directory
            </h2>
            {verificationRequests.length > 0 && (
              <span className="rounded-full bg-indigo-600 dark:bg-indigo-500 px-2.5 py-0.5 text-xs font-bold text-white tabular-nums">
                {verificationRequests.length} Pending
              </span>
            )}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            New students get in instantly. Verify accounts, edit usernames and names, and track progress here.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 rounded-full bg-slate-900 dark:bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-indigo-500 whitespace-nowrap shrink-0"
        >
          <UserPlus className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
          <span>Manually Add Student</span>
        </button>
      </div>

      {/* 1. Verification Requests (verification_status === 'pending') */}
      <section aria-label="Verification Requests" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              Verification Requests ({verificationRequests.length})
            </h3>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Students with verification_status = pending
          </span>
        </div>

        {verificationRequests.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-xs text-slate-500 dark:text-slate-400">
            No verification requests are waiting. Students tap &ldquo;Request Verification&rdquo; in My Progress when they want to be verified.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5">
            {verificationRequests.map((student) => {
              const busy = verificationBusyId === student.id;
              return (
                <article
                  key={student.id}
                  className="flex flex-col gap-4 rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/60 dark:bg-indigo-950/30 p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                        {student.name}
                      </span>
                      {student.username && (
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                          @{student.username}
                        </span>
                      )}
                      <VerifiedBadge status="pending" />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {student.email}
                      {student.gradeLevel ? ` · ${student.gradeLevel}` : ''}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => { void handleVerificationDecision(student, 'verified'); }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-slate-800 disabled:cursor-wait disabled:opacity-50 dark:bg-indigo-600 dark:hover:bg-indigo-500"
                    >
                      {busy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <BadgeCheck className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
                      )}
                      <span>Verify</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => { void handleVerificationDecision(student, 'unverified'); }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-400 disabled:cursor-wait disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Decline / Reset</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditStudent(student)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:text-indigo-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit user</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 1b. Legacy pending approvals (pre-instant-signup accounts only) */}
      {pendingStudents.length > 0 && (
      <section aria-label="Pending Approvals" className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              Pending Approval Queue ({pendingStudents.length})
            </h3>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Students cannot access portal materials until approved
          </span>
        </div>

        {pendingStudents.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center shadow-sm">
            <UserCheck className="mx-auto h-7 w-7 text-[#0F766E]" />
            <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              All registration requests reviewed
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              When students sign up on the portal login page, their requests will appear here for one-click approval and course batch enrollment.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5">
            {pendingStudents.map((student) => (
              <article
                key={student.id}
                className="flex flex-col gap-4 rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/60 dark:bg-indigo-950/30 p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                      {student.name}
                    </span>
                    <span className="rounded-full bg-indigo-100 dark:bg-indigo-900/50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                      Awaiting Verification
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800">
                      {student.gradeLevel}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {student.email} · Submitted {formatReadableDate(student.createdAt.slice(0, 10), true)}
                  </p>

                  {student.requestNote && (
                    <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-white p-2.5 text-xs text-slate-700 dark:text-slate-300">
                      <strong className="font-semibold text-indigo-700 dark:text-indigo-300">Student Note:</strong> &ldquo;{student.requestNote}&rdquo;
                    </div>
                  )}

                  {declineErrors[student.id] && (
                    <div role="alert" className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-2.5 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                      <span>{declineErrors[student.id]}</span>
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openApprovalModal(student)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 dark:bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-indigo-500 shadow-sm whitespace-nowrap shrink-0"
                  >
                    <Check className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                    <span>Approve &amp; Enroll</span>
                  </button>

                  <button
                    type="button"
                    disabled={decliningId === student.id}
                    onClick={() => void handleDecline(student)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-white dark:bg-slate-900 dark:border-red-900/60 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 hover:border-red-300 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-wait"
                  >
                    {decliningId === student.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <UserX className="h-3.5 w-3.5" />
                    )}
                    <span>{decliningId === student.id ? 'Declining...' : 'Decline'}</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      )}

      {/* 1c. Free Trial Requests (trial_status === 'pending') */}
      <section aria-label="Free Trial Requests" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Star className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              Free Trial Requests ({trialRequestStudents.length})
            </h3>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Students with trial_status = pending
          </span>
        </div>

        {trialRequestStudents.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-xs text-slate-500 dark:text-slate-400">
            No free trial requests are waiting for approval.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5">
            {trialRequestStudents.map((student) => (
              <article
                key={student.id}
                className="flex flex-col gap-3 rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-white dark:bg-slate-900 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1.5">
                  <p className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">{student.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{student.email}</p>
                  <StudentAccessChips student={student} />
                </div>
                <StudentAccessActions
                  student={student}
                  busy={accessBusyId === student.id}
                  onUpdate={handleAccessUpdate}
                />
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 2. Active Student Directory */}
      <section aria-label="Student Directory" className="space-y-4 pt-2">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              Registered Student Directory ({activeStudents.length})
            </h3>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name or email..."
              className="w-full rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-1.5 pl-8 pr-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#4338CA] focus:outline-none"
            />
          </div>
        </div>

        {activeStudents.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            No active student accounts. Approve a pending request above or click &ldquo;Manually Add Student&rdquo;.
          </div>
        ) : filteredActiveStudents.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            No students match your search &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredActiveStudents.map((student) => {
              const enrolledCourses = state.courses.filter((c) =>
                student.enrolledCourseIds.includes(c.id)
              );
              const logCount = state.activityLogs.filter(
                (l) => l.studentId === student.id
              ).length;
              const isRejected = student.status === 'rejected';

              return (
                <article
                  key={student.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm transition-colors hover:border-[#D4D4D8]"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <button
                      type="button"
                      onClick={() => setDrawerStudentId(student.id)}
                      className="flex items-start gap-3.5 text-left min-w-0 flex-1 focus-visible:outline-none"
                    >
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-display text-sm font-bold ${
                          isRejected
                            ? 'bg-red-50 text-red-600'
                            : 'bg-[#EEF2FF] text-indigo-600 dark:text-indigo-400'
                        }`}
                      >
                        {student.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-display text-base font-bold text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:text-indigo-400 transition-colors">
                            {student.name}
                          </h4>
                          {student.username && (
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                              @{student.username}
                            </span>
                          )}
                          <VerifiedBadge status={student.verificationStatus} compact />
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              isRejected
                                ? 'bg-red-50 text-red-700 border border-red-200'
                                : 'bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4]'
                            }`}
                          >
                            {isRejected ? 'Suspended / Declined' : 'Approved'}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {student.gradeLevel}
                          </span>
                        </div>

                        <p className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                          <span>{student.email}</span>
                          <span>· Registered {formatReadableDate(student.createdAt.slice(0, 10), false)}</span>
                          {student.verificationStatus !== 'verified' && (
                            <VerifiedBadge status={student.verificationStatus} />
                          )}
                        </p>

                        {student.notes && (
                          <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1 italic">
                            &ldquo;{student.notes}&rdquo;
                          </p>
                        )}
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDrawerStudentId(student.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100 hover:bg-[#E7E5E4]/60 whitespace-nowrap shrink-0"
                      >
                        <span>Profile &amp; Logs ({logCount})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditStudent(student)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100 hover:border-indigo-300 hover:text-indigo-700 dark:hover:text-indigo-300 whitespace-nowrap shrink-0"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Edit user</span>
                      </button>

                      {isRejected ? (
                        <button
                          type="button"
                          onClick={() => {
                            onChangeStudentStatus(student.id, 'approved');
                            onNotify(`Reactivated access for ${student.name}`);
                          }}
                          className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-100"
                        >
                          Reactivate
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            onChangeStudentStatus(student.id, 'rejected');
                            onNotify(`Suspended portal access for ${student.name}`);
                          }}
                          title="Suspend student access"
                          className="rounded-lg border border-slate-200 dark:border-slate-800 p-1.5 text-slate-500 dark:text-slate-400 hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300"
                        >
                          <ShieldAlert className="h-3.5 w-3.5" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          onDeleteStudent(student.id);
                          onNotify(`Deleted student "${student.name}"`);
                        }}
                        aria-label={`Delete ${student.name}`}
                        className="rounded-lg border border-slate-200 dark:border-slate-800 p-1.5 text-slate-500 dark:text-slate-400 hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Enrolled Courses Chips */}
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#F4F4F5] pt-3 text-xs">
                    <span className="font-medium text-slate-500 dark:text-slate-400">Enrolled:</span>
                    {enrolledCourses.length === 0 ? (
                      <span className="text-[#A1A1AA] italic">No courses assigned yet</span>
                    ) : (
                      enrolledCourses.map((c) => (
                        <span
                          key={c.id}
                          className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-900 dark:text-slate-100"
                        >
                          {c.code} · {c.batchName}
                        </span>
                      ))
                    )}
                  </div>

                  {/* Plan, free trial & points */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F4F4F5] pt-3 dark:border-slate-800">
                    <StudentAccessChips student={student} />
                    <StudentAccessActions
                      student={student}
                      busy={accessBusyId === student.id}
                      onUpdate={handleAccessUpdate}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Edit User Modal (username, name, email + password reset) */}
      {editStudent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-user-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !savingEdit) setEditStudent(null);
          }}
        >
          <div className="w-full max-w-lg space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
              <div className="space-y-1">
                <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">Edit user</span>
                <h3 id="edit-user-modal-title" className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                  {editStudent.name}
                </h3>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  {editStudent.username && <span>@{editStudent.username}</span>}
                  <VerifiedBadge status={editStudent.verificationStatus} />
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditStudent(null)}
                disabled={savingEdit}
                aria-label="Close edit user dialog"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveStudentProfile} className="space-y-4">
              {editError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{editError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="edit-user-first-name" className="block text-xs font-semibold text-slate-900 dark:text-slate-200">
                    First name
                  </label>
                  <input
                    id="edit-user-first-name"
                    type="text"
                    required
                    disabled={savingEdit}
                    value={editFirstName}
                    onChange={(event) => setEditFirstName(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:bg-white focus:outline-none disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="edit-user-last-name" className="block text-xs font-semibold text-slate-900 dark:text-slate-200">
                    Last name
                  </label>
                  <input
                    id="edit-user-last-name"
                    type="text"
                    required
                    disabled={savingEdit}
                    value={editLastName}
                    onChange={(event) => setEditLastName(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:bg-white focus:outline-none disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="edit-user-username" className="block text-xs font-semibold text-slate-900 dark:text-slate-200">
                  Username
                </label>
                <div className="relative">
                  <AtSign
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="edit-user-username"
                    type="text"
                    required
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    maxLength={24}
                    disabled={savingEdit}
                    value={editUsername}
                    onChange={(event) => setEditUsername(event.target.value)}
                    placeholder="lowercase, no spaces"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-indigo-600 focus:bg-white focus:outline-none disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Saved lowercase with no spaces. 3–24 characters: letters, numbers, dots and underscores.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditStudent(null)}
                  disabled={savingEdit}
                  className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:cursor-wait disabled:opacity-50 dark:bg-indigo-600 dark:hover:bg-indigo-500"
                >
                  {savingEdit && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                  <span>{savingEdit ? 'Saving...' : 'Save changes'}</span>
                </button>
              </div>
            </form>

            <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/40">
              <div>
                <h4 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">Email &amp; password</h4>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Email and password belong to the student&apos;s Supabase login and cannot be overwritten from here.
                  Send a reset email so they can choose a new password themselves.
                </p>
              </div>
              <dl className="text-xs">
                <dt className="font-semibold text-slate-500 dark:text-slate-400">Current email</dt>
                <dd className="mt-0.5 break-all font-semibold text-slate-900 dark:text-slate-100">{editStudent.email || 'No email on file'}</dd>
              </dl>
              <button
                type="button"
                disabled={resetBusy || !editStudent.email}
                onClick={() => { void handleSendResetEmail(); }}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-indigo-300 hover:text-indigo-700 disabled:cursor-wait disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:text-indigo-300"
              >
                {resetBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{resetBusy ? 'Sending...' : 'Send Password Reset Email'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Approve & Enroll Modal */}
      {approvingStudent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="approve-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl space-y-5">
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="space-y-1">
                <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">Account Approval</span>
                <h3 id="approve-modal-title" className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                  Approve {approvingStudent.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {approvingStudent.email} · {approvingStudent.gradeLevel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setApprovingStudent(null)}
                className="rounded-lg p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:text-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {approvingStudent.requestNote && (
              <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/60 dark:bg-indigo-950/30 p-3 text-xs text-slate-700 dark:text-slate-300">
                <strong>Student requested note:</strong> &ldquo;{approvingStudent.requestNote}&rdquo;
              </div>
            )}

            <form onSubmit={handleConfirmApproval} className="space-y-4">
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Select Course Batches to Enroll Student Upon Approval
                </label>

                {state.courses.length === 0 ? (
                  <p className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 p-3 text-xs text-slate-500 dark:text-slate-400">
                    No courses created yet. You can approve the student now and create courses in the Courses tab later.
                  </p>
                ) : (
                  <div className="space-y-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 p-3.5">
                    {state.courses.map((course) => {
                      const checked = selectedCourseIdsForApproval.includes(course.id);
                      return (
                        <label
                          key={course.id}
                          className="flex cursor-pointer items-center justify-between rounded-xl bg-white p-2.5 text-xs font-medium text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800"
                        >
                          <div>
                            <p className="font-semibold">{course.title} · {course.batchName}</p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">{course.code}</p>
                          </div>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleApprovalCourse(course.id)}
                            className="h-4 w-4 rounded text-indigo-600 dark:text-indigo-400 focus:ring-[#4338CA]"
                          />
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setApprovingStudent(null)}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-full bg-slate-900 dark:bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-indigo-500"
                >
                  <CheckCircle2 className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                  <span>Activate &amp; Enroll Student</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manual Add Student Modal */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="manual-add-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-3.5">
              <div className="space-y-0.5">
                <h3 id="manual-add-title" className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  Manually Add Approved Student
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Creates an account that is already active with immediate portal access.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleManualAddStudent} className="space-y-3.5">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-900 dark:text-slate-100">Full Name</label>
                <input
                  type="text"
                  required
                  value={addName}
                  onChange={(e) => setAddName(e.target.value)}
                  placeholder="e.g. Abdullah Khan"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-900 dark:text-slate-100">Email Address</label>
                  <input
                    type="email"
                    required
                    value={addEmail}
                    onChange={(e) => {
                      setAddEmail(e.target.value);
                      if (addEmailError) setAddEmailError(null);
                    }}
                    placeholder="student@gmail.com"
                    className={`w-full rounded-xl border bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 ${
                      addEmailError ? 'border-red-400 bg-red-50/30' : 'border-slate-200 dark:border-slate-800'
                    }`}
                  />
                  {addEmailError && (
                    <p className="text-[11px] font-medium text-red-600">{addEmailError}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-900 dark:text-slate-100">Temporary Password</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={addPassword}
                    onChange={(e) => setAddPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-900 dark:text-slate-100">Grade / Year</label>
                <input
                  type="text"
                  required
                  value={addGrade}
                  onChange={(e) => setAddGrade(e.target.value)}
                  placeholder="Year 11 / IGCSE"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-900 dark:text-slate-100">Tutor Notes</label>
                <input
                  type="text"
                  value={addNotes}
                  onChange={(e) => setAddNotes(e.target.value)}
                  placeholder="Target grade, strengths, goals..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAddingStudent}
                  aria-busy={isAddingStudent}
                  className="inline-flex items-center gap-2 rounded-full bg-slate-900 dark:bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-indigo-500 disabled:cursor-wait disabled:opacity-60"
                >
                  {isAddingStudent && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                  {isAddingStudent ? 'Adding…' : 'Add Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Student Profile & Activity Log Drawer */}
      {drawerStudent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-drawer-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-6 backdrop-blur-[2px]"
        >
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
            {/* Drawer Header */}
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 p-5 sm:p-6">
              <div className="flex items-start gap-3.5 min-w-0">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 dark:bg-indigo-500 font-display text-base font-bold text-white">
                  {drawerStudent.name.slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3
                      id="student-drawer-title"
                      className="font-display text-xl font-bold text-slate-900 dark:text-slate-100"
                    >
                      {drawerStudent.name}
                    </h3>
                    <span className="rounded-full border border-slate-200 dark:border-slate-800 bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
                      {drawerStudent.gradeLevel}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        drawerStudent.status === 'approved'
                          ? 'bg-teal-50 text-teal-700'
                          : drawerStudent.status === 'rejected'
                          ? 'bg-red-50 text-red-700'
                          : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
                      }`}
                    >
                      {drawerStudent.status.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {drawerStudent.email} · Registered {formatReadableDate(drawerStudent.createdAt.slice(0, 10), false)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setDrawerStudentId(null)}
                aria-label="Close student profile drawer"
                className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:text-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Drawer Content */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-7">
              {/* 0. Plan, Free Trial & Points */}
              <section className="space-y-3">
                <h4 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                  <span>Plan, Free Trial &amp; Points</span>
                </h4>
                <StudentAccessChips student={drawerStudent} />
                <StudentAccessActions
                  student={drawerStudent}
                  busy={accessBusyId === drawerStudent.id}
                  onUpdate={handleAccessUpdate}
                />
              </section>

              {/* 1. Enrolled Courses */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    <span>Course Batch Enrollments</span>
                  </h4>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {drawerStudent.enrolledCourseIds.length} active
                  </span>
                </div>

                {state.courses.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">No courses created yet.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {state.courses.map((course) => {
                      const isEnrolled = drawerStudent.enrolledCourseIds.includes(course.id);
                      return (
                        <button
                          key={course.id}
                          type="button"
                          onClick={() => onToggleEnrollment(drawerStudent.id, course.id)}
                          className={`flex items-center justify-between rounded-xl border p-3 text-left transition-colors ${
                            isEnrolled
                              ? 'border-[#4338CA]/40 bg-[#EEF2FF] text-slate-900 dark:text-slate-100'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:border-[#D4D4D8]'
                          }`}
                        >
                          <div className="min-w-0 pr-2">
                            <p className="text-xs font-bold leading-snug">
                              {course.title} · {course.batchName}
                            </p>
                            <p className="text-[11px] opacity-80">{course.code}</p>
                          </div>
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                              isEnrolled ? 'bg-indigo-600 dark:bg-indigo-500 text-white' : 'border border-[#D4D4D8] bg-white'
                            }`}
                          >
                            {isEnrolled && '✓'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* 2. Assignments & Progress */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <Award className="h-4 w-4 text-[#0F766E]" />
                    <span>Assignments &amp; Submissions</span>
                  </h4>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {studentAssignments.length} assigned
                  </span>
                </div>

                {studentAssignments.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No assignments currently assigned for this student&apos;s courses.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {studentAssignments.map((asg) => {
                      const sub = studentSubmissionsMap[asg.id];
                      const status = sub?.status || 'Pending';
                      const course = courseLookup[asg.courseId];

                      return (
                        <div
                          key={asg.id}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 p-3.5 space-y-2"
                        >
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                            <div className="space-y-1 min-w-0">
                              <div className="flex items-center gap-2 text-[11px]">
                                <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                                  {course?.code}
                                </span>
                                <span aria-hidden="true" className="text-[#D4D4D8]">
                                  ·
                                </span>
                                <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                                  Due {formatReadableDate(asg.dueDate, false)}
                                </span>
                              </div>
                              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">{asg.title}</p>
                            </div>

                            <div className="flex items-center gap-2">
                              <span
                                className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                                  status === 'Graded'
                                    ? 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
                                    : status === 'Submitted'
                                    ? 'border-[#C7D2FE] bg-[#EEF2FF] text-indigo-600 dark:text-indigo-400'
                                    : 'border-indigo-200 dark:border-indigo-900/60 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                                }`}
                              >
                                {status}
                                {sub?.grade ? ` · ${sub.grade}` : ''}
                              </span>

                              <button
                                type="button"
                                onClick={() => openGradeModal(asg, sub)}
                                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                {status === 'Graded' ? 'Edit Grade' : 'Grade / Review'}
                              </button>
                            </div>
                          </div>

                          {sub?.attachment && (
                            <div className="flex items-center gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => downloadDataUrl(sub.attachment!.fileData, sub.attachment!.fileName)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[#C7D2FE] bg-[#EEF2FF] px-2.5 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-[#E0E7FF] transition-colors"
                              >
                                <FileCheck className="h-3.5 w-3.5" />
                                <span>Download Submitted PDF ({formatFileSize(sub.attachment.fileSize)})</span>
                                <Download className="h-3 w-3" />
                              </button>
                            </div>
                          )}

                          {sub?.submissionUrl && (
                            <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px]">
                              <a
                                href={sub.submissionUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                              >
                                <span>Submitted Link</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                              {sub.submissionNote && (
                                <span className="text-slate-500 dark:text-slate-400 truncate">
                                  &ldquo;{sub.submissionNote}&rdquo;
                                </span>
                              )}
                            </div>
                          )}

                          {sub?.teacherFeedback && (
                            <p className="rounded-lg bg-white p-2 text-[11px] text-[#0F766E] border border-[#CCFBF1]">
                              <strong>Teacher remarks:</strong> {sub.teacherFeedback}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* 3. Chronological Activity Log */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <Clock className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                    <span>Chronological Activity Log</span>
                  </h4>
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {studentLogs.length} events recorded
                  </span>
                </div>

                {studentLogs.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No activity recorded for this student yet.
                  </p>
                ) : (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-[#F4F4F5] max-h-60 overflow-y-auto">
                    {studentLogs.map((log) => (
                      <div
                        key={log.id}
                        className="flex items-start justify-between gap-3 p-3 text-xs"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <p className="font-semibold text-slate-900 dark:text-slate-100">{log.action}</p>
                          {log.details && (
                            <p className="text-slate-500 dark:text-slate-400 text-[11px] truncate">{log.details}</p>
                          )}
                        </div>
                        <span className="shrink-0 text-[11px] text-[#A1A1AA] tabular-nums">
                          {formatLogTime(log.timestamp)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* Drawer Footer */}
            <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 px-5 py-3.5 flex justify-end">
              <button
                type="button"
                onClick={() => setDrawerStudentId(null)}
                className="rounded-full bg-slate-900 dark:bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-indigo-500"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {previewAttachment && (
        <PdfPreviewDialog src={previewAttachment.fileData} fileName={previewAttachment.fileName} onClose={() => setPreviewAttachment(null)} />
      )}
      {/* Grade Modal */}
      {gradingAssignment && drawerStudent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="grade-student-asg-title"
          className="fixed inset-0 z-60 flex items-center justify-center bg-slate-900 dark:bg-indigo-600/45 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-3.5">
              <div>
                <p className="text-xs font-semibold text-[#0F766E]">Grade Submission</p>
                <h3 id="grade-student-asg-title" className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  {drawerStudent.name} · {gradingAssignment.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setGradingAssignment(null)}
                aria-label="Close grading modal"
                className="rounded-lg p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:text-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {gradingSubmission?.attachment && (
              <div className="rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] p-3 text-xs space-y-2 mt-4">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                    <FileCheck className="h-4 w-4" />
                    <span>Submitted Student PDF</span>
                  </span>
                  <span className="text-[10px] text-slate-600 dark:text-slate-400">
                    {formatFileSize(gradingSubmission.attachment.fileSize)}
                  </span>
                </div>
                <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {gradingSubmission.attachment.fileName}
                </p>
                <button
                  type="button"
                  onClick={() => setPreviewAttachment(gradingSubmission!.attachment!)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 dark:bg-indigo-500 py-2 text-xs font-semibold text-white hover:bg-[#3730A3]"
                >
                  <FileCheck className="h-3.5 w-3.5" />
                  <span>Preview Student PDF</span>
                </button>
              </div>
            )}

            {gradingSubmission?.reviewAttachment && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs dark:border-teal-900/60 dark:bg-teal-950/40">
                <span className="min-w-0 truncate font-semibold text-teal-900 dark:text-teal-200">Existing review PDF: {gradingSubmission.reviewAttachment.fileName}</span>
                <button type="button" onClick={() => setPreviewAttachment(gradingSubmission.reviewAttachment!)} className="font-semibold text-teal-800 underline dark:text-teal-300">Preview</button>
              </div>
            )}
            <form onSubmit={handleSaveGrade} className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="directory-review-pdf" className="block text-xs font-semibold text-slate-900 dark:text-slate-100">PDF attached to graded review</label>
                <input id="directory-review-pdf" type="file" accept="application/pdf,.pdf" onChange={(event) => void handleReviewPdfSelect(event.target.files?.[0])} className="block w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-600 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200" />
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Optional PDF, up to 20 MB.</p>
                {reviewAttachment && <div className="flex items-center gap-3 text-xs"><span className="min-w-0 truncate text-slate-700 dark:text-slate-300">{reviewAttachment.fileName}</span><button type="button" onClick={() => setPreviewAttachment(reviewAttachment)} className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">Preview</button><button type="button" onClick={() => setReviewAttachment(null)} className="font-semibold text-rose-600 hover:underline dark:text-rose-400">Remove</button></div>}
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Score / Grade
                </label>
                <input
                  type="text"
                  required
                  value={gradeInput}
                  onChange={(e) => setGradeInput(e.target.value)}
                  placeholder="e.g. 38 / 40 (95%) or Grade 9"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 focus:border-[#4338CA] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Feedback for {drawerStudent.name}
                </label>
                <textarea
                  rows={3}
                  value={feedbackInput}
                  onChange={(e) => setFeedbackInput(e.target.value)}
                  placeholder="Exam technique tips, strong points, improvement areas..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#4338CA] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-200 dark:border-slate-800 pt-4">
                <button
                  type="button"
                  onClick={() => setGradingAssignment(null)}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingGrade}
                  aria-busy={savingGrade}
                  className="inline-flex items-center gap-2 rounded-full bg-[#0F766E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#115E59] disabled:cursor-wait disabled:opacity-60"
                >
                  {savingGrade && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                  {savingGrade ? 'Saving…' : 'Save Grade'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
