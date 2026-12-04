import React, { useMemo, useState } from 'react';
import { Bell, GraduationCap, LogOut, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import type { RegisteredStudent, StudentRecord, UserProfile } from '../types/academic';
import { BrandMark } from './BrandMark';

interface TopNavProps {
  profile: UserProfile;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  alerts: StudentRecord[];
  onSelectStudentAlert: (student: StudentRecord) => void;
  registeredStudents?: RegisteredStudent[];
  demoStudents?: StudentRecord[];
  onOpenAcademicProfile?: (student: RegisteredStudent) => void;
  onOpenDemoProfile?: (student: StudentRecord) => void;
  onLogout: () => Promise<void>;
  onOpenMobileMenu: () => void;
}

export function TopNav({
  profile,
  searchQuery,
  onSearchChange,
  alerts,
  onSelectStudentAlert,
  registeredStudents = [],
  demoStudents = [],
  onOpenAcademicProfile,
  onOpenDemoProfile,
  onLogout,
  onOpenMobileMenu,
}: TopNavProps) {
  const { theme, toggleTheme } = useTheme();
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const roleLabel = profile.role === 'admin' ? 'Administrator' : 'Faculty';
  const highRiskAlerts = alerts.filter((s) => s.riskLevel === 'High Risk').slice(0, 6);

  const globalStudentMatches = useMemo(() => {
    if (!onOpenAcademicProfile) return [];
    const q = searchQuery.trim().toLowerCase();
    const pool = registeredStudents.filter((s) => s.status !== 'archived');
    if (!q) return pool.slice(0, 5);
    return pool
      .filter((s) => `${s.usn} ${s.name}`.toLowerCase().includes(q))
      .slice(0, 6);
  }, [registeredStudents, searchQuery, onOpenAcademicProfile]);

  const demoStudentMatches = useMemo(() => {
    if (!onOpenDemoProfile) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return demoStudents.slice(0, 5);
    return demoStudents
      .filter((s) => `${s.usn} ${s.name}`.toLowerCase().includes(q))
      .slice(0, 6);
  }, [demoStudents, searchQuery, onOpenDemoProfile]);

  const showSearchDropdown =
    Boolean(onOpenAcademicProfile || onOpenDemoProfile) &&
    searchFocused &&
    (searchQuery.trim().length > 0 || registeredStudents.length > 0 || demoStudents.length > 0);

  const handleLogoutClick = async () => {
    setLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#0D1424]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/80 px-4 sm:px-6 flex items-center justify-between gap-4 transition-colors">
      {/* Left: Mobile drawer button + Brand on mobile + Global Student Search */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-1 rounded-xl text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#162238] transition-colors cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 lg:hidden shrink-0">
          <BrandMark className="w-8 h-8" variant="light" />
          <span className="font-display font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap">
            SmartEdu
          </span>
        </div>

        <div className="relative flex-1 max-w-md hidden sm:block">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 z-10" />
          <input
            type="search"
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setSearchFocused(false);
            }}
            onChange={(e) => {
              onSearchChange(e.target.value);
              setSearchFocused(true);
            }}
            placeholder="Global student search by USN or name..."
            aria-label="Global student search by USN or name"
            className="w-full h-9 pl-10 pr-8 text-xs bg-[#F8FAFC] dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] focus:bg-white dark:focus:bg-[#162238] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/40 focus:border-[#6366F1] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {showSearchDropdown && (
            <div className="absolute left-0 right-0 mt-2 bg-white dark:bg-[#162238] border border-slate-200 dark:border-slate-700/80 rounded-xl shadow-2xl z-50 overflow-hidden max-h-96 overflow-y-auto">
              {/* Group 1: Cloud Firestore Students */}
              <div className="px-3.5 py-2 border-b border-slate-200 dark:border-slate-700/70 bg-[#F8FAFC] dark:bg-[#111B2E] flex items-center justify-between text-[11px] text-[#475569] dark:text-[#94A3B8]">
                <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Firestore Registered Students</span>
                <span className="font-mono text-[#64748B]">{globalStudentMatches.length} match(es)</span>
              </div>
              {globalStudentMatches.length === 0 ? (
                <div className="px-4 py-2.5 text-xs text-[#475569] dark:text-[#94A3B8]">
                  {registeredStudents.length === 0
                    ? 'No Firestore students added yet.'
                    : `No Firestore student matches "${searchQuery}".`}
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
                  {globalStudentMatches.map((stu) => (
                    <button
                      key={stu.usn}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setSearchFocused(false);
                        onOpenAcademicProfile?.(stu);
                      }}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-slate-100 dark:hover:bg-[#1E2D4A] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[#4F46E5] dark:text-[#818CF8]">
                            {stu.usn}
                          </span>
                          <span className="text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] truncate">
                            {stu.name}
                          </span>
                        </div>
                        <span className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                          {stu.branch} · {stu.scheme} · Sem {stu.currentSemester} · Sec {stu.section}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0891B2] dark:text-[#22D3EE] shrink-0">
                        <GraduationCap className="w-3.5 h-3.5" />
                        Profile
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* Group 2: Synthetic Demo Cohort */}
              <div className="px-3.5 py-2 border-y border-slate-200 dark:border-slate-700/70 bg-[#F8FAFC] dark:bg-[#111B2E] flex items-center justify-between text-[11px] text-[#475569] dark:text-[#94A3B8]">
                <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Synthetic Cohort · DEMO DATA</span>
                <span className="font-mono text-[#64748B]">{demoStudentMatches.length} match(es)</span>
              </div>
              {demoStudentMatches.length === 0 ? (
                <div className="px-4 py-2.5 text-xs text-[#475569] dark:text-[#94A3B8]">
                  No demo students match &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
                  {demoStudentMatches.map((stu) => (
                    <button
                      key={stu.id}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setSearchFocused(false);
                        onOpenDemoProfile?.(stu);
                      }}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-slate-100 dark:hover:bg-[#1E2D4A] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[#2563EB] dark:text-[#3B82F6]">
                            {stu.usn}
                          </span>
                          <span className="text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] truncate">
                            {stu.name}
                          </span>
                        </div>
                        <span className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                          DEMO DATA · Sem {stu.currentSemester} · Sec {stu.section} · CGPA {stu.cgpa.toFixed(2)}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8] shrink-0">
                        <GraduationCap className="w-3.5 h-3.5" />
                        Profile
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right: Theme Toggle, Notifications, Profile, Logout */}
      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        {/* Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="h-9 px-2.5 sm:px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#111B2E] hover:bg-slate-100 dark:hover:bg-[#162238] hover:border-slate-300 dark:hover:border-slate-700 text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-4 h-4 text-[#F59E0B]" />
              <span className="hidden md:inline">Light</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-[#4F46E5]" />
              <span className="hidden md:inline">Dark</span>
            </>
          )}
        </button>

        {/* Notification Popover */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label={`Academic alerts (${highRiskAlerts.length} high-risk items)`}
            className="relative w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#111B2E] hover:bg-slate-100 dark:hover:bg-[#162238] hover:border-slate-300 dark:hover:border-slate-700 text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] flex items-center justify-center transition-colors cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {highRiskAlerts.length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#EF4444] text-white text-[10px] font-mono font-semibold flex items-center justify-center">
                {highRiskAlerts.length}
              </span>
            )}
          </button>

          {notifOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setNotifOpen(false)}
                aria-hidden="true"
              />
              <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-[#162238] border border-slate-200 dark:border-slate-700/80 rounded-xl shadow-2xl z-50 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700/70 bg-[#F8FAFC] dark:bg-[#111B2E] flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    High-Risk Academic Alerts
                  </span>
                  <span className="text-[11px] font-mono text-[#64748B]">DEMO DATA</span>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800/80">
                  {highRiskAlerts.length === 0 ? (
                    <p className="p-4 text-xs text-[#475569] dark:text-[#94A3B8]">
                      No high-risk students in current filter selection.
                    </p>
                  ) : (
                    highRiskAlerts.map((stu) => (
                      <button
                        key={stu.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          onSelectStudentAlert(stu);
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-slate-100 dark:hover:bg-[#1E2D4A] transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                            {stu.name}
                          </span>
                          <span className="text-[11px] font-mono text-[#DC2626] dark:text-[#EF4444] shrink-0">
                            Sec {stu.section} · Sem {stu.currentSemester}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-0.5 truncate">
                          {stu.usn} · {stu.riskReason}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Profile */}
        <div className="hidden md:flex items-center pl-3 border-l border-slate-200 dark:border-slate-800">
          <div className="text-left leading-tight">
            <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] max-w-[140px] truncate">
              {profile.name}
            </p>
            <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">{roleLabel}</p>
          </div>
        </div>

        {/* Logout */}
        <button
          type="button"
          onClick={handleLogoutClick}
          disabled={loggingOut}
          className="h-9 px-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#111B2E] hover:bg-slate-100 dark:hover:bg-[#162238] hover:border-slate-300 dark:hover:border-slate-700 text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{loggingOut ? 'Signing out...' : 'Logout'}</span>
        </button>
      </div>
    </header>
  );
}
