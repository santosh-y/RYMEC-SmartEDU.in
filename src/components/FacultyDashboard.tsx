import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  GraduationCap,
  LayoutDashboard,
  Moon,
  Settings,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { SYNTHETIC_STUDENTS } from '../data/syntheticVtuData';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { subscribeToRegisteredStudents } from '../services/studentService';
import type {
  DashboardFilters,
  FacultyNavSection,
  RegisteredStudent,
  SectionCode,
  StudentRecord,
} from '../types/academic';
import { computeAnalytics } from '../utils/analyticsEngine';
import { BrandMark } from './BrandMark';
import {
  RiskDistributionChart,
  SectionAttendanceOverviewChart,
  SectionComparisonChart,
  SemesterSgpaChart,
} from './DashboardCharts';
import { FilterBar } from './FilterBar';
import { StudentAcademicProfilePage } from './StudentAcademicProfilePage';
import { StudentDetailModal } from './StudentDetailModal';
import { StudentManagementModule } from './StudentManagementModule';
import { StudentTable } from './StudentTable';
import { TopNav } from './TopNav';

const FACULTY_NAV_ITEMS: {
  id: FacultyNavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'student-management', label: 'Student Management', icon: Users },
  { id: 'assigned-students', label: 'Assigned Students', icon: GraduationCap },
  { id: 'at-risk-students', label: 'At-Risk Students', icon: AlertTriangle },
  { id: 'section-analytics', label: 'Section Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function FacultyDashboard() {
  const { profile, logout, updateDisplayName } = useAuth();
  const { theme, setTheme } = useTheme();

  const [activeNav, setActiveNav] = useState<FacultyNavSection>('dashboard');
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

  const [displayNameInput, setDisplayNameInput] = useState(profile?.name || '');
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState<string | null>(null);
  const [registeredStudents, setRegisteredStudents] = useState<RegisteredStudent[]>([]);
  const [selectedProfileUsn, setSelectedProfileUsn] = useState<string | null>(null);
  const [selectedDemoStudent, setSelectedDemoStudent] = useState<StudentRecord | null>(null);

  useEffect(() => {
    setDisplayNameInput(profile?.name || '');
  }, [profile?.name]);

  const assignedSections: SectionCode[] = useMemo(() => {
    if (profile?.assignedSections && profile.assignedSections.length > 0) {
      return profile.assignedSections;
    }
    return ['A', 'B'];
  }, [profile?.assignedSections]);

  useEffect(() => {
    if (!profile) return;
    const unsub = subscribeToRegisteredStudents(
      'faculty',
      assignedSections,
      (list) => setRegisteredStudents(list),
      () => undefined
    );
    return () => unsub();
  }, [profile, assignedSections]);

  const analytics = useMemo(
    () => computeAnalytics(filters, assignedSections, searchQuery),
    [filters, assignedSections, searchQuery]
  );

  const liveAssignedCount = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return registeredStudents.filter((s) => {
      if (s.status === 'archived') return false;
      if (!assignedSections.includes(s.section)) return false;
      if (filters.section !== 'all' && s.section !== filters.section) return false;
      if (filters.semester !== 'all' && s.currentSemester !== filters.semester) return false;
      if (q && !`${s.usn} ${s.name} ${s.section}`.toLowerCase().includes(q)) return false;
      return true;
    }).length;
  }, [registeredStudents, assignedSections, filters.section, filters.semester, searchQuery]);

  const scopedDemoStudents = useMemo(
    () => SYNTHETIC_STUDENTS.filter((s) => assignedSections.includes(s.section)),
    [assignedSections]
  );

  const selectedProfileStudent = useMemo(
    () =>
      selectedProfileUsn
        ? registeredStudents.find((s) => s.usn === selectedProfileUsn) || null
        : null,
    [registeredStudents, selectedProfileUsn]
  );

  if (!profile) {
    return null;
  }

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsMessage(null);
    setSavingSettings(true);
    try {
      await updateDisplayName(displayNameInput);
      setSettingsMessage('Profile display name updated in Firestore.');
    } catch (err) {
      setSettingsMessage(
        err instanceof Error ? err.message : 'Unable to update display name.'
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
            <span className="text-[11px] text-[#64748B]">Faculty Portal</span>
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

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Faculty navigation">
        {FACULTY_NAV_ITEMS.map((item) => {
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
        <p className="font-semibold text-[#475569] dark:text-[#94A3B8]">
          Assigned: Sec {assignedSections.join(', ')}
        </p>
        <p className="mt-0.5">CSE · VTU 2022 Scheme</p>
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
          demoStudents={scopedDemoStudents}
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
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <img
                    src="/assets/aistudio/vvs-logo_cf545739.jpg"
                    alt="Rao Bahadur Y. Mahabaleswarappa Engineering College (RYMEC) Logo"
                    className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-contain bg-white p-1 ring-1 ring-slate-200 dark:ring-slate-700/80 shadow-md dark:shadow-lg shrink-0"
                  />
                  <div>
                    <p className="text-xs font-semibold text-[#4F46E5] dark:text-[#818CF8] tracking-wide">
                      Rao Bahadur Y. Mahabaleswarappa Engineering College (RYMEC).
                    </p>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight mt-0.5">
                      Welcome Back, Faculty
                    </h1>
                    <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
                      Track student attendance, SGPA progress, and early interventions across your assigned CSE sections.
                    </p>
                  </div>
                </div>
              </div>

              {activeNav !== 'settings' && activeNav !== 'student-management' && (
                <FilterBar
                  filters={filters}
                  onChange={setFilters}
                  availableSections={assignedSections}
                />
              )}

              {/* VIEW: STUDENT MANAGEMENT (Read-Only Scoped to Assigned Sections) */}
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

              {/* VIEW: FACULTY DASHBOARD */}
              {activeNav === 'dashboard' && (
                <div className="space-y-6">
                  {/* 5 Faculty Metrics */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-4">
                      <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">Assigned Sections</span>
                      <div className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-[#4F46E5] dark:text-[#818CF8]">
                        {assignedSections.join(', ')}
                      </div>
                      <span className="mt-1.5 text-[11px] text-[#64748B] block">
                        CSE · VTU 2022
                      </span>
                    </div>

                    <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-4">
                      <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">Total Assigned Students</span>
                      <div className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                        {analytics.totalStudents + liveAssignedCount}
                      </div>
                      <span className="mt-1.5 text-[11px] text-[#64748B] block">
                        {registeredStudents.length > 0
                          ? `${liveAssignedCount} registered · ${analytics.totalStudents} demo`
                          : `Avg CGPA ${analytics.avgCgpa.toFixed(2)}`}
                      </span>
                    </div>

                    <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-4">
                      <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">Students At Risk</span>
                      <div className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-[#DC2626] dark:text-[#EF4444]">
                        {analytics.atRiskCount}
                      </div>
                      <span className="mt-1.5 text-[11px] text-[#64748B] block">
                        {analytics.highRiskCount} High · {analytics.moderateRiskCount} Moderate
                      </span>
                    </div>

                    <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-4">
                      <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">Low Attendance Students</span>
                      <div className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-[#B45309] dark:text-[#F59E0B]">
                        {analytics.lowAttendanceCount}
                      </div>
                      <span className="mt-1.5 text-[11px] text-[#64748B] block">
                        Below 75% VTU mandate
                      </span>
                    </div>

                    <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-4">
                      <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                        Students With Backlogs
                      </span>
                      <div className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-[#0891B2] dark:text-[#22D3EE]">
                        {analytics.backlogStudentsCount}
                      </div>
                      <span className="mt-1.5 text-[11px] text-[#64748B] block">
                        1 or more active backlogs
                      </span>
                    </div>
                  </div>

                  {/* 4 Faculty Charts */}
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                    <SectionComparisonChart
                      data={analytics.sectionComparison}
                      title="Section-Wise Average SGPA"
                    />
                    <SectionAttendanceOverviewChart data={analytics.sectionComparison} />
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                    <RiskDistributionChart data={analytics.riskDistribution} />
                    <SemesterSgpaChart
                      data={analytics.semesterTrends}
                      title="Semester Performance Trends"
                    />
                  </div>

                  {/* Students Requiring Attention Table */}
                  <StudentTable
                    title="Students Requiring Attention"
                    subtitle="Students in your assigned sections with <75% attendance, backlogs, or elevated risk standing."
                    students={analytics.studentsRequiringAttention}
                    onSelectStudent={setSelectedStudent}
                    pageSize={10}
                  />
                </div>
              )}

              {/* VIEW: ASSIGNED STUDENTS */}
              {activeNav === 'assigned-students' && (
                <StudentTable
                  title="Assigned Section Students"
                  subtitle={`All synthetic VTU 2022 students in Section(s) ${assignedSections.join(', ')}.`}
                  students={analytics.filteredStudents}
                  onSelectStudent={setSelectedStudent}
                  pageSize={12}
                />
              )}

              {/* VIEW: AT-RISK STUDENTS */}
              {activeNav === 'at-risk-students' && (
                <StudentTable
                  title="Students Requiring Attention"
                  subtitle="Prioritized list of High Risk and Moderate Risk students for mentoring follow-up."
                  students={analytics.studentsRequiringAttention}
                  onSelectStudent={setSelectedStudent}
                  pageSize={12}
                />
              )}

              {/* VIEW: SECTION ANALYTICS */}
              {activeNav === 'section-analytics' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                    <SectionComparisonChart
                      data={analytics.sectionComparison}
                      title="Section-Wise Average SGPA"
                    />
                    <SectionAttendanceOverviewChart data={analytics.sectionComparison} />
                  </div>
                  <SemesterSgpaChart
                    data={analytics.semesterTrends}
                    title="Semester Performance Trends"
                  />
                </div>
              )}

              {/* VIEW: SETTINGS */}
              {activeNav === 'settings' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <form
                    onSubmit={handleSaveSettings}
                    className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-6 space-y-4"
                  >
                    <h2 className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      Faculty Profile Settings
                    </h2>
                    <div>
                      <label htmlFor="faculty-name" className="block text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-1.5">
                        Display Name
                      </label>
                      <input
                        id="faculty-name"
                        type="text"
                        required
                        value={displayNameInput}
                        onChange={(e) => setDisplayNameInput(e.target.value)}
                        className="w-full h-10 px-3 text-sm bg-[#F8FAFC] dark:bg-[#0D1424] border border-slate-300 dark:border-slate-700 rounded-xl text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/40 focus:border-[#6366F1]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-xs pt-1">
                      <div>
                        <span className="text-[#64748B] block mb-1">Email</span>
                        <span className="font-mono text-[#0F172A] dark:text-[#F8FAFC]">{profile.email}</span>
                      </div>
                      <div>
                        <span className="text-[#64748B] block mb-1">Assigned Sections</span>
                        <span className="font-mono font-semibold text-[#4F46E5] dark:text-[#818CF8]">
                          {assignedSections.join(', ')}
                        </span>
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

                  <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-6 space-y-4">
                    <div>
                      <h2 className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        Appearance Theme
                      </h2>
                      <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1">
                        Switch between Light Mode and Dark Mode across your faculty workspace.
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
