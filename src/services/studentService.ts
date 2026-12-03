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
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  RegisteredStudent,
  SectionCode,
  StudentAuditLogEntry,
  StudentFormInput,
  StudentStatus,
  UserProfile,
  UserRole,
} from '../types/academic';

const STUDENTS_COLLECTION = 'students';
const AUDIT_LOGS_COLLECTION = 'studentAuditLogs';
const USN_PATTERN = /^[A-Z0-9]{6,20}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9+\-\s]{10,15}$/;

export class DuplicateUsnError extends Error {
  constructor(usn: string) {
    super(`A student with USN ${usn} is already registered.`);
    this.name = 'DuplicateUsnError';
  }
}

export interface StudentValidationErrors {
  usn?: string;
  name?: string;
  email?: string;
  phone?: string;
  admissionYear?: string;
  currentSemester?: string;
  section?: string;
}

export function normalizeUsn(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

export function validateStudentInput(input: StudentFormInput): StudentValidationErrors {
  const errors: StudentValidationErrors = {};
  const usn = normalizeUsn(input.usn);
  const name = input.name.trim();
  const email = input.email.trim();
  const phone = input.phone.trim();
  const digitsOnly = phone.replace(/\D/g, '');
  const admissionYear = Number(input.admissionYear);
  const semester = Number(input.currentSemester);

  if (!usn) {
    errors.usn = 'USN is required.';
  } else if (!USN_PATTERN.test(usn)) {
    errors.usn = 'USN must be 6–20 uppercase alphanumeric characters (e.g., 1VT24CS001).';
  }

  if (!name || name.length < 2) {
    errors.name = 'Student name must be at least 2 characters.';
  } else if (name.length > 120) {
    errors.name = 'Student name cannot exceed 120 characters.';
  }

  if (!email) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    errors.email = 'Enter a valid email address.';
  }

  if (!phone) {
    errors.phone = 'Phone number is required.';
  } else if (!PHONE_PATTERN.test(phone) || digitsOnly.length < 10 || digitsOnly.length > 13) {
    errors.phone = 'Enter a valid 10–13 digit phone number.';
  }

  if (!Number.isInteger(admissionYear) || admissionYear < 2018 || admissionYear > 2030) {
    errors.admissionYear = 'Admission year must be between 2018 and 2030.';
  }

  if (!Number.isInteger(semester) || semester < 1 || semester > 8) {
    errors.currentSemester = 'Current semester must be between 1 and 8.';
  }

  if (!['A', 'B', 'C'].includes(input.section)) {
    errors.section = 'Section must be A, B, or C.';
  }

  return errors;
}

