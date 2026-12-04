import React, { useEffect, useState } from 'react';
import { AlertCircle, Loader2, X } from 'lucide-react';
import {
  normalizeUsn,
  type StudentValidationErrors,
  validateStudentInput,
} from '../services/studentService';
import type { RegisteredStudent, SectionCode, StudentFormInput } from '../types/academic';

interface StudentFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialStudent?: RegisteredStudent | null;
  existingUsns: string[];
  onClose: () => void;
  onSubmit: (values: StudentFormInput, originalUsn?: string) => Promise<void>;
}

const DEFAULT_FORM: StudentFormInput = {
  usn: '',
  name: '',
  email: '',
  phone: '',
  branch: 'CSE',
  scheme: 'VTU 2022',
  admissionYear: '2025',
  currentSemester: '3',
  section: 'A',
};

export function StudentFormModal({
  open,
  mode,
  initialStudent,
  existingUsns,
  onClose,
  onSubmit,
}: StudentFormModalProps) {
  const [form, setForm] = useState<StudentFormInput>(DEFAULT_FORM);
  const [fieldErrors, setFieldErrors] = useState<StudentValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFieldErrors({});
    setSubmitError(null);

    if (mode === 'edit' && initialStudent) {
      setForm({
        usn: initialStudent.usn,
        name: initialStudent.name,
        email: initialStudent.email,
        phone: initialStudent.phone,
        branch: initialStudent.branch,
        scheme: initialStudent.scheme,
        admissionYear: String(initialStudent.admissionYear),
        currentSemester: String(initialStudent.currentSemester),
        section: initialStudent.section,
      });
    } else {
      setForm(DEFAULT_FORM);
    }
  }, [open, mode, initialStudent]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const normalizedUsn = normalizeUsn(form.usn);
    const errors = validateStudentInput({ ...form, usn: normalizedUsn });

    // Client-side duplicate USN guard before touching Firestore
    const originalUsn = mode === 'edit' && initialStudent ? normalizeUsn(initialStudent.usn) : null;
    if (!errors.usn && normalizedUsn !== originalUsn && existingUsns.includes(normalizedUsn)) {
      errors.usn = `USN ${normalizedUsn} already exists in registered students.`;
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      await onSubmit({ ...form, usn: normalizedUsn }, originalUsn || undefined);
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to save student record.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-[#040711]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-form-title"
    >
      <div className="w-full max-w-2xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0D1424] flex items-center justify-between">
          <div>
            <h2 id="student-form-title" className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {mode === 'create' ? 'Register New Student' : 'Edit Student Record'}
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
              {mode === 'create'
                ? 'Add a verified VTU 2022 CSE student record to Cloud Firestore.'
                : `Updating registration details for ${initialStudent?.usn}.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close registration modal"
            className="p-2 rounded-xl text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-slate-200/60 dark:hover:bg-[#162238] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5">
          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 px-3.5 py-3 text-xs text-red-700 dark:text-red-200"
            >
              <AlertCircle className="w-4 h-4 text-[#DC2626] dark:text-[#EF4444] shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* USN */}
            <div>
              <label htmlFor="stu-usn" className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1.5">
                USN (Unique) <span className="text-[#DC2626] dark:text-[#EF4444]">*</span>
              </label>
              <input
                id="stu-usn"
                type="text"
                required
                value={form.usn}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, usn: e.target.value.toUpperCase() }))
                }
                placeholder="e.g., 1VT24CS001"
                className="w-full h-10 px-3 text-sm font-mono bg-[#F8FAFC] dark:bg-[#0D1424] border border-slate-300 dark:border-slate-700/80 rounded-xl text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/40 focus:border-[#6366F1]"
              />
              {fieldErrors.usn && (
                <p className="mt-1 text-[11px] text-[#DC2626] dark:text-[#EF4444]">{fieldErrors.usn}</p>
              )}
            </div>

            {/* Student Name */}
            <div>
              <label htmlFor="stu-name" className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1.5">
                Student Name <span className="text-[#DC2626] dark:text-[#EF4444]">*</span>
              </label>
              <input
                id="stu-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="Full student name"
                className="w-full h-10 px-3 text-sm bg-[#F8FAFC] dark:bg-[#0D1424] border border-slate-300 dark:border-slate-700/80 rounded-xl text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/40 focus:border-[#6366F1]"
              />
              {fieldErrors.name && (
                <p className="mt-1 text-[11px] text-[#DC2626] dark:text-[#EF4444]">{fieldErrors.name}</p>
              )}
            </div>

            {/* Email */}
            <div>
              <label htmlFor="stu-email" className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1.5">
                Email Address <span className="text-[#DC2626] dark:text-[#EF4444]">*</span>
              </label>
              <input
                id="stu-email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                placeholder="student@college.edu"
                className="w-full h-10 px-3 text-sm bg-[#F8FAFC] dark:bg-[#0D1424] border border-slate-300 dark:border-slate-700/80 rounded-xl text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/40 focus:border-[#6366F1]"
              />
              {fieldErrors.email && (
                <p className="mt-1 text-[11px] text-[#DC2626] dark:text-[#EF4444]">{fieldErrors.email}</p>
              )}
            </div>

            {/* Phone Number */}
            <div>
              <label htmlFor="stu-phone" className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1.5">
                Phone Number <span className="text-[#DC2626] dark:text-[#EF4444]">*</span>
              </label>
              <input
                id="stu-phone"
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                placeholder="9876543210"
                className="w-full h-10 px-3 text-sm font-mono bg-[#F8FAFC] dark:bg-[#0D1424] border border-slate-300 dark:border-slate-700/80 rounded-xl text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/40 focus:border-[#6366F1]"
              />
              {fieldErrors.phone && (
                <p className="mt-1 text-[11px] text-[#DC2626] dark:text-[#EF4444]">{fieldErrors.phone}</p>
              )}
            </div>

            {/* Branch */}
            <div>
              <label htmlFor="stu-branch" className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1.5">
                Branch
              </label>
              <select
                id="stu-branch"
                value={form.branch}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, branch: e.target.value as 'CSE' }))
                }
                className="w-full h-10 px-3 text-sm border border-slate-300 dark:border-slate-700/80 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/40 focus:border-[#6366F1]"
              >
                <option value="CSE">CSE — Computer Science &amp; Engineering</option>
              </select>
            </div>

            {/* VTU Scheme */}
            <div>
              <label htmlFor="stu-scheme" className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1.5">
                VTU Scheme
              </label>
              <select
                id="stu-scheme"
                value={form.scheme}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, scheme: e.target.value as 'VTU 2022' }))
                }
                className="w-full h-10 px-3 text-sm border border-slate-300 dark:border-slate-700/80 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/40 focus:border-[#6366F1]"
              >
                <option value="VTU 2022">VTU 2022 Scheme</option>
              </select>
            </div>

            {/* Admission Year */}
            <div>
              <label htmlFor="stu-year" className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1.5">
                Admission Year <span className="text-[#DC2626] dark:text-[#EF4444]">*</span>
              </label>
              <select
                id="stu-year"
                value={form.admissionYear}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, admissionYear: e.target.value }))
                }
                className="w-full h-10 px-3 text-sm font-mono border border-slate-300 dark:border-slate-700/80 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/40 focus:border-[#6366F1]"
              >
                {[2021, 2022, 2023, 2024, 2025, 2026].map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
              {fieldErrors.admissionYear && (
                <p className="mt-1 text-[11px] text-[#DC2626] dark:text-[#EF4444]">{fieldErrors.admissionYear}</p>
              )}
            </div>

            {/* Current Semester & Section */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="stu-sem" className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1.5">
                  Semester <span className="text-[#DC2626] dark:text-[#EF4444]">*</span>
                </label>
                <select
                  id="stu-sem"
                  value={form.currentSemester}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, currentSemester: e.target.value }))
                  }
                  className="w-full h-10 px-3 text-sm font-mono border border-slate-300 dark:border-slate-700/80 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/40 focus:border-[#6366F1]"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                    <option key={sem} value={sem}>
                      Sem {sem}
                    </option>
                  ))}
                </select>
                {fieldErrors.currentSemester && (
                  <p className="mt-1 text-[11px] text-[#DC2626] dark:text-[#EF4444]">{fieldErrors.currentSemester}</p>
                )}
              </div>

              <div>
                <label htmlFor="stu-section" className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1.5">
                  Section <span className="text-[#DC2626] dark:text-[#EF4444]">*</span>
                </label>
                <select
                  id="stu-section"
                  value={form.section}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, section: e.target.value as SectionCode }))
                  }
                  className="w-full h-10 px-3 text-sm font-mono border border-slate-300 dark:border-slate-700/80 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/40 focus:border-[#6366F1]"
                >
                  <option value="A">Section A</option>
                  <option value="B">Section B</option>
                  <option value="C">Section C</option>
                </select>
                {fieldErrors.section && (
                  <p className="mt-1 text-[11px] text-[#DC2626] dark:text-[#EF4444]">{fieldErrors.section}</p>
                )}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#162238] text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#1E2D4A] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#6366F1] text-white text-xs font-semibold hover:bg-[#5558E6] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  {mode === 'create' ? 'Registering...' : 'Updating...'}
                </>
              ) : mode === 'create' ? (
                'Register Student'
              ) : (
                'Save Changes'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
