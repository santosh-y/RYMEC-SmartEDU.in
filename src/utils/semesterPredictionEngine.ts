import type {
  SemesterPredictionRiskLevel,
  SemesterRiskPrediction,
  StudentAcademicInsights,
  StudentSemesterRecord,
  StudentSubjectRecord,
} from '../types/academic';

export const HEURISTIC_MODEL_LABEL =
  'Demonstration Heuristic Model (No trained ML model artifact loaded)';

export function computeVtuGradePoint(
  totalMarks: number,
  externalMarks: number
): { gradePoint: number; result: 'Pass' | 'Fail' } {
  if (externalMarks < 18 || totalMarks < 40) {
    return { gradePoint: 0, result: 'Fail' };
  }
  if (totalMarks >= 90) return { gradePoint: 10, result: 'Pass' };
  if (totalMarks >= 80) return { gradePoint: 9, result: 'Pass' };
  if (totalMarks >= 70) return { gradePoint: 8, result: 'Pass' };
  if (totalMarks >= 60) return { gradePoint: 7, result: 'Pass' };
  if (totalMarks >= 55) return { gradePoint: 6, result: 'Pass' };
  if (totalMarks >= 50) return { gradePoint: 5, result: 'Pass' };
  return { gradePoint: 4, result: 'Pass' };
}

export function normalizeSubjectRecord(
  sub: Omit<StudentSubjectRecord, 'totalMarks' | 'gradePoint' | 'result'>
): StudentSubjectRecord {
  const internalMarks = Math.max(0, Math.min(50, Math.round(sub.internalMarks)));
  const externalMarks = Math.max(0, Math.min(50, Math.round(sub.externalMarks)));
  const totalMarks = internalMarks + externalMarks;
  const attendance = Math.max(0, Math.min(100, Math.round(sub.attendance)));
  const credits = Math.max(1, Math.min(10, Math.round(sub.credits)));
  const { gradePoint, result } = computeVtuGradePoint(totalMarks, externalMarks);

  return {
    code: sub.code.trim().toUpperCase(),
    name: sub.name.trim(),
    credits,
    internalMarks,
    externalMarks,
    totalMarks,
    attendance,
    gradePoint,
    result,
  };
}

export function calculateSemesterTotals(
  subjects: StudentSubjectRecord[],
  priorSemesters: Pick<StudentSemesterRecord, 'semester' | 'sgpa' | 'subjects' | 'creditsEarned'>[]
): {
  sgpa: number;
  cgpaAtPoint: number;
  backlogs: number;
  creditsEarned: number;
  avgSubjectAttendance: number;
} {
  let totalCreditsAttempted = 0;
  let weightedPoints = 0;
  let creditsEarned = 0;
  let backlogs = 0;
  let attSum = 0;

  for (const sub of subjects) {
    totalCreditsAttempted += sub.credits;
    weightedPoints += sub.credits * sub.gradePoint;
    attSum += sub.attendance;
    if (sub.result === 'Pass') {
      creditsEarned += sub.credits;
    } else {
      backlogs += 1;
    }
  }

  const sgpa =
    totalCreditsAttempted > 0
      ? Math.round((weightedPoints / totalCreditsAttempted) * 100) / 100
      : 0;

  const avgSubjectAttendance =
    subjects.length > 0 ? Math.round((attSum / subjects.length) * 10) / 10 : 0;

  // Cumulative CGPA across prior semesters + current semester
  let allCredits = totalCreditsAttempted;
  let allWeighted = weightedPoints;
  for (const prev of priorSemesters) {
    const prevCreds =
      prev.subjects && prev.subjects.length > 0
        ? prev.subjects.reduce((acc, s) => acc + s.credits, 0)
        : Math.max(1, prev.creditsEarned || 14);
    allCredits += prevCreds;
    allWeighted += prev.sgpa * prevCreds;
  }

  const cgpaAtPoint =
    allCredits > 0 ? Math.round((allWeighted / allCredits) * 100) / 100 : sgpa;

  return {
    sgpa,
    cgpaAtPoint,
    backlogs,
    creditsEarned,
    avgSubjectAttendance,
  };
}

/**
 * STRICT POINT-IN-TIME PREDICTION ENGINE
 * For any target semester k (1..8), filters out all records > k BEFORE computing features.
 * Future semester marks, SGPA, CGPA, and attendance are mathematically inaccessible here.
 */
