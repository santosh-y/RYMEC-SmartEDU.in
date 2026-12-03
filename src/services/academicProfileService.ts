import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { VTU_2022_CSE_SUBJECTS } from '../data/syntheticVtuData';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  FacultyInterventionRecord,
  InterventionStatus,
  RegisteredStudent,
  SemesterDataSource,
  StudentSemesterRecord,
  StudentSubjectRecord,
  UserProfile,
} from '../types/academic';
import {
  calculateSemesterTotals,
  normalizeSubjectRecord,
} from '../utils/semesterPredictionEngine';

const STUDENTS_COLLECTION = 'students';
const SEMESTERS_SUBCOLLECTION = 'semesters';
const INTERVENTIONS_SUBCOLLECTION = 'interventions';

function mapDocToSemesterRecord(
  id: string,
  data: Record<string, unknown>
): StudentSemesterRecord {
  const rawSubjects = Array.isArray(data.subjects) ? data.subjects : [];
  const subjects: StudentSubjectRecord[] = rawSubjects.map((item) => {
    const s = (item || {}) as Record<string, unknown>;
    const internalMarks = Number(s.internalMarks ?? 0);
    const externalMarks = Number(s.externalMarks ?? 0);
    const totalMarks = Number(s.totalMarks ?? internalMarks + externalMarks);
    const result: 'Pass' | 'Fail' =
      s.result === 'Fail' || externalMarks < 18 || totalMarks < 40 ? 'Fail' : 'Pass';
    return {
      code: String(s.code || ''),
      name: String(s.name || ''),
      credits: Number(s.credits ?? 3),
      internalMarks,
      externalMarks,
      totalMarks,
      attendance: Number(s.attendance ?? data.attendance ?? 75),
      gradePoint: Number(s.gradePoint ?? 0),
      result,
    };
  });

  const dataSource: SemesterDataSource =
    data.dataSource === 'demo-seeded' ? 'demo-seeded' : 'official';

  return {
    id,
    usn: String(data.usn || ''),
    semester: Number(data.semester || Number(id) || 1),
    academicYear: String(data.academicYear || '2025-26'),
    sgpa: Number(data.sgpa ?? 0),
    cgpaAtPoint: Number(data.cgpaAtPoint ?? 0),
    attendance: Number(data.attendance ?? 0),
    backlogs: Number(data.backlogs ?? 0),
    creditsEarned: Number(data.creditsEarned ?? 0),
    dataSource,
    subjects,
    updatedBy: String(data.updatedBy || ''),
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

export function subscribeToStudentSemesters(
  usn: string,
  onUpdate: (semesters: StudentSemesterRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const normalizedUsn = usn.trim().toUpperCase();
  const path = `${STUDENTS_COLLECTION}/${normalizedUsn}/${SEMESTERS_SUBCOLLECTION}`;
  const colRef = collection(db, STUDENTS_COLLECTION, normalizedUsn, SEMESTERS_SUBCOLLECTION);
  const q = query(colRef, orderBy('semester', 'asc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => mapDocToSemesterRecord(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.semester - b.semester);
      onUpdate(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error('Failed to load semester records.'));
      }
    }
  );
}

export interface UpsertSemesterInput {
  semester: number;
  academicYear: string;
  overallAttendance?: number;
  dataSource: SemesterDataSource;
  subjects: Omit<StudentSubjectRecord, 'totalMarks' | 'gradePoint' | 'result'>[];
}

export async function upsertStudentSemesterRecord(
  usn: string,
  input: UpsertSemesterInput,
  existingSemesters: StudentSemesterRecord[],
  adminUid: string
): Promise<void> {
  const normalizedUsn = usn.trim().toUpperCase();
  const sem = Math.max(1, Math.min(8, Math.round(input.semester)));
  const semId = String(sem);
  const path = `${STUDENTS_COLLECTION}/${normalizedUsn}/${SEMESTERS_SUBCOLLECTION}/${semId}`;

  if (input.subjects.length === 0) {
    throw new Error('Add at least one subject to save a semester record.');
  }

  const normalizedSubjects = input.subjects.slice(0, 12).map(normalizeSubjectRecord);
  const priorSemesters = existingSemesters.filter((s) => s.semester < sem);
  const totals = calculateSemesterTotals(normalizedSubjects, priorSemesters);
  const attendance =
    typeof input.overallAttendance === 'number' && !Number.isNaN(input.overallAttendance)
      ? Math.max(0, Math.min(100, Math.round(input.overallAttendance * 10) / 10))
      : totals.avgSubjectAttendance;

  const docRef = doc(db, STUDENTS_COLLECTION, normalizedUsn, SEMESTERS_SUBCOLLECTION, semId);

  try {
    await runTransaction(db, async (tx) => {
      const existingSnap = await tx.get(docRef);
      const basePayload = {
        usn: normalizedUsn,
        semester: sem,
        academicYear: input.academicYear.trim().slice(0, 20) || '2025-26',
        sgpa: totals.sgpa,
        cgpaAtPoint: totals.cgpaAtPoint,
        attendance,
        backlogs: totals.backlogs,
        creditsEarned: totals.creditsEarned,
        dataSource: input.dataSource,
        subjects: normalizedSubjects,
        updatedBy: adminUid,
        updatedAt: serverTimestamp(),
      };

      if (existingSnap.exists()) {
        tx.update(docRef, basePayload);
      } else {
        tx.set(docRef, {
          ...basePayload,
          createdAt: serverTimestamp(),
        });
      }
    });

    // Recompute cgpaAtPoint for any subsequent semesters > sem so timeline CGPA stays consistent
    const laterSemesters = existingSemesters
      .filter((s) => s.semester > sem)
      .sort((a, b) => a.semester - b.semester);
    if (laterSemesters.length > 0) {
      const updatedMap = new Map<number, StudentSemesterRecord>();
      for (const s of existingSemesters) updatedMap.set(s.semester, s);
      updatedMap.set(sem, {
        id: semId,
        usn: normalizedUsn,
        semester: sem,
        academicYear: input.academicYear,
        sgpa: totals.sgpa,
        cgpaAtPoint: totals.cgpaAtPoint,
        attendance,
        backlogs: totals.backlogs,
        creditsEarned: totals.creditsEarned,
        dataSource: input.dataSource,
        subjects: normalizedSubjects,
        updatedBy: adminUid,
      });

      const batch = writeBatch(db);
      for (const later of laterSemesters) {
        const priors = Array.from(updatedMap.values()).filter(
          (item) => item.semester < later.semester
        );
        const recomputed = calculateSemesterTotals(later.subjects, priors);
        const laterRef = doc(
          db,
          STUDENTS_COLLECTION,
          normalizedUsn,
          SEMESTERS_SUBCOLLECTION,
          String(later.semester)
        );
        batch.update(laterRef, {
          cgpaAtPoint: recomputed.cgpaAtPoint,
          updatedBy: adminUid,
          updatedAt: serverTimestamp(),
        });
        updatedMap.set(later.semester, { ...later, cgpaAtPoint: recomputed.cgpaAtPoint });
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteStudentSemesterRecord(usn: string, semester: number): Promise<void> {
  const normalizedUsn = usn.trim().toUpperCase();
  const semId = String(semester);
  const path = `${STUDENTS_COLLECTION}/${normalizedUsn}/${SEMESTERS_SUBCOLLECTION}/${semId}`;
  try {
    await deleteDoc(doc(db, STUDENTS_COLLECTION, normalizedUsn, SEMESTERS_SUBCOLLECTION, semId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function deterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Populates realistic VTU 2022 CSE semester transcripts (Sem 1..student.currentSemester)
 * directly into Firestore so newly registered students can be demonstrated end-to-end.
 * Explicitly tagged with dataSource: 'demo-seeded'.
 */
export async function seedSampleSemestersForStudent(
  student: RegisteredStudent,
  existingSemesters: StudentSemesterRecord[],
  adminUid: string
): Promise<number> {
  const normalizedUsn = student.usn.trim().toUpperCase();
  const existingSet = new Set(existingSemesters.map((s) => s.semester));
  const seedBase = deterministicHash(normalizedUsn);

  // Pick a coherent academic trajectory based on USN hash
  const profileArchetype = seedBase % 5; // 0: struggling/recovering, 1: declining, 2-4: steady/strong
  const runningHistory: StudentSemesterRecord[] = [...existingSemesters];
  let createdCount = 0;

  for (let sem = 1; sem <= student.currentSemester; sem++) {
    if (existingSet.has(sem)) continue;

    const semCatalog = VTU_2022_CSE_SUBJECTS.filter((sub) => sub.semester === sem);
    if (semCatalog.length === 0) continue;

    const batchYearStart = student.admissionYear + Math.floor((sem - 1) / 2);
    const academicYear = `${batchYearStart}-${String((batchYearStart + 1) % 100).padStart(2, '0')}`;

    const subjects = semCatalog.map((sub, idx) => {
      const jitter = ((seedBase >> ((sem + idx) % 16)) & 7) - 3;
      let baseCie = 34;
      let baseSee = 33;
      let baseAtt = 84;

      if (profileArchetype === 0) {
        // Weak early, recovers after Sem 3
        baseCie = sem <= 2 ? 24 : 33;
        baseSee = sem <= 2 ? 21 : 31;
        baseAtt = sem <= 2 ? 69 : 81;
      } else if (profileArchetype === 1) {
        // Strong start, dips in later semesters
        baseCie = sem <= 2 ? 38 : 25;
        baseSee = sem <= 2 ? 36 : 20;
        baseAtt = sem <= 2 ? 88 : 71;
      } else if (profileArchetype === 2) {
        // High achiever
        baseCie = 42;
        baseSee = 41;
        baseAtt = 91;
      } else {
        // Average with occasional borderline subject
        baseCie = 33;
        baseSee = idx === 0 && sem % 2 === 1 ? 22 : 32;
        baseAtt = 82;
      }

      const internalMarks = Math.max(12, Math.min(50, baseCie + jitter));
      const externalMarks = Math.max(11, Math.min(50, baseSee + jitter * 2));
      const attendance = Math.max(55, Math.min(99, baseAtt + jitter * 2));

      return normalizeSubjectRecord({
        code: sub.code,
        name: sub.name,
        credits: sub.credits,
        internalMarks,
        externalMarks,
        attendance,
      });
    });

    const priors = runningHistory.filter((s) => s.semester < sem);
    const totals = calculateSemesterTotals(subjects, priors);

    const docRef = doc(
      db,
      STUDENTS_COLLECTION,
      normalizedUsn,
      SEMESTERS_SUBCOLLECTION,
      String(sem)
    );
    const path = `${STUDENTS_COLLECTION}/${normalizedUsn}/${SEMESTERS_SUBCOLLECTION}/${sem}`;

    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(docRef);
        if (!snap.exists()) {
          tx.set(docRef, {
            usn: normalizedUsn,
            semester: sem,
            academicYear,
            sgpa: totals.sgpa,
            cgpaAtPoint: totals.cgpaAtPoint,
            attendance: totals.avgSubjectAttendance,
            backlogs: totals.backlogs,
            creditsEarned: totals.creditsEarned,
            dataSource: 'demo-seeded',
            subjects,
            updatedBy: adminUid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      });

      runningHistory.push({
        id: String(sem),
        usn: normalizedUsn,
        semester: sem,
        academicYear,
        sgpa: totals.sgpa,
        cgpaAtPoint: totals.cgpaAtPoint,
        attendance: totals.avgSubjectAttendance,
        backlogs: totals.backlogs,
        creditsEarned: totals.creditsEarned,
        dataSource: 'demo-seeded',
        subjects,
        updatedBy: adminUid,
      });
      createdCount += 1;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  return createdCount;
}

export function subscribeToStudentInterventions(
  usn: string,
  onUpdate: (items: FacultyInterventionRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const normalizedUsn = usn.trim().toUpperCase();
  const path = `${STUDENTS_COLLECTION}/${normalizedUsn}/${INTERVENTIONS_SUBCOLLECTION}`;
  const colRef = collection(
    db,
    STUDENTS_COLLECTION,
    normalizedUsn,
    INTERVENTIONS_SUBCOLLECTION
  );
  const q = query(colRef, orderBy('createdAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: FacultyInterventionRecord[] = snapshot.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        const rawStatus = data.status;
        const status: InterventionStatus =
          rawStatus === 'In Progress' ||
          rawStatus === 'Completed' ||
          rawStatus === 'Follow-Up Needed'
            ? rawStatus
            : 'Scheduled';
        return {
          id: d.id,
          usn: String(data.usn || normalizedUsn),
          semester: Number(data.semester || 1),
          counsellingDate: String(data.counsellingDate || ''),
          followUpDate: String(data.followUpDate || ''),
          remarks: String(data.remarks || ''),
          improvementPlan: String(data.improvementPlan || ''),
          status,
          performanceAfter: String(data.performanceAfter || ''),
          facultyUid: String(data.facultyUid || ''),
          facultyName: String(data.facultyName || 'Faculty'),
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        };
      });
      onUpdate(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(
          wrapped instanceof Error ? wrapped : new Error('Failed to load intervention history.')
        );
      }
    }
  );
}

export interface CreateInterventionInput {
  semester: number;
  counsellingDate: string;
  followUpDate: string;
  remarks: string;
  improvementPlan: string;
  status: InterventionStatus;
  performanceAfter: string;
}

export async function createFacultyIntervention(
  usn: string,
  input: CreateInterventionInput,
  profile: UserProfile
): Promise<void> {
  const normalizedUsn = usn.trim().toUpperCase();
  const remarks = input.remarks.trim().slice(0, 600);
  const improvementPlan = input.improvementPlan.trim().slice(0, 600);
  const performanceAfter = input.performanceAfter.trim().slice(0, 400);

  if (remarks.length < 3) {
    throw new Error('Faculty remarks must be at least 3 characters.');
  }
  if (improvementPlan.length < 3) {
    throw new Error('Improvement plan must be at least 3 characters.');
  }
  if (!input.counsellingDate || !input.followUpDate) {
    throw new Error('Counselling date and follow-up date are required.');
  }

  const docId = `int_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`.slice(0, 120);
  const path = `${STUDENTS_COLLECTION}/${normalizedUsn}/${INTERVENTIONS_SUBCOLLECTION}/${docId}`;
  const ref = doc(db, STUDENTS_COLLECTION, normalizedUsn, INTERVENTIONS_SUBCOLLECTION, docId);

  try {
    await runTransaction(db, async (tx) => {
      tx.set(ref, {
        usn: normalizedUsn,
        semester: Math.max(1, Math.min(8, Math.round(input.semester))),
        counsellingDate: input.counsellingDate.trim().slice(0, 20),
        followUpDate: input.followUpDate.trim().slice(0, 20),
        remarks,
        improvementPlan,
        status: input.status,
        performanceAfter,
        facultyUid: profile.uid,
        facultyName: profile.name.trim().slice(0, 120) || 'Faculty',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateFacultyInterventionOutcome(
  usn: string,
  interventionId: string,
  updates: {
    status: InterventionStatus;
    performanceAfter: string;
    followUpDate: string;
  }
): Promise<void> {
  const normalizedUsn = usn.trim().toUpperCase();
  const path = `${STUDENTS_COLLECTION}/${normalizedUsn}/${INTERVENTIONS_SUBCOLLECTION}/${interventionId}`;
  const ref = doc(
    db,
    STUDENTS_COLLECTION,
    normalizedUsn,
    INTERVENTIONS_SUBCOLLECTION,
    interventionId
  );

  try {
    await updateDoc(ref, {
      status: updates.status,
      performanceAfter: updates.performanceAfter.trim().slice(0, 400),
      followUpDate: updates.followUpDate.trim().slice(0, 20),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
