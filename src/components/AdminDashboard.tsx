import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  BrainCircuit,
  Building2,
  Check,
  ClipboardList,
  Download,
  FileSpreadsheet,
  GraduationCap,
  LayoutDashboard,
  Loader2,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  SYNTHETIC_FACULTY_DIRECTORY,
  SYNTHETIC_STUDENTS,
  VTU_2022_CSE_SUBJECTS,
} from '../data/syntheticVtuData';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { subscribeToRegisteredStudents } from '../services/studentService';
import { subscribeToUsers, updateUserRoleAndSections } from '../services/userService';
import type {
  AdminNavSection,
  DashboardFilters,
  RegisteredStudent,
  SectionCode,
  StudentRecord,
  UserProfile,
  UserRole,
} from '../types/academic';
import { computeAnalytics } from '../utils/analyticsEngine';
import { BrandMark } from './BrandMark';
import {
  AttendanceVsPerformanceChart,
  RiskDistributionChart,
  SectionComparisonChart,
  SemesterSgpaChart,
  SubjectPassRateChart,
} from './DashboardCharts';
import { FilterBar } from './FilterBar';
import { StudentAcademicProfilePage } from './StudentAcademicProfilePage';
import { StudentDetailModal } from './StudentDetailModal';
import { StudentManagementModule } from './StudentManagementModule';
import { StudentTable } from './StudentTable';
import { TopNav } from './TopNav';

const ADMIN_NAV_ITEMS: {
  id: AdminNavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'student-management', label: 'Student Management', icon: GraduationCap },
  { id: 'academic-records', label: 'Academic Records', icon: ClipboardList },
  { id: 'section-analytics', label: 'Section Analytics', icon: BarChart3 },
  { id: 'ai-predictions', label: 'AI Predictions', icon: BrainCircuit },
  { id: 'at-risk-students', label: 'At-Risk Students', icon: AlertTriangle },
  { id: 'faculty-intervention', label: 'Faculty Intervention', icon: UserCheck },
  { id: 'bulk-upload', label: 'Bulk Upload', icon: Upload },
  { id: 'reports', label: 'Reports', icon: FileSpreadsheet },
  { id: 'faculty-management', label: 'Faculty Management', icon: Users },
  { id: 'subject-management', label: 'Subject Management', icon: BookOpen },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function KpiCard({
  label,
  value,
  sublabel,
  highlight = false,
  accentColor = 'text-[#0F172A] dark:text-[#F8FAFC]',
}: {
  label: string;
  value: string | number;
  sublabel: string;
  highlight?: boolean;
  accentColor?: string;
}) {
  return (
    <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700/80 rounded-2xl p-4 flex flex-col justify-between transition-colors">
      <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">{label}</span>
      <div
        className={`mt-2.5 text-2xl font-bold font-mono tabular-nums tracking-tight ${
          highlight ? 'text-[#DC2626] dark:text-[#EF4444]' : accentColor
        }`}
      >
        {value}
      </div>
      <span className="mt-1.5 text-[11px] text-[#64748B]">{sublabel}</span>
    </div>
  );
}

