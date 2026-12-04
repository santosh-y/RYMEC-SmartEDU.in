import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../context/ThemeContext';
import type { SemesterRiskPrediction, StudentSemesterRecord } from '../types/academic';

function EmptyChartState({ message }: { message: string }) {
  return (
    <div className="h-60 flex items-center justify-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1424]/60 px-4 text-center">
      <p className="text-xs text-[#475569] dark:text-[#94A3B8]">{message}</p>
    </div>
  );
}

export function StudentProfileCharts({
  semesters,
  predictions,
  selectedSemester,
}: {
  semesters: StudentSemesterRecord[];
  predictions: SemesterRiskPrediction[];
  selectedSemester: number;
}) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const grid = isDark ? '#1E293B' : '#E2E8F0';
  const tick = isDark ? '#94A3B8' : '#475569';
  const tickMuted = '#64748B';
  const cyan = isDark ? '#22D3EE' : '#0891B2';
  const emptyFill = isDark ? '#334155' : '#CBD5E1';
  const dotStroke = isDark ? '#080D1A' : '#FFFFFF';
  const tooltipStyle = {
    backgroundColor: isDark ? '#162238' : '#FFFFFF',
    border: isDark ? '1px solid #334155' : '1px solid #CBD5E1',
    borderRadius: '10px',
    color: isDark ? '#F8FAFC' : '#0F172A',
    fontSize: '12px',
    boxShadow: isDark
      ? '0 10px 25px -5px rgba(0, 0, 0, 0.5)'
      : '0 10px 25px -5px rgba(15, 23, 42, 0.12)',
  };
  const itemStyle = { color: isDark ? '#F8FAFC' : '#0F172A' };

  const semesterMap = useMemo(() => {
    const map = new Map<number, StudentSemesterRecord>();
    for (const s of semesters) {
      map.set(s.semester, s);
    }
    return map;
  }, [semesters]);

  const timelineData = useMemo(() => {
    return [1, 2, 3, 4, 5, 6, 7, 8].map((sem) => {
      const rec = semesterMap.get(sem);
      const pred = predictions.find((p) => p.semester === sem);
      return {
        label: `Sem ${sem}`,
        semester: sem,
        sgpa: rec ? rec.sgpa : null,
        cgpa: rec ? rec.cgpaAtPoint : null,
        attendance: rec ? rec.attendance : null,
        backlogs: rec ? rec.backlogs : null,
        riskScore: pred?.available ? pred.riskScore : null,
        riskLevel: pred?.riskLevel ?? 'Unavailable',
      };
    });
  }, [semesterMap, predictions]);

  const selectedRecord = semesterMap.get(selectedSemester) || null;
  const subjectMarksData = useMemo(() => {
    if (!selectedRecord) return [];
    return selectedRecord.subjects.map((sub) => ({
      code: sub.code,
      name: sub.name,
      internal: sub.internalMarks,
      external: sub.externalMarks,
      total: sub.totalMarks,
      result: sub.result,
    }));
  }, [selectedRecord]);

  const hasAnySemester = semesters.length > 0;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
      {/* 1. Semester-wise SGPA Progression (Sem 1–8) */}
      <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5">
        <div className="mb-4">
          <h3 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            1. Semester-Wise SGPA Progression (Sem 1–8)
          </h3>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
            SGPA trajectory across completed semesters; unrecorded semesters remain blank.
          </p>
        </div>
        {!hasAnySemester ? (
          <EmptyChartState message="Academic Data Not Available — record at least one semester to view SGPA progression." />
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timelineData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={grid} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: tick, fontSize: 11 }} axisLine={{ stroke: grid }} tickLine={false} />
                <YAxis domain={[0, 10]} tick={{ fill: tickMuted, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  itemStyle={itemStyle}
                  formatter={(value: unknown) =>
                    value === null || value === undefined ? 'Not Available' : `${Number(value).toFixed(2)}`
                  }
                />
                <Line
                  type="monotone"
                  dataKey="sgpa"
                  name="SGPA"
                  stroke="#6366F1"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#6366F1', stroke: dotStroke, strokeWidth: 1.5 }}
                  activeDot={{ r: 6, fill: cyan }}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 2. CGPA Progression (Sem 1–8) */}
      <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5">
        <div className="mb-4">
          <h3 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            2. Cumulative CGPA Progression (Sem 1–8)
          </h3>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
            Running CGPA calculated strictly at each recorded semester milestone.
          </p>
        </div>
        {!hasAnySemester ? (
          <EmptyChartState message="Academic Data Not Available — record at least one semester to view CGPA progression." />
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timelineData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={grid} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: tick, fontSize: 11 }} axisLine={{ stroke: grid }} tickLine={false} />
                <YAxis domain={[0, 10]} tick={{ fill: tickMuted, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  itemStyle={itemStyle}
                  formatter={(value: unknown) =>
                    value === null || value === undefined ? 'Not Available' : `${Number(value).toFixed(2)}`
                  }
                />
                <Line
                  type="monotone"
                  dataKey="cgpa"
                  name="CGPA"
                  stroke={cyan}
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: cyan, stroke: dotStroke, strokeWidth: 1.5 }}
                  activeDot={{ r: 6, fill: '#6366F1' }}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 3. Semester-Wise AI Risk Analysis */}
      <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5">
        <div className="mb-4 flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              3. Semester-Wise AI Risk Analysis (0–100)
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
              Point-in-time risk score per semester (Green &lt;32 Low · Amber 32–59 Medium · Red 60+ High).
            </p>
          </div>
        </div>
        {!hasAnySemester ? (
          <EmptyChartState message="Academic Data Not Available — risk analysis requires semester performance records." />
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timelineData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={grid} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: tick, fontSize: 11 }} axisLine={{ stroke: grid }} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: tickMuted, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }}
                  contentStyle={tooltipStyle}
                  itemStyle={itemStyle}
                  formatter={(value: unknown, _name, item) => {
                    if (value === null || value === undefined) return ['Unavailable', 'Risk Score'];
                    const lvl = (item?.payload as { riskLevel?: string })?.riskLevel || '';
                    return [`${value}/100 (${lvl})`, 'Risk Score'];
                  }}
                />
                <ReferenceLine y={60} stroke="#EF4444" strokeDasharray="3 3" />
                <ReferenceLine y={32} stroke="#F59E0B" strokeDasharray="3 3" />
                <Bar dataKey="riskScore" name="Risk Score" radius={[5, 5, 0, 0]} maxBarSize={36}>
                  {timelineData.map((entry) => {
                    const fill =
                      entry.riskLevel === 'High Risk'
                        ? '#EF4444'
                        : entry.riskLevel === 'Medium Risk'
                        ? '#F59E0B'
                        : entry.riskLevel === 'Low Risk'
                        ? '#22C55E'
                        : emptyFill;
                    return <Cell key={entry.label} fill={fill} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 4. Subject-Wise Marks Analysis (Selected Semester) */}
      <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5">
        <div className="mb-4">
          <h3 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            4. Subject-Wise Marks Analysis — Semester {selectedSemester}
          </h3>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
            Internal Assessment (CIE / 50) vs External Examination (SEE / 50) for selected semester.
          </p>
        </div>
        {!selectedRecord ? (
          <EmptyChartState
            message={`Academic Data Not Available for Semester ${selectedSemester}. Select a recorded semester or add Semester ${selectedSemester} marks.`}
          />
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectMarksData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={grid} vertical={false} />
                <XAxis dataKey="code" tick={{ fill: tick, fontSize: 11 }} axisLine={{ stroke: grid }} tickLine={false} />
                <YAxis domain={[0, 50]} tick={{ fill: tickMuted, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }}
                  contentStyle={tooltipStyle}
                  itemStyle={itemStyle}
                />
                <Legend wrapperStyle={{ fontSize: '11px', color: tick }} />
                <Bar
                  dataKey="internal"
                  name="Internal (CIE / 50)"
                  fill="#3B82F6"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={28}
                />
                <Bar
                  dataKey="external"
                  name="External (SEE / 50)"
                  fill="#6366F1"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 5. Semester-Wise Attendance (%) */}
      <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5">
        <div className="mb-4">
          <h3 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            5. Semester-Wise Attendance (%)
          </h3>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
            Attendance percentage per semester against the 75% VTU exam eligibility threshold.
          </p>
        </div>
        {!hasAnySemester ? (
          <EmptyChartState message="Academic Data Not Available — attendance records are not yet populated." />
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timelineData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={grid} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: tick, fontSize: 11 }} axisLine={{ stroke: grid }} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: tickMuted, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(34, 211, 238, 0.08)' }}
                  contentStyle={tooltipStyle}
                  itemStyle={itemStyle}
                  formatter={(value: unknown) =>
                    value === null || value === undefined ? 'Not Available' : `${value}%`
                  }
                />
                <ReferenceLine y={75} stroke="#EF4444" strokeDasharray="4 4" />
                <Bar dataKey="attendance" name="Attendance %" radius={[5, 5, 0, 0]} maxBarSize={36}>
                  {timelineData.map((entry) => (
                    <Cell
                      key={entry.label}
                      fill={
                        entry.attendance === null
                          ? emptyFill
                          : entry.attendance < 75
                          ? '#EF4444'
                          : cyan
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 6. Backlog Progression Across Semesters */}
      <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5">
        <div className="mb-4">
          <h3 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            6. Backlog Progression Across Semesters
          </h3>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
            Count of failed/backlog subjects recorded in each semester (Sem 1–8).
          </p>
        </div>
        {!hasAnySemester ? (
          <EmptyChartState message="Academic Data Not Available — no semester backlog data recorded." />
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timelineData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={grid} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: tick, fontSize: 11 }} axisLine={{ stroke: grid }} tickLine={false} />
                <YAxis allowDecimals={false} domain={[0, 'dataMax + 1']} tick={{ fill: tickMuted, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }}
                  contentStyle={tooltipStyle}
                  itemStyle={itemStyle}
                  formatter={(value: unknown) =>
                    value === null || value === undefined ? 'Not Available' : `${value} backlog(s)`
                  }
                />
                <Bar dataKey="backlogs" name="Backlogs" radius={[5, 5, 0, 0]} maxBarSize={36}>
                  {timelineData.map((entry) => (
                    <Cell
                      key={entry.label}
                      fill={
                        entry.backlogs === null
                          ? emptyFill
                          : entry.backlogs > 0
                          ? '#EF4444'
                          : '#22C55E'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