export function predictRiskForSemester(
  targetSemester: number,
  allSemesterRecords: StudentSemesterRecord[]
): SemesterRiskPrediction {
  // Isolate strictly historical + current data up to targetSemester
  const recordsUpToTarget = allSemesterRecords
    .filter((rec) => rec.semester >= 1 && rec.semester <= targetSemester)
    .sort((a, b) => a.semester - b.semester);

  const current = recordsUpToTarget.find((rec) => rec.semester === targetSemester);

  if (!current) {
    return {
      semester: targetSemester,
      available: false,
      riskLevel: 'Unavailable',
      riskScore: null,
      modelLabel: 'Unavailable — Academic Data Not Available',
      inputsUsed: [],
      explanation: `Academic Data Not Available for Semester ${targetSemester}. Prediction requires recorded marks and attendance for Semester ${targetSemester}.`,
      weakSubjects: [],
      attendanceConcerns: [],
      suggestedIntervention: `Record Semester ${targetSemester} CIE, SEE, and attendance metrics in Firestore to generate a point-in-time risk evaluation.`,
    };
  }

  const priorSemesters = recordsUpToTarget.filter((rec) => rec.semester < targetSemester);
  const previousSem =
    priorSemesters.length > 0 ? priorSemesters[priorSemesters.length - 1] : null;

  const avgInternal =
    current.subjects.length > 0
      ? current.subjects.reduce((sum, s) => sum + s.internalMarks, 0) / current.subjects.length
      : 0;
  const minAttendanceSub = current.subjects.reduce(
    (min, s) => Math.min(min, s.attendance),
    current.attendance
  );

  const priorBacklogsTotal = priorSemesters.reduce((sum, s) => sum + s.backlogs, 0);
  const sgpaDeltaFromPrev = previousSem
    ? Math.round((current.sgpa - previousSem.sgpa) * 100) / 100
    : null;

  // Build transparent list of point-in-time inputs ONLY
  const inputsUsed: string[] = [
    `Sem ${targetSemester} Avg CIE: ${avgInternal.toFixed(1)}/50`,
    `Sem ${targetSemester} Attendance: ${current.attendance}%`,
    `Sem ${targetSemester} SGPA: ${current.sgpa.toFixed(2)}`,
    `Sem ${targetSemester} Backlogs: ${current.backlogs}`,
  ];

  if (previousSem) {
    inputsUsed.unshift(`Sem ${previousSem.semester} Previous SGPA: ${previousSem.sgpa.toFixed(2)}`);
    inputsUsed.push(`Prior Semesters Cumulative Backlogs: ${priorBacklogsTotal}`);
    inputsUsed.push(`CGPA up to Sem ${targetSemester}: ${current.cgpaAtPoint.toFixed(2)}`);
  }

  // Deterministic heuristic risk scoring
  let score = 8;

  // Attendance impact
  if (current.attendance < 65) score += 36;
  else if (current.attendance < 75) score += 24;
  else if (current.attendance < 82) score += 10;

  if (minAttendanceSub < 70 && current.attendance >= 75) {
    score += 8;
  }

  // Internal CIE marks impact
  if (avgInternal < 20) score += 28;
  else if (avgInternal < 26) score += 18;
  else if (avgInternal < 32) score += 8;

  // SGPA / CGPA standing
  if (current.sgpa < 5.5) score += 24;
  else if (current.sgpa < 6.5) score += 14;
  else if (current.sgpa < 7.2) score += 5;

  // Backlogs (current + prior up to k)
  score += current.backlogs * 16;
  score += Math.min(18, priorBacklogsTotal * 5);

  // Momentum from previous semester (only if targetSemester > 1 and prev exists)
  if (sgpaDeltaFromPrev !== null) {
    if (sgpaDeltaFromPrev <= -0.7) score += 9;
    else if (sgpaDeltaFromPrev <= -0.3) score += 4;
    else if (sgpaDeltaFromPrev >= 0.5) score -= 5;
  }

  let riskScore = Math.max(4, Math.min(98, Math.round(score)));

  let riskLevel: SemesterPredictionRiskLevel = 'Low Risk';
  if (riskScore >= 60 || current.attendance < 68 || current.backlogs >= 2) {
    riskLevel = 'High Risk';
    riskScore = Math.max(riskScore, 62);
  } else if (riskScore >= 32 || current.attendance < 75 || current.backlogs === 1) {
    riskLevel = 'Medium Risk';
    riskScore = Math.max(riskScore, 34);
  }

  const weakSubjects = current.subjects
    .filter((s) => s.result === 'Fail' || s.internalMarks < 24 || s.totalMarks < 50)
    .map(
      (s) =>
        `${s.code} (${s.name}) — CIE ${s.internalMarks}/50, Total ${s.totalMarks}/100 (${s.result})`
    );

  const attendanceConcerns: string[] = [];
  if (current.attendance < 75) {
    attendanceConcerns.push(
      `Overall Semester ${targetSemester} attendance is ${current.attendance}%, below the 75% VTU eligibility mandate.`
    );
  } else if (current.attendance < 80) {
    attendanceConcerns.push(
      `Overall attendance (${current.attendance}%) is close to the 75% VTU threshold.`
    );
  }

  for (const sub of current.subjects) {
    if (sub.attendance < 75) {
      attendanceConcerns.push(`${sub.code} attendance is ${sub.attendance}% (<75% shortage risk).`);
    }
  }

  const reasons: string[] = [];
  if (targetSemester === 1 || !previousSem) {
    reasons.push(
      `Semester 1 risk evaluated from internal assessment average (${avgInternal.toFixed(
        1
      )}/50), ${current.attendance}% attendance, and SGPA ${current.sgpa.toFixed(2)}`
    );
  } else {
    reasons.push(
      `Evaluated using prior SGPA (${previousSem.sgpa.toFixed(2)}), Semester ${targetSemester} CIE avg (${avgInternal.toFixed(
        1
      )}/50), ${current.attendance}% attendance, and ${priorBacklogsTotal + current.backlogs} cumulative backlog(s)`
    );
  }

  if (sgpaDeltaFromPrev !== null) {
    if (sgpaDeltaFromPrev <= -0.3) {
      reasons.push(`SGPA declined by ${Math.abs(sgpaDeltaFromPrev).toFixed(2)} compared to Semester ${previousSem?.semester}`);
    } else if (sgpaDeltaFromPrev >= 0.3) {
      reasons.push(`SGPA improved by +${sgpaDeltaFromPrev.toFixed(2)} over Semester ${previousSem?.semester}`);
    }
  }

  if (weakSubjects.length > 0) {
    reasons.push(`${weakSubjects.length} subject(s) flagged with low CIE or failing scores`);
  }

  let suggestedIntervention =
    'Continue regular academic tracking and encourage participation in peer coding/lab workshops.';
  if (riskLevel === 'High Risk') {
    suggestedIntervention =
      attendanceConcerns.length > 0 && weakSubjects.length > 0
        ? 'Immediate faculty mentor counselling required: enforce attendance recovery plan to cross 75% VTU threshold and schedule remedial CIE/SEE tutorials for failed/weak subjects.'
        : attendanceConcerns.length > 0
        ? 'Issue formal VTU attendance warning notice, notify mentor/parent, and monitor daily class presence for the next 3 weeks.'
        : 'Schedule mandatory weekly remedial coaching for backlog/low-scoring subjects and review CIE test preparation before university exams.';
  } else if (riskLevel === 'Medium Risk') {
    suggestedIntervention =
      'Assign targeted bi-weekly mentor check-ins, focus CIE revision on borderline subjects, and maintain >80% attendance buffer.';
  }

  return {
    semester: targetSemester,
    available: true,
    riskLevel,
    riskScore,
    modelLabel: HEURISTIC_MODEL_LABEL,
    inputsUsed,
    explanation: `${reasons.join('. ')}.`,
    weakSubjects,
    attendanceConcerns,
    suggestedIntervention,
  };
}

