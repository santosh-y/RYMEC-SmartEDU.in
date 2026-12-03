import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { StudentRecord } from '../types/academic';

interface StudentTableProps {
  title: string;
  subtitle: string;
  students: StudentRecord[];
  onSelectStudent: (student: StudentRecord) => void;
  pageSize?: number;
}

export function StudentTable({
  title,
  subtitle,
  students,
  onSelectStudent,
  pageSize = 10,
}: StudentTableProps) {
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(students.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const visibleRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return students.slice(start, start + pageSize);
  }, [students, safePage, pageSize]);

  return (
    <div className="bg-[#111B2E] border border-slate-800/80 rounded-2xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-semibold text-[#F8FAFC]">{title}</h3>
          <p className="text-xs text-[#94A3B8] mt-0.5">{subtitle}</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#64748B] font-mono">
          <span>{students.length} students</span>
          <span aria-hidden="true">·</span>
          <span>DEMO DATA</span>
        </div>
      </div>

      {students.length === 0 ? (
        <div className="p-10 text-center text-sm text-[#94A3B8]">
          No students match the selected filters or search query.
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0D1424] border-b border-slate-800 text-[#94A3B8]">
                  <th className="py-3 px-4 font-semibold whitespace-nowrap">USN</th>
                  <th className="py-3 px-4 font-semibold whitespace-nowrap">Student Name</th>
                  <th className="py-3 px-4 font-semibold whitespace-nowrap">Section</th>
                  <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">Sem</th>
                  <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">CGPA</th>
                  <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">Attendance</th>
                  <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">Backlogs</th>
                  <th className="py-3 px-4 font-semibold whitespace-nowrap">Risk Standing</th>
                  <th className="py-3 px-4 font-semibold whitespace-nowrap">Primary Indicator</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {visibleRows.map((student) => (
                  <tr
                    key={student.id}
                    onClick={() => onSelectStudent(student)}
                    className="hover:bg-[#162238]/80 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-[#818CF8] whitespace-nowrap">
                      {student.usn}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#F8FAFC] whitespace-nowrap">
                      {student.name}
                    </td>
                    <td className="py-3 px-4 text-[#94A3B8] whitespace-nowrap">
                      Section {student.section}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#94A3B8]">
                      {student.currentSemester}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#F8FAFC]">
                      {student.cgpa.toFixed(2)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums font-medium ${
                        student.attendance < 75 ? 'text-[#EF4444]' : 'text-[#94A3B8]'
                      }`}
                    >
                      {student.attendance}%
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums ${
                        student.backlogs > 0 ? 'font-semibold text-[#EF4444]' : 'text-[#64748B]'
                      }`}
                    >
                      {student.backlogs}
                    </td>
                    <td
                      className={`py-3 px-4 font-semibold whitespace-nowrap ${
                        student.riskLevel === 'High Risk'
                          ? 'text-[#EF4444]'
                          : student.riskLevel === 'Moderate Risk'
                          ? 'text-[#F59E0B]'
                          : 'text-[#22C55E]'
                      }`}
                    >
                      {student.riskLevel}
                    </td>
                    <td className="py-3 px-4 text-[#94A3B8] max-w-[240px] truncate">
                      {student.riskReason}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="px-5 py-3 border-t border-slate-800/80 bg-[#0D1424]/70 flex items-center justify-between text-xs text-[#94A3B8]">
              <span className="font-mono tabular-nums">
                Page {safePage} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-[#162238] text-[#F8FAFC] hover:bg-[#1E2D4A] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-[#162238] text-[#F8FAFC] hover:bg-[#1E2D4A] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
