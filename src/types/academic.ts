export type UserRole = 'admin' | 'faculty';
export type SectionCode = 'A' | 'B' | 'C';
export type RiskLevel = 'Low Risk' | 'Moderate Risk' | 'High Risk';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  assignedSections: SectionCode[];
  branch: 'CSE';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SubjectPerformance {
  code: string;
  name: string;
  semester: number;
  credits: number;
  internalMarks: number;
  externalMarks: number;
  totalMarks: number;
  gradePoint: number;
  passed: boolean;
}

export interface SemesterRecord {
  semester: number;
  sgpa: number;
  attendance: number;
  backlogs: number;
  academicYear: string;
}

export interface StudentRecord {
  id: string;
  usn: string;
  name: string;
  branch: 'CSE';
  scheme: 'VTU 2022';
  section: SectionCode;
  currentSemester: number;
  academicYear: string;
  cgpa: number;
  currentSgpa: number;
  attendance: number;
  backlogs: number;
  riskLevel: RiskLevel;
  riskReason: string;
  mentorName: string;
  semesterHistory: SemesterRecord[];
  subjects: SubjectPerformance[];
}

export interface FacultyDirectoryEntry {
  id: string;
  name: string;
  email: string;
  designation: string;
  assignedSections: SectionCode[];
  subjectsTaught: string[];
  branch: 'CSE';
}

export interface SubjectCatalogEntry {
  code: string;
  name: string;
  semester: number;
  credits: number;
  scheme: 'VTU 2022';
  branch: 'CSE';
}

export interface DashboardFilters {
  branch: 'CSE';
  scheme: 'VTU 2022';
  semester: number | 'all';
  section: SectionCode | 'all';
  academicYear: string;
}

export type StudentStatus = 'active' | 'archived';

export interface RegisteredStudent {
  usn: string;
  name: string;
  email: string;
  phone: string;
  branch: 'CSE';
  scheme: 'VTU 2022';
  admissionYear: number;
  currentSemester: number;
  section: SectionCode;
  status: StudentStatus;
  archiveReason?: string;
  archivedBy?: string;
  archivedAt?: unknown;
  restoredBy?: string;
  restoredAt?: unknown;
  historicalCgpa?: number;
  historicalSgpa?: number;
  historicalAttendance?: number;
  historicalBacklogs?: number;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudentAuditLogEntry {
  id: string;
  usn: string;
  studentName: string;
  action: 'archived' | 'restored' | 'imported';
  reason: string;
  adminUid: string;
  adminName: string;
  adminEmail: string;
  createdAt?: unknown;
}

export interface StudentFormInput {
  usn: string;
  name: string;
  email: string;
  phone: string;
  branch: 'CSE';
  scheme: 'VTU 2022';
  admissionYear: string;
  currentSemester: string;
  section: SectionCode;
}

export type AdminNavSection =
  | 'dashboard'
  | 'student-management'
  | 'academic-records'
  | 'section-analytics'
  | 'ai-predictions'
  | 'at-risk-students'
  | 'faculty-intervention'
  | 'bulk-upload'
  | 'reports'
  | 'faculty-management'
  | 'subject-management'
  | 'settings';

export type FacultyNavSection =
  | 'dashboard'
  | 'student-management'
  | 'assigned-students'
  | 'at-risk-students'
  | 'section-analytics'
  | 'settings';

export interface StudentSubjectRecord {
  code: string;
  name: string;
  credits: number;
  internalMarks: number; // CIE (0–50)
  externalMarks: number; // SEE (0–50)
  totalMarks: number; // 0–100
  attendance: number; // Subject-wise attendance % (0–100)
  gradePoint: number; // VTU 2022 grade point (0, 4–10)
  result: 'Pass' | 'Fail';
}

export type SemesterDataSource = 'official' | 'demo-seeded';

export interface StudentSemesterRecord {
  id: string; // '1'..'8'
  usn: string;
  semester: number; // 1..8
  academicYear: string;
  sgpa: number;
  cgpaAtPoint: number;
  attendance: number;
  backlogs: number;
  creditsEarned: number;
  dataSource: SemesterDataSource;
  subjects: StudentSubjectRecord[];
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type SemesterPredictionRiskLevel = 'Low Risk' | 'Medium Risk' | 'High Risk' | 'Unavailable';

export interface SemesterRiskPrediction {
  semester: number;
  available: boolean;
  riskLevel: SemesterPredictionRiskLevel;
  riskScore: number | null; // 0–100 (higher = higher academic risk)
  modelLabel: string;
  inputsUsed: string[];
  explanation: string;
  weakSubjects: string[];
  attendanceConcerns: string[];
  suggestedIntervention: string;
}

export interface StudentAcademicInsights {
  hasData: boolean;
  semestersRecordedCount: number;
  bestSemester: { semester: number; sgpa: number } | null;
  weakestSemester: { semester: number; sgpa: number } | null;
  strongestSubject: { code: string; name: string; semester: number; totalMarks: number } | null;
  weakestSubject: { code: string; name: string; semester: number; totalMarks: number } | null;
  sgpaChange: { delta: number; label: string } | null;
  attendanceChange: { delta: number; label: string } | null;
  backlogHistorySummary: string;
  riskTrendSummary: string;
  recommendations: string[];
}

export type InterventionStatus = 'Scheduled' | 'In Progress' | 'Completed' | 'Follow-Up Needed';

export interface FacultyInterventionRecord {
  id: string;
  usn: string;
  semester: number;
  counsellingDate: string;
  followUpDate: string;
  remarks: string;
  improvementPlan: string;
  status: InterventionStatus;
  performanceAfter: string;
  facultyUid: string;
  facultyName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

