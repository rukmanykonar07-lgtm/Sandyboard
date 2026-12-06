import type { ParentRemark } from '@/features/home/home-types';
import type { ReportAssessment } from './report-types';

export type DemoClassLearner = { id: string; name: string };

export type DemoAssessment = ReportAssessment;

export const demoClassRoster: DemoClassLearner[] = [
  { id: 'aayan', name: 'Aayan Sharma' },
  { id: 'isha', name: 'Isha Verma' },
  { id: 'kabir', name: 'Kabir Mehta' },
  { id: 'meera', name: 'Meera Shah' },
  { id: 'rohan', name: 'Rohan Das' },
];

const dateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

function mean(values: number[]) {
  return values.length ? values.reduce((total, value) => total + value, 0) / values.length : 0;
}

export function percentage(score: number, outOf: number) {
  return outOf > 0 ? Math.round((score / outOf) * 100) : 0;
}

export function createDemoAssessments(now = new Date(), learnerId?: string): DemoAssessment[] {
  const records = [
    { daysAgo: 84, termNumber: 1 as const, subject: 'Mathematics', unitGroupKey: 'demo-unit-math-2-1', unitCode: '2.1', unitTitle: 'Algebraic expressions', title: 'Unit check', kind: 'Test' as const, outOf: 40, scores: { aayan: 25, isha: 23, kabir: 30, meera: 27, rohan: 29, mira: 29 }, miraPeers: [28, 30, 27, 31] },
    { daysAgo: 58, termNumber: 1 as const, subject: 'Science', unitGroupKey: 'demo-unit-science-3', unitCode: '3', unitTitle: 'Light and reflection', title: 'Concept check', kind: 'Test' as const, outOf: 40, scores: { aayan: 34, isha: 32, kabir: 29, meera: 31, rohan: 30, mira: 32 }, miraPeers: [33, 30, 29, 31] },
    { daysAgo: 22, termNumber: 2 as const, subject: 'Mathematics', unitGroupKey: 'demo-unit-math-2-2', unitCode: '2.2', unitTitle: 'Polynomials', title: 'Unit check', kind: 'Test' as const, outOf: 40, scores: { aayan: 31, isha: 28, kabir: 32, meera: 30, rohan: 29, mira: 31 }, miraPeers: [30, 32, 34, 29] },
    { daysAgo: 7, termNumber: 2 as const, subject: 'Science', unitGroupKey: 'demo-unit-science-4', unitCode: '4', unitTitle: 'Living systems', title: 'Term assessment', kind: 'Exam' as const, outOf: 40, scores: { aayan: 32, isha: 35, kabir: 33, meera: 30, rohan: 32, mira: 33 }, miraPeers: [32, 36, 31, 35] },
    { daysAgo: 1, termNumber: 3 as const, subject: 'English', unitGroupKey: 'demo-unit-english-5', unitCode: '5', unitTitle: 'Reading and inference', title: 'Reading assessment', kind: 'Exam' as const, outOf: 50, scores: { aayan: 37, isha: 39, kabir: 35, meera: 41, rohan: 38, mira: 40 }, miraPeers: [39, 41, 38, 37] },
    { daysAgo: 0, termNumber: 3 as const, subject: 'Mathematics', unitGroupKey: 'demo-unit-math-2-2', unitCode: '2.2', unitTitle: 'Polynomials', title: 'Chapter check', kind: 'Test' as const, outOf: 40, scores: { aayan: 36, isha: 33, kabir: 32, meera: 34, rohan: 31, mira: 35 }, miraPeers: [34, 36, 32, 35] },
  ];

  const base = records.map((record, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - record.daysAgo, 12);
    const isMira = learnerId === 'a2222222-2222-4222-8222-222222222222';
    const scores = isMira
      ? [record.scores.mira, ...record.miraPeers]
      : demoClassRoster.map((classLearner) => record.scores[classLearner.id as keyof typeof record.scores]);
    const score = isMira ? record.scores.mira : record.scores.aayan;
    const scorePercent = roundPercent(score, record.outOf);
    return {
      id: `demo-assessment-${index + 1}`,
      subject: record.subject,
      unitGroupKey: record.unitGroupKey,
      unitCode: record.unitCode,
      unitTitle: record.unitTitle,
      termNumber: record.termNumber,
      title: record.title,
      kind: record.kind.toLowerCase() as 'test' | 'exam',
      date: dateKey(date),
      score,
      maximumScore: record.outOf,
      scorePercent,
      classAveragePercent: Math.round(mean(scores.map((value) => roundPercent(value, record.outOf))) * 10) / 10,
      scoredLearners: scores.length,
    };
  });
  const overallAveragePercent = roundOne(mean(base.map((item) => item.scorePercent)));
  const overallClassAveragePercent = roundOne(mean(base.map((item) => item.classAveragePercent)));
  const bySubject = new Map<string, typeof base>();
  for (const item of base) bySubject.set(item.subject, [...(bySubject.get(item.subject) ?? []), item]);
  return base.map((item) => {
    const subjectRecords = bySubject.get(item.subject) ?? [];
    const chronological = [...subjectRecords].sort((left, right) => left.date.localeCompare(right.date) || left.id.localeCompare(right.id));
    const index = chronological.findIndex((record) => record.id === item.id);
    const previous = index > 0 ? chronological[index - 1] : null;
    return {
      ...item,
      subjectAveragePercent: roundOne(mean(subjectRecords.map((record) => record.scorePercent))),
      subjectClassAveragePercent: roundOne(mean(subjectRecords.map((record) => record.classAveragePercent))),
      subjectAssessmentCount: subjectRecords.length,
      previousScore: previous?.score ?? null,
      previousMaximumScore: previous?.maximumScore ?? null,
      previousScorePercent: previous?.scorePercent ?? null,
      previousDate: previous?.date ?? null,
      previousClassAveragePercent: previous?.classAveragePercent ?? null,
      changePercentagePoints: previous ? Math.round(item.scorePercent) - Math.round(previous.scorePercent) : null,
      overallAveragePercent,
      overallClassAveragePercent,
      totalAssessments: base.length,
    };
  }).sort((left, right) => right.date.localeCompare(left.date) || right.id.localeCompare(left.id));
}

