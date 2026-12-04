import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  BookOpen,
  BrainCircuit,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Database,
  Loader2,
  Mail,
  Pencil,
  Phone,
  Plus,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  createFacultyIntervention,
  seedSampleSemestersForStudent,
  subscribeToStudentInterventions,
  subscribeToStudentSemesters,
  updateFacultyInterventionOutcome,
  upsertStudentSemesterRecord,
} from '../services/academicProfileService';
import type {
  FacultyInterventionRecord,
  InterventionStatus,
  RegisteredStudent,
  SemesterPredictionRiskLevel,
  StudentRecord,
  StudentSemesterRecord,
  UserProfile,
} from '../types/academic';
import {
  buildDemoSemesterRecords,
  demoStudentToProfileHeader,
} from '../utils/demoStudentProfileAdapter';
import {
  computeStudentAcademicInsights,
  generateAllSemesterPredictions,
} from '../utils/semesterPredictionEngine';
import { SemesterRecordModal } from './SemesterRecordModal';
import { StudentProfileCharts } from './StudentProfileCharts';

function riskTextColor(level: SemesterPredictionRiskLevel): string {
  if (level === 'High Risk') return 'text-[#DC2626] dark:text-[#EF4444]';
  if (level === 'Medium Risk') return 'text-[#B45309] dark:text-[#F59E0B]';
  if (level === 'Low Risk') return 'text-[#15803D] dark:text-[#22C55E]';
  return 'text-[#64748B]';
}

function riskSurfaceStyle(level: SemesterPredictionRiskLevel): string {
  if (level === 'High Risk') return 'border-[#EF4444]/35 bg-[#EF4444]/10 text-[#0F172A] dark:text-[#F8FAFC]';
  if (level === 'Medium Risk') return 'border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#0F172A] dark:text-[#F8FAFC]';
  if (level === 'Low Risk') return 'border-[#22C55E]/35 bg-[#22C55E]/10 text-[#0F172A] dark:text-[#F8FAFC]';
  return 'border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#162238] text-[#475569] dark:text-[#94A3B8]';
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function twoWeeksLaterIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 14);
  return d.toISOString().slice(0, 10);
}

