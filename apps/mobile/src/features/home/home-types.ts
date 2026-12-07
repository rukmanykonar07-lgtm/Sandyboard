export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';
export type DayStatus = AttendanceStatus | 'upcoming' | 'not-recorded' | 'no-class';

export type ParentLearner = {
  id: string;
  organizationId: string;
  fullName: string;
  preferredName: string | null;
  relationship: string;
  gradeLabel: string | null;
  batchName: string | null;
  enrollmentHistory: Array<{
    batchId: string;
    startedOn: string;
    endedOn: string | null;
  }>;
};

export type HomeSession = {
  id: string;
  learnerId: string;
  organizationId: string;
  batchId: string;
  date: string;
  startsAt: string | null;
  status: DayStatus;
  subjectName: string;
  taughtSummary: string | null;
  homework: string | null;
};

export type ParentRemark = {
  id: string;
  learnerId: string;
  tone: 'positive' | 'constructive' | 'neutral';
  message: string;
  createdAt: string;
};

export type ParentAnnouncement = {
  id: string;
  organizationId: string;
  title: string;
  body: string;
  publishedAt: string;
  readAt: string | null;
};

export type ParentSyllabusTopic = {
  id: string;
  code: string | null;
  title: string;
  status: 'planned' | 'in_progress' | 'completed';
  completedOn: string | null;
};

export type ParentSyllabusProgress = {
  id: string;
  subjectName: string;
  completedUnits: number;
  totalUnits: number;
  percentComplete: number;
  currentUnit: string | null;
  completedUnitDates: string[];
  topics: ParentSyllabusTopic[];
  termNumber: 1 | 2 | 3 | 4 | null;
};

export type ParentHomeSnapshot = {
  learners: ParentLearner[];
  sessions: HomeSession[];
  remarks: ParentRemark[];
  announcements: ParentAnnouncement[];
  syllabus: ParentSyllabusProgress[];
  unavailable: {
    sessions: boolean;
    remarks: boolean;
    announcements: boolean;
    syllabus: boolean;
  };
  fetchedAt: string;
};
