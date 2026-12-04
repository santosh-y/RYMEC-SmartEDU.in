import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { useTheme } from '../context/ThemeContext';
import type {
  AttendancePerformancePoint,
  RiskDistributionPoint,
  SectionComparisonPoint,
  SemesterTrendPoint,
  SubjectPassRatePoint,
} from '../utils/analyticsEngine';

function useChartColors() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  return {
    isDark,
    grid: isDark ? '#1E293B' : '#E2E8F0',
    tick: isDark ? '#94A3B8' : '#475569',
    tickMuted: '#64748B',
    cyan: isDark ? '#22D3EE' : '#0891B2',
    surfaceStroke: isDark ? '#111B2E' : '#FFFFFF',
    dotStroke: isDark ? '#080D1A' : '#FFFFFF',
    activeDotStroke: isDark ? '#F8FAFC' : '#0F172A',
    tooltipStyle: {
      backgroundColor: isDark ? '#162238' : '#FFFFFF',
      border: isDark ? '1px solid #334155' : '1px solid #CBD5E1',
      borderRadius: '10px',
      color: isDark ? '#F8FAFC' : '#0F172A',
      fontSize: '12px',
      boxShadow: isDark
        ? '0 10px 25px -5px rgba(0, 0, 0, 0.5)'
        : '0 10px 25px -5px rgba(15, 23, 42, 0.12)',
    },
    tooltipItemStyle: { color: isDark ? '#F8FAFC' : '#0F172A' },
    legendStyle: { fontSize: '12px', paddingTop: '8px', color: isDark ? '#94A3B8' : '#475569' },
  };
}

function ChartCard({
  title,
  subtitle,
  children,
  empty = false,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  empty?: boolean;
}) {
  return (
    <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5 flex flex-col transition-colors">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h3 className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            {title}
          </h3>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">{subtitle}</p>
        </div>
        <span className="text-[11px] font-mono text-[#64748B] whitespace-nowrap shrink-0">
          DEMO DATA
        </span>
      </div>
      {empty ? (
        <div className="h-64 flex items-center justify-center text-xs text-[#64748B] border border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1424]/50">
          No records match the active filter combination.
        </div>
      ) : (
        <div className="h-64 w-full">{children}</div>
      )}
    </div>
  );
}

