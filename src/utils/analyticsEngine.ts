import {
  SYNTHETIC_FACULTY_DIRECTORY,
  SYNTHETIC_STUDENTS,
  VTU_2022_CSE_SUBJECTS,
} from '../data/syntheticVtuData';
import type { DashboardFilters, SectionCode, StudentRecord } from '../types/academic';

export interface SectionComparisonPoint {
  section: string;
  avgSgpa: number;
  avgCgpa: number;
  avgAttendance: number;
  passRate: number;
  studentCount: number;
}

export interface SemesterTrendPoint {
  semester: string;
  semesterNum: number;
  avgSgpa: number;
  avgAttendance: number;
  studentCount: number;
}

export interface RiskDistributionPoint {
  name: string;
  value: number;
  color: string;
  percentage: number;
}

export interface AttendancePerformancePoint {
  usn: string;
  name: string;
  section: SectionCode;
  attendance: number;
  sgpa: number;
  riskLevel: string;
}

export interface SubjectPassRatePoint {
  code: string;
  name: string;
  shortName: string;
  passRate: number;
  avgMarks: number;
  enrolled: number;
}

export interface ComputedAnalytics {
  filteredStudents: StudentRecord[];
  totalStudents: number;
  totalFaculty: number;
  totalSections: number;
  atRiskCount: number;
  highRiskCount: number;
  moderateRiskCount: number;
  lowAttendanceCount: number;
  backlogStudentsCount: number;
  avgCgpa: number;
  avgSgpa: number;
  avgAttendance: number;
  sectionComparison: SectionComparisonPoint[];
  semesterTrends: SemesterTrendPoint[];
  riskDistribution: RiskDistributionPoint[];
  attendanceVsPerformance: AttendancePerformancePoint[];
  subjectPassRates: SubjectPassRatePoint[];
  studentsRequiringAttention: StudentRecord[];
}