function roundPercent(score: number, maximum: number) { return maximum ? Math.round((score / maximum) * 1000) / 10 : 0; }
function roundOne(value: number) { return Math.round(value * 10) / 10; }

export function createDemoRemarks(now = new Date(), learnerId = 'a1111111-1111-4111-8111-111111111111'): ParentRemark[] {
  const mira = learnerId === 'a2222222-2222-4222-8222-222222222222';
  const records = [
    { daysAgo: 1, tone: 'positive' as const, message: mira ? 'Mira shared a clear drawing to explain how she compared the fractions.' : 'Aayan explained the last two algebra examples clearly and helped a classmate check their work.' },
    { daysAgo: 7, tone: 'constructive' as const, message: mira ? 'Mira is practising how to label each step in multi-part word problems.' : 'A little more care with units in the final science answers will make his working easier to follow.' },
    { daysAgo: 15, tone: 'positive' as const, message: mira ? 'Mira stayed curious during the plant study and asked a thoughtful follow-up question.' : 'Aayan stayed focused through the reading activity and supported his group discussion.' },
    { daysAgo: 26, tone: 'neutral' as const, message: 'Homework was checked together. The class will revisit two questions at the next session.' },
  ];

  return records.map((record, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - record.daysAgo, 12);
    return {
      id: `demo-report-remark-${index + 1}`,
      learnerId,
      tone: record.tone,
      message: record.message,
      createdAt: `${dateKey(date)}T12:00:00.000Z`,
    };
  });
}

export function formatResultAge(date: string, now = new Date()) {
  const resultDate = new Date(`${date}T12:00:00`);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  const elapsedDays = Math.max(0, Math.floor((today.getTime() - resultDate.getTime()) / 86_400_000));
  if (elapsedDays === 0) return 'Today';
  if (elapsedDays === 1) return 'Yesterday';
  if (elapsedDays < 30) return `${elapsedDays} days ago`;
  const months = Math.floor(elapsedDays / 30);
  if (months < 12) return `${months} ${months === 1 ? 'month' : 'months'} ago`;
  const years = Math.floor(months / 12);
  return `${years} ${years === 1 ? 'year' : 'years'} ago`;
}
