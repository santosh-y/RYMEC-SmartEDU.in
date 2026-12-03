import type {
  FacultyDirectoryEntry,
  RiskLevel,
  SectionCode,
  SemesterRecord,
  StudentRecord,
  SubjectCatalogEntry,
  SubjectPerformance,
} from '../types/academic';

// Deterministic PRNG so synthetic DEMO DATA stays reproducible across reloads
function createSeededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export const VTU_2022_CSE_SUBJECTS: SubjectCatalogEntry[] = [
  // Semester 1 (Physics Cycle – CSE Stream)
  { code: 'BMATS101', name: 'Mathematics-I for CSE Stream', semester: 1, credits: 4, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BPHYS102', name: 'Applied Physics for CSE Stream', semester: 1, credits: 4, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BPOPS103', name: 'Principles of Programming Using C', semester: 1, credits: 3, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BESCK104A', name: 'Introduction to Electrical Engineering', semester: 1, credits: 3, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BETCK105H', name: 'Introduction to Internet of Things', semester: 1, credits: 3, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BENGK106', name: 'Communicative English', semester: 1, credits: 1, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BKSKK107', name: 'Samskrutika Kannada / Balake Kannada', semester: 1, credits: 1, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BIDTK158', name: 'Innovation and Design Thinking', semester: 1, credits: 1, scheme: 'VTU 2022', branch: 'CSE' },

  // Semester 2 (Chemistry Cycle – CSE Stream)
  { code: 'BMATS201', name: 'Mathematics-II for CSE Stream', semester: 2, credits: 4, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCHES202', name: 'Applied Chemistry for CSE Stream', semester: 2, credits: 4, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCEDS203', name: 'Computer-Aided Engineering Drawing', semester: 2, credits: 3, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BESCK204C', name: 'Introduction to Electronics Communication', semester: 2, credits: 3, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BPLCK205B', name: 'Introduction to Python Programming', semester: 2, credits: 3, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BPWSK206', name: 'Professional Writing Skills in English', semester: 2, credits: 1, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BICOK207', name: 'Indian Constitution', semester: 2, credits: 1, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BSFHK258', name: 'Scientific Foundations for Health', semester: 2, credits: 1, scheme: 'VTU 2022', branch: 'CSE' },

  // Semester 3
  { code: 'BCS301', name: 'Mathematics for Computer Science', semester: 3, credits: 4, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCS302', name: 'Digital Design & Computer Organization', semester: 3, credits: 4, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCS303', name: 'Operating Systems', semester: 3, credits: 4, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCS304', name: 'Data Structures and Applications', semester: 3, credits: 3, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCSL305', name: 'Data Structures Lab', semester: 3, credits: 1, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCS306A', name: 'Object Oriented Programming with Java', semester: 3, credits: 3, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BSCK307', name: 'Social Connect and Responsibility', semester: 3, credits: 1, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCS358A', name: 'Data Analytics with Excel', semester: 3, credits: 1, scheme: 'VTU 2022', branch: 'CSE' },

  // Semester 4
  { code: 'BCS401', name: 'Analysis & Design of Algorithms', semester: 4, credits: 3, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCS402', name: 'Microcontrollers', semester: 4, credits: 4, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCS403', name: 'Database Management Systems', semester: 4, credits: 4, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCSL404', name: 'Analysis & Design of Algorithms Lab', semester: 4, credits: 1, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCS405A', name: 'Discrete Mathematical Structures', semester: 4, credits: 3, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCS456A', name: 'Green IT and Sustainability', semester: 4, credits: 1, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BBOC407', name: 'Biology for Computer Engineers', semester: 4, credits: 3, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BUHK408', name: 'Universal Human Values Course', semester: 4, credits: 1, scheme: 'VTU 2022', branch: 'CSE' },

  // Semester 5
  { code: 'BCS501', name: 'Software Engineering & Project Management', semester: 5, credits: 3, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCS502', name: 'Computer Networks', semester: 5, credits: 4, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCS503', name: 'Theory of Computation', semester: 5, credits: 4, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCSL504', name: 'Web Technology Lab', semester: 5, credits: 1, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCS515B', name: 'Artificial Intelligence', semester: 5, credits: 3, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BRMK557', name: 'Research Methodology and IPR', semester: 5, credits: 3, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BESK508', name: 'Environmental Studies and E-Waste Management', semester: 5, credits: 2, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCS586', name: 'Mini Project', semester: 5, credits: 2, scheme: 'VTU 2022', branch: 'CSE' },

  // Semester 6
  { code: 'BCS601', name: 'Cloud Computing', semester: 6, credits: 4, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCS602', name: 'Machine Learning', semester: 6, credits: 4, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCSL606', name: 'Machine Learning Lab', semester: 6, credits: 1, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCS613A', name: 'Blockchain Technology', semester: 6, credits: 3, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCS654A', name: 'Introduction to Data Structures (Open Elective)', semester: 6, credits: 3, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCS657B', name: 'Full-Stack Web Development Lab', semester: 6, credits: 1, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCS685', name: 'Project Phase I', semester: 6, credits: 2, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BIKS609', name: 'Indian Knowledge System', semester: 6, credits: 1, scheme: 'VTU 2022', branch: 'CSE' },

  // Semester 7
  { code: 'BCS701', name: 'Internet of Things', semester: 7, credits: 4, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCS702', name: 'Parallel Computing', semester: 7, credits: 4, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCS703', name: 'Cryptography & Network Security', semester: 7, credits: 4, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCS714A', name: 'Deep Learning Systems', semester: 7, credits: 3, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCS755A', name: 'Introduction to DBMS (Open Elective)', semester: 7, credits: 3, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCS786', name: 'Major Project Phase-II', semester: 7, credits: 6, scheme: 'VTU 2022', branch: 'CSE' },

  // Semester 8
  { code: 'BCS801', name: 'Professional Elective (Online / NPTEL)', semester: 8, credits: 3, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCS802', name: 'Open Elective (Online / NPTEL)', semester: 8, credits: 3, scheme: 'VTU 2022', branch: 'CSE' },
  { code: 'BCS803', name: 'Industry / Research Internship', semester: 8, credits: 10, scheme: 'VTU 2022', branch: 'CSE' },
];

export const SYNTHETIC_FACULTY_DIRECTORY: FacultyDirectoryEntry[] = [
  {
    id: 'FAC-CSE-01',
    name: 'Dr. Kavitha Rao',
    email: 'kavitha.rao@smartedu-demo.edu',
    designation: 'Professor & HoD',
    assignedSections: ['A', 'B', 'C'],
    subjectsTaught: ['BCS602', 'BCS714A'],
    branch: 'CSE',
  },
  {
    id: 'FAC-CSE-02',
    name: 'Prof. Raghavendra Kulkarni',
    email: 'raghavendra.k@smartedu-demo.edu',
    designation: 'Associate Professor',
    assignedSections: ['A'],
    subjectsTaught: ['BCS304', 'BCS401'],
    branch: 'CSE',
  },
  {
    id: 'FAC-CSE-03',
    name: 'Dr. Meenakshi Deshmukh',
    email: 'meenakshi.d@smartedu-demo.edu',
    designation: 'Associate Professor',
    assignedSections: ['A', 'B'],
    subjectsTaught: ['BCS303', 'BCS502'],
    branch: 'CSE',
  },
  {
    id: 'FAC-CSE-04',
    name: 'Prof. Arvind Subramanian',
    email: 'arvind.s@smartedu-demo.edu',
    designation: 'Assistant Professor',
    assignedSections: ['B'],
    subjectsTaught: ['BCS403', 'BCS601'],
    branch: 'CSE',
  },
  {
    id: 'FAC-CSE-05',
    name: 'Prof. Sneha Bhat',
    email: 'sneha.bhat@smartedu-demo.edu',
    designation: 'Assistant Professor',
    assignedSections: ['B', 'C'],
    subjectsTaught: ['BPOPS103', 'BPLCK205B'],
    branch: 'CSE',
  },
  {
    id: 'FAC-CSE-06',
    name: 'Dr. Pradeep Gowda',
    email: 'pradeep.g@smartedu-demo.edu',
    designation: 'Professor',
    assignedSections: ['C'],
    subjectsTaught: ['BCS503', 'BCS702'],
    branch: 'CSE',
  },
  {
    id: 'FAC-CSE-07',
    name: 'Prof. Ananya Joshi',
    email: 'ananya.joshi@smartedu-demo.edu',
    designation: 'Assistant Professor',
    assignedSections: ['A', 'C'],
    subjectsTaught: ['BCS302', 'BCS402'],
    branch: 'CSE',
  },
  {
    id: 'FAC-CSE-08',
    name: 'Prof. Vikram Hegde',
    email: 'vikram.hegde@smartedu-demo.edu',
    designation: 'Assistant Professor',
    assignedSections: ['A'],
    subjectsTaught: ['BCS501', 'BCS654'],
    branch: 'CSE',
  },
  {
    id: 'FAC-CSE-09',
    name: 'Dr. Nandini Murthy',
    email: 'nandini.m@smartedu-demo.edu',
    designation: 'Associate Professor',
    assignedSections: ['B'],
    subjectsTaught: ['BCS301', 'BCS405'],
    branch: 'CSE',
  },
  {
    id: 'FAC-CSE-10',
    name: 'Prof. Karthik Shetty',
    email: 'karthik.shetty@smartedu-demo.edu',
    designation: 'Assistant Professor',
    assignedSections: ['C'],
    subjectsTaught: ['BCS515B', 'BCS613A'],
    branch: 'CSE',
  },
  {
    id: 'FAC-CSE-11',
    name: 'Prof. Divya Menon',
    email: 'divya.menon@smartedu-demo.edu',
    designation: 'Assistant Professor',
    assignedSections: ['A', 'B'],
    subjectsTaught: ['BMATS101', 'BMATS201'],
    branch: 'CSE',
  },
  {
    id: 'FAC-CSE-12',
    name: 'Dr. Harish Acharya',
    email: 'harish.a@smartedu-demo.edu',
    designation: 'Professor',
    assignedSections: ['B', 'C'],
    subjectsTaught: ['BCS701', 'BCS801'],
    branch: 'CSE',
  },
];

const FIRST_NAMES = [
  'Aarav', 'Aditi', 'Akash', 'Ananya', 'Arjun', 'Bhavana', 'Chetan', 'Darshan',
  'Deepika', 'Devansh', 'Divya', 'Esha', 'Gaurav', 'Harshitha', 'Ishaan', 'Jhanvi',
  'Karthik', 'Keerthi', 'Kiran', 'Lakshmi', 'Manoj', 'Meghana', 'Nikhil', 'Nithya',
  'Pavan', 'Pooja', 'Pranav', 'Priya', 'Rahul', 'Rakshitha', 'Rohan', 'Saanvi',
  'Sahana', 'Sanjay', 'Shreya', 'Siddharth', 'Sneha', 'Suhas', 'Tanvi', 'Varun',
  'Vidya', 'Vikas', 'Yashas', 'Zoya',
];

const LAST_NAMES = [
  'Kulkarni', 'Sharma', 'Gowda', 'Patil', 'Bhat', 'Rao', 'Nair', 'Shetty',
  'Deshmukh', 'Hegde', 'Joshi', 'Reddy', 'Kamath', 'Iyengar', 'Naik', 'Pai',
  'Verma', 'Acharya', 'Menon', 'Prasad',
];

export const ACADEMIC_YEARS = ['2024-25', '2025-26', '2026-27'] as const;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function roundTo(val: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

function marksToVtuGradePoint(total: number, external: number): { gp: number; passed: boolean } {
  if (external < 18 || total < 40) {
    return { gp: 0, passed: false };
  }
  if (total >= 90) return { gp: 10, passed: true };
  if (total >= 80) return { gp: 9, passed: true };
  if (total >= 70) return { gp: 8, passed: true };
  if (total >= 60) return { gp: 7, passed: true };
  if (total >= 55) return { gp: 6, passed: true };
  if (total >= 50) return { gp: 5, passed: true };
  return { gp: 4, passed: true };
}

function deriveAcademicYearForHistorySem(
  currentAcademicYear: string,
  currentSemester: number,
  targetSem: number
): string {
  const startYear = Number(currentAcademicYear.slice(0, 4)) || 2025;
  const yearOffset = Math.floor((currentSemester - 1) / 2) - Math.floor((targetSem - 1) / 2);
  const y = startYear - yearOffset;
  return `${y}-${String((y + 1) % 100).padStart(2, '0')}`;
}

function generateSyntheticStudents(): StudentRecord[] {
  const rand = createSeededRandom(20220418);
  const sections: SectionCode[] = ['A', 'B', 'C'];
  const students: StudentRecord[] = [];

  const sectionBias: Record<SectionCode, { sgpaOffset: number; attOffset: number }> = {
    A: { sgpaOffset: 0.42, attOffset: 3.5 },
    B: { sgpaOffset: 0.05, attOffset: 0.8 },
    C: { sgpaOffset: -0.28, attOffset: -2.4 },
  };

  for (let currentSemester = 1; currentSemester <= 8; currentSemester++) {
    const batchYearPrefix =
      currentSemester >= 7 ? '23' : currentSemester >= 5 ? '24' : currentSemester >= 3 ? '25' : '26';

    for (let sIdx = 0; sIdx < sections.length; sIdx++) {
      const section = sections[sIdx];
      const sectionMentors = SYNTHETIC_FACULTY_DIRECTORY.filter((f) =>
        f.assignedSections.includes(section)
      );

      for (let i = 1; i <= 50; i++) {
        const semSectionSeq = sIdx * 50 + i; // 1..150 within each semester
        const globalIndex = (currentSemester - 1) * 150 + semSectionSeq; // 1..1200
        const firstName =
          FIRST_NAMES[(globalIndex * 7 + Math.floor(rand() * 11)) % FIRST_NAMES.length];
        const lastName =
          LAST_NAMES[(globalIndex * 5 + Math.floor(rand() * 7)) % LAST_NAMES.length];
        const fullName = `${firstName} ${lastName}`;

        const roll = String(semSectionSeq).padStart(3, '0');
        const usn = `1VT${batchYearPrefix}CS${currentSemester}${roll}`;
        const academicYear =
          ACADEMIC_YEARS[(i - 1 + sIdx + currentSemester) % ACADEMIC_YEARS.length];

        // Assign performance archetype so realistic risk distribution emerges
        const archetypeRoll = rand();
        let baseAbility = 7.6;
        let baseAttendance = 83;
        if (archetypeRoll < 0.16) {
          // High Risk cohort (~16%)
          baseAbility = 5.3 + rand() * 1.1;
          baseAttendance = 58 + rand() * 14;
        } else if (archetypeRoll < 0.38) {
          // Moderate Risk cohort (~22%)
          baseAbility = 6.35 + rand() * 0.85;
          baseAttendance = 70 + rand() * 9;
        } else {
          // Healthy / High Performing cohort (~62%)
          baseAbility = 7.55 + rand() * 1.9;
          baseAttendance = 80 + rand() * 17;
        }

        const bias = sectionBias[section];
        const semesterHistory: SemesterRecord[] = [];
        let cumulativeSgpa = 0;

        for (let sem = 1; sem <= currentSemester; sem++) {
          // Slight realistic curve across semesters (harder mid semesters 3-5)
          const semDifficulty =
            sem === 3 || sem === 4 || sem === 5 ? -0.18 : sem >= 7 ? 0.22 : 0.04;
          const sgpaRaw = baseAbility + bias.sgpaOffset + semDifficulty + (rand() - 0.5) * 0.7;
          const sgpa = roundTo(clamp(sgpaRaw, 4.1, 9.85), 2);
          const att = Math.round(
            clamp(baseAttendance + bias.attOffset + (rand() - 0.5) * 8, 52, 99)
          );
          const backlogs =
            sgpa < 5.7 ? (rand() < 0.65 ? 2 : 1) : sgpa < 6.45 && rand() < 0.45 ? 1 : 0;

          cumulativeSgpa += sgpa;
          semesterHistory.push({
            semester: sem,
            sgpa,
            attendance: att,
            backlogs,
            academicYear: deriveAcademicYearForHistorySem(academicYear, currentSemester, sem),
          });
        }

        const currentSemData = semesterHistory[semesterHistory.length - 1];
        const cgpa = roundTo(cumulativeSgpa / semesterHistory.length, 2);
        const attendance = currentSemData.attendance;

        // Generate subject marks for currentSemester aligned with student's currentSgpa
        const semSubjects = VTU_2022_CSE_SUBJECTS.filter(
          (sub) => sub.semester === currentSemester
        );
        let totalBacklogs = 0;
        const subjects: SubjectPerformance[] = semSubjects.map((sub, subIdx) => {
          const subjectDifficulty = subIdx % 3 === 0 ? -4 : subIdx % 3 === 1 ? 2 : 0;
          const targetMean = clamp(
            (currentSemData.sgpa / 10) * 88 + subjectDifficulty + (rand() - 0.5) * 16,
            28,
            97
          );
          const internal = Math.round(clamp(targetMean * 0.48 + (rand() - 0.5) * 6, 15, 50));
          const external = Math.round(clamp(targetMean * 0.52 + (rand() - 0.5) * 10, 10, 50));
          const total = internal + external;
          const { gp, passed } = marksToVtuGradePoint(total, external);
          if (!passed) totalBacklogs += 1;
          return {
            code: sub.code,
            name: sub.name,
            semester: sub.semester,
            credits: sub.credits,
            internalMarks: internal,
            externalMarks: external,
            totalMarks: total,
            gradePoint: gp,
            passed,
          };
        });

        // Include carry-over backlogs if weak CGPA
        const totalStudentBacklogs = Math.max(totalBacklogs, currentSemData.backlogs);

        let riskLevel: RiskLevel = 'Low Risk';
        let riskReason = 'On track across attendance and SGPA benchmarks';
        if (attendance < 72 || cgpa < 6.0 || totalStudentBacklogs >= 2) {
          riskLevel = 'High Risk';
          const reasons: string[] = [];
          if (attendance < 75) reasons.push(`Attendance ${attendance}% (<75%)`);
          if (cgpa < 6.0) reasons.push(`CGPA ${cgpa.toFixed(2)}`);
          if (totalStudentBacklogs > 0) reasons.push(`${totalStudentBacklogs} backlog(s)`);
          riskReason = reasons.join(' · ') || 'Critical academic threshold';
        } else if (attendance < 78 || cgpa < 6.8 || totalStudentBacklogs === 1) {
          riskLevel = 'Moderate Risk';
          const reasons: string[] = [];
          if (attendance < 78) reasons.push(`Borderline attendance ${attendance}%`);
          if (cgpa < 6.8) reasons.push(`CGPA ${cgpa.toFixed(2)}`);
          if (totalStudentBacklogs > 0) reasons.push('1 active backlog');
          riskReason = reasons.join(' · ') || 'Requires periodic mentoring';
        }

        const mentor = sectionMentors[i % sectionMentors.length] || SYNTHETIC_FACULTY_DIRECTORY[0];

        students.push({
          id: `STU-${String(globalIndex).padStart(4, '0')}`,
          usn,
          name: fullName,
          branch: 'CSE',
          scheme: 'VTU 2022',
          section,
          currentSemester,
          academicYear,
          cgpa,
          currentSgpa: currentSemData.sgpa,
          attendance,
          backlogs: totalStudentBacklogs,
          riskLevel,
          riskReason,
          mentorName: mentor.name,
          semesterHistory,
          subjects,
        });
      }
    }
  }

  return students;
}

export const SYNTHETIC_STUDENTS: StudentRecord[] = generateSyntheticStudents();