export function filterStudents(
  students: StudentRecord[],
  filters: DashboardFilters,
  allowedSections?: SectionCode[],
  searchQuery?: string
): StudentRecord[] {
  const q = (searchQuery || '').trim().toLowerCase();

  return students.filter((s) => {
    if (allowedSections && allowedSections.length > 0 && !allowedSections.includes(s.section)) {
      return false;
    }
    if (filters.section !== 'all' && s.section !== filters.section) {
      return false;
    }
    if (filters.semester !== 'all' && s.currentSemester !== filters.semester) {
      return false;
    }
    if (filters.academicYear !== 'all' && s.academicYear !== filters.academicYear) {
      return false;
    }
    if (q) {
      const hay = `${s.name} ${s.usn} ${s.section} ${s.mentorName} ${s.riskLevel}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function computeAnalytics(
  filters: DashboardFilters,
  allowedSections?: SectionCode[],
  searchQuery?: string
): ComputedAnalytics {
  const filtered = filterStudents(SYNTHETIC_STUDENTS, filters, allowedSections, searchQuery);
  const totalStudents = filtered.length;

  const activeSections = new Set(filtered.map((s) => s.section));
  const totalSections = activeSections.size;

  const matchingFaculty = SYNTHETIC_FACULTY_DIRECTORY.filter((f) => {
    if (filters.section !== 'all') {
      return f.assignedSections.includes(filters.section);
    }
    if (allowedSections && allowedSections.length > 0) {
      return f.assignedSections.some((sec) => allowedSections.includes(sec));
    }
    return true;
  });

  const highRiskCount = filtered.filter((s) => s.riskLevel === 'High Risk').length;
  const moderateRiskCount = filtered.filter((s) => s.riskLevel === 'Moderate Risk').length;
  const lowRiskCount = filtered.filter((s) => s.riskLevel === 'Low Risk').length;
  const atRiskCount = highRiskCount + moderateRiskCount;
  const lowAttendanceCount = filtered.filter((s) => s.attendance < 75).length;
  const backlogStudentsCount = filtered.filter((s) => s.backlogs > 0).length;

  const avgCgpa =
    totalStudents > 0
      ? Number((filtered.reduce((acc, s) => acc + s.cgpa, 0) / totalStudents).toFixed(2))
      : 0;

  const avgSgpa =
    totalStudents > 0
      ? Number((filtered.reduce((acc, s) => acc + s.currentSgpa, 0) / totalStudents).toFixed(2))
      : 0;

  const avgAttendance =
    totalStudents > 0
      ? Number((filtered.reduce((acc, s) => acc + s.attendance, 0) / totalStudents).toFixed(1))
      : 0;

  // 1. Section A vs B vs C comparison
  const sectionsToCompare: SectionCode[] = allowedSections?.length
    ? allowedSections
    : ['A', 'B', 'C'];

  const sectionComparison: SectionComparisonPoint[] = sectionsToCompare
    .filter((sec) => filters.section === 'all' || filters.section === sec)
    .map((sec) => {
      const group = filtered.filter((s) => s.section === sec);
      const count = group.length;
      if (count === 0) {
        return {
          section: `Section ${sec}`,
          avgSgpa: 0,
          avgCgpa: 0,
          avgAttendance: 0,
          passRate: 0,
          studentCount: 0,
        };
      }
      const secAvgSgpa = Number(
        (group.reduce((sum, s) => sum + s.currentSgpa, 0) / count).toFixed(2)
      );
      const secAvgCgpa = Number(
        (group.reduce((sum, s) => sum + s.cgpa, 0) / count).toFixed(2)
      );
      const secAvgAtt = Number(
        (group.reduce((sum, s) => sum + s.attendance, 0) / count).toFixed(1)
      );
      const passedCount = group.filter((s) => s.backlogs === 0).length;
      const passRate = Number(((passedCount / count) * 100).toFixed(1));
      return {
        section: `Section ${sec}`,
        avgSgpa: secAvgSgpa,
        avgCgpa: secAvgCgpa,
        avgAttendance: secAvgAtt,
        passRate,
        studentCount: count,
      };
    });

  // 2. Semester-wise average SGPA (computed across semesterHistory of filtered students)
  const semesterTrends: SemesterTrendPoint[] = [];
  for (let sem = 1; sem <= 8; sem++) {
    if (filters.semester !== 'all' && filters.semester !== sem) continue;
    const recordsForSem = filtered
      .map((s) => s.semesterHistory.find((h) => h.semester === sem))
      .filter((h): h is NonNullable<typeof h> => Boolean(h));

    if (recordsForSem.length > 0) {
      const semSgpa = Number(
        (recordsForSem.reduce((sum, r) => sum + r.sgpa, 0) / recordsForSem.length).toFixed(2)
      );
      const semAtt = Number(
        (recordsForSem.reduce((sum, r) => sum + r.attendance, 0) / recordsForSem.length).toFixed(1)
      );
      semesterTrends.push({
        semester: `Sem ${sem}`,
        semesterNum: sem,
        avgSgpa: semSgpa,
        avgAttendance: semAtt,
        studentCount: recordsForSem.length,
      });
    }
  }

  // 3. Academic Risk Distribution
  const safeTotal = totalStudents || 1;
  const riskDistribution: RiskDistributionPoint[] = [
    {
      name: 'Low Risk',
      value: lowRiskCount,
      color: '#22C55E',
      percentage: Number(((lowRiskCount / safeTotal) * 100).toFixed(1)),
    },
    {
      name: 'Moderate Risk',
      value: moderateRiskCount,
      color: '#F59E0B',
      percentage: Number(((moderateRiskCount / safeTotal) * 100).toFixed(1)),
    },
    {
      name: 'High Risk',
      value: highRiskCount,
      color: '#EF4444',
      percentage: Number(((highRiskCount / safeTotal) * 100).toFixed(1)),
    },
  ];

  // 4. Attendance vs Academic Performance
  const attendanceVsPerformance: AttendancePerformancePoint[] = filtered.map((s) => ({
    usn: s.usn,
    name: s.name,
    section: s.section,
    attendance: s.attendance,
    sgpa: s.currentSgpa,
    riskLevel: s.riskLevel,
  }));

  // 5. Subject-wise pass percentage
  const subjectAgg = new Map<
    string,
    { code: string; name: string; passed: number; total: number; marksSum: number }
  >();

  for (const student of filtered) {
    for (const sub of student.subjects) {
      const existing = subjectAgg.get(sub.code) || {
        code: sub.code,
        name: sub.name,
        passed: 0,
        total: 0,
        marksSum: 0,
      };
      existing.total += 1;
      if (sub.passed) existing.passed += 1;
      existing.marksSum += sub.totalMarks;
      subjectAgg.set(sub.code, existing);
    }
  }

  const subjectPassRates: SubjectPassRatePoint[] = Array.from(subjectAgg.values())
    .map((item) => ({
      code: item.code,
      name: item.name,
      shortName: item.code,
      passRate: Number(((item.passed / item.total) * 100).toFixed(1)),
      avgMarks: Number((item.marksSum / item.total).toFixed(1)),
      enrolled: item.total,
    }))
    .sort((a, b) => a.code.localeCompare(b.code))
    .slice(0, 12);

  // 6. Students Requiring Attention (High & Moderate risk sorted by severity)
  const studentsRequiringAttention = [...filtered]
    .filter((s) => s.riskLevel !== 'Low Risk' || s.attendance < 75 || s.backlogs > 0)
    .sort((a, b) => {
      const weight = (r: StudentRecord['riskLevel']) =>
        r === 'High Risk' ? 0 : r === 'Moderate Risk' ? 1 : 2;
      const diff = weight(a.riskLevel) - weight(b.riskLevel);
      if (diff !== 0) return diff;
      return a.cgpa - b.cgpa;
    });

  return {
    filteredStudents: filtered,
    totalStudents,
    totalFaculty: matchingFaculty.length,
    totalSections,
    atRiskCount,
    highRiskCount,
    moderateRiskCount,
    lowAttendanceCount,
    backlogStudentsCount,
    avgCgpa,
    avgSgpa,
    avgAttendance,
    sectionComparison,
    semesterTrends,
    riskDistribution,
    attendanceVsPerformance,
    subjectPassRates,
    studentsRequiringAttention,
  };
}

export function getSubjectsForFilter(semester: number | 'all') {
  if (semester === 'all') return VTU_2022_CSE_SUBJECTS;
  return VTU_2022_CSE_SUBJECTS.filter((s) => s.semester === semester);
}
