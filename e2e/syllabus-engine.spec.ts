import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import { calculateTermTopicCoverage, findExactDiaryTopicCandidates, findOutOfTermTopicCandidates, syllabusCatalogSchema } from '../apps/mobile/src/features/syllabus/syllabus-engine';

const catalogFile = resolve(process.cwd(), 'apps/mobile/src/features/syllabus/catalogs/MH_SSC_Standard10_SciencePart1_Chapter01_Gravitation.json');

test('sample Standard 10 Gravitation catalog follows the official chapter outline', () => {
  const raw = readFileSync(catalogFile, 'utf8').replace(/^\uFEFF/, '');
  const catalog = syllabusCatalogSchema.parse(JSON.parse(raw));
  expect(catalog.topics).toHaveLength(17);
  expect(catalog.curriculum.chapter_outline_from_textbook).toEqual([
    'Gravitation',
    "Kepler's laws",
    'Acceleration due to the gravitational force of the Earth',
    'Free fall',
    'Circular motion and centripetal force',
    "Newton's universal law of gravitation",
    'Escape velocity',
  ]);
  expect(catalog.topics[0].textbook_section).toContain('1.1 Concept of the gravitational force');
  expect(catalog.topics[15].classification).toBe('textbook_subsection');
  expect(catalog.topics[15].textbook_section).toBe('Weightlessness in space');
  expect(catalog.topics[16].classification).toBe('supplementary_textbook_callout');
  expect(findExactDiaryTopicCandidates("Today we taught Kepler's first law", catalog).map((candidate) => candidate.topicId))
    .toContain('MH10_PHY_CH01_T05');
  expect(findOutOfTermTopicCandidates('Today we taught Kepler first law', catalog, ['MH10_PHY_CH01_T01']))
    .toEqual(expect.arrayContaining([expect.objectContaining({ topicId: 'MH10_PHY_CH01_T05' })]));
});

test('syllabus coverage counts unique accepted teaching topics only', () => {
  const selected = ['topic-1', 'topic-2', 'topic-3', 'topic-4', 'topic-5', 'topic-6', 'topic-7', 'topic-8', 'topic-9', 'topic-10'];
  const evidence = [
    { diaryEntryId: 'd1', topicId: 'topic-1', event: 'new_teaching' as const, teacherDecision: 'accepted' as const, confidence: 0.99 },
    { diaryEntryId: 'd2', topicId: 'topic-1', event: 'continued_teaching' as const, teacherDecision: 'accepted' as const, confidence: 0.91 },
    { diaryEntryId: 'd3', topicId: 'topic-2', event: 'partial_teaching' as const, teacherDecision: 'accepted' as const, confidence: 0.97 },
    { diaryEntryId: 'd4', topicId: 'topic-3', event: 'revision' as const, teacherDecision: 'accepted' as const, confidence: 0.99 },
    { diaryEntryId: 'd5', topicId: 'topic-4', event: 'homework' as const, teacherDecision: 'accepted' as const, confidence: 0.99 },
    { diaryEntryId: 'd6', topicId: 'topic-5', event: 'new_teaching' as const, teacherDecision: 'pending' as const, confidence: 0.78 },
    { diaryEntryId: 'd7', topicId: 'topic-6', event: 'new_teaching' as const, teacherDecision: 'accepted' as const, confidence: 0.99 },
  ];
  expect(calculateTermTopicCoverage(selected, evidence)).toMatchObject({ completedCount: 2, totalCount: 10, percent: 20 });
  expect(calculateTermTopicCoverage(Array.from({ length: 10 }, (_, i) => `s${i}`), Array.from({ length: 6 }, (_, i) => ({ diaryEntryId: `s-d${i}`, topicId: `s${i}`, event: 'new_teaching' as const, teacherDecision: 'accepted' as const, confidence: 1 }))).percent).toBe(60);
  expect(calculateTermTopicCoverage(Array.from({ length: 9 }, (_, i) => `e${i}`), Array.from({ length: 5 }, (_, i) => ({ diaryEntryId: `e-d${i}`, topicId: `e${i}`, event: 'new_teaching' as const, teacherDecision: 'accepted' as const, confidence: 1 }))).percent).toBe(56);
  expect(calculateTermTopicCoverage(Array.from({ length: 12 }, (_, i) => `m${i}`), Array.from({ length: 7 }, (_, i) => ({ diaryEntryId: `m-d${i}`, topicId: `m${i}`, event: 'new_teaching' as const, teacherDecision: 'accepted' as const, confidence: 1 }))).percent).toBe(58);
});
