import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Plus, Trash2, X } from 'lucide-react';
import { VTU_2022_CSE_SUBJECTS } from '../data/syntheticVtuData';
import type {
  SemesterDataSource,
  StudentSemesterRecord,
  StudentSubjectRecord,
} from '../types/academic';
import {
  calculateSemesterTotals,
  normalizeSubjectRecord,
} from '../utils/semesterPredictionEngine';

interface EditableSubjectRow {
  code: string;
  name: string;
  credits: number;
  internalMarks: number;
  externalMarks: number;
  attendance: number;
}

function defaultSubjectsForSemester(semester: number): EditableSubjectRow[] {
  const catalog = VTU_2022_CSE_SUBJECTS.filter((s) => s.semester === semester);
  if (catalog.length > 0) {
    return catalog.map((s) => ({
      code: s.code,
      name: s.name,
      credits: s.credits,
      internalMarks: 34,
      externalMarks: 32,
      attendance: 84,
    }));
  }
  return [
    {
      code: `BCS${semester}01`,
      name: `Core CSE Subject ${semester}`,
      credits: 4,
      internalMarks: 34,
      externalMarks: 32,
      attendance: 84,
    },
  ];
}

export function SemesterRecordModal({
  open,
  usn,
  initialSemester,
  existingSemesters,
  onClose,
  onSave,
}: {
  open: boolean;
  usn: string;
  initialSemester: number;
  existingSemesters: StudentSemesterRecord[];
  onClose: () => void;
  onSave: (payload: {
    semester: number;
    academicYear: string;
    overallAttendance: number;
    dataSource: SemesterDataSource;
    subjects: EditableSubjectRow[];
  }) => Promise<void>;
}) {
  const [semester, setSemester] = useState(initialSemester);
  const [academicYear, setAcademicYear] = useState('2025-26');
  const [dataSource, setDataSource] = useState<SemesterDataSource>('official');
  const [overallAttendance, setOverallAttendance] = useState(84);
  const [subjects, setSubjects] = useState<EditableSubjectRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setSemester(initialSemester);
    const existing = existingSemesters.find((s) => s.semester === initialSemester);
    if (existing) {
      setAcademicYear(existing.academicYear);
      setDataSource(existing.dataSource);
      setOverallAttendance(existing.attendance);
      setSubjects(
        existing.subjects.map((sub) => ({
          code: sub.code,
          name: sub.name,
          credits: sub.credits,
          internalMarks: sub.internalMarks,
          externalMarks: sub.externalMarks,
          attendance: sub.attendance,
        }))
      );
    } else {
      setAcademicYear('2025-26');
      setDataSource('official');
      setOverallAttendance(84);
      setSubjects(defaultSubjectsForSemester(initialSemester));
    }
    setError(null);
  }, [open, initialSemester, existingSemesters]);

  const handleSemesterSwitch = (nextSem: number) => {
    setSemester(nextSem);
    const existing = existingSemesters.find((s) => s.semester === nextSem);
    if (existing) {
      setAcademicYear(existing.academicYear);
      setDataSource(existing.dataSource);
      setOverallAttendance(existing.attendance);
      setSubjects(
        existing.subjects.map((sub) => ({
          code: sub.code,
          name: sub.name,
          credits: sub.credits,
          internalMarks: sub.internalMarks,
          externalMarks: sub.externalMarks,
          attendance: sub.attendance,
        }))
      );
    } else {
      setSubjects(defaultSubjectsForSemester(nextSem));
    }
  };

  const normalizedPreview: StudentSubjectRecord[] = useMemo(
    () => subjects.map(normalizeSubjectRecord),
    [subjects]
  );

  const previewTotals = useMemo(() => {
    const priors = existingSemesters.filter((s) => s.semester < semester);
    return calculateSemesterTotals(normalizedPreview, priors);
  }, [normalizedPreview, existingSemesters, semester]);

  if (!open) return null;

  const handleUpdateRow = (index: number, patch: Partial<EditableSubjectRow>) => {
    setSubjects((prev) => prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row)));
  };

  const handleAddRow = () => {
    if (subjects.length >= 12) return;
    setSubjects((prev) => [
      ...prev,
      {
        code: `BCS${semester}0${prev.length + 1}`,
        name: 'Elective Subject',
        credits: 3,
        internalMarks: 32,
        externalMarks: 30,
        attendance: 80,
      },
    ]);
  };

  const handleRemoveRow = (index: number) => {
    if (subjects.length <= 1) return;
    setSubjects((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    for (const s of subjects) {
      if (!s.code.trim() || !s.name.trim()) {
        setError('Every subject row must include a valid Subject Code and Subject Name.');
        return;
      }
    }
    setSaving(true);
    try {
      await onSave({
        semester,
        academicYear,
        overallAttendance,
        dataSource,
        subjects,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save semester record.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-[#040711]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sem-record-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-4xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
      >
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0D1424] flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-[#4F46E5] dark:text-[#818CF8]">{usn} · VTU 2022 CSE</p>
            <h2 id="sem-record-modal-title" className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Add / Update Semester Academic Record
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close semester editor"
            className="p-2 rounded-xl text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-slate-200/60 dark:hover:bg-[#162238] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Semester & Metadata Row */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">Semester (1–8)</label>
              <select
                value={semester}
                onChange={(e) => handleSemesterSwitch(Number(e.target.value))}
                className="w-full h-9 px-3 border border-slate-300 dark:border-slate-700 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC]"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>
                    Semester {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">Academic Year</label>
              <input
                type="text"
                required
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                placeholder="2025-26"
                className="w-full h-9 px-3 border border-slate-300 dark:border-slate-700 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">Overall Attendance %</label>
              <input
                type="number"
                min={0}
                max={100}
                step={0.5}
                required
                value={overallAttendance}
                onChange={(e) => setOverallAttendance(Number(e.target.value))}
                className="w-full h-9 px-3 border border-slate-300 dark:border-slate-700 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1424] font-mono text-[#0F172A] dark:text-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">Record Source</label>
              <select
                value={dataSource}
                onChange={(e) => setDataSource(e.target.value as SemesterDataSource)}
                className="w-full h-9 px-3 border border-slate-300 dark:border-slate-700 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC]"
              >
                <option value="official">Official Academic Record</option>
                <option value="demo-seeded">Demo Seeded Record</option>
              </select>
            </div>
          </div>

          {/* Live Computed Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#F8FAFC] dark:bg-[#162238] border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 text-xs">
            <div>
              <span className="text-[#475569] dark:text-[#94A3B8] block">Computed SGPA</span>
              <span className="font-mono font-bold text-base text-[#4F46E5] dark:text-[#818CF8] tabular-nums">
                {previewTotals.sgpa.toFixed(2)}
              </span>
            </div>
            <div>
              <span className="text-[#475569] dark:text-[#94A3B8] block">CGPA at Sem {semester}</span>
              <span className="font-mono font-bold text-base text-[#0891B2] dark:text-[#22D3EE] tabular-nums">
                {previewTotals.cgpaAtPoint.toFixed(2)}
              </span>
            </div>
            <div>
              <span className="text-[#475569] dark:text-[#94A3B8] block">Credits Earned</span>
              <span className="font-mono font-bold text-base text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                {previewTotals.creditsEarned}
              </span>
            </div>
            <div>
              <span className="text-[#475569] dark:text-[#94A3B8] block">Backlogs</span>
              <span
                className={`font-mono font-bold text-base tabular-nums ${
                  previewTotals.backlogs > 0 ? 'text-[#DC2626] dark:text-[#EF4444]' : 'text-[#15803D] dark:text-[#22C55E]'
                }`}
              >
                {previewTotals.backlogs}
              </span>
            </div>
          </div>

          {/* Subject Rows Table */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                Subject-Wise CIE (0–50), SEE (0–50) &amp; Attendance (%)
              </h3>
              <button
                type="button"
                onClick={handleAddRow}
                disabled={subjects.length >= 12}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#162238] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#1E2D4A] disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#0891B2] dark:text-[#22D3EE]" />
                Add Subject
              </button>
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] dark:bg-[#0D1424] border-b border-slate-200 dark:border-slate-800 text-[#475569] dark:text-[#94A3B8]">
                    <th className="py-2.5 px-3 font-semibold">Code</th>
                    <th className="py-2.5 px-3 font-semibold">Subject Name</th>
                    <th className="py-2.5 px-2 font-semibold text-right">Credits</th>
                    <th className="py-2.5 px-2 font-semibold text-right">CIE /50</th>
                    <th className="py-2.5 px-2 font-semibold text-right">SEE /50</th>
                    <th className="py-2.5 px-2 font-semibold text-right">Att %</th>
                    <th className="py-2.5 px-2 font-semibold text-right">Total</th>
                    <th className="py-2.5 px-2 font-semibold">Result</th>
                    <th className="py-2.5 px-2"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
                  {subjects.map((row, idx) => {
                    const norm = normalizedPreview[idx];
                    return (
                      <tr key={idx}>
                        <td className="p-2">
                          <input
                            type="text"
                            required
                            value={row.code}
                            onChange={(e) => handleUpdateRow(idx, { code: e.target.value.toUpperCase() })}
                            className="w-24 h-8 px-2 font-mono border border-slate-300 dark:border-slate-700 rounded-lg bg-[#F8FAFC] dark:bg-[#0D1424] text-[#4F46E5] dark:text-[#818CF8]"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            required
                            value={row.name}
                            onChange={(e) => handleUpdateRow(idx, { name: e.target.value })}
                            className="w-48 h-8 px-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-[#F8FAFC] dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC]"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            min={1}
                            max={10}
                            value={row.credits}
                            onChange={(e) => handleUpdateRow(idx, { credits: Number(e.target.value) })}
                            className="w-14 h-8 px-2 text-right font-mono border border-slate-300 dark:border-slate-700 rounded-lg bg-[#F8FAFC] dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC]"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            min={0}
                            max={50}
                            value={row.internalMarks}
                            onChange={(e) =>
                              handleUpdateRow(idx, { internalMarks: Number(e.target.value) })
                            }
                            className="w-16 h-8 px-2 text-right font-mono border border-slate-300 dark:border-slate-700 rounded-lg bg-[#F8FAFC] dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC]"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            min={0}
                            max={50}
                            value={row.externalMarks}
                            onChange={(e) =>
                              handleUpdateRow(idx, { externalMarks: Number(e.target.value) })
                            }
                            className="w-16 h-8 px-2 text-right font-mono border border-slate-300 dark:border-slate-700 rounded-lg bg-[#F8FAFC] dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC]"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={row.attendance}
                            onChange={(e) =>
                              handleUpdateRow(idx, { attendance: Number(e.target.value) })
                            }
                            className="w-16 h-8 px-2 text-right font-mono border border-slate-300 dark:border-slate-700 rounded-lg bg-[#F8FAFC] dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC]"
                          />
                        </td>
                        <td className="p-2 text-right font-mono font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                          {norm.totalMarks}
                        </td>
                        <td
                          className={`p-2 font-mono font-semibold ${
                            norm.result === 'Fail' ? 'text-[#DC2626] dark:text-[#EF4444]' : 'text-[#15803D] dark:text-[#22C55E]'
                          }`}
                        >
                          {norm.result}
                        </td>
                        <td className="p-2 text-right">
                          <button
                            type="button"
                            disabled={subjects.length <= 1}
                            onClick={() => handleRemoveRow(idx)}
                            aria-label="Remove subject"
                            className="p-1 rounded text-[#64748B] hover:text-[#DC2626] dark:hover:text-[#EF4444] disabled:opacity-30 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 px-3 py-2 text-xs text-red-700 dark:text-red-200">
              {error}
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0D1424] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#162238] text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#1E2D4A] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6366F1] text-white text-xs font-semibold hover:bg-[#5558E6] disabled:opacity-60 cursor-pointer"
          >
            {saving ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Saving to Firestore...
              </>
            ) : (
              `Save Semester ${semester}`
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
