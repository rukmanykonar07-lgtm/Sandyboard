import { addDays, dateKey, startOfWeek } from './home-date';
import type { ParentHomeSnapshot, ParentSyllabusTopic } from './home-types';

function demoTopics(subject: string, total: number, completed: number, currentTopic: string, dates: string[]): ParentSyllabusTopic[] {
  const names: Record<string, string[]> = {
    Mathematics: ['Polynomials', 'Linear equations', 'Quadratic equations', 'Arithmetic progressions', 'Triangles', 'Coordinate geometry', 'Trigonometry', 'Probability', 'Statistics', 'Circles', 'Constructions', 'Mensuration'],
    Science: ['Light and reflection', 'Refraction', 'The human eye', 'Electric current', 'Magnetic effects', 'Chemical reactions', 'Periodic classification', 'Carbon compounds', 'Life processes', 'Environmental management'],
    English: ['Reading and inference', 'Grammar in context', 'Writing skills', 'Poetry analysis', 'Vocabulary', 'Comprehension', 'Story structure', 'Speaking skills', 'Editing'],
  };
  return Array.from({ length: total }, (_, index) => {
    const status: ParentSyllabusTopic['status'] = index < completed ? 'completed' : index === completed ? 'in_progress' : 'planned';
    return { id: `${subject.toLowerCase()}-topic-${index + 1}`, code: `${index + 1}`, title: status === 'in_progress' ? currentTopic : names[subject]?.[index] ?? `Topic ${index + 1}`, status, completedOn: status === 'completed' ? dates[index % dates.length] ?? null : null };
  });
}