export function SectionComparisonChart({
  data,
  title = 'Section A vs B vs C Performance',
}: {
  data: SectionComparisonPoint[];
  title?: string;
}) {
  const hasData = data.some((d) => d.studentCount > 0);
  const c = useChartColors();

  return (
    <ChartCard
      title={title}
      subtitle="Mean SGPA and CGPA across CSE cohorts (0–10 scale)"
      empty={!hasData}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
          <XAxis
            dataKey="section"
            tick={{ fontSize: 12, fill: c.tick }}
            axisLine={{ stroke: c.grid }}
            tickLine={false}
          />
          <YAxis
            domain={[0, 10]}
            tick={{ fontSize: 11, fill: c.tickMuted }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }}
            contentStyle={c.tooltipStyle}
            itemStyle={c.tooltipItemStyle}
          />
          <Legend wrapperStyle={c.legendStyle} />
          <Bar dataKey="avgSgpa" name="Avg SGPA" fill="#3B82F6" radius={[5, 5, 0, 0]} maxBarSize={36} />
          <Bar dataKey="avgCgpa" name="Avg CGPA" fill="#6366F1" radius={[5, 5, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function SemesterSgpaChart({
  data,
  title = 'Semester-Wise Average SGPA',
}: {
  data: SemesterTrendPoint[];
  title?: string;
}) {
  const c = useChartColors();

  return (
    <ChartCard
      title={title}
      subtitle="Progression across VTU 2022 Semesters 1–8"
      empty={data.length === 0}
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="sgpaAreaGradTheme" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={c.cyan} stopOpacity={0.28} />
              <stop offset="95%" stopColor={c.cyan} stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
          <XAxis
            dataKey="semester"
            tick={{ fontSize: 12, fill: c.tick }}
            axisLine={{ stroke: c.grid }}
            tickLine={false}
          />
          <YAxis
            domain={[5, 10]}
            tick={{ fontSize: 11, fill: c.tickMuted }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip contentStyle={c.tooltipStyle} itemStyle={c.tooltipItemStyle} />
          <Area
            type="monotone"
            dataKey="avgSgpa"
            name="Average SGPA"
            stroke={c.cyan}
            strokeWidth={2.5}
            fill="url(#sgpaAreaGradTheme)"
            activeDot={{ r: 5, fill: c.cyan, stroke: c.dotStroke, strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function RiskDistributionChart({
  data,
}: {
  data: RiskDistributionPoint[];
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const c = useChartColors();

  return (
    <ChartCard
      title="Academic Risk Distribution"
      subtitle="Cohort split by attendance, CGPA, and active backlogs"
      empty={total === 0}
    >
      <div className="h-full flex flex-col sm:flex-row items-center gap-4">
        <div className="w-full sm:w-1/2 h-48 sm:h-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                innerRadius={52}
                outerRadius={78}
                paddingAngle={3}
                stroke={c.surfaceStroke}
                strokeWidth={2}
              >
                {data.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={c.tooltipStyle} itemStyle={c.tooltipItemStyle} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="w-full sm:w-1/2 space-y-3">
          {data.map((item) => (
            <div
              key={item.name}
              className="flex items-center justify-between text-xs border-b border-slate-200 dark:border-slate-800/80 pb-2.5 last:border-b-0"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="font-medium text-[#475569] dark:text-[#94A3B8]">{item.name}</span>
              </div>
              <div className="font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                <span className="font-semibold">{item.value}</span>
                <span className="text-[#64748B] ml-1.5">({item.percentage}%)</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </ChartCard>
  );
}

interface AttendanceBandPoint {
  band: string;
  thresholdZone: string;
  lowRisk: number;
  moderateRisk: number;
  highRisk: number;
  studentCount: number;
  avgSgpa: number | null;
}

export function AttendanceVsPerformanceChart({
  data,
}: {
  data: AttendancePerformancePoint[];
}) {
  const [viewMode, setViewMode] = useState<'bands' | 'scatter'>('bands');
  const c = useChartColors();

  const lowRisk = data.filter((d) => d.riskLevel === 'Low Risk');
  const modRisk = data.filter((d) => d.riskLevel === 'Moderate Risk');
  const highRisk = data.filter((d) => d.riskLevel === 'High Risk');

  const bandData: AttendanceBandPoint[] = useMemo(() => {
    const definitions = [
      { band: '<65%', thresholdZone: 'Below 75% VTU Min', min: 0, max: 64.99 },
      { band: '65–74%', thresholdZone: 'Below 75% VTU Min', min: 65, max: 74.99 },
      { band: '75–84%', thresholdZone: 'VTU Compliant', min: 75, max: 84.99 },
      { band: '85–100%', thresholdZone: 'High Attendance', min: 85, max: 100 },
    ];

    return definitions.map((def) => {
      const group = data.filter((d) => d.attendance >= def.min && d.attendance <= def.max);
      const count = group.length;
      const avgSgpa =
        count > 0
          ? Number((group.reduce((sum, s) => sum + s.sgpa, 0) / count).toFixed(2))
          : null;
      return {
        band: def.band,
        thresholdZone: def.thresholdZone,
        lowRisk: group.filter((s) => s.riskLevel === 'Low Risk').length,
        moderateRisk: group.filter((s) => s.riskLevel === 'Moderate Risk').length,
        highRisk: group.filter((s) => s.riskLevel === 'High Risk').length,
        studentCount: count,
        avgSgpa,
      };
    });
  }, [data]);

  return (
    <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5 flex flex-col transition-colors">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            Attendance vs Academic Performance
          </h3>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
            {viewMode === 'bands'
              ? 'Mean SGPA trend & student risk distribution across VTU attendance bands (75% threshold)'
              : 'Individual student attendance % plotted against current SGPA (VTU 75% threshold)'}
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-[#F1F5F9] dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 p-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('bands')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
              viewMode === 'bands'
                ? 'bg-[#6366F1] text-white'
                : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
            }`}
          >
            Band Trend
          </button>
          <button
            type="button"
            onClick={() => setViewMode('scatter')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
              viewMode === 'scatter'
                ? 'bg-[#6366F1] text-white'
                : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
            }`}
          >
            Scatter
          </button>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="h-64 flex items-center justify-center text-xs text-[#64748B] border border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1424]/50">
          No records match the active filter combination.
        </div>
      ) : viewMode === 'bands' ? (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={bandData} margin={{ top: 10, right: 8, left: -16, bottom: 2 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
              <XAxis
                dataKey="band"
                tick={{ fontSize: 12, fill: c.tick }}
                axisLine={{ stroke: c.grid }}
                tickLine={false}
              />
              <YAxis
                yAxisId="students"
                tick={{ fontSize: 11, fill: c.tickMuted }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <YAxis
                yAxisId="sgpa"
                orientation="right"
                domain={[4, 10]}
                tick={{ fontSize: 11, fill: c.cyan }}
                axisLine={false}
                tickLine={false}
              />
              <ReferenceLine
                x="75–84%"
                yAxisId="students"
                stroke={c.cyan}
                strokeDasharray="4 4"
                strokeOpacity={0.6}
                label={{
                  value: '75% VTU Min →',
                  position: 'top',
                  fill: c.cyan,
                  fontSize: 10,
                }}
              />
              <Tooltip
                cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const pt = payload[0].payload as AttendanceBandPoint;
                  return (
                    <div className="bg-white dark:bg-[#162238] border border-slate-200 dark:border-slate-700 text-[#0F172A] dark:text-[#F8FAFC] text-xs rounded-xl px-3.5 py-2.5 shadow-xl space-y-1">
                      <div className="flex items-center justify-between gap-4">
                        <span className="font-semibold">Attendance {pt.band}</span>
                        <span className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8]">
                          {pt.thresholdZone}
                        </span>
                      </div>
                      <p className="font-mono tabular-nums text-[#0891B2] dark:text-[#22D3EE]">
                        Avg SGPA: {pt.avgSgpa !== null ? pt.avgSgpa.toFixed(2) : 'N/A'}
                      </p>
                      <div className="pt-1 border-t border-slate-200 dark:border-slate-700/70 grid grid-cols-3 gap-2 text-[11px] font-mono tabular-nums">
                        <span className="text-[#15803D] dark:text-[#22C55E]">Low: {pt.lowRisk}</span>
                        <span className="text-[#B45309] dark:text-[#F59E0B]">Mod: {pt.moderateRisk}</span>
                        <span className="text-[#DC2626] dark:text-[#EF4444]">High: {pt.highRisk}</span>
                      </div>
                    </div>
                  );
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px', color: c.tick }} />
              <Bar
                yAxisId="students"
                dataKey="lowRisk"
                stackId="risk"
                name="Low Risk"
                fill="#22C55E"
                fillOpacity={0.85}
                maxBarSize={40}
              />
              <Bar
                yAxisId="students"
                dataKey="moderateRisk"
                stackId="risk"
                name="Moderate Risk"
                fill="#F59E0B"
                fillOpacity={0.9}
                maxBarSize={40}
              />
              <Bar
                yAxisId="students"
                dataKey="highRisk"
                stackId="risk"
                name="High Risk"
                fill="#EF4444"
                fillOpacity={0.9}
                radius={[5, 5, 0, 0]}
                maxBarSize={40}
              />
              <Line
                yAxisId="sgpa"
                type="monotone"
                dataKey="avgSgpa"
                name="Avg SGPA"
                stroke={c.cyan}
                strokeWidth={2.5}
                connectNulls
                dot={{ r: 4.5, fill: c.cyan, stroke: c.dotStroke, strokeWidth: 1.5 }}
                activeDot={{ r: 6, fill: c.cyan, stroke: c.activeDotStroke, strokeWidth: 2 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 10, right: 14, left: -16, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={c.grid} />
              <XAxis
                type="number"
                dataKey="attendance"
                name="Attendance"
                unit="%"
                domain={[50, 100]}
                tick={{ fontSize: 11, fill: c.tick }}
                axisLine={{ stroke: c.grid }}
              />
              <YAxis
                type="number"
                dataKey="sgpa"
                name="SGPA"
                domain={[4, 10]}
                tick={{ fontSize: 11, fill: c.tickMuted }}
                axisLine={false}
              />
              <ZAxis range={[45, 45]} />
              <ReferenceLine
                x={75}
                stroke="#EF4444"
                strokeDasharray="4 4"
                label={{ value: '75% Min', position: 'insideTopRight', fill: '#EF4444', fontSize: 10 }}
              />
              <Tooltip
                cursor={{ strokeDasharray: '3 3', stroke: '#64748B' }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const point = payload[0].payload as AttendancePerformancePoint;
                  return (
                    <div className="bg-white dark:bg-[#162238] border border-slate-200 dark:border-slate-700 text-[#0F172A] dark:text-[#F8FAFC] text-xs rounded-xl px-3 py-2 shadow-xl">
                      <p className="font-semibold">{point.name}</p>
                      <p className="text-[#475569] dark:text-[#94A3B8] font-mono text-[11px]">
                        {point.usn} · Sec {point.section}
                      </p>
                      <p className="mt-1 tabular-nums">
                        Attendance: <span className="font-semibold text-[#0891B2] dark:text-[#22D3EE]">{point.attendance}%</span> · SGPA:{' '}
                        <span className="font-semibold text-[#4F46E5] dark:text-[#818CF8]">{point.sgpa}</span>
                      </p>
                    </div>
                  );
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px', color: c.tick }} />
              <Scatter name="Low Risk" data={lowRisk} fill="#22C55E" fillOpacity={0.8} />
              <Scatter name="Moderate Risk" data={modRisk} fill="#F59E0B" fillOpacity={0.88} />
              <Scatter name="High Risk" data={highRisk} fill="#EF4444" fillOpacity={0.92} />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export function SubjectPassRateChart({
  data,
}: {
  data: SubjectPassRatePoint[];
}) {
  const c = useChartColors();

  return (
    <ChartCard
      title="Subject-Wise Pass Percentage"
      subtitle="VTU 2022 CSE subject clearance rate across active filters"
      empty={data.length === 0}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
          <XAxis
            dataKey="shortName"
            tick={{ fontSize: 11, fill: c.tick }}
            axisLine={{ stroke: c.grid }}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            unit="%"
            tick={{ fontSize: 11, fill: c.tickMuted }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const sub = payload[0].payload as SubjectPassRatePoint;
              return (
                <div className="bg-white dark:bg-[#162238] border border-slate-200 dark:border-slate-700 text-[#0F172A] dark:text-[#F8FAFC] text-xs rounded-xl px-3 py-2 shadow-xl">
                  <p className="font-semibold">
                    {sub.code} — {sub.name}
                  </p>
                  <p className="mt-1 tabular-nums text-[#475569] dark:text-[#94A3B8]">
                    Pass Rate: <span className="font-semibold text-[#15803D] dark:text-[#22C55E]">{sub.passRate}%</span> · Avg Marks:{' '}
                    <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{sub.avgMarks}</span>
                  </p>
                </div>
              );
            }}
          />
          <Bar dataKey="passRate" name="Pass %" fill="#6366F1" radius={[5, 5, 0, 0]} maxBarSize={32} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function SectionAttendanceOverviewChart({
  data,
}: {
  data: SectionComparisonPoint[];
}) {
  const hasData = data.some((d) => d.studentCount > 0);
  const c = useChartColors();

  return (
    <ChartCard
      title="Section Attendance Overview"
      subtitle="Average attendance percentage & pass rate across assigned sections"
      empty={!hasData}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
          <XAxis
            dataKey="section"
            tick={{ fontSize: 12, fill: c.tick }}
            axisLine={{ stroke: c.grid }}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            unit="%"
            tick={{ fontSize: 11, fill: c.tickMuted }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: 'rgba(34, 211, 238, 0.08)' }}
            contentStyle={c.tooltipStyle}
            itemStyle={c.tooltipItemStyle}
          />
          <Legend wrapperStyle={c.legendStyle} />
          <Bar
            dataKey="avgAttendance"
            name="Avg Attendance %"
            fill={c.cyan}
            radius={[5, 5, 0, 0]}
            maxBarSize={36}
          />
          <Bar
            dataKey="passRate"
            name="Clear Pass %"
            fill="#6366F1"
            radius={[5, 5, 0, 0]}
            maxBarSize={36}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