function mapDocToStudent(id: string, data: Record<string, unknown>): RegisteredStudent {
  const sec = data.section;
  const section: SectionCode = sec === 'B' || sec === 'C' ? sec : 'A';
  const status: StudentStatus = data.status === 'archived' ? 'archived' : 'active';
  return {
    usn: String(data.usn || id),
    name: String(data.name || ''),
    email: String(data.email || ''),
    phone: String(data.phone || ''),
    branch: 'CSE',
    scheme: 'VTU 2022',
    admissionYear: Number(data.admissionYear || 2024),
    currentSemester: Number(data.currentSemester || 1),
    section,
    status,
    archiveReason: typeof data.archiveReason === 'string' ? data.archiveReason : undefined,
    archivedBy: typeof data.archivedBy === 'string' ? data.archivedBy : undefined,
    archivedAt: data.archivedAt,
    restoredBy: typeof data.restoredBy === 'string' ? data.restoredBy : undefined,
    restoredAt: data.restoredAt,
    historicalCgpa:
      typeof data.historicalCgpa === 'number' ? data.historicalCgpa : undefined,
    historicalSgpa:
      typeof data.historicalSgpa === 'number' ? data.historicalSgpa : undefined,
    historicalAttendance:
      typeof data.historicalAttendance === 'number' ? data.historicalAttendance : undefined,
    historicalBacklogs:
      typeof data.historicalBacklogs === 'number' ? data.historicalBacklogs : undefined,
    createdBy: String(data.createdBy || ''),
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

export function subscribeToRegisteredStudents(
  role: UserRole,
  assignedSections: SectionCode[],
  onUpdate: (students: RegisteredStudent[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (role === 'faculty' && assignedSections.length === 0) {
    onUpdate([]);
    return () => undefined;
  }

  const colRef = collection(db, STUDENTS_COLLECTION);
  const q =
    role === 'admin'
      ? query(colRef, orderBy('usn', 'asc'))
      : query(colRef, where('section', 'in', assignedSections.slice(0, 3)));

  return onSnapshot(
    q,
    (snapshot) => {
      const records = snapshot.docs
        .map((d) => mapDocToStudent(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.usn.localeCompare(b.usn));
      onUpdate(records);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, STUDENTS_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error('Failed to load students.'));
      }
    }
  );
}

export function subscribeToStudentAuditLogs(
  onUpdate: (logs: StudentAuditLogEntry[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, AUDIT_LOGS_COLLECTION),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const logs: StudentAuditLogEntry[] = snapshot.docs.map((d) => {
        const data = d.data();
        const rawAction = data.action;
        const action: StudentAuditLogEntry['action'] =
          rawAction === 'restored' || rawAction === 'imported' ? rawAction : 'archived';
        return {
          id: d.id,
          usn: String(data.usn || ''),
          studentName: String(data.studentName || ''),
          action,
          reason: String(data.reason || ''),
          adminUid: String(data.adminUid || ''),
          adminName: String(data.adminName || ''),
          adminEmail: String(data.adminEmail || ''),
          createdAt: data.createdAt,
        };
      });
      onUpdate(logs);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, AUDIT_LOGS_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error('Failed to load audit logs.'));
      }
    }
  );
}

export async function createStudentRecord(
  input: StudentFormInput,
  adminUid: string
): Promise<RegisteredStudent> {
  const errors = validateStudentInput(input);
  if (Object.keys(errors).length > 0) {
    const firstMsg = Object.values(errors)[0] || 'Invalid student registration details.';
    throw new Error(firstMsg);
  }

  const usn = normalizeUsn(input.usn);
  const path = `${STUDENTS_COLLECTION}/${usn}`;
  const ref = doc(db, STUDENTS_COLLECTION, usn);

  const payload = {
    usn,
    name: input.name.trim().slice(0, 120),
    email: input.email.trim().toLowerCase().slice(0, 254),
    phone: input.phone.trim().slice(0, 15),
    branch: 'CSE' as const,
    scheme: 'VTU 2022' as const,
    admissionYear: Number(input.admissionYear),
    currentSemester: Number(input.currentSemester),
    section: input.section,
    status: 'active' as const,
    createdBy: adminUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await runTransaction(db, async (tx) => {
      const existingSnap = await tx.get(ref);
      if (existingSnap.exists()) {
        throw new DuplicateUsnError(usn);
      }
      tx.set(ref, payload);
    });
  } catch (error) {
    if (error instanceof DuplicateUsnError) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    ...payload,
  };
}

