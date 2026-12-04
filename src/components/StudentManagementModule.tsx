import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileSpreadsheet,
  GraduationCap,
  History,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Upload,
  UserMinus,
  X,
} from 'lucide-react';
import { SYNTHETIC_STUDENTS } from '../data/syntheticVtuData';
import {
  archiveStudentRecord,
  createStudentRecord,
  downloadStudentTemplateCsv,
  restoreStudentRecord,
  subscribeToRegisteredStudents,
  subscribeToStudentAuditLogs,
  updateStudentRecord,
} from '../services/studentService';
import type {
  RegisteredStudent,
  SectionCode,
  StudentAuditLogEntry,
  StudentFormInput,
  StudentRecord,
  UserProfile,
} from '../types/academic';
import { FileStudentRemoverPanel } from './FileStudentRemoverPanel';
import { ImportStudentsModal } from './ImportStudentsModal';
import {
  ArchiveStudentConfirmModal,
  RegisteredStudentViewModal,
} from './RegisteredStudentModal';
import { RemoveStudentDbModal } from './RemoveStudentDbModal';
import { StudentDetailModal } from './StudentDetailModal';
import { StudentFormModal } from './StudentFormModal';

type DatasetTab = 'active' | 'file-remove' | 'archived' | 'audit' | 'demo';

const PAGE_SIZE = 10;

function formatFirestoreTimestamp(ts: unknown): string {
  if (!ts || typeof ts !== 'object') return 'Just now';
  if ('toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate().toLocaleString();
  }
  return 'Just now';
}

