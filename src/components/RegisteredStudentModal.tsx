import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  GraduationCap,
  Loader2,
  Mail,
  Pencil,
  Phone,
  RotateCcw,
  X,
} from 'lucide-react';
import type { RegisteredStudent } from '../types/academic';

const ARCHIVE_REASON_PRESETS = [
  'Transferred to another institution',
  'Course discontinued / Withdrawal',
  'Graduated / Batch completed',
  'Duplicate registration entry',
];

export function RegisteredStudentViewModal({
  student,
  canManage,
  onClose,
  onEdit,
  onArchiveRequest,
  onRestoreRequest,
  onOpenAcademicProfile,
}: {
  student: RegisteredStudent | null;
  canManage: boolean;
  onClose: () => void;
  onEdit: (student: RegisteredStudent) => void;
  onArchiveRequest: (student: RegisteredStudent) => void;
  onRestoreRequest?: (student: RegisteredStudent) => void;
  onOpenAcademicProfile?: (student: RegisteredStudent) => void;
}) {
  if (!student) return null;
  const isArchived = student.status === 'archived';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-[#040711]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="registered-student-title"
    >
      <div className="w-full max-w-lg bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0D1424] flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-[#4F46E5] dark:text-[#818CF8]">
              {student.usn} · {student.branch} · Section {student.section} ·{' '}
              <span className={isArchived ? 'text-[#B45309] dark:text-[#F59E0B]' : 'text-[#15803D] dark:text-[#22C55E]'}>
                {isArchived ? 'ARCHIVED' : 'ACTIVE'}
              </span>
            </p>
            <h2
              id="registered-student-title"
              className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-1"
            >
              {student.name}
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
              {student.scheme} · Semester {student.currentSemester} · Batch {student.admissionYear}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close student details"
            className="p-2 rounded-xl text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-slate-200/60 dark:hover:bg-[#162238] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="bg-[#F8FAFC] dark:bg-[#162238] border border-slate-200 dark:border-slate-800 rounded-xl p-3.5">
              <span className="text-[#64748B] block mb-1">Email Address</span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[#0F172A] dark:text-[#F8FAFC] break-all">
                <Mail className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                {student.email}
              </span>
            </div>
            <div className="bg-[#F8FAFC] dark:bg-[#162238] border border-slate-200 dark:border-slate-800 rounded-xl p-3.5">
              <span className="text-[#64748B] block mb-1">Phone Number</span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                <Phone className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                {student.phone}
              </span>
            </div>
          </div>

          <dl className="divide-y divide-slate-200 dark:divide-slate-800/80 border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0D1424]/60 rounded-xl px-4 text-xs">
            <div className="py-2.5 flex justify-between">
              <dt className="text-[#475569] dark:text-[#94A3B8]">University Seat Number</dt>
              <dd className="font-mono font-semibold text-[#4F46E5] dark:text-[#818CF8]">{student.usn}</dd>
            </div>
            <div className="py-2.5 flex justify-between">
              <dt className="text-[#475569] dark:text-[#94A3B8]">Department / Branch</dt>
              <dd className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">{student.branch}</dd>
            </div>
            <div className="py-2.5 flex justify-between">
              <dt className="text-[#475569] dark:text-[#94A3B8]">VTU Scheme</dt>
              <dd className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">{student.scheme}</dd>
            </div>
            <div className="py-2.5 flex justify-between">
              <dt className="text-[#475569] dark:text-[#94A3B8]">Admission Year</dt>
              <dd className="font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">{student.admissionYear}</dd>
            </div>
            <div className="py-2.5 flex justify-between">
              <dt className="text-[#475569] dark:text-[#94A3B8]">Current Semester &amp; Section</dt>
              <dd className="font-mono text-[#0F172A] dark:text-[#F8FAFC]">
                Semester {student.currentSemester} · Section {student.section}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between">
              <dt className="text-[#475569] dark:text-[#94A3B8]">Historical Academic Records</dt>
              <dd className="font-mono text-[#0891B2] dark:text-[#22D3EE]">
                CGPA {student.historicalCgpa !== undefined ? student.historicalCgpa.toFixed(2) : 'Preserved'} ·
                Att {student.historicalAttendance !== undefined ? `${student.historicalAttendance}%` : 'Preserved'}
              </dd>
            </div>
          </dl>

          {isArchived && student.archiveReason && (
            <div className="rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200">
              <span className="font-semibold block text-[#B45309] dark:text-[#F59E0B]">Archive Reason</span>
              <span className="mt-0.5 block">{student.archiveReason}</span>
            </div>
          )}

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] font-mono text-[#64748B]">
              Persisted in Cloud Firestore
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {onOpenAcademicProfile && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAcademicProfile(student);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#6366F1]/12 dark:bg-[#6366F1]/15 border border-[#6366F1]/35 dark:border-[#6366F1]/40 text-xs font-semibold text-[#4F46E5] dark:text-[#818CF8] hover:bg-[#6366F1]/25 transition-colors cursor-pointer"
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  Academic Profile
                </button>
              )}
              {canManage && !isArchived && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onEdit(student);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#162238] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#1E2D4A] transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onArchiveRequest(student);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 text-xs font-medium text-[#DC2626] dark:text-[#EF4444] hover:bg-[#EF4444]/20 transition-colors cursor-pointer"
                  >
                    <Archive className="w-3.5 h-3.5" />
                    Remove
                  </button>
                </>
              )}
              {canManage && isArchived && onRestoreRequest && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRestoreRequest(student);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#22C55E]/30 bg-[#22C55E]/10 text-xs font-medium text-[#15803D] dark:text-[#22C55E] hover:bg-[#22C55E]/20 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restore
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-[#6366F1] text-white text-xs font-semibold hover:bg-[#5558E6] transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ArchiveStudentConfirmModal({
  student,
  onCancel,
  onConfirm,
}: {
  student: RegisteredStudent | null;
  onCancel: () => void;
  onConfirm: (student: RegisteredStudent, reason: string) => Promise<void>;
}) {
  const [reason, setReason] = useState(ARCHIVE_REASON_PRESETS[0]);
  const [confirmedCheck, setConfirmedCheck] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (student) {
      setReason(ARCHIVE_REASON_PRESETS[0]);
      setConfirmedCheck(false);
      setError(null);
    }
  }, [student]);

  if (!student) return null;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!confirmedCheck) {
      setError('Please check the confirmation box to proceed with archiving.');
      return;
    }
    if (reason.trim().length < 3) {
      setError('Please enter a valid removal reason (at least 3 characters).');
      return;
    }

    setArchiving(true);
    try {
      await onConfirm(student, reason);
      onCancel();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to archive student record.');
    } finally {
      setArchiving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-[#040711]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="archive-student-title"
    >
      <form
        onSubmit={handleConfirm}
        className="w-full max-w-lg bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4"
      >
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#F59E0B]/15 border border-[#F59E0B]/30 text-[#B45309] dark:text-[#F59E0B] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h2 id="archive-student-title" className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Confirm Student Removal (Safe Archival)
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1 leading-relaxed">
              This will remove <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{student.name}</span> (
              <span className="font-mono text-[#4F46E5] dark:text-[#818CF8]">{student.usn}</span>) from the active student list and update the Total Students count. Historical academic records, marks, attendance, SGPA, and CGPA are preserved and can be restored anytime.
            </p>
          </div>
        </div>

        {/* Complete Student Details Preview */}
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-[#F8FAFC] dark:bg-[#162238] p-3.5 grid grid-cols-2 gap-y-2 gap-x-4 text-xs">
          <div>
            <span className="text-[#64748B] block">USN</span>
            <span className="font-mono font-semibold text-[#4F46E5] dark:text-[#818CF8]">{student.usn}</span>
          </div>
          <div>
            <span className="text-[#64748B] block">Name</span>
            <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">{student.name}</span>
          </div>
          <div>
            <span className="text-[#64748B] block">Email</span>
            <span className="font-mono text-[#475569] dark:text-[#94A3B8] truncate block">{student.email}</span>
          </div>
          <div>
            <span className="text-[#64748B] block">Semester &amp; Section</span>
            <span className="font-mono text-[#0F172A] dark:text-[#F8FAFC]">
              Sem {student.currentSemester} · Section {student.section}
            </span>
          </div>
        </div>

        <div>
          <label htmlFor="archive-reason" className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1.5">
            Reason for Removal (Recorded in Audit Log) <span className="text-[#DC2626] dark:text-[#EF4444]">*</span>
          </label>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {ARCHIVE_REASON_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setReason(preset)}
                className={`px-2.5 py-1 rounded-lg text-[11px] border transition-colors cursor-pointer ${
                  reason === preset
                    ? 'bg-[#6366F1] text-white border-[#6366F1]'
                    : 'bg-[#F8FAFC] dark:bg-[#0D1424] text-[#475569] dark:text-[#94A3B8] border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-[#162238] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
          <input
            id="archive-reason"
            type="text"
            required
            maxLength={300}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Enter reason for removing student..."
            className="w-full h-9 px-3 text-xs bg-[#F8FAFC] dark:bg-[#0D1424] border border-slate-300 dark:border-slate-700 rounded-xl text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/40 focus:border-[#6366F1]"
          />
        </div>

        <label className="flex items-start gap-2.5 text-xs text-[#475569] dark:text-[#94A3B8] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={confirmedCheck}
            onChange={(e) => setConfirmedCheck(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#0D1424] text-[#6366F1] focus:ring-[#6366F1]"
          />
          <span>
            I confirm removing <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{student.usn}</span> from active records and logging this action in the administrator audit trail.
          </span>
        </label>

        {error && (
          <div className="rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 px-3 py-2 text-xs text-red-700 dark:text-red-200">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={archiving}
            className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#162238] text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#1E2D4A] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={archiving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EF4444] text-white text-xs font-semibold hover:bg-red-600 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {archiving ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Removing...
              </>
            ) : (
              'Remove Student'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
