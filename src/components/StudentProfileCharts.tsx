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
import type { SemesterRiskPrediction, StudentSemesterRecord } from '../types/academic';

const TOOLTIP_STYLE = {
  backgroundColor: '#162238',
  border: '1px solid #334155',
  borderRadius: '10px',
  color: '#F8FAFC',
  fontSize: '12px',
  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)',
};

function EmptyChartState({ message }: { message: string }) {
  return (
    <div className="h-60 flex items-center justify-center border border-dashed border-slate-800 rounded-xl bg-[#0D1424]/60 px-4 text-center">
      <p className="text-xs text-[#94A3B8]">{message}</p>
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
      <div className="bg-[#111B2E] border border-slate-800/80 rounded-2xl p-5">
        <div className="mb-4">
          <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
            1. Semester-Wise SGPA Progression (Sem 1–8)
          </h3>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            SGPA trajectory across completed semesters; unrecorded semesters remain blank.
          </p>
        </div>
        {!hasAnySemester ? (
          <EmptyChartState message="Academic Data Not Available — record at least one semester to view SGPA progression." />
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timelineData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={{ stroke: '#1E293B' }} tickLine={false} />
                <YAxis domain={[0, 10]} tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  itemStyle={{ color: '#F8FAFC' }}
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
                  dot={{ r: 4, fill: '#6366F1', stroke: '#080D1A', strokeWidth: 1.5 }}
                  activeDot={{ r: 6, fill: '#22D3EE' }}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 2. CGPA Progression (Sem 1–8) */}
      <div className="bg-[#111B2E] border border-slate-800/80 rounded-2xl p-5">
        <div className="mb-4">
          <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
            2. Cumulative CGPA Progression (Sem 1–8)
          </h3>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Running CGPA calculated strictly at each recorded semester milestone.
          </p>
        </div>
        {!hasAnySemester ? (
          <EmptyChartState message="Academic Data Not Available — record at least one semester to view CGPA progression." />
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timelineData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={{ stroke: '#1E293B' }} tickLine={false} />
                <YAxis domain={[0, 10]} tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  itemStyle={{ color: '#F8FAFC' }}
                  formatter={(value: unknown) =>
                    value === null || value === undefined ? 'Not Available' : `${Number(value).toFixed(2)}`
                  }
                />
                <Line
                  type="monotone"
                  dataKey="cgpa"
                  name="CGPA"
                  stroke="#22D3EE"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#22D3EE', stroke: '#080D1A', strokeWidth: 1.5 }}
                  activeDot={{ r: 6, fill: '#6366F1' }}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 3. Semester-Wise AI Risk Analysis */}
      <div className="bg-[#111B2E] border border-slate-800/80 rounded-2xl p-5">
        <div className="mb-4 flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
              3. Semester-Wise AI Risk Analysis (0–100)
            </h3>
            <p className="text-xs text-[#94A3B8] mt-0.5">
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
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={{ stroke: '#1E293B' }} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }}
                  contentStyle={TOOLTIP_STYLE}
                  itemStyle={{ color: '#F8FAFC' }}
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
                        : '#334155';
                    return <Cell key={entry.label} fill={fill} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 4. Subject-Wise Marks Analysis (Selected Semester) */}
      <div className="bg-[#111B2E] border border-slate-800/80 rounded-2xl p-5">
        <div className="mb-4">
          <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
            4. Subject-Wise Marks Analysis — Semester {selectedSemester}
          </h3>
          <p className="text-xs text-[#94A3B8] mt-0.5">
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
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="code" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={{ stroke: '#1E293B' }} tickLine={false} />
                <YAxis domain={[0, 50]} tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }}
                  contentStyle={TOOLTIP_STYLE}
                  itemStyle={{ color: '#F8FAFC' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#94A3B8' }} />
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
      <div className="bg-[#111B2E] border border-slate-800/80 rounded-2xl p-5">
        <div className="mb-4">
          <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
            5. Semester-Wise Attendance (%)
          </h3>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Attendance percentage per semester against the 75% VTU exam eligibility threshold.
          </p>
        </div>
        {!hasAnySemester ? (
          <EmptyChartState message="Academic Data Not Available — attendance records are not yet populated." />
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timelineData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={{ stroke: '#1E293B' }} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(34, 211, 238, 0.08)' }}
                  contentStyle={TOOLTIP_STYLE}
                  itemStyle={{ color: '#F8FAFC' }}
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
                          ? '#334155'
                          : entry.attendance < 75
                          ? '#EF4444'
                          : '#22D3EE'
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
      <div className="bg-[#111B2E] border border-slate-800/80 rounded-2xl p-5">
        <div className="mb-4">
          <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
            6. Backlog Progression Across Semesters
          </h3>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Count of failed/backlog subjects recorded in each semester (Sem 1–8).
          </p>
        </div>
        {!hasAnySemester ? (
          <EmptyChartState message="Academic Data Not Available — no semester backlog data recorded." />
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timelineData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={{ stroke: '#1E293B' }} tickLine={false} />
                <YAxis allowDecimals={false} domain={[0, 'dataMax + 1']} tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }}
                  contentStyle={TOOLTIP_STYLE}
                  itemStyle={{ color: '#F8FAFC' }}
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
                          ? '#334155'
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