export function StudentManagementModule({
  profile,
  onOpenAcademicProfile,
  onOpenDemoProfile,
}: {
  profile: UserProfile;
  onOpenAcademicProfile?: (student: RegisteredStudent) => void;
  onOpenDemoProfile?: (student: StudentRecord) => void;
}) {
  const isAdmin = profile.role === 'admin';
  const availableSections: SectionCode[] = useMemo(() => {
    if (isAdmin) return ['A', 'B', 'C'];
    return profile.assignedSections.length > 0 ? profile.assignedSections : ['A'];
  }, [isAdmin, profile.assignedSections]);

  // Real Firestore state (strictly separated from synthetic demo data)
  const [allRegisteredStudents, setAllRegisteredStudents] = useState<RegisteredStudent[]>([]);
  const [auditLogs, setAuditLogs] = useState<StudentAuditLogEntry[]>([]);
  const [loadingFirestore, setLoadingFirestore] = useState(true);
  const [firestoreError, setFirestoreError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<DatasetTab>('demo');
  const initializedTabRef = useRef(false);

  // Filters & search
  const [searchQuery, setSearchQuery] = useState('');
  const [semesterFilter, setSemesterFilter] = useState<number | 'all'>('all');
  const [sectionFilter, setSectionFilter] = useState<SectionCode | 'all'>('all');
  const [page, setPage] = useState(1);

  // Modals & banners
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [editingStudent, setEditingStudent] = useState<RegisteredStudent | null>(null);
  const [viewingRegistered, setViewingRegistered] = useState<RegisteredStudent | null>(null);
  const [archivingStudent, setArchivingStudent] = useState<RegisteredStudent | null>(null);
  const [restoringStudent, setRestoringStudent] = useState<RegisteredStudent | null>(null);
  const [restoringBusy, setRestoringBusy] = useState(false);
  const [removeDbModalOpen, setRemoveDbModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [viewingDemo, setViewingDemo] = useState<StudentRecord | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  useEffect(() => {
    setLoadingFirestore(true);
    const unsubStudents = subscribeToRegisteredStudents(
      profile.role,
      availableSections,
      (records) => {
        setAllRegisteredStudents(records);
        setLoadingFirestore(false);
        setFirestoreError(null);
        if (!initializedTabRef.current) {
          initializedTabRef.current = true;
          setActiveTab(records.length > 0 ? 'active' : 'demo');
        }
      },
      (err) => {
        setFirestoreError(err.message);
        setLoadingFirestore(false);
      }
    );

    let unsubLogs: (() => void) | undefined;
    if (isAdmin) {
      unsubLogs = subscribeToStudentAuditLogs(
        (logs) => setAuditLogs(logs),
        () => undefined
      );
    }

    return () => {
      unsubStudents();
      if (unsubLogs) unsubLogs();
    };
  }, [profile.role, isAdmin, availableSections]);

  useEffect(() => {
    setPage(1);
  }, [activeTab, searchQuery, semesterFilter, sectionFilter]);

  const activeStudents = useMemo(
    () => allRegisteredStudents.filter((s) => s.status !== 'archived'),
    [allRegisteredStudents]
  );

  const archivedStudents = useMemo(
    () => allRegisteredStudents.filter((s) => s.status === 'archived'),
    [allRegisteredStudents]
  );

  const filteredActive = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeStudents.filter((stu) => {
      if (!isAdmin && !availableSections.includes(stu.section)) return false;
      if (semesterFilter !== 'all' && stu.currentSemester !== semesterFilter) return false;
      if (sectionFilter !== 'all' && stu.section !== sectionFilter) return false;
      if (q) {
        const hay = `${stu.usn} ${stu.name} ${stu.email}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeStudents, isAdmin, availableSections, semesterFilter, sectionFilter, searchQuery]);

  const filteredArchived = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return archivedStudents.filter((stu) => {
      if (semesterFilter !== 'all' && stu.currentSemester !== semesterFilter) return false;
      if (sectionFilter !== 'all' && stu.section !== sectionFilter) return false;
      if (q) {
        const hay = `${stu.usn} ${stu.name} ${stu.archiveReason || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [archivedStudents, semesterFilter, sectionFilter, searchQuery]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter((log) =>
      `${log.usn} ${log.studentName} ${log.adminName} ${log.reason}`.toLowerCase().includes(q)
    );
  }, [auditLogs, searchQuery]);

  const scopedDemoStudents = useMemo(() => {
    if (isAdmin) return SYNTHETIC_STUDENTS;
    return SYNTHETIC_STUDENTS.filter((s) => availableSections.includes(s.section));
  }, [isAdmin, availableSections]);

  const filteredDemo = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedDemoStudents.filter((stu) => {
      if (semesterFilter !== 'all' && stu.currentSemester !== semesterFilter) return false;
      if (sectionFilter !== 'all' && stu.section !== sectionFilter) return false;
      if (q) {
        const hay = `${stu.usn} ${stu.name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scopedDemoStudents, semesterFilter, sectionFilter, searchQuery]);

  const activeListLength =
    activeTab === 'active'
      ? filteredActive.length
      : activeTab === 'archived'
      ? filteredArchived.length
      : activeTab === 'audit'
      ? filteredLogs.length
      : activeTab === 'demo'
      ? filteredDemo.length
      : 0;

  const totalPages = Math.max(1, Math.ceil(activeListLength / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const visibleActive = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredActive.slice(start, start + PAGE_SIZE);
  }, [filteredActive, safePage]);

  const visibleArchived = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredArchived.slice(start, start + PAGE_SIZE);
  }, [filteredArchived, safePage]);

  const visibleLogs = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredLogs.slice(start, start + PAGE_SIZE);
  }, [filteredLogs, safePage]);

  const visibleDemo = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredDemo.slice(start, start + PAGE_SIZE);
  }, [filteredDemo, safePage]);

  // All USNs (active AND archived) for strict duplicate prevention
  const allExistingUsns = useMemo(
    () => allRegisteredStudents.map((s) => s.usn.toUpperCase()),
    [allRegisteredStudents]
  );

  const handleOpenCreate = () => {
    setFormMode('create');
    setEditingStudent(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (student: RegisteredStudent) => {
    setFormMode('edit');
    setEditingStudent(student);
    setFormOpen(true);
  };

  const handleFormSubmit = async (values: StudentFormInput, originalUsn?: string) => {
    if (formMode === 'create') {
      const created = await createStudentRecord(values, profile.uid);
      setActiveTab('active');
      setStatusBanner(`Registered ${created.name} (${created.usn}) in Cloud Firestore.`);
    } else if (originalUsn) {
      await updateStudentRecord(originalUsn, values, profile.uid);
      setActiveTab('active');
      setStatusBanner(`Updated student record for ${values.name} (${values.usn}).`);
    }
  };

  const handleConfirmArchive = async (student: RegisteredStudent, reason: string) => {
    await archiveStudentRecord(student, profile, reason);
    setStatusBanner(
      `Archived ${student.name} (${student.usn}). Historical records preserved and logged in Audit Trail.`
    );
  };

  const handleConfirmRestore = async () => {
    if (!restoringStudent) return;
    setRestoringBusy(true);
    try {
      await restoreStudentRecord(restoringStudent, profile);
      setStatusBanner(
        `Restored ${restoringStudent.name} (${restoringStudent.usn}) back to Active Students.`
      );
      setRestoringStudent(null);
    } catch (err) {
      setFirestoreError(err instanceof Error ? err.message : 'Unable to restore student.');
    } finally {
      setRestoringBusy(false);
    }
  };

  const hasFilters =
    searchQuery.trim() !== '' || semesterFilter !== 'all' || sectionFilter !== 'all';

  return (
    <div className="space-y-5">
      {/* Header & Action Toolbar */}
      <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4 shadow-xs dark:shadow-none">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Student Management
          </h2>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1">
            {isAdmin
              ? 'Register, import, edit, safely archive, or remove students from spreadsheets with full audit history.'
              : `Viewing students in your assigned section(s): ${availableSections.join(', ')}. Archival and deletion are restricted to Administrators.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={downloadStudentTemplateCsv}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#162238] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#1E2D4A] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#0891B2] dark:text-[#22D3EE]" />
            Download CSV Template
          </button>

          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => setImportModalOpen(true)}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#162238] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#1E2D4A] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-[#4F46E5] dark:text-[#818CF8]" />
                Import Students
              </button>

              <button
                type="button"
                onClick={() => setRemoveDbModalOpen(true)}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/10 text-xs font-medium text-[#DC2626] dark:text-[#EF4444] hover:bg-[#EF4444]/20 transition-colors whitespace-nowrap cursor-pointer"
              >
                <UserMinus className="w-3.5 h-3.5" />
                Remove Student
              </button>

              <button
                type="button"
                onClick={handleOpenCreate}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#6366F1] text-white text-xs font-semibold hover:bg-[#5558E6] shadow-sm transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Student
              </button>
            </>
          )}
        </div>
      </div>

      {/* Feedback & Errors */}
      {statusBanner && (
        <div
          role="status"
          className="bg-[#22C55E]/10 border border-[#22C55E]/30 rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-xs text-emerald-700 dark:text-emerald-200"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#22C55E] shrink-0" />
            <span>{statusBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            aria-label="Dismiss notification"
            className="text-emerald-700 dark:text-emerald-300 hover:text-emerald-950 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {firestoreError && (
        <div
          role="alert"
          className="bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-2xl px-4 py-3 flex items-start gap-2.5 text-xs text-red-700 dark:text-red-200"
        >
          <AlertCircle className="w-4 h-4 text-[#DC2626] dark:text-[#EF4444] shrink-0 mt-0.5" />
          <span>{firestoreError}</span>
        </div>
      )}

      {/* Navigation Tabs + Search & Filters */}
      <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-4 space-y-4 shadow-xs dark:shadow-none">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div
            className="flex flex-wrap items-center gap-1 p-1 bg-[#F1F5F9] dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl self-start"
            role="tablist"
            aria-label="Student management workspace tabs"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'active'}
              onClick={() => setActiveTab('active')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'active'
                  ? 'bg-white dark:bg-[#162238] text-[#0F172A] dark:text-[#F8FAFC] border border-slate-300 dark:border-slate-700 shadow-xs dark:shadow-none'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] border border-transparent'
              }`}
            >
              Active Students ({activeStudents.length})
            </button>

            {isAdmin && (
              <>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'file-remove'}
                  onClick={() => setActiveTab('file-remove')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === 'file-remove'
                      ? 'bg-white dark:bg-[#162238] text-[#0F172A] dark:text-[#F8FAFC] border border-slate-300 dark:border-slate-700 shadow-xs dark:shadow-none'
                      : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] border border-transparent'
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#4F46E5] dark:text-[#818CF8]" />
                  Remove from File
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'archived'}
                  onClick={() => setActiveTab('archived')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === 'archived'
                      ? 'bg-white dark:bg-[#162238] text-[#0F172A] dark:text-[#F8FAFC] border border-slate-300 dark:border-slate-700 shadow-xs dark:shadow-none'
                      : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] border border-transparent'
                  }`}
                >
                  <Archive className="w-3.5 h-3.5 text-[#B45309] dark:text-[#F59E0B]" />
                  Archived ({archivedStudents.length})
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'audit'}
                  onClick={() => setActiveTab('audit')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === 'audit'
                      ? 'bg-white dark:bg-[#162238] text-[#0F172A] dark:text-[#F8FAFC] border border-slate-300 dark:border-slate-700 shadow-xs dark:shadow-none'
                      : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] border border-transparent'
                  }`}
                >
                  <History className="w-3.5 h-3.5 text-[#0891B2] dark:text-[#22D3EE]" />
                  Audit Log ({auditLogs.length})
                </button>
              </>
            )}

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'demo'}
              onClick={() => setActiveTab('demo')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'demo'
                  ? 'bg-white dark:bg-[#162238] text-[#0F172A] dark:text-[#F8FAFC] border border-slate-300 dark:border-slate-700 shadow-xs dark:shadow-none'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] border border-transparent'
              }`}
            >
              Demo Students · DEMO DATA ({scopedDemoStudents.length})
            </button>
          </div>

          {activeTab !== 'file-remove' && (
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative min-w-[210px] flex-1 sm:flex-none">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by USN or name..."
                  aria-label="Search students by USN or name"
                  className="w-full sm:w-56 h-9 pl-8 pr-3 text-xs border border-slate-300 dark:border-slate-700/80 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/40 focus:border-[#6366F1]"
                />
              </div>

              {activeTab !== 'audit' && (
                <>
                  <select
                    value={semesterFilter === 'all' ? 'all' : String(semesterFilter)}
                    onChange={(e) =>
                      setSemesterFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
                    }
                    aria-label="Filter by semester"
                    className="h-9 px-3 text-xs font-medium border border-slate-300 dark:border-slate-700/80 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC]"
                  >
                    <option value="all">All Semesters (1–8)</option>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                      <option key={sem} value={sem}>
                        Semester {sem}
                      </option>
                    ))}
                  </select>

                  <select
                    value={sectionFilter}
                    onChange={(e) => setSectionFilter(e.target.value as SectionCode | 'all')}
                    aria-label="Filter by section"
                    className="h-9 px-3 text-xs font-medium border border-slate-300 dark:border-slate-700/80 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC]"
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
                </>
              )}

              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSemesterFilter('all');
                    setSectionFilter('all');
                  }}
                  className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] bg-[#F8FAFC] dark:bg-[#162238] border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-[#1E2D4A] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#0891B2] dark:text-[#22D3EE]" />
                  Reset
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* TAB CONTENT: FILE REMOVER */}
      {activeTab === 'file-remove' && isAdmin && <FileStudentRemoverPanel />}

      {/* TAB CONTENT: TABLES */}
      {activeTab !== 'file-remove' && (
        <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl overflow-hidden shadow-xs dark:shadow-none">
          {activeTab === 'active' && (
            loadingFirestore ? (
              <div className="p-12 flex items-center justify-center gap-2.5 text-xs text-[#475569] dark:text-[#94A3B8]">
                <Loader2 className="w-4 h-4 animate-spin text-[#6366F1]" />
                <span>Loading active students from Cloud Firestore...</span>
              </div>
            ) : activeStudents.length === 0 ? (
              <div className="p-12 text-center max-w-md mx-auto space-y-3">
                <h3 className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  No active students in Firestore
                </h3>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                  {isAdmin
                    ? 'Add a student manually, import a validated Excel/CSV roster, or inspect the synthetic DEMO DATA tab.'
                    : 'No active real students are currently registered in your assigned sections.'}
                </p>
                <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
                  {isAdmin && (
                    <>
                      <button
                        type="button"
                        onClick={handleOpenCreate}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6366F1] text-white text-xs font-semibold hover:bg-[#5558E6] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Student
                      </button>
                      <button
                        type="button"
                        onClick={() => setImportModalOpen(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#162238] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#1E2D4A] cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Import Students
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveTab('demo')}
                    className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#162238] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#1E2D4A] cursor-pointer"
                  >
                    View Demo Students
                  </button>
                </div>
              </div>
            ) : filteredActive.length === 0 ? (
              <div className="p-10 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                No active students match your current search or filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFC] dark:bg-[#0D1424] border-b border-slate-200 dark:border-slate-800 text-[#475569] dark:text-[#94A3B8]">
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">USN</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Student Name</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Email</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Phone</th>
                      <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">Batch</th>
                      <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">Sem</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Section</th>
                      <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
                    {visibleActive.map((stu) => (
                      <tr key={stu.usn} className="hover:bg-slate-50 dark:hover:bg-[#162238]/70 transition-colors">
                        <td className="py-3 px-4 font-mono font-semibold text-[#4F46E5] dark:text-[#818CF8] whitespace-nowrap">
                          {stu.usn}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap">
                          {stu.name}
                        </td>
                        <td className="py-3 px-4 font-mono text-[#475569] dark:text-[#94A3B8] whitespace-nowrap">
                          {stu.email}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-[#475569] dark:text-[#94A3B8] whitespace-nowrap">
                          {stu.phone}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-[#475569] dark:text-[#94A3B8]">
                          {stu.admissionYear}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                          {stu.currentSemester}
                        </td>
                        <td className="py-3 px-4 text-[#475569] dark:text-[#94A3B8] whitespace-nowrap">
                          Section {stu.section}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {onOpenAcademicProfile && (
                              <button
                                type="button"
                                onClick={() => onOpenAcademicProfile(stu)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#6366F1]/35 bg-[#6366F1]/15 hover:bg-[#6366F1]/25 text-[#4F46E5] dark:text-[#818CF8] font-semibold transition-colors cursor-pointer"
                              >
                                <GraduationCap className="w-3.5 h-3.5" />
                                <span>Profile</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setViewingRegistered(stu)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#162238] hover:bg-slate-100 dark:hover:bg-[#1E2D4A] text-[#0F172A] dark:text-[#F8FAFC] transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View</span>
                            </button>
                            {isAdmin && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEdit(stu)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#162238] hover:bg-slate-100 dark:hover:bg-[#1E2D4A] text-[#0F172A] dark:text-[#F8FAFC] transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setArchivingStudent(stu)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 hover:bg-[#EF4444]/20 text-[#DC2626] dark:text-[#EF4444] transition-colors cursor-pointer"
                                >
                                  <UserMinus className="w-3.5 h-3.5" />
                                  <span>Remove</span>
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {activeTab === 'archived' && isAdmin && (
            filteredArchived.length === 0 ? (
              <div className="p-10 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                No archived student records found. Removed students appear here safely with historical academic records intact.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFC] dark:bg-[#0D1424] border-b border-slate-200 dark:border-slate-800 text-[#475569] dark:text-[#94A3B8]">
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">USN</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Student Name</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Sem · Sec</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Archival Reason</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Archived Date</th>
                      <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
                    {visibleArchived.map((stu) => (
                      <tr key={stu.usn} className="hover:bg-slate-50 dark:hover:bg-[#162238]/70">
                        <td className="py-3 px-4 font-mono font-semibold text-[#B45309] dark:text-[#F59E0B] whitespace-nowrap">
                          {stu.usn}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap">
                          {stu.name}
                        </td>
                        <td className="py-3 px-4 font-mono text-[#475569] dark:text-[#94A3B8] whitespace-nowrap">
                          Sem {stu.currentSemester} · Sec {stu.section}
                        </td>
                        <td className="py-3 px-4 text-[#475569] dark:text-[#94A3B8] max-w-xs truncate">
                          {stu.archiveReason || 'Archived by administrator'}
                        </td>
                        <td className="py-3 px-4 font-mono text-[#64748B] whitespace-nowrap">
                          {formatFirestoreTimestamp(stu.archivedAt)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {onOpenAcademicProfile && (
                              <button
                                type="button"
                                onClick={() => onOpenAcademicProfile(stu)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#6366F1]/35 bg-[#6366F1]/15 hover:bg-[#6366F1]/25 text-[#4F46E5] dark:text-[#818CF8] font-semibold cursor-pointer"
                              >
                                <GraduationCap className="w-3.5 h-3.5" />
                                Profile
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setViewingRegistered(stu)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#162238] hover:bg-slate-100 dark:hover:bg-[#1E2D4A] text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => setRestoringStudent(stu)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#22C55E]/35 bg-[#22C55E]/15 hover:bg-[#22C55E]/25 text-[#15803D] dark:text-[#22C55E] font-semibold cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              Restore
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {activeTab === 'audit' && isAdmin && (
            filteredLogs.length === 0 ? (
              <div className="p-10 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                No audit log entries recorded yet. Student archival, restoration, and import actions are tracked here.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFC] dark:bg-[#0D1424] border-b border-slate-200 dark:border-slate-800 text-[#475569] dark:text-[#94A3B8]">
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Date &amp; Time</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">USN</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Student</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Action</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Administrator</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
                    {visibleLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-[#162238]/70">
                        <td className="py-3 px-4 font-mono text-[#64748B] whitespace-nowrap">
                          {formatFirestoreTimestamp(log.createdAt)}
                        </td>
                        <td className="py-3 px-4 font-mono font-semibold text-[#4F46E5] dark:text-[#818CF8] whitespace-nowrap">
                          {log.usn}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap">
                          {log.studentName}
                        </td>
                        <td
                          className={`py-3 px-4 font-mono font-semibold uppercase whitespace-nowrap ${
                            log.action === 'archived'
                              ? 'text-[#DC2626] dark:text-[#EF4444]'
                              : log.action === 'restored'
                              ? 'text-[#15803D] dark:text-[#22C55E]'
                              : 'text-[#0891B2] dark:text-[#22D3EE]'
                          }`}
                        >
                          {log.action}
                        </td>
                        <td className="py-3 px-4 text-[#475569] dark:text-[#94A3B8] whitespace-nowrap">
                          {log.adminName} ({log.adminEmail})
                        </td>
                        <td className="py-3 px-4 text-[#475569] dark:text-[#94A3B8] max-w-xs truncate">
                          {log.reason}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {activeTab === 'demo' && (
            filteredDemo.length === 0 ? (
              <div className="p-10 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                No demo students match your current search or filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFC] dark:bg-[#0D1424] border-b border-slate-200 dark:border-slate-800 text-[#475569] dark:text-[#94A3B8]">
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">USN</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Student Name</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Branch / Scheme</th>
                      <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">Sem</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Section</th>
                      <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">CGPA</th>
                      <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">Attendance</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Source</th>
                      <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
                    {visibleDemo.map((stu) => (
                      <tr key={stu.id} className="hover:bg-slate-50 dark:hover:bg-[#162238]/70 transition-colors">
                        <td className="py-3 px-4 font-mono font-semibold text-[#2563EB] dark:text-[#3B82F6] whitespace-nowrap">
                          {stu.usn}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap">
                          {stu.name}
                        </td>
                        <td className="py-3 px-4 text-[#475569] dark:text-[#94A3B8] whitespace-nowrap">
                          {stu.branch} · {stu.scheme}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-[#475569] dark:text-[#94A3B8]">
                          {stu.currentSemester}
                        </td>
                        <td className="py-3 px-4 text-[#475569] dark:text-[#94A3B8] whitespace-nowrap">
                          Section {stu.section}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          {stu.cgpa.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono tabular-nums ${
                            stu.attendance < 75 ? 'text-[#DC2626] dark:text-[#EF4444] font-semibold' : 'text-[#475569] dark:text-[#94A3B8]'
                          }`}
                        >
                          {stu.attendance}%
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-[#64748B] whitespace-nowrap">
                          DEMO DATA
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {onOpenDemoProfile && (
                              <button
                                type="button"
                                onClick={() => onOpenDemoProfile(stu)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#6366F1]/35 bg-[#6366F1]/15 hover:bg-[#6366F1]/25 text-[#4F46E5] dark:text-[#818CF8] font-semibold transition-colors cursor-pointer"
                              >
                                <GraduationCap className="w-3.5 h-3.5" />
                                <span>Profile</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setViewingDemo(stu)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#162238] hover:bg-slate-100 dark:hover:bg-[#1E2D4A] text-[#0F172A] dark:text-[#F8FAFC] transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {/* Pagination */}
          {activeListLength > 0 && (
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800/80 bg-[#F8FAFC] dark:bg-[#0D1424]/70 flex flex-wrap items-center justify-between gap-3 text-xs text-[#475569] dark:text-[#94A3B8]">
              <span className="font-mono tabular-nums">
                Showing {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, activeListLength)} of {activeListLength} · Page{' '}
                {safePage} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#162238] text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#1E2D4A] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#162238] text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#1E2D4A] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Restore Confirmation Dialog */}
      {restoringStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-[#040711]/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Restore Archived Student?
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
              Restore <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{restoringStudent.name}</span> (
              <span className="font-mono text-[#4F46E5] dark:text-[#818CF8]">{restoringStudent.usn}</span>) back to Active Students? Historical academic records remain preserved and this restoration will be logged.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={restoringBusy}
                onClick={() => setRestoringStudent(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#162238] text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#1E2D4A] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={restoringBusy}
                onClick={() => void handleConfirmRestore()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#22C55E] text-[#04120A] text-xs font-bold hover:bg-emerald-400 disabled:opacity-60 cursor-pointer"
              >
                {restoringBusy ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Restoring...
                  </>
                ) : (
                  'Confirm Restore'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <StudentFormModal
        open={formOpen}
        mode={formMode}
        initialStudent={editingStudent}
        existingUsns={allExistingUsns}
        onClose={() => setFormOpen(false)}
        onSubmit={handleFormSubmit}
      />

      <RemoveStudentDbModal
        open={removeDbModalOpen}
        activeStudents={activeStudents}
        onClose={() => setRemoveDbModalOpen(false)}
        onConfirmArchive={handleConfirmArchive}
      />

      <ImportStudentsModal
        open={importModalOpen}
        existingAllUsns={allExistingUsns}
        adminProfile={profile}
        onClose={() => setImportModalOpen(false)}
        onImported={(summary) => {
          setActiveTab('active');
          setStatusBanner(summary);
        }}
      />

      <RegisteredStudentViewModal
        student={viewingRegistered}
        canManage={isAdmin}
        onClose={() => setViewingRegistered(null)}
        onEdit={handleOpenEdit}
        onArchiveRequest={setArchivingStudent}
        onRestoreRequest={setRestoringStudent}
        onOpenAcademicProfile={onOpenAcademicProfile}
      />

      <ArchiveStudentConfirmModal
        student={archivingStudent}
        onCancel={() => setArchivingStudent(null)}
        onConfirm={handleConfirmArchive}
      />

      <StudentDetailModal
        student={viewingDemo}
        onClose={() => setViewingDemo(null)}
        onOpenFullProfile={onOpenDemoProfile}
      />
    </div>
  );
}
