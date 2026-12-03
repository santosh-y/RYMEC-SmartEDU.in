import { VTU_2022_CSE_SUBJECTS } from '../data/syntheticVtuData';
import type {
  RegisteredStudent,
  StudentRecord,
  StudentSemesterRecord,
  StudentSubjectRecord,
} from '../types/academic';
import {
  calculateSemesterTotals,
  normalizeSubjectRecord,
} from './semesterPredictionEngine';

function hashUsnSem(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Converts a synthetic DEMO DATA StudentRecord into StudentSemesterRecord[] (Sem 1..currentSemester)
 * without writing to or mixing with Cloud Firestore records.
 */
export function buildDemoSemesterRecords(student: StudentRecord): StudentSemesterRecord[] {
  const sortedHistory = [...student.semesterHistory].sort((a, b) => a.semester - b.semester);
  const result: StudentSemesterRecord[] = [];
  const seed = hashUsnSem(student.usn);

  for (const semEntry of sortedHistory) {
    let subjects: StudentSubjectRecord[] = [];

    if (semEntry.semester === student.currentSemester && student.subjects.length > 0) {
      subjects = student.subjects.map((s) => ({
        code: s.code,
        name: s.name,
        credits: s.credits,
        internalMarks: s.internalMarks,
        externalMarks: s.externalMarks,
        totalMarks: s.totalMarks,
        attendance: semEntry.attendance,
        gradePoint: s.gradePoint,
        result: s.passed ? 'Pass' : 'Fail',
      }));
    } else {
      const catalog = VTU_2022_CSE_SUBJECTS.filter((c) => c.semester === semEntry.semester);
      const targetAvgMarks = Math.max(30, Math.min(96, (semEntry.sgpa / 10) * 88));
      let remainingBacklogs = semEntry.backlogs;

      subjects = catalog.map((sub, idx) => {
        const offset = ((seed >> ((semEntry.semester + idx) % 16)) & 7) - 3;
        let cie = Math.round(Math.max(14, Math.min(50, targetAvgMarks * 0.48 + offset)));
        let see = Math.round(Math.max(12, Math.min(50, targetAvgMarks * 0.52 - offset)));
        const subAtt = Math.round(Math.max(50, Math.min(99, semEntry.attendance + offset * 2)));

        if (remainingBacklogs > 0 && idx === catalog.length - remainingBacklogs) {
          cie = Math.min(cie, 21);
          see = Math.min(see, 15);
          remainingBacklogs -= 1;
        } else if (semEntry.backlogs === 0 && (cie + see < 40 || see < 18)) {
          see = Math.max(22, see);
          cie = Math.max(22, cie);
        }

        return normalizeSubjectRecord({
          code: sub.code,
          name: sub.name,
          credits: sub.credits,
          internalMarks: cie,
          externalMarks: see,
          attendance: subAtt,
        });
      });
    }

    const priors = result.slice();
    const totals = calculateSemesterTotals(subjects, priors);

    result.push({
      id: String(semEntry.semester),
      usn: student.usn,
      semester: semEntry.semester,
      academicYear: semEntry.academicYear,
      sgpa: semEntry.sgpa,
      cgpaAtPoint: totals.cgpaAtPoint,
      attendance: semEntry.attendance,
      backlogs: semEntry.backlogs,
      creditsEarned: totals.creditsEarned,
      dataSource: 'demo-seeded',
      subjects,
      updatedBy: 'synthetic-demo',
    });
  }

  return result;
}

export function demoStudentToProfileHeader(student: StudentRecord): RegisteredStudent {
  const yearDigits = Number(student.usn.slice(3, 5));
  const admissionYear = !Number.isNaN(yearDigits) && yearDigits >= 18 ? 2000 + yearDigits : 2024;
  return {
    usn: student.usn,
    name: student.name,
    email: `${student.usn.toLowerCase()}@smartedu-demo.edu`,
    phone: '9800000000',
    branch: student.branch,
    scheme: student.scheme,
    admissionYear,
    currentSemester: student.currentSemester,
    section: student.section,
    status: 'active',
    historicalCgpa: student.cgpa,
    historicalSgpa: student.currentSgpa,
    historicalAttendance: student.attendance,
    historicalBacklogs: student.backlogs,
    createdBy: 'synthetic-demo',
  };
}