export async function updateStudentRecord(
  originalUsn: string,
  input: StudentFormInput,
  adminUid: string
): Promise<void> {
  const errors = validateStudentInput(input);
  if (Object.keys(errors).length > 0) {
    const firstMsg = Object.values(errors)[0] || 'Invalid student details.';
    throw new Error(firstMsg);
  }

  const nextUsn = normalizeUsn(input.usn);
  const oldUsn = normalizeUsn(originalUsn);

  if (nextUsn === oldUsn) {
    const path = `${STUDENTS_COLLECTION}/${oldUsn}`;
    try {
      await updateDoc(doc(db, STUDENTS_COLLECTION, oldUsn), {
        name: input.name.trim().slice(0, 120),
        email: input.email.trim().toLowerCase().slice(0, 254),
        phone: input.phone.trim().slice(0, 15),
        branch: 'CSE',
        scheme: 'VTU 2022',
        admissionYear: Number(input.admissionYear),
        currentSemester: Number(input.currentSemester),
        section: input.section,
        status: 'active',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
    return;
  }

  const oldRef = doc(db, STUDENTS_COLLECTION, oldUsn);
  const newRef = doc(db, STUDENTS_COLLECTION, nextUsn);
  const path = `${STUDENTS_COLLECTION}/${nextUsn}`;

  try {
    await runTransaction(db, async (tx) => {
      const targetSnap = await tx.get(newRef);
      if (targetSnap.exists()) {
        throw new DuplicateUsnError(nextUsn);
      }
      tx.set(newRef, {
        usn: nextUsn,
        name: input.name.trim().slice(0, 120),
        email: input.email.trim().toLowerCase().slice(0, 254),
        phone: input.phone.trim().slice(0, 15),
        branch: 'CSE',
        scheme: 'VTU 2022',
        admissionYear: Number(input.admissionYear),
        currentSemester: Number(input.currentSemester),
        section: input.section,
        status: 'active',
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      tx.delete(oldRef);
    });
  } catch (error) {
    if (error instanceof DuplicateUsnError) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function buildAuditDocId(usn: string, action: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${usn}_${action}_${Date.now()}_${rand}`.slice(0, 120);
}

/**
 * Soft-delete / archive a student record while preserving historical academic fields
 * and appending an immutable audit log entry in Firestore.
 */
export async function archiveStudentRecord(
  student: RegisteredStudent,
  adminProfile: UserProfile,
  reason: string
): Promise<void> {
  const safeReason = reason.trim().slice(0, 300);
  if (safeReason.length < 3) {
    throw new Error('Please provide a reason for removing/archiving this student (min 3 characters).');
  }

  const usn = normalizeUsn(student.usn);
  const studentRef = doc(db, STUDENTS_COLLECTION, usn);
  const logId = buildAuditDocId(usn, 'archived');
  const logRef = doc(db, AUDIT_LOGS_COLLECTION, logId);

  const batch = writeBatch(db);
  batch.update(studentRef, {
    status: 'archived',
    archiveReason: safeReason,
    archivedBy: adminProfile.uid,
    archivedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(logRef, {
    usn,
    studentName: student.name.trim().slice(0, 120),
    action: 'archived',
    reason: safeReason,
    adminUid: adminProfile.uid,
    adminName: adminProfile.name.trim().slice(0, 120) || 'Administrator',
    adminEmail: adminProfile.email.trim().slice(0, 254),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${STUDENTS_COLLECTION}/${usn}`);
  }
}

/**
 * Restore an archived student record back to the active roster and log the restoration.
 */
export async function restoreStudentRecord(
  student: RegisteredStudent,
  adminProfile: UserProfile,
  reason = 'Restored to active student roster'
): Promise<void> {
  const safeReason = reason.trim().slice(0, 300) || 'Restored to active student roster';
  const usn = normalizeUsn(student.usn);
  const studentRef = doc(db, STUDENTS_COLLECTION, usn);
  const logId = buildAuditDocId(usn, 'restored');
  const logRef = doc(db, AUDIT_LOGS_COLLECTION, logId);

  const batch = writeBatch(db);
  batch.update(studentRef, {
    status: 'active',
    restoredBy: adminProfile.uid,
    restoredAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(logRef, {
    usn,
    studentName: student.name.trim().slice(0, 120),
    action: 'restored',
    reason: safeReason,
    adminUid: adminProfile.uid,
    adminName: adminProfile.name.trim().slice(0, 120) || 'Administrator',
    adminEmail: adminProfile.email.trim().slice(0, 254),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${STUDENTS_COLLECTION}/${usn}`);
  }
}

/**
 * Import unique student records into Firestore while preventing duplicates against
 * both existing database records (active or archived) and duplicate rows within the file.
 */
export async function importUniqueStudentsBatch(
  rows: StudentFormInput[],
  existingAllUsns: string[],
  adminProfile: UserProfile
): Promise<{
  importedCount: number;
  skippedDuplicateUsns: string[];
  invalidRows: { usn: string; error: string }[];
}> {
  const seenUsns = new Set(existingAllUsns.map((u) => normalizeUsn(u)));
  const skippedDuplicateUsns: string[] = [];
  const invalidRows: { usn: string; error: string }[] = [];
  const validToImport: StudentFormInput[] = [];

  for (const row of rows) {
    const normalized = normalizeUsn(row.usn);
    const errors = validateStudentInput({ ...row, usn: normalized });
    if (Object.keys(errors).length > 0) {
      invalidRows.push({
        usn: normalized || '(Blank USN)',
        error: Object.values(errors)[0] || 'Invalid fields',
      });
      continue;
    }

    if (seenUsns.has(normalized)) {
      skippedDuplicateUsns.push(normalized);
      continue;
    }

    seenUsns.add(normalized);
    validToImport.push({ ...row, usn: normalized });
  }

  // Commit in chunks of 200 pairs (400 operations < 500 Firestore batch limit)
  for (let i = 0; i < validToImport.length; i += 200) {
    const slice = validToImport.slice(i, i + 200);
    const batch = writeBatch(db);

    for (const item of slice) {
      const studentRef = doc(db, STUDENTS_COLLECTION, item.usn);
      const logId = buildAuditDocId(item.usn, 'imported');
      const logRef = doc(db, AUDIT_LOGS_COLLECTION, logId);

      batch.set(studentRef, {
        usn: item.usn,
        name: item.name.trim().slice(0, 120),
        email: item.email.trim().toLowerCase().slice(0, 254),
        phone: item.phone.trim().slice(0, 15),
        branch: 'CSE',
        scheme: 'VTU 2022',
        admissionYear: Number(item.admissionYear),
        currentSemester: Number(item.currentSemester),
        section: item.section,
        status: 'active',
        createdBy: adminProfile.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(logRef, {
        usn: item.usn,
        studentName: item.name.trim().slice(0, 120),
        action: 'imported',
        reason: 'Imported from validated student spreadsheet',
        adminUid: adminProfile.uid,
        adminName: adminProfile.name.trim().slice(0, 120) || 'Administrator',
        adminEmail: adminProfile.email.trim().slice(0, 254),
        createdAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, STUDENTS_COLLECTION);
    }
  }

  return {
    importedCount: validToImport.length,
    skippedDuplicateUsns,
    invalidRows,
  };
}

export async function permanentlyDeleteStudentRecord(usn: string): Promise<void> {
  const normalized = normalizeUsn(usn);
  const path = `${STUDENTS_COLLECTION}/${normalized}`;
  try {
    await deleteDoc(doc(db, STUDENTS_COLLECTION, normalized));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function downloadStudentTemplateCsv(): void {
  const headers = [
    'USN',
    'Student Name',
    'Email',
    'Phone Number',
    'Branch',
    'VTU Scheme',
    'Admission Year',
    'Current Semester',
    'Section',
  ];

  const sampleRows = [
    [
      '1VT25CS001',
      'Aarav Sharma',
      'aarav.sharma@college.edu',
      '9876543210',
      'CSE',
      'VTU 2022',
      '2025',
      '3',
      'A',
    ],
    [
      '1VT25CS002',
      'Ananya Kulkarni',
      'ananya.k@college.edu',
      '9845012345',
      'CSE',
      'VTU 2022',
      '2025',
      '3',
      'B',
    ],
  ];

  const csvContent = [
    headers.join(','),
    ...sampleRows.map((row) => row.map((cell) => `"${cell}"`).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'smartedu-vtu2022-student-upload-template.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