export function AdminDashboard() {
  const { profile, logout, updateDisplayName } = useAuth();
  const { theme, setTheme } = useTheme();

  const [activeNav, setActiveNav] = useState<AdminNavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<StudentRecord | null>(null);
  const [filters, setFilters] = useState<DashboardFilters>({
    branch: 'CSE',
    scheme: 'VTU 2022',
    semester: 'all',
    section: 'all',
    academicYear: 'all',
  });

  // Firestore RBAC users state for Faculty Management
  const [registeredUsers, setRegisteredUsers] = useState<UserProfile[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [savingUid, setSavingUid] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  // Live Firestore students state for automatic Total Students dashboard sync & global profiles
  const [registeredStudents, setRegisteredStudents] = useState<RegisteredStudent[]>([]);
  const [selectedProfileUsn, setSelectedProfileUsn] = useState<string | null>(null);
  const [selectedDemoStudent, setSelectedDemoStudent] = useState<StudentRecord | null>(null);

  // Subject Management filters
  const [subjectSemesterFilter, setSubjectSemesterFilter] = useState<number | 'all'>('all');
  const [subjectSearch, setSubjectSearch] = useState('');

  // Settings display name form
  const [displayNameInput, setDisplayNameInput] = useState(profile?.name || '');
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState<string | null>(null);

  useEffect(() => {
    setDisplayNameInput(profile?.name || '');
  }, [profile?.name]);

  useEffect(() => {
    if (profile?.role !== 'admin') return;
    setUsersLoading(true);
    const unsubUsers = subscribeToUsers(
      (list) => {
        setRegisteredUsers(list);
        setUsersLoading(false);
        setUsersError(null);
      },
      (err) => {
        setUsersError(err.message);
        setUsersLoading(false);
      }
    );
    const unsubStudents = subscribeToRegisteredStudents(
      'admin',
      ['A', 'B', 'C'],
      (list) => setRegisteredStudents(list),
      () => undefined
    );
    return () => {
      unsubUsers();
      unsubStudents();
    };
  }, [profile?.role]);

  const analytics = useMemo(
    () => computeAnalytics(filters, undefined, searchQuery),
    [filters, searchQuery]
  );

  const liveStudentCounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const activeFiltered = registeredStudents.filter((s) => {
      if (s.status === 'archived') return false;
      if (filters.section !== 'all' && s.section !== filters.section) return false;
      if (filters.semester !== 'all' && s.currentSemester !== filters.semester) return false;
      if (q && !`${s.usn} ${s.name} ${s.section}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const archivedCount = registeredStudents.filter((s) => s.status === 'archived').length;
    return {
      hasRegisteredRecords: registeredStudents.length > 0,
      activeCount: activeFiltered.length,
      archivedCount,
    };
  }, [registeredStudents, filters.section, filters.semester, searchQuery]);

  const selectedProfileStudent = useMemo(
    () =>
      selectedProfileUsn
        ? registeredStudents.find((s) => s.usn === selectedProfileUsn) || null
        : null,
    [registeredStudents, selectedProfileUsn]
  );

  if (!profile || profile.role !== 'admin') {
    return null;
  }

  const handleExportCsv = () => {
    const headers = [
      'USN',
      'Name',
      'Branch',
      'Scheme',
      'Section',
      'Semester',
      'Academic Year',
      'CGPA',
      'Current SGPA',
      'Attendance %',
      'Backlogs',
      'Risk Standing',
      'Mentor',
    ];
    const rows = analytics.filteredStudents.map((s) => [
      s.usn,
      `"${s.name}"`,
      s.branch,
      s.scheme,
      s.section,
      s.currentSemester,
      s.academicYear,
      s.cgpa.toFixed(2),
      s.currentSgpa.toFixed(2),
      s.attendance,
      s.backlogs,
      `"${s.riskLevel}"`,
      `"${s.mentorName}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `smartedu-vtu2022-cse-report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleRoleChange = async (target: UserProfile, nextRole: UserRole) => {
    setSavingUid(target.uid);
    setSaveFeedback(null);
    try {
      await updateUserRoleAndSections(target.uid, {
        name: target.name,
        role: nextRole,
        assignedSections: target.assignedSections,
      });
      setSaveFeedback(`Updated ${target.name}'s role to ${nextRole}.`);
    } catch (err) {
      setUsersError(err instanceof Error ? err.message : 'Failed to update user role.');
    } finally {
      setSavingUid(null);
    }
  };

  const handleSectionToggle = async (target: UserProfile, sec: SectionCode) => {
    const exists = target.assignedSections.includes(sec);
    const nextSections: SectionCode[] = exists
      ? target.assignedSections.filter((s) => s !== sec)
      : [...target.assignedSections, sec];

    setSavingUid(target.uid);
    setSaveFeedback(null);
    try {
      await updateUserRoleAndSections(target.uid, {
        name: target.name,
        role: target.role,
        assignedSections: nextSections,
      });
      setSaveFeedback(`Updated assigned sections for ${target.name}.`);
    } catch (err) {
      setUsersError(err instanceof Error ? err.message : 'Failed to update sections.');
    } finally {
      setSavingUid(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsMessage(null);
    setSavingSettings(true);
    try {
      await updateDisplayName(displayNameInput);
      setSettingsMessage('Administrator profile name updated in Firestore.');
    } catch (err) {
      setSettingsMessage(
        err instanceof Error ? err.message : 'Could not update display name.'
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const renderSidebarContent = () => (
    <div className="h-full flex flex-col bg-white dark:bg-[#0A1020] text-[#475569] dark:text-[#94A3B8] transition-colors">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800/80">
        <div className="flex items-center gap-3">
          <BrandMark className="w-8 h-8 shrink-0" variant="light" />
          <div className="leading-tight">
            <span className="font-display font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC] block">
              SmartEdu
            </span>
            <span className="text-[11px] text-[#64748B]">Admin Console</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 rounded-lg text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Admin navigation">
        {ADMIN_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveNav(item.id);
                setSelectedProfileUsn(null);
                setSelectedDemoStudent(null);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors text-left whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#6366F1]/12 dark:bg-[#6366F1]/15 text-[#4F46E5] dark:text-[#F8FAFC] border border-[#6366F1]/30 dark:border-[#6366F1]/35'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-[#111B2E] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] border border-transparent'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  active ? 'text-[#4F46E5] dark:text-[#818CF8]' : 'text-[#64748B]'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200 dark:border-slate-800/80 text-[11px] text-[#64748B]">
        <p className="font-semibold text-[#475569] dark:text-[#94A3B8]">VTU 2022 Scheme · CSE</p>
        <p className="mt-0.5">Academic Intelligence Suite</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F6FA] dark:bg-[#080D1A] text-[#0F172A] dark:text-[#F8FAFC] flex transition-colors">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 dark:border-slate-800/80">
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 dark:bg-[#040711]/75 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-64 max-w-[80vw] h-full z-10">{renderSidebarContent()}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <TopNav
          profile={profile}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          alerts={analytics.studentsRequiringAttention}
          onSelectStudentAlert={setSelectedStudent}
          registeredStudents={registeredStudents}
          demoStudents={SYNTHETIC_STUDENTS}
          onOpenAcademicProfile={(stu) => {
            setSelectedDemoStudent(null);
            setSelectedProfileUsn(stu.usn);
          }}
          onOpenDemoProfile={(stu) => {
            setSelectedProfileUsn(null);
            setSelectedDemoStudent(stu);
          }}
          onLogout={logout}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 p-5 sm:p-7 max-w-[1440px] w-full mx-auto space-y-6">
          {selectedProfileStudent ? (
            <StudentAcademicProfilePage
              student={selectedProfileStudent}
              profile={profile}
              onBack={() => setSelectedProfileUsn(null)}
            />
          ) : selectedDemoStudent ? (
            <StudentAcademicProfilePage
              demoStudent={selectedDemoStudent}
              profile={profile}
              onBack={() => setSelectedDemoStudent(null)}
            />
          ) : (
            <>
              {/* Header Banner */}
              <div className="flex items-center gap-4">
                <img
                  src="/assets/aistudio/vvs-logo_cf545739.jpg"
                  alt="Rao Bahadur Y. Mahabaleswarappa Engineering College (RYMEC) Logo"
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-contain bg-white p-1 ring-1 ring-slate-200 dark:ring-slate-700/80 shadow-md dark:shadow-lg shrink-0"
                />
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                    Rao Bahadur Y. Mahabaleswarappa Engineering College (RYMEC).
                  </h1>
                </div>
              </div>

              {/* Global Filters across analytics views */}
              {[
                'dashboard',
                'academic-records',
                'section-analytics',
                'ai-predictions',
                'at-risk-students',
                'faculty-intervention',
                'reports',
              ].includes(activeNav) && (
                <FilterBar filters={filters} onChange={setFilters} />
              )}

              {/* VIEW: DASHBOARD */}
              {activeNav === 'dashboard' && (
                <div className="space-y-6">
                  {/* 6 Summary Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                    <KpiCard
                      label="Total Students"
                      value={analytics.totalStudents + liveStudentCounts.activeCount}
                      sublabel={
                        liveStudentCounts.hasRegisteredRecords
                          ? `${liveStudentCounts.activeCount} registered · ${liveStudentCounts.archivedCount} archived · ${analytics.totalStudents} demo`
                          : 'Synthetic CSE cohort · 0 registered'
                      }
                    />
                    <KpiCard
                      label="Total Faculty"
                      value={analytics.totalFaculty}
                      sublabel="Assigned CSE mentors"
                    />
                    <KpiCard
                      label="Total Sections"
                      value={analytics.totalSections}
                      sublabel="CSE Sections A, B, C"
                    />
                    <KpiCard
                      label="Students At Risk"
                      value={analytics.atRiskCount}
                      sublabel={`${analytics.highRiskCount} High · ${analytics.moderateRiskCount} Moderate`}
                      highlight={analytics.highRiskCount > 0}
                    />
                    <KpiCard
                      label="Average CGPA"
                      value={analytics.avgCgpa.toFixed(2)}
                      sublabel={`Mean SGPA ${analytics.avgSgpa.toFixed(2)}`}
                      accentColor="text-[#0891B2] dark:text-[#22D3EE]"
                    />
                    <KpiCard
                      label="Average Attendance"
                      value={`${analytics.avgAttendance}%`}
                      sublabel={`${analytics.lowAttendanceCount} below 75%`}
                      accentColor="text-[#15803D] dark:text-[#22C55E]"
                    />
                  </div>

                  {/* Charts Row 1 */}
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                    <SectionComparisonChart data={analytics.sectionComparison} />
                    <SemesterSgpaChart data={analytics.semesterTrends} />
                  </div>

                  {/* Charts Row 2 */}
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                    <RiskDistributionChart data={analytics.riskDistribution} />
                    <AttendanceVsPerformanceChart data={analytics.attendanceVsPerformance} />
                  </div>

                  {/* Charts Row 3 */}
                  <div className="grid grid-cols-1 gap-5">
                    <SubjectPassRateChart data={analytics.subjectPassRates} />
                  </div>
                </div>
              )}

              {/* VIEW: STUDENT MANAGEMENT */}
              {activeNav === 'student-management' && (
                <StudentManagementModule
                  profile={profile}
                  onOpenAcademicProfile={(stu) => {
                    setSelectedDemoStudent(null);
                    setSelectedProfileUsn(stu.usn);
                  }}
                  onOpenDemoProfile={(stu) => {
                    setSelectedProfileUsn(null);
                    setSelectedDemoStudent(stu);
                  }}
                />
              )}

              {/* VIEW: ACADEMIC RECORDS */}
              {activeNav === 'academic-records' && (
                <div className="space-y-5">
                  <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        VTU 2022 Academic Records Explorer
                      </h2>
                      <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1">
                        Inspecting synthetic CIE/SEE performance and semester histories. Use global search or Student Management to open full individual semester-wise records and AI predictions.
                      </p>
                    </div>
                    <span className="text-xs font-mono text-[#4F46E5] dark:text-[#818CF8] whitespace-nowrap">
                      Demo Cohort Explorer
                    </span>
                  </div>
                  <SubjectPassRateChart data={analytics.subjectPassRates} />
                  <StudentTable
                    title="Student Semester Transcripts"
                    subtitle="Select a student to view CIE, SEE, and semester-by-semester SGPA records."
                    students={analytics.filteredStudents}
                    onSelectStudent={setSelectedStudent}
                  />
                </div>
              )}

              {/* VIEW: SECTION ANALYTICS */}
              {activeNav === 'section-analytics' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {analytics.sectionComparison.map((sec) => (
                      <div
                        key={sec.section}
                        className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5"
                      >
                        <div className="flex items-center justify-between">
                          <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                            {sec.section}
                          </h3>
                          <span className="text-xs font-mono text-[#475569] dark:text-[#94A3B8]">
                            {sec.studentCount} students
                          </span>
                        </div>
                        <div className="mt-4 grid grid-cols-3 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
                          <div>
                            <span className="text-[#64748B] block">Avg SGPA</span>
                            <span className="font-mono font-bold text-[#0891B2] dark:text-[#22D3EE] text-sm tabular-nums">
                              {sec.avgSgpa.toFixed(2)}
                            </span>
                          </div>
                          <div>
                            <span className="text-[#64748B] block">Attendance</span>
                            <span className="font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC] text-sm tabular-nums">
                              {sec.avgAttendance}%
                            </span>
                          </div>
                          <div>
                            <span className="text-[#64748B] block">Clear Pass</span>
                            <span className="font-mono font-bold text-[#4F46E5] dark:text-[#818CF8] text-sm tabular-nums">
                              {sec.passRate}%
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                    <SectionComparisonChart data={analytics.sectionComparison} />
                    <SemesterSgpaChart data={analytics.semesterTrends} />
                  </div>
                </div>
              )}

              {/* VIEW: AI PREDICTIONS */}
              {activeNav === 'ai-predictions' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                    <RiskDistributionChart data={analytics.riskDistribution} />
                    <AttendanceVsPerformanceChart data={analytics.attendanceVsPerformance} />
                  </div>
                  <StudentTable
                    title="AI Risk Predictions Roster"
                    subtitle="Risk standing and performance metrics across Semesters 1–8 for the active filters. Click any row to view full semester-wise AI predictions."
                    students={analytics.filteredStudents}
                    onSelectStudent={setSelectedStudent}
                    pageSize={10}
                  />
                </div>
              )}

              {/* VIEW: AT-RISK STUDENTS */}
              {activeNav === 'at-risk-students' && (
                <StudentTable
                  title="At-Risk Students Roster"
                  subtitle="Students flagged for low attendance (<75%), low CGPA, or active backlogs."
                  students={analytics.studentsRequiringAttention}
                  onSelectStudent={setSelectedStudent}
                  pageSize={12}
                />
              )}

              {/* VIEW: FACULTY INTERVENTION */}
              {activeNav === 'faculty-intervention' && (
                <div className="space-y-5">
                  <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5">
                    <h2 className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      Mentor Intervention Queue
                    </h2>
                    <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1">
                      Students paired with their assigned CSE faculty mentors for attendance &amp; academic counseling.
                    </p>
                  </div>
                  <StudentTable
                    title="Flagged Students by Faculty Mentor"
                    subtitle="Click any row to review subject-level failure risks or open their full profile to record interventions."
                    students={analytics.studentsRequiringAttention}
                    onSelectStudent={setSelectedStudent}
                  />
                </div>
              )}

              {/* VIEW: BULK UPLOAD */}
              {activeNav === 'bulk-upload' && (
                <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-8 max-w-2xl">
                  <div className="w-11 h-11 rounded-xl bg-[#F1F5F9] dark:bg-[#162238] border border-slate-200 dark:border-slate-700 text-[#0891B2] dark:text-[#22D3EE] flex items-center justify-center mb-4">
                    <Upload className="w-5 h-5" />
                  </div>
                  <h2 className="font-display text-lg font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    Bulk Roster Import &amp; Spreadsheet Sanitization
                  </h2>
                  <p className="text-sm text-[#475569] dark:text-[#94A3B8] mt-2 leading-relaxed">
                    Excel (.xlsx/.xls) and CSV roster import and batch removal tools are live inside Student Management. Open Student Management to upload rosters, download VTU 2022 templates, or sanitize existing files.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveNav('student-management')}
                    className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6366F1] text-white text-xs font-semibold hover:bg-[#5558E6] transition-colors cursor-pointer"
                  >
                    <GraduationCap className="w-4 h-4" />
                    Open Student Management
                  </button>
                </div>
              )}

              {/* VIEW: REPORTS */}
              {activeNav === 'reports' && (
                <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="font-display text-lg font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        Academic Performance Reports
                      </h2>
                      <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1">
                        Export the currently filtered cohort ({analytics.totalStudents} students · Avg CGPA{' '}
                        {analytics.avgCgpa.toFixed(2)} · Avg Attendance {analytics.avgAttendance}%) as CSV.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6366F1] text-white text-xs font-semibold hover:bg-[#5558E6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      Download Cohort CSV
                    </button>
                  </div>
                  <StudentTable
                    title="Report Preview"
                    subtitle="Preview of student records included in the CSV export."
                    students={analytics.filteredStudents}
                    onSelectStudent={setSelectedStudent}
                    pageSize={8}
                  />
                </div>
              )}

              {/* VIEW: FACULTY MANAGEMENT (Real Firestore RBAC + Synthetic Directory) */}
              {activeNav === 'faculty-management' && (
                <div className="space-y-6">
                  {/* Real Firestore RBAC Panel */}
                  <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <ShieldCheck className="w-5 h-5 text-[#4F46E5] dark:text-[#818CF8] shrink-0" />
                        <div>
                          <h2 className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                            Firestore Role &amp; Section Access Control
                          </h2>
                          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                            Only verified administrators can assign or change user roles and faculty sections in Cloud Firestore.
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-mono text-[#15803D] dark:text-[#22C55E]">
                        Live Firestore · users/
                      </span>
                    </div>

                    {usersError && (
                      <div className="m-4 p-3 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-red-700 dark:text-red-200">
                        {usersError}
                      </div>
                    )}

                    {saveFeedback && (
                      <div className="mx-5 mt-4 p-3 rounded-xl bg-[#22C55E]/10 border border-[#22C55E]/30 text-xs text-emerald-700 dark:text-emerald-200 flex items-center gap-2">
                        <Check className="w-4 h-4 text-[#15803D] dark:text-[#22C55E] shrink-0" />
                        <span>{saveFeedback}</span>
                      </div>
                    )}

                    {usersLoading ? (
                      <div className="p-8 flex items-center justify-center gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
                        <Loader2 className="w-4 h-4 animate-spin text-[#6366F1]" />
                        Loading registered Firestore accounts...
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-[#F8FAFC] dark:bg-[#0D1424] border-b border-slate-200 dark:border-slate-800 text-[#475569] dark:text-[#94A3B8]">
                              <th className="py-3 px-4 font-semibold">Name</th>
                              <th className="py-3 px-4 font-semibold">Email</th>
                              <th className="py-3 px-4 font-semibold">Branch</th>
                              <th className="py-3 px-4 font-semibold">Role</th>
                              <th className="py-3 px-4 font-semibold">Assigned Sections</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
                            {registeredUsers.map((usr) => {
                              const isSelf = usr.uid === profile.uid;
                              const isSaving = savingUid === usr.uid;
                              return (
                                <tr key={usr.uid} className="hover:bg-slate-50 dark:hover:bg-[#162238]/70">
                                  <td className="py-3 px-4 font-medium text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap">
                                    {usr.name}
                                    {isSelf && (
                                      <span className="ml-2 text-[11px] font-mono text-[#64748B]">
                                        (You)
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-3 px-4 font-mono text-[#475569] dark:text-[#94A3B8] whitespace-nowrap">
                                    {usr.email}
                                  </td>
                                  <td className="py-3 px-4 text-[#475569] dark:text-[#94A3B8]">{usr.branch}</td>
                                  <td className="py-3 px-4">
                                    <select
                                      value={usr.role}
                                      disabled={isSaving || isSelf}
                                      aria-label={`Role for ${usr.name}`}
                                      onChange={(e) =>
                                        void handleRoleChange(usr, e.target.value as UserRole)
                                      }
                                      className="h-8 px-2.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC] disabled:opacity-50"
                                    >
                                      <option value="admin">admin</option>
                                      <option value="faculty">faculty</option>
                                    </select>
                                  </td>
                                  <td className="py-3 px-4">
                                    <div className="flex items-center gap-1.5">
                                      {(['A', 'B', 'C'] as SectionCode[]).map((sec) => {
                                        const active = usr.assignedSections.includes(sec);
                                        return (
                                          <button
                                            key={sec}
                                            type="button"
                                            disabled={isSaving}
                                            onClick={() => void handleSectionToggle(usr, sec)}
                                            className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                                              active
                                                ? 'bg-[#6366F1] text-white border-[#6366F1]'
                                                : 'bg-[#F8FAFC] dark:bg-[#0D1424] text-[#475569] dark:text-[#94A3B8] border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-[#162238] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                                            }`}
                                          >
                                            {sec}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Synthetic Faculty Directory */}
                  <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                      <div>
                        <h3 className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          CSE Faculty Roster
                        </h3>
                        <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
                          Synthetic faculty mentoring assignments across Sections A, B, and C.
                        </p>
                      </div>
                      <span className="text-[11px] font-mono text-[#64748B]">DEMO DATA</span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#F8FAFC] dark:bg-[#0D1424] border-b border-slate-200 dark:border-slate-800 text-[#475569] dark:text-[#94A3B8]">
                            <th className="py-3 px-4 font-semibold">ID</th>
                            <th className="py-3 px-4 font-semibold">Faculty Name</th>
                            <th className="py-3 px-4 font-semibold">Designation</th>
                            <th className="py-3 px-4 font-semibold">Assigned Sections</th>
                            <th className="py-3 px-4 font-semibold">Subjects</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
                          {SYNTHETIC_FACULTY_DIRECTORY.map((fac) => (
                            <tr key={fac.id} className="hover:bg-slate-50 dark:hover:bg-[#162238]/70">
                              <td className="py-3 px-4 font-mono text-[#4F46E5] dark:text-[#818CF8]">{fac.id}</td>
                              <td className="py-3 px-4 font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{fac.name}</td>
                              <td className="py-3 px-4 text-[#475569] dark:text-[#94A3B8]">{fac.designation}</td>
                              <td className="py-3 px-4 font-mono text-[#0891B2] dark:text-[#22D3EE]">
                                {fac.assignedSections.join(', ')}
                              </td>
                              <td className="py-3 px-4 font-mono text-[#475569] dark:text-[#94A3B8]">
                                {fac.subjectsTaught.join(', ')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* VIEW: SUBJECT MANAGEMENT */}
              {activeNav === 'subject-management' && (() => {
                const sq = subjectSearch.trim().toLowerCase();
                const filteredSubjects = VTU_2022_CSE_SUBJECTS.filter((sub) => {
                  if (subjectSemesterFilter !== 'all' && sub.semester !== subjectSemesterFilter) {
                    return false;
                  }
                  if (sq && !`${sub.code} ${sub.name}`.toLowerCase().includes(sq)) {
                    return false;
                  }
                  return true;
                });
                const totalCredits = filteredSubjects.reduce((acc, s) => acc + s.credits, 0);

                return (
                  <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h2 className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                            VTU 2022 CSE Subject Catalog
                          </h2>
                          <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
                            Complete curriculum subjects across Semesters 1–8 under VTU 2022 Scheme.
                          </p>
                        </div>
                        <span className="text-[11px] font-mono text-[#0891B2] dark:text-[#22D3EE] tabular-nums">
                          {filteredSubjects.length} subjects · {totalCredits} credits
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="inline-flex flex-wrap gap-1 rounded-xl bg-[#F1F5F9] dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 p-1">
                          <button
                            type="button"
                            onClick={() => setSubjectSemesterFilter('all')}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                              subjectSemesterFilter === 'all'
                                ? 'bg-[#6366F1] text-white'
                                : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                            }`}
                          >
                            All (1–8)
                          </button>
                          {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                            <button
                              key={sem}
                              type="button"
                              onClick={() => setSubjectSemesterFilter(sem)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-mono font-medium transition-colors cursor-pointer ${
                                subjectSemesterFilter === sem
                                  ? 'bg-[#6366F1] text-white'
                                  : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                              }`}
                            >
                              Sem {sem}
                            </button>
                          ))}
                        </div>

                        <input
                          type="search"
                          value={subjectSearch}
                          onChange={(e) => setSubjectSearch(e.target.value)}
                          placeholder="Search code or subject name..."
                          aria-label="Search VTU 2022 subjects"
                          className="h-9 w-full sm:w-64 px-3 text-xs bg-[#F8FAFC] dark:bg-[#0D1424] border border-slate-300 dark:border-slate-700/80 rounded-xl text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/40 focus:border-[#6366F1]"
                        />
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#F8FAFC] dark:bg-[#0D1424] border-b border-slate-200 dark:border-slate-800 text-[#475569] dark:text-[#94A3B8]">
                            <th className="py-3 px-4 font-semibold">Subject Code</th>
                            <th className="py-3 px-4 font-semibold">Subject Name</th>
                            <th className="py-3 px-4 font-semibold text-right">Semester</th>
                            <th className="py-3 px-4 font-semibold text-right">Credits</th>
                            <th className="py-3 px-4 font-semibold">Scheme</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
                          {filteredSubjects.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="py-8 text-center text-[#64748B]">
                                No subjects match your semester or search filter.
                              </td>
                            </tr>
                          ) : (
                            filteredSubjects.map((sub) => (
                              <tr key={sub.code} className="hover:bg-slate-50 dark:hover:bg-[#162238]/70">
                                <td className="py-3 px-4 font-mono font-semibold text-[#4F46E5] dark:text-[#818CF8]">
                                  {sub.code}
                                </td>
                                <td className="py-3 px-4 text-[#0F172A] dark:text-[#F8FAFC]">{sub.name}</td>
                                <td className="py-3 px-4 text-right font-mono tabular-nums text-[#475569] dark:text-[#94A3B8]">
                                  Sem {sub.semester}
                                </td>
                                <td className="py-3 px-4 text-right font-mono tabular-nums text-[#475569] dark:text-[#94A3B8]">
                                  {sub.credits}
                                </td>
                                <td className="py-3 px-4 text-[#64748B]">{sub.scheme}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()}

              {/* VIEW: SETTINGS */}
              {activeNav === 'settings' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <form
                    onSubmit={handleSaveSettings}
                    className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-6 space-y-4"
                  >
                    <h2 className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      Administrator Account Profile
                    </h2>
                    <div>
                      <label htmlFor="admin-name" className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1.5">
                        Display Name
                      </label>
                      <input
                        id="admin-name"
                        type="text"
                        required
                        value={displayNameInput}
                        onChange={(e) => setDisplayNameInput(e.target.value)}
                        className="w-full h-10 px-3 text-sm bg-[#F8FAFC] dark:bg-[#0D1424] border border-slate-300 dark:border-slate-700 rounded-xl text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/40 focus:border-[#6366F1]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div>
                        <span className="text-[#64748B] block mb-1">Email</span>
                        <span className="font-mono text-[#0F172A] dark:text-[#F8FAFC]">{profile.email}</span>
                      </div>
                      <div>
                        <span className="text-[#64748B] block mb-1">Verified Role</span>
                        <span className="font-mono font-semibold text-[#4F46E5] dark:text-[#818CF8]">{profile.role}</span>
                      </div>
                    </div>
                    {settingsMessage && (
                      <p className="text-xs text-emerald-700 dark:text-emerald-200 bg-[#22C55E]/10 border border-[#22C55E]/30 rounded-xl px-3 py-2">
                        {settingsMessage}
                      </p>
                    )}
                    <button
                      type="submit"
                      disabled={savingSettings}
                      className="px-4 py-2.5 rounded-xl bg-[#6366F1] text-white text-xs font-semibold hover:bg-[#5558E6] disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      {savingSettings ? 'Saving...' : 'Save Changes'}
                    </button>
                  </form>

                  <div className="space-y-6">
                    <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-6 space-y-4">
                      <div>
                        <h2 className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          Appearance Theme
                        </h2>
                        <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1">
                          Switch between Light Mode and Dark Mode across the entire SmartEdu platform.
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setTheme('light')}
                          className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                            theme === 'light'
                              ? 'bg-[#6366F1] text-white border-[#6366F1]'
                              : 'bg-[#F8FAFC] dark:bg-[#0D1424] text-[#475569] dark:text-[#94A3B8] border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-[#162238]'
                          }`}
                        >
                          <Sun className="w-4 h-4" />
                          Light Theme
                        </button>
                        <button
                          type="button"
                          onClick={() => setTheme('dark')}
                          className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                            theme === 'dark'
                              ? 'bg-[#6366F1] text-white border-[#6366F1]'
                              : 'bg-[#F8FAFC] dark:bg-[#0D1424] text-[#475569] dark:text-[#94A3B8] border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-[#162238]'
                          }`}
                        >
                          <Moon className="w-4 h-4" />
                          Dark Theme
                        </button>
                      </div>
                    </div>

                    <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-6 space-y-3">
                      <div className="flex items-center gap-2.5">
                        <Building2 className="w-5 h-5 text-[#0891B2] dark:text-[#22D3EE]" />
                        <h2 className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          Academic Configuration
                        </h2>
                      </div>
                      <dl className="divide-y divide-slate-200 dark:divide-slate-800/80 text-xs">
                        <div className="py-2.5 flex justify-between">
                          <dt className="text-[#475569] dark:text-[#94A3B8]">Department</dt>
                          <dd className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">Computer Science &amp; Engineering (CSE)</dd>
                        </div>
                        <div className="py-2.5 flex justify-between">
                          <dt className="text-[#475569] dark:text-[#94A3B8]">University Scheme</dt>
                          <dd className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">VTU 2022</dd>
                        </div>
                        <div className="py-2.5 flex justify-between">
                          <dt className="text-[#475569] dark:text-[#94A3B8]">Active Sections</dt>
                          <dd className="font-mono text-[#0F172A] dark:text-[#F8FAFC]">A, B, C</dd>
                        </div>
                        <div className="py-2.5 flex justify-between">
                          <dt className="text-[#475569] dark:text-[#94A3B8]">Analytics Engine</dt>
                          <dd className="font-mono text-[#0891B2] dark:text-[#22D3EE]">Firestore + Synthetic Demo Cohort</dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      <StudentDetailModal
        student={selectedStudent}
        onClose={() => setSelectedStudent(null)}
        onOpenFullProfile={(stu) => {
          setSelectedProfileUsn(null);
          setSelectedDemoStudent(stu);
        }}
      />
    </div>
  );
}
