import React from 'react';
import { GraduationCap, X } from 'lucide-react';
import type { StudentRecord } from '../types/academic';

export function StudentDetailModal({
  student,
  onClose,
  onOpenFullProfile,
}: {
  student: StudentRecord | null;
  onClose: () => void;
  onOpenFullProfile?: (student: StudentRecord) => void;
}) {
  if (!student) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/50 dark:bg-[#040711]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-drawer-title"
    >
      <div className="w-full max-w-xl h-full bg-white dark:bg-[#111B2E] border-l border-slate-200 dark:border-slate-800 flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4 bg-[#F8FAFC] dark:bg-[#0D1424]">
          <div>
            <p className="text-xs font-mono text-[#64748B]">
              {student.usn} · {student.branch} · Section {student.section} · DEMO DATA
            </p>
            <h2
              id="student-drawer-title"
              className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-1"
            >
              {student.name}
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1">
              Semester {student.currentSemester} · {student.scheme} · Mentor: {student.mentorName}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onOpenFullProfile && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFullProfile(student);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#6366F1] text-xs font-semibold text-white hover:bg-[#5558E6] transition-colors cursor-pointer"
              >
                <GraduationCap className="w-3.5 h-3.5" />
                Full Profile
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close student academic profile"
              className="p-2 rounded-xl text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-slate-200/60 dark:hover:bg-[#162238] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Key Academic Snapshot */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-[#F8FAFC] dark:bg-[#162238] border border-slate-200 dark:border-slate-800 rounded-xl p-3">
              <span className="text-[11px] text-[#475569] dark:text-[#94A3B8] block">CGPA</span>
              <span className="text-lg font-bold font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                {student.cgpa.toFixed(2)}
              </span>
            </div>
            <div className="bg-[#F8FAFC] dark:bg-[#162238] border border-slate-200 dark:border-slate-800 rounded-xl p-3">
              <span className="text-[11px] text-[#475569] dark:text-[#94A3B8] block">Current SGPA</span>
              <span className="text-lg font-bold font-mono tabular-nums text-[#0891B2] dark:text-[#22D3EE]">
                {student.currentSgpa.toFixed(2)}
              </span>
            </div>
            <div className="bg-[#F8FAFC] dark:bg-[#162238] border border-slate-200 dark:border-slate-800 rounded-xl p-3">
              <span className="text-[11px] text-[#475569] dark:text-[#94A3B8] block">Attendance</span>
              <span
                className={`text-lg font-bold font-mono tabular-nums ${
                  student.attendance < 75 ? 'text-[#DC2626] dark:text-[#EF4444]' : 'text-[#15803D] dark:text-[#22C55E]'
                }`}
              >
                {student.attendance}%
              </span>
            </div>
            <div className="bg-[#F8FAFC] dark:bg-[#162238] border border-slate-200 dark:border-slate-800 rounded-xl p-3">
              <span className="text-[11px] text-[#475569] dark:text-[#94A3B8] block">Backlogs</span>
              <span
                className={`text-lg font-bold font-mono tabular-nums ${
                  student.backlogs > 0 ? 'text-[#DC2626] dark:text-[#EF4444]' : 'text-[#0F172A] dark:text-[#F8FAFC]'
                }`}
              >
                {student.backlogs}
              </span>
            </div>
          </div>

          {/* Risk Classification Summary */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-[#F8FAFC] dark:bg-[#162238]/70">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                Academic Standing
              </span>
              <span
                className={`text-xs font-semibold ${
                  student.riskLevel === 'High Risk'
                    ? 'text-[#DC2626] dark:text-[#EF4444]'
                    : student.riskLevel === 'Moderate Risk'
                    ? 'text-[#B45309] dark:text-[#F59E0B]'
                    : 'text-[#15803D] dark:text-[#22C55E]'
                }`}
              >
                {student.riskLevel}
              </span>
            </div>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1.5">{student.riskReason}</p>
          </div>

          {/* Current Semester Subject Breakdown */}
          <div>
            <h3 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] mb-3">
              Semester {student.currentSemester} Subject Breakdown
            </h3>
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] dark:bg-[#0D1424] border-b border-slate-200 dark:border-slate-800 text-[#475569] dark:text-[#94A3B8]">
                    <th className="py-2.5 px-3 font-semibold">Code</th>
                    <th className="py-2.5 px-3 font-semibold">Subject</th>
                    <th className="py-2.5 px-3 font-semibold text-right">CIE</th>
                    <th className="py-2.5 px-3 font-semibold text-right">SEE</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Total</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
                  {student.subjects.map((sub) => (
                    <tr key={sub.code} className="hover:bg-slate-50 dark:hover:bg-[#162238]/70">
                      <td className="py-2.5 px-3 font-mono text-[#4F46E5] dark:text-[#818CF8] whitespace-nowrap">
                        {sub.code}
                      </td>
                      <td className="py-2.5 px-3 text-[#0F172A] dark:text-[#F8FAFC]">{sub.name}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#475569] dark:text-[#94A3B8]">
                        {sub.internalMarks}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#475569] dark:text-[#94A3B8]">
                        {sub.externalMarks}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {sub.totalMarks}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-semibold ${
                          sub.passed ? 'text-[#15803D] dark:text-[#22C55E]' : 'text-[#DC2626] dark:text-[#EF4444]'
                        }`}
                      >
                        {sub.passed ? 'Pass' : 'Fail'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Semester History */}
          <div>
            <h3 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] mb-3">
              Semester-by-Semester History
            </h3>
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] dark:bg-[#0D1424] border-b border-slate-200 dark:border-slate-800 text-[#475569] dark:text-[#94A3B8]">
                    <th className="py-2.5 px-3 font-semibold">Semester</th>
                    <th className="py-2.5 px-3 font-semibold">Academic Year</th>
                    <th className="py-2.5 px-3 font-semibold text-right">SGPA</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Attendance</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Backlogs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
                  {student.semesterHistory.map((sem) => (
                    <tr key={sem.semester} className="hover:bg-slate-50 dark:hover:bg-[#162238]/70">
                      <td className="py-2.5 px-3 font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                        Semester {sem.semester}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[#475569] dark:text-[#94A3B8]">
                        {sem.academicYear}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-[#0891B2] dark:text-[#22D3EE]">
                        {sem.sgpa.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#475569] dark:text-[#94A3B8]">
                        {sem.attendance}%
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#475569] dark:text-[#94A3B8]">
                        {sem.backlogs}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
