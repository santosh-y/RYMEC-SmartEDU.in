import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, Search, UserMinus, X } from 'lucide-react';
import type { RegisteredStudent } from '../types/academic';

const REASON_PRESETS = [
  'Transferred to another institution',
  'Course discontinued / Withdrawal',
  'Graduated / Batch completed',
  'Duplicate registration entry',
];

interface RemoveStudentDbModalProps {
  open: boolean;
  activeStudents: RegisteredStudent[];
  onClose: () => void;
  onConfirmArchive: (student: RegisteredStudent, reason: string) => Promise<void>;
}

export function RemoveStudentDbModal({
  open,
  activeStudents,
  onClose,
  onConfirmArchive,
}: RemoveStudentDbModalProps) {
  const [query, setQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<RegisteredStudent | null>(null);
  const [reason, setReason] = useState(REASON_PRESETS[0]);
  const [confirmStep, setConfirmStep] = useState(false);
  const [confirmedCheck, setConfirmedCheck] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return activeStudents.slice(0, 8);
    return activeStudents
      .filter((s) => `${s.usn} ${s.name}`.toLowerCase().includes(q))
      .slice(0, 12);
  }, [activeStudents, query]);

  if (!open) return null;

  const resetAndClose = () => {
    setQuery('');
    setSelectedStudent(null);
    setReason(REASON_PRESETS[0]);
    setConfirmStep(false);
    setConfirmedCheck(false);
    setError(null);
    onClose();
  };

  const handleConfirmRemoval = async () => {
    if (!selectedStudent) return;
    setError(null);
    if (!confirmedCheck) {
      setError('Please confirm the archival checkbox before removing this student.');
      return;
    }
    if (reason.trim().length < 3) {
      setError('Please enter a removal reason (at least 3 characters).');
      return;
    }

    setSubmitting(true);
    try {
      await onConfirmArchive(selectedStudent, reason);
      resetAndClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to archive student.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-[#040711]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="remove-db-modal-title"
    >
      <div className="w-full max-w-2xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0D1424] flex items-center justify-between">
          <div>
            <h2 id="remove-db-modal-title" className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Remove Student from Database
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
              Search an active student by USN or Name, inspect full details, and safely archive with an audit record.
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close remove student modal"
            className="p-2 rounded-xl text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-slate-200/60 dark:hover:bg-[#162238] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Search Bar */}
          <div>
            <label htmlFor="remove-search-input" className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1.5">
              Search Active Student by USN or Student Name
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="remove-search-input"
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setConfirmStep(false);
                }}
                placeholder="Type USN (e.g., 1VT24CS001) or student name..."
                className="w-full h-10 pl-10 pr-3 text-sm bg-[#F8FAFC] dark:bg-[#0D1424] border border-slate-300 dark:border-slate-700/80 rounded-xl text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/40 focus:border-[#6366F1]"
              />
            </div>
          </div>

          {/* Search Results List */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-[#F8FAFC] dark:bg-[#0D1424]/50">
            <div className="px-4 py-2.5 bg-[#F1F5F9] dark:bg-[#0D1424] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] font-mono text-[#64748B]">
              <span>MATCHING ACTIVE STUDENTS</span>
              <span>{matches.length} shown</span>
            </div>
            {activeStudents.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                No active registered students in Firestore.
              </div>
            ) : matches.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                No active student matches &ldquo;{query}&rdquo;.
              </div>
            ) : (
              <div className="max-h-48 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800/70">
                {matches.map((stu) => {
                  const isSelected = selectedStudent?.usn === stu.usn;
                  return (
                    <button
                      key={stu.usn}
                      type="button"
                      onClick={() => {
                        setSelectedStudent(stu);
                        setConfirmStep(false);
                        setConfirmedCheck(false);
                        setError(null);
                      }}
                      className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-3 text-xs transition-colors cursor-pointer ${
                        isSelected ? 'bg-[#6366F1]/12 dark:bg-[#6366F1]/15' : 'hover:bg-slate-100 dark:hover:bg-[#162238]/70'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="font-mono font-semibold text-[#4F46E5] dark:text-[#818CF8] mr-2.5">
                          {stu.usn}
                        </span>
                        <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">{stu.name}</span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 text-[#475569] dark:text-[#94A3B8] font-mono">
                        <span>Sem {stu.currentSemester}</span>
                        <span>Sec {stu.section}</span>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-[#6366F1]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Complete Selected Student Details */}
          {selectedStudent && (
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-5 bg-[#F8FAFC] dark:bg-[#162238] space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-mono text-[#4F46E5] dark:text-[#818CF8] block">
                    SELECTED STUDENT DETAILS
                  </span>
                  <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">
                    {selectedStudent.name} ({selectedStudent.usn})
                  </h3>
                </div>
                <span className="text-xs font-mono text-[#15803D] dark:text-[#22C55E]">Active Record</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-[#64748B] block">Email</span>
                  <span className="font-mono text-[#0F172A] dark:text-[#F8FAFC] break-all">{selectedStudent.email}</span>
                </div>
                <div>
                  <span className="text-[#64748B] block">Phone</span>
                  <span className="font-mono text-[#0F172A] dark:text-[#F8FAFC]">{selectedStudent.phone}</span>
                </div>
                <div>
                  <span className="text-[#64748B] block">Branch &amp; Scheme</span>
                  <span className="text-[#0F172A] dark:text-[#F8FAFC]">
                    {selectedStudent.branch} · {selectedStudent.scheme}
                  </span>
                </div>
                <div>
                  <span className="text-[#64748B] block">Admission Year</span>
                  <span className="font-mono text-[#0F172A] dark:text-[#F8FAFC]">{selectedStudent.admissionYear}</span>
                </div>
                <div>
                  <span className="text-[#64748B] block">Semester &amp; Section</span>
                  <span className="font-mono text-[#0F172A] dark:text-[#F8FAFC]">
                    Sem {selectedStudent.currentSemester} · Section {selectedStudent.section}
                  </span>
                </div>
                <div>
                  <span className="text-[#64748B] block">Academic History</span>
                  <span className="font-mono text-[#0891B2] dark:text-[#22D3EE]">Preserved on Archive</span>
                </div>
              </div>

              {!confirmStep ? (
                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setConfirmStep(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#EF4444] text-white text-xs font-semibold hover:bg-red-600 transition-colors cursor-pointer"
                  >
                    <UserMinus className="w-4 h-4" />
                    Remove Student
                  </button>
                </div>
              ) : (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-700/80 space-y-3">
                  <div className="flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200 bg-[#F59E0B]/10 border border-[#F59E0B]/30 rounded-xl p-3">
                    <AlertTriangle className="w-4 h-4 text-[#B45309] dark:text-[#F59E0B] shrink-0 mt-0.5" />
                    <span>
                      Confirmation required: Archiving removes {selectedStudent.name} from the active student roster and updates dashboard counts while preserving all historical marks, attendance, SGPA, and CGPA.
                    </span>
                  </div>

                  <div>
                    <label
                      htmlFor="modal-archive-reason"
                      className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1"
                    >
                      Archival Reason (Audit Log)
                    </label>
                    <input
                      id="modal-archive-reason"
                      type="text"
                      value={reason}
                      maxLength={300}
                      onChange={(e) => setReason(e.target.value)}
                      className="w-full h-9 px-3 text-xs border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC]"
                    />
                  </div>

                  <label className="flex items-start gap-2 text-xs text-[#475569] dark:text-[#94A3B8] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={confirmedCheck}
                      onChange={(e) => setConfirmedCheck(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1424] text-[#6366F1]"
                    />
                    <span>
                      I confirm archiving {selectedStudent.usn} and recording this action in the administrator audit log.
                    </span>
                  </label>

                  {error && (
                    <div className="text-xs text-red-700 dark:text-red-200 bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-xl px-3 py-2">
                      {error}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => setConfirmStep(false)}
                      disabled={submitting}
                      className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111B2E] text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleConfirmRemoval()}
                      disabled={submitting}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EF4444] text-white text-xs font-semibold hover:bg-red-600 disabled:opacity-60 cursor-pointer"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Archiving...
                        </>
                      ) : (
                        'Confirm Removal'
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
