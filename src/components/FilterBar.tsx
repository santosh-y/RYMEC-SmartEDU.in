import React from 'react';
import { RotateCcw } from 'lucide-react';
import { ACADEMIC_YEARS } from '../data/syntheticVtuData';
import type { DashboardFilters, SectionCode } from '../types/academic';

interface FilterBarProps {
  filters: DashboardFilters;
  onChange: (next: DashboardFilters) => void;
  availableSections?: SectionCode[];
}

export function FilterBar({
  filters,
  onChange,
  availableSections = ['A', 'B', 'C'],
}: FilterBarProps) {
  const hasActiveFilter =
    filters.semester !== 'all' ||
    filters.section !== 'all' ||
    filters.academicYear !== 'all';

  return (
    <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-4 flex flex-wrap items-end gap-3.5 transition-colors">
      <div className="min-w-[110px]">
        <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">
          Branch
        </label>
        <select
          value={filters.branch}
          disabled
          aria-label="Branch"
          className="w-full h-9 px-3 text-xs font-medium text-[#475569] dark:text-[#94A3B8] bg-[#F1F5F9] dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl cursor-not-allowed"
        >
          <option value="CSE">CSE</option>
        </select>
      </div>

      <div className="min-w-[125px]">
        <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">
          Scheme
        </label>
        <select
          value={filters.scheme}
          disabled
          aria-label="Scheme"
          className="w-full h-9 px-3 text-xs font-medium text-[#475569] dark:text-[#94A3B8] bg-[#F1F5F9] dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl cursor-not-allowed"
        >
          <option value="VTU 2022">VTU 2022</option>
        </select>
      </div>

      <div className="min-w-[140px] flex-1 sm:flex-none">
        <label
          htmlFor="filter-semester"
          className="block text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1.5"
        >
          Semester
        </label>
        <select
          id="filter-semester"
          value={filters.semester === 'all' ? 'all' : String(filters.semester)}
          onChange={(e) => {
            const val = e.target.value;
            onChange({
              ...filters,
              semester: val === 'all' ? 'all' : Number(val),
            });
          }}
          className="w-full h-9 px-3 text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] bg-[#F8FAFC] dark:bg-[#0D1424] border border-slate-300 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6366F1]/40 focus:border-[#6366F1]"
        >
          <option value="all">All Semesters (1–8)</option>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
            <option key={sem} value={sem}>
              Semester {sem}
            </option>
          ))}
        </select>
      </div>

      <div className="min-w-[130px] flex-1 sm:flex-none">
        <label
          htmlFor="filter-section"
          className="block text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1.5"
        >
          Section
        </label>
        <select
          id="filter-section"
          value={filters.section}
          onChange={(e) =>
            onChange({
              ...filters,
              section: e.target.value as SectionCode | 'all',
            })
          }
          className="w-full h-9 px-3 text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] bg-[#F8FAFC] dark:bg-[#0D1424] border border-slate-300 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6366F1]/40 focus:border-[#6366F1]"
        >
          <option value="all">
            {availableSections.length === 3
              ? 'All Sections (A, B, C)'
              : `Assigned (${availableSections.join(', ')})`}
          </option>
          {availableSections.map((sec) => (
            <option key={sec} value={sec}>
              Section {sec}
            </option>
          ))}
        </select>
      </div>

      <div className="min-w-[145px] flex-1 sm:flex-none">
        <label
          htmlFor="filter-year"
          className="block text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1.5"
        >
          Academic Year
        </label>
        <select
          id="filter-year"
          value={filters.academicYear}
          onChange={(e) =>
            onChange({
              ...filters,
              academicYear: e.target.value,
            })
          }
          className="w-full h-9 px-3 text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] bg-[#F8FAFC] dark:bg-[#0D1424] border border-slate-300 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6366F1]/40 focus:border-[#6366F1]"
        >
          <option value="all">All Academic Years</option>
          {ACADEMIC_YEARS.map((yr) => (
            <option key={yr} value={yr}>
              AY {yr}
            </option>
          ))}
        </select>
      </div>

      {hasActiveFilter && (
        <button
          type="button"
          onClick={() =>
            onChange({
              branch: 'CSE',
              scheme: 'VTU 2022',
              semester: 'all',
              section: 'all',
              academicYear: 'all',
            })
          }
          className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] bg-[#F1F5F9] dark:bg-[#162238] border border-slate-300 dark:border-slate-700 hover:bg-[#E2E8F0] dark:hover:bg-[#1E2D4A] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#0891B2] dark:text-[#22D3EE]" />
          Reset
        </button>
      )}
    </div>
  );
}