export function generateAllSemesterPredictions(
  allSemesterRecords: StudentSemesterRecord[]
): SemesterRiskPrediction[] {
  return [1, 2, 3, 4, 5, 6, 7, 8].map((sem) =>
    predictRiskForSemester(sem, allSemesterRecords)
  );
}

export function computeStudentAcademicInsights(
  semesters: StudentSemesterRecord[],
  predictions: SemesterRiskPrediction[]
): StudentAcademicInsights {
  const sorted = [...semesters].sort((a, b) => a.semester - b.semester);
  if (sorted.length === 0) {
    return {
      hasData: false,
      semestersRecordedCount: 0,
      bestSemester: null,
      weakestSemester: null,
      strongestSubject: null,
      weakestSubject: null,
      sgpaChange: null,
      attendanceChange: null,
      backlogHistorySummary: 'Academic Data Not Available — no semester transcripts recorded yet.',
      riskTrendSummary: 'Unavailable — record at least one semester to observe risk progression.',
      recommendations: [
        'Add official Semester 1–8 marks and attendance or seed sample VTU 2022 data to inspect academic insights and AI predictions.',
      ],
    };
  }

  let bestSem = sorted[0];
  let weakestSem = sorted[0];
  let strongestSub: StudentAcademicInsights['strongestSubject'] = null;
  let weakestSub: StudentAcademicInsights['weakestSubject'] = null;
  const backlogParts: string[] = [];

  for (const sem of sorted) {
    if (sem.sgpa > bestSem.sgpa) bestSem = sem;
    if (sem.sgpa < weakestSem.sgpa) weakestSem = sem;
    if (sem.backlogs > 0) {
      backlogParts.push(`Sem ${sem.semester}: ${sem.backlogs}`);
    }
    for (const sub of sem.subjects) {
      if (!strongestSub || sub.totalMarks > strongestSub.totalMarks) {
        strongestSub = {
          code: sub.code,
          name: sub.name,
          semester: sem.semester,
          totalMarks: sub.totalMarks,
        };
      }
      if (!weakestSub || sub.totalMarks < weakestSub.totalMarks) {
        weakestSub = {
          code: sub.code,
          name: sub.name,
          semester: sem.semester,
          totalMarks: sub.totalMarks,
        };
      }
    }
  }

  let sgpaChange: StudentAcademicInsights['sgpaChange'] = null;
  let attendanceChange: StudentAcademicInsights['attendanceChange'] = null;
  if (sorted.length >= 2) {
    const first = sorted[0];
    const latest = sorted[sorted.length - 1];
    const sDelta = Math.round((latest.sgpa - first.sgpa) * 100) / 100;
    const aDelta = Math.round((latest.attendance - first.attendance) * 10) / 10;
    sgpaChange = {
      delta: sDelta,
      label:
        sDelta > 0.05
          ? `Improved +${sDelta.toFixed(2)} SGPA (Sem ${first.semester} → Sem ${latest.semester})`
          : sDelta < -0.05
          ? `Declined ${sDelta.toFixed(2)} SGPA (Sem ${first.semester} → Sem ${latest.semester})`
          : `Stable SGPA across Sem ${first.semester}–${latest.semester}`,
    };
    attendanceChange = {
      delta: aDelta,
      label:
        aDelta > 1
          ? `Attendance improved +${aDelta.toFixed(1)}% (Sem ${first.semester} → Sem ${latest.semester})`
          : aDelta < -1
          ? `Attendance dropped ${aDelta.toFixed(1)}% (Sem ${first.semester} → Sem ${latest.semester})`
          : `Steady attendance (${latest.attendance}%) across recorded semesters`,
    };
  }

  const availPreds = predictions.filter((p) => p.available && p.riskScore !== null);
  let riskTrendSummary = 'Single-semester snapshot available.';
  if (availPreds.length >= 2) {
    const firstP = availPreds[0];
    const lastP = availPreds[availPreds.length - 1];
    const diff = (lastP.riskScore ?? 0) - (firstP.riskScore ?? 0);
    if (diff >= 10) {
      riskTrendSummary = `Escalating risk (+${diff} pts from Sem ${firstP.semester} ${firstP.riskLevel} to Sem ${lastP.semester} ${lastP.riskLevel})`;
    } else if (diff <= -10) {
      riskTrendSummary = `Improving standing (${diff} pts risk reduction from Sem ${firstP.semester} ${firstP.riskLevel} to Sem ${lastP.semester} ${lastP.riskLevel})`;
    } else {
      riskTrendSummary = `Consistent ${lastP.riskLevel} trajectory across ${availPreds.length} recorded semesters`;
    }
  } else if (availPreds.length === 1) {
    riskTrendSummary = `Semester ${availPreds[0].semester} classified as ${availPreds[0].riskLevel} (Risk Score ${availPreds[0].riskScore}/100).`;
  }

  const latestSem = sorted[sorted.length - 1];
  const latestPred = predictions.find((p) => p.semester === latestSem.semester);

  const recommendations: string[] = [];
  if (latestPred && latestPred.attendanceConcerns.length > 0) {
    recommendations.push(
      `Address attendance deficit immediately: ${latestPred.attendanceConcerns[0]}`
    );
  }
  if (weakestSub && weakestSub.totalMarks < 55) {
    recommendations.push(
      `Prioritize remedial coaching for ${weakestSub.code} (${weakestSub.name}, ${weakestSub.totalMarks}/100 in Sem ${weakestSub.semester}).`
    );
  }
  if (backlogParts.length > 0) {
    recommendations.push(
      `Track backlog clearance schedule (${backlogParts.join(', ')}) before advancing semesters.`
    );
  }
  if (sgpaChange && sgpaChange.delta < -0.3) {
    recommendations.push(
      `Investigate causes for SGPA decline (${sgpaChange.label}) via structured faculty counselling.`
    );
  }
  if (recommendations.length === 0) {
    recommendations.push(
      `Maintain strong academic consistency (${latestSem.cgpaAtPoint.toFixed(
        2
      )} CGPA) and consider honors/project mentorship.`
    );
  }

  return {
    hasData: true,
    semestersRecordedCount: sorted.length,
    bestSemester: { semester: bestSem.semester, sgpa: bestSem.sgpa },
    weakestSemester: { semester: weakestSem.semester, sgpa: weakestSem.sgpa },
    strongestSubject: strongestSub,
    weakestSubject: weakestSub,
    sgpaChange,
    attendanceChange,
    backlogHistorySummary:
      backlogParts.length > 0
        ? `Backlogs recorded in ${backlogParts.join(' · ')}`
        : `Zero backlogs across all ${sorted.length} recorded semester(s)`,
    riskTrendSummary,
    recommendations,
  };
}