export function StudentAcademicProfilePage({
  student: registeredStudentProp,
  demoStudent,
  profile,
  onBack,
}: {
  student?: RegisteredStudent;
  demoStudent?: StudentRecord;
  profile: UserProfile;
  onBack: () => void;
}) {
  const isDemoMode = Boolean(demoStudent && !registeredStudentProp);
  const student: RegisteredStudent = useMemo(
    () =>
      registeredStudentProp ??
      demoStudentToProfileHeader(demoStudent as StudentRecord),
    [registeredStudentProp, demoStudent]
  );

  const isAdmin = profile.role === 'admin' && !isDemoMode;

  const [firestoreSemesters, setFirestoreSemesters] = useState<StudentSemesterRecord[]>([]);
  const [loadingSemesters, setLoadingSemesters] = useState(!isDemoMode);
  const [interventions, setInterventions] = useState<FacultyInterventionRecord[]>([]);
  const [loadingInterventions, setLoadingInterventions] = useState(!isDemoMode);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [selectedSemester, setSelectedSemester] = useState<number>(student.currentSemester || 1);
  const [semesterModalOpen, setSemesterModalOpen] = useState(false);
  const [editingSemesterNum, setEditingSemesterNum] = useState<number>(student.currentSemester || 1);
  const [seedingBusy, setSeedingBusy] = useState(false);

  // Intervention form state
  const [showInterventionForm, setShowInterventionForm] = useState(false);
  const [intSemester, setIntSemester] = useState<number>(student.currentSemester || 1);
  const [intCounsellingDate, setIntCounsellingDate] = useState(todayIso());
  const [intFollowUpDate, setIntFollowUpDate] = useState(twoWeeksLaterIso());
  const [intRemarks, setIntRemarks] = useState('');
  const [intPlan, setIntPlan] = useState('');
  const [intStatus, setIntStatus] = useState<InterventionStatus>('Scheduled');
  const [intPerformanceAfter, setIntPerformanceAfter] = useState('');
  const [intSaving, setIntSaving] = useState(false);

  // Inline intervention outcome update
  const [updatingIntId, setUpdatingIntId] = useState<string | null>(null);
  const [editIntStatus, setEditIntStatus] = useState<InterventionStatus>('In Progress');
  const [editIntOutcome, setEditIntOutcome] = useState('');
  const [editIntFollowUp, setEditIntFollowUp] = useState('');

  useEffect(() => {
    setSelectedSemester(student.currentSemester || 1);
    setIntSemester(student.currentSemester || 1);
    setStatusMsg(null);
    setErrorMsg(null);
  }, [student.usn, student.currentSemester]);

  useEffect(() => {
    if (isDemoMode) {
      setLoadingSemesters(false);
      setLoadingInterventions(false);
      setInterventions([]);
      return;
    }

    setLoadingSemesters(true);
    setLoadingInterventions(true);

    const unsubSem = subscribeToStudentSemesters(
      student.usn,
      (list) => {
        setFirestoreSemesters(list);
        setLoadingSemesters(false);
      },
      (err) => {
        setErrorMsg(err.message);
        setLoadingSemesters(false);
      }
    );

    const unsubInt = subscribeToStudentInterventions(
      student.usn,
      (list) => {
        setInterventions(list);
        setLoadingInterventions(false);
      },
      (err) => {
        setErrorMsg(err.message);
        setLoadingInterventions(false);
      }
    );

    return () => {
      unsubSem();
      unsubInt();
    };
  }, [student.usn, isDemoMode]);

  const semesters = useMemo(
    () =>
      isDemoMode && demoStudent
        ? buildDemoSemesterRecords(demoStudent)
        : firestoreSemesters,
    [isDemoMode, demoStudent, firestoreSemesters]
  );

  const semesterMap = useMemo(() => {
    const map = new Map<number, StudentSemesterRecord>();
    for (const s of semesters) map.set(s.semester, s);
    return map;
  }, [semesters]);

  const predictions = useMemo(() => generateAllSemesterPredictions(semesters), [semesters]);
  const insights = useMemo(
    () => computeStudentAcademicInsights(semesters, predictions),
    [semesters, predictions]
  );

  // Overall academic summary strictly from semester records
  const summary = useMemo(() => {
    if (semesters.length === 0) {
      return {
        hasData: false,
        overallCgpa: null as number | null,
        latestSgpa: null as number | null,
        latestSemester: null as number | null,
        totalCreditsEarned: null as number | null,
        totalBacklogs: null as number | null,
        averageAttendance: null as number | null,
        overallRiskLevel: 'Unavailable' as SemesterPredictionRiskLevel,
        overallRiskScore: null as number | null,
      };
    }

    const sorted = [...semesters].sort((a, b) => a.semester - b.semester);
    const latest = sorted[sorted.length - 1];
    const totalCreditsEarned = sorted.reduce((acc, s) => acc + s.creditsEarned, 0);
    const totalBacklogs = sorted.reduce((acc, s) => acc + s.backlogs, 0);
    const avgAtt =
      Math.round((sorted.reduce((acc, s) => acc + s.attendance, 0) / sorted.length) * 10) / 10;
    const latestPred = predictions.find((p) => p.semester === latest.semester);

    return {
      hasData: true,
      overallCgpa: latest.cgpaAtPoint,
      latestSgpa: latest.sgpa,
      latestSemester: latest.semester,
      totalCreditsEarned,
      totalBacklogs,
      averageAttendance: avgAtt,
      overallRiskLevel: latestPred?.riskLevel ?? 'Unavailable',
      overallRiskScore: latestPred?.riskScore ?? null,
    };
  }, [semesters, predictions]);

  const selectedSemRecord = semesterMap.get(selectedSemester) || null;
  const selectedPrediction =
    predictions.find((p) => p.semester === selectedSemester) || predictions[0];

  const handleSeedDemoSemesters = async () => {
    setSeedingBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const count = await seedSampleSemestersForStudent(student, semesters, profile.uid);
      if (count > 0) {
        setStatusMsg(
          `Seeded ${count} VTU 2022 demonstration semester record(s) (Sem 1–${student.currentSemester}) in Cloud Firestore.`
        );
      } else {
        setStatusMsg(`Semesters 1–${student.currentSemester} already have Firestore records.`);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to seed sample semester records.');
    } finally {
      setSeedingBusy(false);
    }
  };

  const handleCreateIntervention = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    setIntSaving(true);
    try {
      await createFacultyIntervention(
        student.usn,
        {
          semester: intSemester,
          counsellingDate: intCounsellingDate,
          followUpDate: intFollowUpDate,
          remarks: intRemarks,
          improvementPlan: intPlan,
          status: intStatus,
          performanceAfter: intPerformanceAfter,
        },
        profile
      );
      setIntRemarks('');
      setIntPlan('');
      setIntPerformanceAfter('');
      setShowInterventionForm(false);
      setStatusMsg(`Logged faculty intervention for ${student.usn} in Cloud Firestore.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save intervention.');
    } finally {
      setIntSaving(false);
    }
  };

  const handleUpdateIntervention = async (item: FacultyInterventionRecord) => {
    setErrorMsg(null);
    try {
      await updateFacultyInterventionOutcome(student.usn, item.id, {
        status: editIntStatus,
        performanceAfter: editIntOutcome,
        followUpDate: editIntFollowUp,
      });
      setUpdatingIntId(null);
      setStatusMsg(`Updated intervention record for Semester ${item.semester}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update intervention.');
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Top Navigation & Personal Details Header */}
      <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs dark:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#162238] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#1E2D4A] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#0891B2] dark:text-[#22D3EE]" />
            Back to Workspace
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {isDemoMode && (
              <span className="text-xs font-mono text-[#4F46E5] dark:text-[#818CF8] bg-[#6366F1]/15 border border-[#6366F1]/35 px-3 py-1.5 rounded-xl">
                DEMO DATA · Synthetic VTU 2022 Cohort
              </span>
            )}
            {isAdmin && (
              <>
                {semesters.length < student.currentSemester && (
                  <button
                    type="button"
                    disabled={seedingBusy}
                    onClick={() => void handleSeedDemoSemesters()}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#6366F1]/40 bg-[#6366F1]/15 text-xs font-medium text-[#4F46E5] dark:text-[#818CF8] hover:bg-[#6366F1]/25 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {seedingBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Database className="w-3.5 h-3.5" />
                    )}
                    Seed Sample VTU Records (Sem 1–{student.currentSemester})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setEditingSemesterNum(selectedSemester);
                    setSemesterModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#6366F1] text-white text-xs font-semibold hover:bg-[#5558E6] transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {selectedSemRecord
                    ? `Edit Sem ${selectedSemester} Record`
                    : `Add Sem ${selectedSemester} Record`}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Identity & Personal Details */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pt-3 border-t border-slate-200 dark:border-slate-800/80">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono">
              <span className="font-bold text-[#4F46E5] dark:text-[#818CF8]">{student.usn}</span>
              <span className="text-[#64748B]" aria-hidden="true">|</span>
              <span className="text-[#475569] dark:text-[#94A3B8]">{student.branch}</span>
              <span className="text-[#64748B]" aria-hidden="true">|</span>
              <span className="text-[#475569] dark:text-[#94A3B8]">{student.scheme}</span>
              <span className="text-[#64748B]" aria-hidden="true">|</span>
              <span
                className={`font-semibold uppercase ${
                  isDemoMode
                    ? 'text-[#0891B2] dark:text-[#22D3EE]'
                    : student.status === 'archived'
                    ? 'text-[#B45309] dark:text-[#F59E0B]'
                    : 'text-[#15803D] dark:text-[#22C55E]'
                }`}
              >
                {isDemoMode ? 'DEMO DATA' : student.status}
              </span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-1">
              {student.name}
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1">
              Current Semester {student.currentSemester} · Section {student.section} · Batch{' '}
              <span className="font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">{student.admissionYear}</span>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 bg-[#F8FAFC] dark:bg-[#162238]">
              <span className="text-[#64748B] block">Email Address</span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[#0F172A] dark:text-[#F8FAFC] mt-0.5 break-all">
                <Mail className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                {student.email}
              </span>
            </div>
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 bg-[#F8FAFC] dark:bg-[#162238]">
              <span className="text-[#64748B] block">Phone Number</span>
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">
                <Phone className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                {student.phone}
              </span>
            </div>
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 bg-[#F8FAFC] dark:bg-[#162238]">
              <span className="text-[#64748B] block">Academic Placement</span>
              <span className="font-mono font-semibold text-[#0891B2] dark:text-[#22D3EE] mt-0.5 block">
                Sem {student.currentSemester} · Sec {student.section} ({student.admissionYear})
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Feedback & Errors */}
      {statusMsg && (
        <div
          role="status"
          className="bg-[#22C55E]/10 border border-[#22C55E]/30 rounded-2xl px-4 py-3 flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-200"
        >
          <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#22C55E] shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-2xl px-4 py-3 flex items-center gap-2 text-xs text-red-700 dark:text-red-200"
        >
          <AlertCircle className="w-4 h-4 text-[#DC2626] dark:text-[#EF4444] shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 2. Academic Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-4 shadow-xs dark:shadow-none">
          <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">Overall CGPA</span>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#0891B2] dark:text-[#22D3EE]">
            {summary.overallCgpa !== null ? summary.overallCgpa.toFixed(2) : 'N/A'}
          </div>
          <span className="mt-1 text-[11px] text-[#64748B] block">
            {summary.hasData
              ? `Across ${semesters.length} recorded sem(s)`
              : 'Academic Data Not Available'}
          </span>
        </div>

        <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-4 shadow-xs dark:shadow-none">
          <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">Latest SGPA</span>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#4F46E5] dark:text-[#818CF8]">
            {summary.latestSgpa !== null ? summary.latestSgpa.toFixed(2) : 'N/A'}
          </div>
          <span className="mt-1 text-[11px] text-[#64748B] block">
            {summary.latestSemester !== null
              ? `Semester ${summary.latestSemester} outcome`
              : 'Academic Data Not Available'}
          </span>
        </div>

        <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-4 shadow-xs dark:shadow-none">
          <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">Total Credits Earned</span>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            {summary.totalCreditsEarned !== null ? summary.totalCreditsEarned : 'N/A'}
          </div>
          <span className="mt-1 text-[11px] text-[#64748B] block">
            {summary.hasData ? 'VTU 2022 passed credits' : 'Academic Data Not Available'}
          </span>
        </div>

        <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-4 shadow-xs dark:shadow-none">
          <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">Total Backlogs</span>
          <div
            className={`mt-2 text-2xl font-bold font-mono tabular-nums ${
              summary.totalBacklogs && summary.totalBacklogs > 0 ? 'text-[#DC2626] dark:text-[#EF4444]' : 'text-[#15803D] dark:text-[#22C55E]'
            }`}
          >
            {summary.totalBacklogs !== null ? summary.totalBacklogs : 'N/A'}
          </div>
          <span className="mt-1 text-[11px] text-[#64748B] block">
            {summary.hasData ? 'Failed subjects recorded' : 'Academic Data Not Available'}
          </span>
        </div>

        <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-4 shadow-xs dark:shadow-none">
          <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">Average Attendance</span>
          <div
            className={`mt-2 text-2xl font-bold font-mono tabular-nums ${
              summary.averageAttendance !== null && summary.averageAttendance < 75
                ? 'text-[#DC2626] dark:text-[#EF4444]'
                : 'text-[#0F172A] dark:text-[#F8FAFC]'
            }`}
          >
            {summary.averageAttendance !== null ? `${summary.averageAttendance}%` : 'N/A'}
          </div>
          <span className="mt-1 text-[11px] text-[#64748B] block">
            {summary.hasData ? 'VTU minimum: 75%' : 'Academic Data Not Available'}
          </span>
        </div>

        <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-4 shadow-xs dark:shadow-none">
          <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">Overall Academic Risk</span>
          <div className={`mt-2 text-xl font-bold font-display ${riskTextColor(summary.overallRiskLevel)}`}>
            {summary.overallRiskLevel}
          </div>
          <span className="mt-1 text-[11px] text-[#64748B] block">
            {summary.overallRiskScore !== null
              ? `Score ${summary.overallRiskScore}/100 (Latest Sem)`
              : 'Academic Data Not Available'}
          </span>
        </div>
      </div>

      {/* 3. Semester 1–8 Timeline & Subject-Wise Academic Records */}
      <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5 space-y-5 shadow-xs dark:shadow-none">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Semester-Wise Academic Timeline (Semesters 1–8)
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
              Select any semester to inspect subject-wise CIE, SEE, attendance, SGPA, CGPA, and performance prediction.
            </p>
          </div>
          {loadingSemesters && (
            <span className="inline-flex items-center gap-1.5 text-xs text-[#475569] dark:text-[#94A3B8]">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#6366F1]" />
              Syncing Firestore transcripts...
            </span>
          )}
        </div>

        {/* 8-Semester Selector Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-2.5">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => {
            const rec = semesterMap.get(sem);
            const pred = predictions.find((p) => p.semester === sem);
            const isSelected = selectedSemester === sem;
            return (
              <button
                key={sem}
                type="button"
                onClick={() => setSelectedSemester(sem)}
                className={`text-left rounded-xl border p-3 transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[#6366F1] bg-[#EEF2FF] dark:bg-[#162238] ring-2 ring-[#6366F1]/25'
                    : rec
                    ? 'border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0D1424] hover:bg-slate-100 dark:hover:bg-[#162238]/70 hover:border-slate-300 dark:hover:border-slate-700'
                    : 'border-dashed border-slate-300 dark:border-slate-800 bg-[#F8FAFC]/60 dark:bg-[#0D1424]/40 hover:bg-slate-100 dark:hover:bg-[#162238]/40'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold font-mono text-[#0F172A] dark:text-[#F8FAFC]">Sem {sem}</span>
                  {pred?.available && (
                    <span className={`text-[10px] font-mono font-semibold ${riskTextColor(pred.riskLevel)}`}>
                      {pred.riskLevel.replace(' Risk', '')}
                    </span>
                  )}
                </div>
                {rec ? (
                  <div className="mt-2 space-y-0.5 text-[11px] font-mono tabular-nums">
                    <div className="text-[#0891B2] dark:text-[#22D3EE] font-semibold">SGPA {rec.sgpa.toFixed(2)}</div>
                    <div className="text-[#475569] dark:text-[#94A3B8]">CGPA {rec.cgpaAtPoint.toFixed(2)}</div>
                    <div className={rec.attendance < 75 ? 'text-[#DC2626] dark:text-[#EF4444] font-semibold' : 'text-[#64748B]'}>
                      Att {rec.attendance}% · BL {rec.backlogs}
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 text-[11px] text-[#64748B] leading-snug">
                    Academic Data Not Available
                  </p>
                )}
              </button>
            );
          })}
        </div>

        {/* Selected Semester Subject-Wise Table */}
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-[#F8FAFC]/60 dark:bg-[#0D1424]/50">
          <div className="px-4 py-3 bg-[#F8FAFC] dark:bg-[#0D1424] border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#4F46E5] dark:text-[#818CF8]" />
              <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                Semester {selectedSemester} Subject-Wise Academic Records
              </span>
              {selectedSemRecord && (
                <span className="text-[11px] font-mono text-[#64748B]">
                  · AY {selectedSemRecord.academicYear} ·{' '}
                  {selectedSemRecord.dataSource === 'demo-seeded' ? 'DEMO-SEEDED' : 'OFFICIAL'}
                </span>
              )}
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setEditingSemesterNum(selectedSemester);
                  setSemesterModalOpen(true);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#162238] text-[11px] font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#1E2D4A] cursor-pointer"
              >
                <Pencil className="w-3 h-3 text-[#0891B2] dark:text-[#22D3EE]" />
                {selectedSemRecord ? 'Edit Marks' : 'Add Marks'}
              </button>
            )}
          </div>

          {!selectedSemRecord ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Academic Data Not Available</p>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8] max-w-md mx-auto">
                No Semester {selectedSemester} marks or attendance records exist in Cloud Firestore for{' '}
                <span className="font-mono text-[#4F46E5] dark:text-[#818CF8]">{student.usn}</span>.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] dark:bg-[#0D1424] border-b border-slate-200 dark:border-slate-800 text-[#475569] dark:text-[#94A3B8]">
                    <th className="py-2.5 px-4 font-semibold">Subject Code</th>
                    <th className="py-2.5 px-4 font-semibold">Subject Name</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Credits</th>
                    <th className="py-2.5 px-3 font-semibold text-right">CIE (/50)</th>
                    <th className="py-2.5 px-3 font-semibold text-right">SEE (/50)</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Total (/100)</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Attendance</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
                  {selectedSemRecord.subjects.map((sub) => (
                    <tr key={sub.code} className="hover:bg-slate-100/80 dark:hover:bg-[#162238]/70">
                      <td className="py-2.5 px-4 font-mono font-semibold text-[#4F46E5] dark:text-[#818CF8] whitespace-nowrap">
                        {sub.code}
                      </td>
                      <td className="py-2.5 px-4 text-[#0F172A] dark:text-[#F8FAFC]">{sub.name}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#475569] dark:text-[#94A3B8]">
                        {sub.credits}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#475569] dark:text-[#94A3B8]">
                        {sub.internalMarks}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#475569] dark:text-[#94A3B8]">
                        {sub.externalMarks}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {sub.totalMarks}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono tabular-nums ${
                          sub.attendance < 75 ? 'text-[#DC2626] dark:text-[#EF4444] font-semibold' : 'text-[#475569] dark:text-[#94A3B8]'
                        }`}
                      >
                        {sub.attendance}%
                      </td>
                      <td
                        className={`py-2.5 px-4 text-right font-mono font-semibold ${
                          sub.result === 'Fail' ? 'text-[#DC2626] dark:text-[#EF4444]' : 'text-[#15803D] dark:text-[#22C55E]'
                        }`}
                      >
                        {sub.result}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-[#F1F5F9] dark:bg-[#162238] border-t border-slate-200 dark:border-slate-800 font-mono text-xs">
                    <td colSpan={2} className="py-2.5 px-4 font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      Semester {selectedSemRecord.semester} Summary
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      {selectedSemRecord.creditsEarned} Cr
                    </td>
                    <td colSpan={2} className="py-2.5 px-3 text-right text-[#475569] dark:text-[#94A3B8]">
                      SGPA: <span className="font-bold text-[#4F46E5] dark:text-[#818CF8]">{selectedSemRecord.sgpa.toFixed(2)}</span>
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#475569] dark:text-[#94A3B8]">
                      CGPA: <span className="font-bold text-[#0891B2] dark:text-[#22D3EE]">{selectedSemRecord.cgpaAtPoint.toFixed(2)}</span>
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#475569] dark:text-[#94A3B8]">
                      Att {selectedSemRecord.attendance}%
                    </td>
                    <td
                      className={`py-2.5 px-4 text-right font-semibold ${
                        selectedSemRecord.backlogs > 0 ? 'text-[#DC2626] dark:text-[#EF4444]' : 'text-[#15803D] dark:text-[#22C55E]'
                      }`}
                    >
                      {selectedSemRecord.backlogs} Backlog(s)
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* 4. Interactive Student Performance Graphs (All 6) */}
      <div className="space-y-3">
        <div>
          <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Student Academic Performance Analytics (6 Visual Reports)
          </h3>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
            Generated strictly from persisted academic records for {student.name} ({student.usn}).
          </p>
        </div>
        <StudentProfileCharts
          semesters={semesters}
          predictions={predictions}
          selectedSemester={selectedSemester}
        />
      </div>

      {/* 5. Semester-Wise Performance Prediction (Strict Point-in-Time Isolation) */}
      <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs dark:shadow-none">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#6366F1]/15 border border-[#6366F1]/30 text-[#4F46E5] dark:text-[#818CF8] flex items-center justify-center shrink-0">
              <BrainCircuit className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Semester-Wise Performance Prediction (Point-in-Time Analysis)
              </h3>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
                Each semester&apos;s prediction uses strictly historical &amp; current data up to that semester — future semesters are excluded.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8] bg-[#F8FAFC] dark:bg-[#162238] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700/80 self-start lg:self-auto">
            Demonstration Heuristic Model (No trained ML artifact loaded)
          </span>
        </div>

        {/* Selected Semester Detailed Prediction */}
        <div className={`border rounded-2xl p-5 space-y-4 ${riskSurfaceStyle(selectedPrediction.riskLevel)}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wide text-[#475569] dark:text-[#94A3B8]">
                Semester {selectedPrediction.semester} Prediction
              </span>
              <h4 className={`font-display text-xl font-bold mt-0.5 ${riskTextColor(selectedPrediction.riskLevel)}`}>
                {selectedPrediction.riskLevel}
                {selectedPrediction.riskScore !== null && (
                  <span className="ml-2 font-mono text-base tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                    · Risk Score {selectedPrediction.riskScore}/100
                  </span>
                )}
              </h4>
            </div>
            <span className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8]">
              {selectedPrediction.modelLabel}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-[#0F172A] dark:text-[#F8FAFC]">{selectedPrediction.explanation}</p>

          {selectedPrediction.available && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-3 border-t border-slate-200 dark:border-white/10 text-xs">
              <div>
                <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] block mb-1.5">
                  Point-in-Time Indicators Used (≤ Sem {selectedPrediction.semester})
                </span>
                <ul className="space-y-1 text-[#475569] dark:text-[#94A3B8] font-mono text-[11px]">
                  {selectedPrediction.inputsUsed.map((inp) => (
                    <li key={inp}>• {inp}</li>
                  ))}
                </ul>
              </div>

              <div>
                <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] block mb-1.5">
                  Weak Subjects &amp; Attendance Concerns
                </span>
                {selectedPrediction.weakSubjects.length === 0 &&
                selectedPrediction.attendanceConcerns.length === 0 ? (
                  <p className="text-[#475569] dark:text-[#94A3B8]">No weak subjects or attendance shortages flagged.</p>
                ) : (
                  <ul className="space-y-1 text-[#0F172A] dark:text-[#F8FAFC]">
                    {selectedPrediction.weakSubjects.map((w) => (
                      <li key={w}>• {w}</li>
                    ))}
                    {selectedPrediction.attendanceConcerns.map((a) => (
                      <li key={a}>• {a}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] block mb-1.5">
                  Suggested Faculty Intervention
                </span>
                <p className="text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                  {selectedPrediction.suggestedIntervention}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* All 8 Semesters Prediction Matrix */}
        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl bg-[#F8FAFC]/60 dark:bg-[#0D1424]/50">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F8FAFC] dark:bg-[#0D1424] border-b border-slate-200 dark:border-slate-800 text-[#475569] dark:text-[#94A3B8]">
                <th className="py-2.5 px-4 font-semibold">Semester</th>
                <th className="py-2.5 px-4 font-semibold">Risk Level</th>
                <th className="py-2.5 px-3 font-semibold text-right">Risk Score</th>
                <th className="py-2.5 px-4 font-semibold">Point-in-Time Explanation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
              {predictions.map((pred) => (
                <tr
                  key={pred.semester}
                  onClick={() => setSelectedSemester(pred.semester)}
                  className={`cursor-pointer transition-colors ${
                    selectedSemester === pred.semester ? 'bg-[#6366F1]/15' : 'hover:bg-slate-100/80 dark:hover:bg-[#162238]/70'
                  }`}
                >
                  <td className="py-2.5 px-4 font-mono font-semibold text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap">
                    Semester {pred.semester}
                  </td>
                  <td className={`py-2.5 px-4 font-semibold whitespace-nowrap ${riskTextColor(pred.riskLevel)}`}>
                    {pred.riskLevel}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                    {pred.riskScore !== null ? `${pred.riskScore}/100` : '—'}
                  </td>
                  <td className="py-2.5 px-4 text-[#475569] dark:text-[#94A3B8]">{pred.explanation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 6. Academic Performance Insights & Faculty Recommendations */}
      <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs dark:shadow-none">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#0891B2] dark:text-[#22D3EE]" />
          <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Academic Performance Insights &amp; Faculty Recommendations
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 text-xs">
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 bg-[#F8FAFC] dark:bg-[#162238]">
            <span className="text-[#475569] dark:text-[#94A3B8] flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-[#15803D] dark:text-[#22C55E]" />
              Best &amp; Weakest Semesters
            </span>
            {insights.bestSemester && insights.weakestSemester ? (
              <div className="mt-2 space-y-1 font-mono text-[#0F172A] dark:text-[#F8FAFC]">
                <div>
                  Best: Sem {insights.bestSemester.semester} ({insights.bestSemester.sgpa.toFixed(2)} SGPA)
                </div>
                <div className="text-[#475569] dark:text-[#94A3B8]">
                  Weakest: Sem {insights.weakestSemester.semester} ({insights.weakestSemester.sgpa.toFixed(2)} SGPA)
                </div>
              </div>
            ) : (
              <p className="mt-2 text-[#64748B]">Academic Data Not Available</p>
            )}
          </div>

          <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 bg-[#F8FAFC] dark:bg-[#162238]">
            <span className="text-[#475569] dark:text-[#94A3B8] flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-[#4F46E5] dark:text-[#818CF8]" />
              Strongest &amp; Weakest Subjects
            </span>
            {insights.strongestSubject && insights.weakestSubject ? (
              <div className="mt-2 space-y-1 text-[#0F172A] dark:text-[#F8FAFC]">
                <div>
                  Strongest: <span className="font-mono font-semibold text-[#15803D] dark:text-[#22C55E]">{insights.strongestSubject.code}</span> (
                  {insights.strongestSubject.totalMarks}/100, Sem {insights.strongestSubject.semester})
                </div>
                <div className="text-[#475569] dark:text-[#94A3B8]">
                  Weakest: <span className="font-mono font-semibold text-[#B45309] dark:text-[#F59E0B]">{insights.weakestSubject.code}</span> (
                  {insights.weakestSubject.totalMarks}/100, Sem {insights.weakestSubject.semester})
                </div>
              </div>
            ) : (
              <p className="mt-2 text-[#64748B]">Academic Data Not Available</p>
            )}
          </div>

          <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 bg-[#F8FAFC] dark:bg-[#162238]">
            <span className="text-[#475569] dark:text-[#94A3B8] flex items-center gap-1.5">
              <TrendingDown className="w-3.5 h-3.5 text-[#0891B2] dark:text-[#22D3EE]" />
              SGPA &amp; Attendance Trend
            </span>
            <div className="mt-2 space-y-1 text-[#0F172A] dark:text-[#F8FAFC]">
              <div>{insights.sgpaChange ? insights.sgpaChange.label : 'Need ≥2 semesters for SGPA delta'}</div>
              <div className="text-[#475569] dark:text-[#94A3B8]">
                {insights.attendanceChange
                  ? insights.attendanceChange.label
                  : 'Need ≥2 semesters for attendance delta'}
              </div>
            </div>
          </div>

          <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 bg-[#F8FAFC] dark:bg-[#162238]">
            <span className="text-[#475569] dark:text-[#94A3B8] block">Backlog &amp; Risk Trajectory</span>
            <div className="mt-2 space-y-1 text-[#0F172A] dark:text-[#F8FAFC]">
              <div>{insights.backlogHistorySummary}</div>
              <div className="text-[#475569] dark:text-[#94A3B8]">{insights.riskTrendSummary}</div>
            </div>
          </div>
        </div>

        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-[#F8FAFC] dark:bg-[#0D1424]/70">
          <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] block mb-1.5">
            Actionable Faculty Recommendations
          </span>
          <ul className="space-y-1.5 text-xs text-[#475569] dark:text-[#94A3B8]">
            {insights.recommendations.map((rec, i) => (
              <li key={i}>• {rec}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* 7. Persistent Faculty Intervention History */}
      <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs dark:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ClipboardCheck className="w-4 h-4 text-[#4F46E5] dark:text-[#818CF8]" />
            <div>
              <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Faculty Intervention History
              </h3>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                Persistent counselling logs, improvement plans, follow-up dates, and post-intervention outcomes.
              </p>
            </div>
          </div>
          {!isDemoMode && (
            <button
              type="button"
              onClick={() => setShowInterventionForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#6366F1] text-white text-xs font-semibold hover:bg-[#5558E6] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {showInterventionForm ? 'Close Form' : 'Log Faculty Intervention'}
            </button>
          )}
        </div>

        {showInterventionForm && (
          <form
            onSubmit={handleCreateIntervention}
            className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-[#F8FAFC] dark:bg-[#162238] p-4 space-y-4 text-xs"
          >
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">Target Semester</label>
                <select
                  value={intSemester}
                  onChange={(e) => setIntSemester(Number(e.target.value))}
                  className="w-full h-9 px-2.5 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                    <option key={s} value={s}>
                      Semester {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">Counselling Date</label>
                <input
                  type="date"
                  required
                  value={intCounsellingDate}
                  onChange={(e) => setIntCounsellingDate(e.target.value)}
                  className="w-full h-9 px-2.5 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">Follow-Up Date</label>
                <input
                  type="date"
                  required
                  value={intFollowUpDate}
                  onChange={(e) => setIntFollowUpDate(e.target.value)}
                  className="w-full h-9 px-2.5 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">Status</label>
                <select
                  value={intStatus}
                  onChange={(e) => setIntStatus(e.target.value as InterventionStatus)}
                  className="w-full h-9 px-2.5 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  <option value="Scheduled">Scheduled</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Follow-Up Needed">Follow-Up Needed</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">
                  Faculty Remarks <span className="text-[#DC2626] dark:text-[#EF4444]">*</span>
                </label>
                <textarea
                  rows={2}
                  required
                  minLength={3}
                  maxLength={600}
                  value={intRemarks}
                  onChange={(e) => setIntRemarks(e.target.value)}
                  placeholder="Observations on attendance, CIE performance, or weak concepts..."
                  className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">
                  Improvement Plan <span className="text-[#DC2626] dark:text-[#EF4444]">*</span>
                </label>
                <textarea
                  rows={2}
                  required
                  minLength={3}
                  maxLength={600}
                  value={intPlan}
                  onChange={(e) => setIntPlan(e.target.value)}
                  placeholder="Remedial tutorials, attendance recovery targets, parent meeting..."
                  className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B]"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">
                Performance After Intervention (Optional)
              </label>
              <input
                type="text"
                maxLength={400}
                value={intPerformanceAfter}
                onChange={(e) => setIntPerformanceAfter(e.target.value)}
                placeholder="e.g., Attendance improved from 68% to 78%; cleared CIE-2 test"
                className="w-full h-9 px-3 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B]"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowInterventionForm(false)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111B2E] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={intSaving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6366F1] text-white font-semibold hover:bg-[#5558E6] disabled:opacity-60 cursor-pointer"
              >
                {intSaving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Intervention Log'
                )}
              </button>
            </div>
          </form>
        )}

        {isDemoMode ? (
          <div className="border border-dashed border-slate-300 dark:border-slate-800 rounded-xl p-6 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
            This is a synthetic DEMO DATA student profile. Register this student in Student Management to store persistent Cloud Firestore faculty intervention logs.
          </div>
        ) : loadingInterventions ? (
          <div className="p-6 flex items-center justify-center gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
            <Loader2 className="w-4 h-4 animate-spin text-[#6366F1]" />
            Loading faculty intervention records...
          </div>
        ) : interventions.length === 0 ? (
          <div className="border border-dashed border-slate-300 dark:border-slate-800 rounded-xl p-6 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
            No faculty counselling or intervention logs recorded yet for {student.usn}. Click &ldquo;Log Faculty Intervention&rdquo; to create the first persistent record.
          </div>
        ) : (
          <div className="space-y-3">
            {interventions.map((item) => {
              const canUpdate = isAdmin || item.facultyUid === profile.uid;
              const isEditingThis = updatingIntId === item.id;

              return (
                <div key={item.id} className="border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0D1424]/70 rounded-xl p-4 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 font-mono">
                      <span className="font-semibold text-[#4F46E5] dark:text-[#818CF8]">Semester {item.semester}</span>
                      <span className="text-[#64748B]">·</span>
                      <span className="inline-flex items-center gap-1 text-[#475569] dark:text-[#94A3B8]">
                        <Calendar className="w-3 h-3" />
                        Counselled: {item.counsellingDate}
                      </span>
                      <span className="text-[#64748B]">·</span>
                      <span className="text-[#475569] dark:text-[#94A3B8]">Follow-up: {item.followUpDate}</span>
                      <span className="text-[#64748B]">·</span>
                      <span className="text-[#64748B]">By {item.facultyName}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`font-mono font-semibold ${
                          item.status === 'Completed'
                            ? 'text-[#15803D] dark:text-[#22C55E]'
                            : item.status === 'Follow-Up Needed'
                            ? 'text-[#DC2626] dark:text-[#EF4444]'
                            : 'text-[#B45309] dark:text-[#F59E0B]'
                        }`}
                      >
                        {item.status}
                      </span>
                      {canUpdate && !isEditingThis && (
                        <button
                          type="button"
                          onClick={() => {
                            setUpdatingIntId(item.id);
                            setEditIntStatus(item.status);
                            setEditIntOutcome(item.performanceAfter);
                            setEditIntFollowUp(item.followUpDate);
                          }}
                          className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#162238] text-[11px] text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#1E2D4A] cursor-pointer"
                        >
                          Update Outcome
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                    <div>
                      <span className="text-[#64748B] block">Faculty Remarks</span>
                      <p className="text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">{item.remarks}</p>
                    </div>
                    <div>
                      <span className="text-[#64748B] block">Improvement Plan</span>
                      <p className="text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">{item.improvementPlan}</p>
                    </div>
                    <div>
                      <span className="text-[#64748B] block">Performance After Intervention</span>
                      <p className="text-[#475569] dark:text-[#94A3B8] mt-0.5">
                        {item.performanceAfter || 'Pending follow-up evaluation'}
                      </p>
                    </div>
                  </div>

                  {isEditingThis && (
                    <div className="pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
                      <div>
                        <label className="block text-[11px] text-[#475569] dark:text-[#94A3B8] mb-1">Status</label>
                        <select
                          value={editIntStatus}
                          onChange={(e) => setEditIntStatus(e.target.value as InterventionStatus)}
                          className="w-full h-8 px-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-[#162238] text-[#0F172A] dark:text-[#F8FAFC]"
                        >
                          <option value="Scheduled">Scheduled</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Follow-Up Needed">Follow-Up Needed</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#475569] dark:text-[#94A3B8] mb-1">Follow-Up Date</label>
                        <input
                          type="date"
                          value={editIntFollowUp}
                          onChange={(e) => setEditIntFollowUp(e.target.value)}
                          className="w-full h-8 px-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-[#162238] text-[#0F172A] dark:text-[#F8FAFC]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#475569] dark:text-[#94A3B8] mb-1">Outcome / Performance After</label>
                        <input
                          type="text"
                          value={editIntOutcome}
                          onChange={(e) => setEditIntOutcome(e.target.value)}
                          placeholder="Observed improvement..."
                          className="w-full h-8 px-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-[#162238] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B]"
                        />
                      </div>
                      <div className="flex gap-1.5 justify-end">
                        <button
                          type="button"
                          onClick={() => setUpdatingIntId(null)}
                          className="h-8 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#162238] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleUpdateIntervention(item)}
                          className="h-8 px-3 rounded-lg bg-[#6366F1] text-white font-semibold hover:bg-[#5558E6] cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Admin Modal for Adding/Editing Semester Records */}
      <SemesterRecordModal
        open={semesterModalOpen}
        usn={student.usn}
        initialSemester={editingSemesterNum}
        existingSemesters={semesters}
        onClose={() => setSemesterModalOpen(false)}
        onSave={async (payload) => {
          await upsertStudentSemesterRecord(student.usn, payload, semesters, profile.uid);
          setSelectedSemester(payload.semester);
          setStatusMsg(
            `Saved Semester ${payload.semester} academic record for ${student.usn} in Cloud Firestore.`
          );
        }}
      />
    </div>
  );
}