// Synthetic preview records only. The demo entry point is guarded by __DEV__;
// these values are never inserted into the Sandyboard Supabase project.
export function createDemoHomeSnapshot(now = new Date()): ParentHomeSnapshot {
  const monday = startOfWeek(now);
  const classPlan = [
    { offset: 0, subject: 'Science', topic: 'Light and reflection', homework: null },
    { offset: 1, subject: 'Mathematics', topic: 'Polynomials: practice set', homework: 'Questions 5, 6 and 8' },
    { offset: 2, subject: 'English', topic: 'Reading and inference', homework: null },
    { offset: 3, subject: 'Mathematics', topic: 'Polynomials 2.1', homework: 'Questions 5, 6 and 8' },
    { offset: 4, subject: 'Science', topic: 'Light: reflection questions', homework: 'Review questions 1–3' },
  ];
  const learnerId = 'a1111111-1111-4111-8111-111111111111';
  const siblingId = 'a2222222-2222-4222-8222-222222222222';
  const organizationId = 'b2222222-2222-4222-8222-222222222222';
  const batchId = 'c3333333-3333-4333-8333-333333333333';
  const siblingBatchId = 'c4444444-4444-4444-8444-444444444444';
  const todayKey = dateKey(now);

  const sessions = classPlan.map((lesson, index) => {
    const date = dateKey(addDays(monday, lesson.offset));
    const isPast = date < todayKey;
    const isToday = date === todayKey;
    const status = isPast ? (index === 2 ? 'absent' : 'present') : isToday ? 'present' : 'upcoming';
    return {
      id: `demo-session-${index + 1}`,
      learnerId,
      organizationId,
      batchId,
      date,
      startsAt: ['16:00:00', '17:00:00', '16:00:00', '17:00:00', '16:00:00'][index],
      status: status as 'present' | 'absent' | 'upcoming',
      subjectName: lesson.subject,
      taughtSummary: isPast || isToday ? lesson.topic : null,
      homework: isPast || isToday ? lesson.homework : null,
    };
  });

  const siblingSubjects = ['Plant life', 'Fractions and ratios', 'Story structure', 'Materials around us', 'Percentages'];
  const siblingSessions = sessions.map((session, index) => ({
    ...session,
    id: `demo-sibling-session-${index + 1}`,
    learnerId: siblingId,
    batchId: siblingBatchId,
    subjectName: siblingSubjects[index],
    status: session.status === 'upcoming' ? 'upcoming' as const : index === 3 ? 'absent' as const : 'present' as const,
  }));

  const remarks = sessions
    .filter((session) => session.status === 'present')
    .slice(-1)
    .map((session) => ({
      id: 'demo-remark-1',
      learnerId,
      tone: 'positive' as const,
      message: 'Aayan worked through the examples carefully and explained his steps clearly.',
      createdAt: `${session.date}T12:00:00.000Z`,
    }));
  const siblingRemarks = siblingSessions
    .filter((session) => session.status === 'present')
    .slice(-1)
    .map((session) => ({
      id: 'demo-sibling-remark-1',
      learnerId: siblingId,
      tone: 'positive' as const,
      message: 'Mira explained how she compared the fractions and checked her answer with a drawing.',
      createdAt: `${session.date}T12:00:00.000Z`,
    }));

  return {
    learners: [
      {
        id: learnerId,
        organizationId,
        fullName: 'Aayan Sharma',
        preferredName: 'Aayan',
        relationship: 'Parent',
        gradeLabel: 'Grade 10',
        batchName: 'Batch B',
        enrollmentHistory: [{ batchId, startedOn: dateKey(addDays(monday, -120)), endedOn: null }],
      },
      {
        id: siblingId,
        organizationId,
        fullName: 'Mira Sharma',
        preferredName: 'Mira',
        relationship: 'Parent',
        gradeLabel: 'Grade 7',
        batchName: 'Batch A',
        enrollmentHistory: [{ batchId: siblingBatchId, startedOn: dateKey(addDays(monday, -96)), endedOn: null }],
      },
    ],
    sessions: [...sessions, ...siblingSessions],
    remarks: [...remarks, ...siblingRemarks],
    announcements: [
      {
        id: 'demo-announcement-1',
        organizationId,
        title: 'Parent–teacher check-in',
        body: 'Your next progress conversation is planned for Friday, 11 December. Your centre will share the time shortly.',
        publishedAt: `${dateKey(addDays(monday, -1))}T10:00:00.000Z`,
        readAt: null,
      },
    ],
    syllabus: [
      {
        id: `${learnerId}:demo-syllabus-math`,
        subjectName: 'Mathematics',
        completedUnits: 7,
        totalUnits: 12,
        percentComplete: 58,
        currentUnit: 'Polynomials · 2.2',
        completedUnitDates: [-65, -48, -31, -15, -9, -3, 0].map((offset) => dateKey(addDays(now, offset))),
        topics: demoTopics('Mathematics', 12, 7, 'Polynomials', [-65, -48, -31, -15, -9, -3, 0].map((offset) => dateKey(addDays(now, offset)))),
        termNumber: 1,
      },
      {
        id: `${learnerId}:demo-syllabus-science`,
        subjectName: 'Science',
        completedUnits: 6,
        totalUnits: 10,
        percentComplete: 60,
        currentUnit: 'Light and reflection',
        completedUnitDates: [-55, -40, -26, -18, -4, -1].map((offset) => dateKey(addDays(now, offset))),
        topics: demoTopics('Science', 10, 6, 'Light and reflection', [-55, -40, -26, -18, -4, -1].map((offset) => dateKey(addDays(now, offset)))),
        termNumber: 1,
      },
      {
        id: `${learnerId}:demo-syllabus-english`,
        subjectName: 'English',
        completedUnits: 5,
        totalUnits: 9,
        percentComplete: 56,
        currentUnit: 'Reading and inference',
        completedUnitDates: [-42, -25, -10, -5, -2].map((offset) => dateKey(addDays(now, offset))),
        topics: demoTopics('English', 9, 5, 'Reading and inference', [-42, -25, -10, -5, -2].map((offset) => dateKey(addDays(now, offset)))),
        termNumber: 1,
      },
      {
        id: `${siblingId}:demo-syllabus-math`,
        subjectName: 'Mathematics',
        completedUnits: 6,
        totalUnits: 10,
        percentComplete: 60,
        currentUnit: 'Fractions and ratios',
        completedUnitDates: [-38, -29, -19, -12, -6, -2].map((offset) => dateKey(addDays(now, offset))),
        topics: demoTopics('Mathematics', 10, 6, 'Fractions and ratios', [-38, -29, -19, -12, -6, -2].map((offset) => dateKey(addDays(now, offset)))),
        termNumber: 1,
      },
      {
        id: `${siblingId}:demo-syllabus-science`,
        subjectName: 'Science',
        completedUnits: 4,
        totalUnits: 8,
        percentComplete: 50,
        currentUnit: 'Plant life',
        completedUnitDates: [-40, -27, -17, -4].map((offset) => dateKey(addDays(now, offset))),
        topics: demoTopics('Science', 8, 4, 'Plant life', [-40, -27, -17, -4].map((offset) => dateKey(addDays(now, offset)))),
        termNumber: 1,
      },
      {
        id: `${siblingId}:demo-syllabus-english`,
        subjectName: 'English',
        completedUnits: 7,
        totalUnits: 10,
        percentComplete: 70,
        currentUnit: 'Story structure',
        completedUnitDates: [-45, -37, -30, -23, -16, -9, -1].map((offset) => dateKey(addDays(now, offset))),
        topics: demoTopics('English', 10, 7, 'Story structure', [-45, -37, -30, -23, -16, -9, -1].map((offset) => dateKey(addDays(now, offset)))),
        termNumber: 1,
      },
    ],
    unavailable: { sessions: false, remarks: false, announcements: false, syllabus: false },
    fetchedAt: new Date().toISOString(),
  };
}
