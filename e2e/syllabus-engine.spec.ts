import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import { calculateTermTopicCoverage, findExactDiaryTopicCandidates, findOutOfTermTopicCandidates, syllabusCatalogSchema } from '../apps/mobile/src/features/syllabus/syllabus-engine';
import { classifyDiaryEvent, decideDiaryEvidence, isSessionOnOrAfterTermStart, isSpecificExactSyllabusLabel, makeDiaryIdempotencyKey, retryDelaySeconds, validateModelClaims } from '../packages/syllabus-engine/src/index';
import { syllabusDemoClass, syllabusDemoDiaryScenarios, syllabusDemoModelResponses } from '../apps/mobile/src/features/syllabus/syllabus-demo-data';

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
  expect(catalog.topics.find((topic) => topic.topic_id === 'MH10_PHY_CH01_T16')?.classification).toBe('supplementary_textbook_callout');
  expect(catalog.topics.find((topic) => topic.topic_id === 'MH10_PHY_CH01_T16')?.textbook_section).toBe('Do you know? — Weightlessness in space');
  expect(catalog.topics.find((topic) => topic.topic_id === 'MH10_PHY_CH01_T17')?.classification).toBe('supplementary_textbook_callout');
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

test('diary events distinguish teaching, partial work, revision, homework, tests and future plans', () => {
  expect(classifyDiaryEvent('Today we taught Kepler laws.')).toBe('new_teaching');
  expect(classifyDiaryEvent('We continued with free fall.')).toBe('continued_teaching');
  expect(classifyDiaryEvent('We started Kepler laws and will continue next class.')).toBe('unclear');
  expect(classifyDiaryEvent('We revised gravitation.')).toBe('revision');
  expect(classifyDiaryEvent('Homework: read the section on gravitation.')).toBe('homework');
  expect(classifyDiaryEvent('We completed a test on gravitation.')).toBe('assessment');
  expect(classifyDiaryEvent('We solved gravitation numericals.')).toBe('practice');
  expect(classifyDiaryEvent('We did not teach free fall today.')).toBe('unclear');
});

test('automatic confirmation requires exact topic text and clear teaching language', () => {
  const topic = { topicId: 't1', title: 'Kepler laws', aliases: ['Kepler’s laws'] };
  const exactTeaching = { topicId: 't1', event: 'new_teaching' as const, confidence: 0.99, evidenceText: 'Today we taught Kepler laws.', explanation: '' };
  expect(decideDiaryEvidence(exactTeaching, topic, true).countable).toBe(true);
  expect(decideDiaryEvidence({ ...exactTeaching, event: 'partial_teaching' }, topic, true).countable).toBe(false);
  expect(decideDiaryEvidence(exactTeaching, topic, false).reviewStatus).toBe('pending');
  expect(decideDiaryEvidence({ ...exactTeaching, evidenceText: '' }, topic, true).countable).toBe(false);
  expect(isSpecificExactSyllabusLabel('Earth')).toBe(false);
  expect(isSpecificExactSyllabusLabel('free fall')).toBe(true);
});

test('model suggestions are limited to literal diary quotes and known topics', () => {
  const topics = [{ topicId: 't1', title: 'Kepler laws', aliases: ['Kepler laws'] }];
  const claims = validateModelClaims([
    { topic_id: 't1', event: 'new_teaching', confidence: 0.8, evidence_text: 'We taught Kepler laws today.', explanation: 'Match.' },
    { topic_id: 'unknown', event: 'new_teaching', confidence: 99, evidence_text: 'We taught Kepler laws today.', explanation: 'Unknown topic.' },
    { topic_id: 't1', event: 'new_teaching', confidence: 0.8, evidence_text: 'We completed all term topics.', explanation: 'Invented quote.' },
  ], 'Today, we taught Kepler laws today.', topics);
  expect(claims).toHaveLength(2);
  expect(claims[0].topicId).toBe('t1');
  expect(claims[0].confidence).toBe(0.8);
  expect(claims[1].topicId).toBeNull();
});

test('retries back off and duplicate diary processing keeps one topic in the total', () => {
  expect(retryDelaySeconds(1)).toBe(15);
  expect(retryDelaySeconds(4)).toBe(120);
  expect(retryDelaySeconds(12)).toBe(3600);
  expect(retryDelaySeconds(0)).toBe(0);
  expect(isSessionOnOrAfterTermStart('2026-06-15', '2026-06-15')).toBe(true);
  expect(isSessionOnOrAfterTermStart('2026-06-14', '2026-06-15')).toBe(false);
  expect(isSessionOnOrAfterTermStart('not-a-date', '2026-06-15')).toBe(false);
  expect(makeDiaryIdempotencyKey('diary-1', '  taught Kepler laws  ')).toBe(makeDiaryIdempotencyKey('diary-1', 'taught Kepler laws'));
  expect(makeDiaryIdempotencyKey('diary-1', 'taught Kepler laws')).not.toBe(makeDiaryIdempotencyKey('diary-2', 'taught Kepler laws'));
  expect(calculateTermTopicCoverage(['t1', 't2'], [
    { topicId: 't1', event: 'new_teaching', teacherDecision: 'accepted' },
    { topicId: 't1', event: 'continued_teaching', teacherDecision: 'accepted' },
    { topicId: 't2', event: 'new_teaching', teacherDecision: 'pending' },
  ])).toMatchObject({ completedCount: 1, totalCount: 2, percent: 50 });
});

test('realistic fake class diaries cover duplicate, partial, excluded, out-of-plan and batch-isolation cases', () => {
  const inCurrentBatch = syllabusDemoDiaryScenarios.filter((scenario) => scenario.batchId === syllabusDemoClass.batchId);
  const accepted = inCurrentBatch.filter((scenario) => scenario.expectedState === 'accepted').map((scenario) => ({
    topicId: scenario.topicId!, event: scenario.event, teacherDecision: 'accepted' as const,
  }));
  expect(inCurrentBatch).toHaveLength(9);
  expect(accepted).toHaveLength(2); // Two diary days, one distinct textbook topic.
  expect(calculateTermTopicCoverage([...syllabusDemoClass.selectedTopicIds], accepted))
    .toMatchObject({ completedCount: 1, totalCount: 10, percent: 10 });
  expect(inCurrentBatch.filter((scenario) => scenario.expectedState === 'out_of_plan')).toHaveLength(1);
  expect(inCurrentBatch.filter((scenario) => ['revision', 'homework', 'assessment', 'unclear'].includes(scenario.event)))
    .toHaveLength(4);
  const secondBatch = syllabusDemoDiaryScenarios.find((scenario) => scenario.batchId === syllabusDemoClass.secondBatchId);
  expect(secondBatch).toBeDefined();
  expect(secondBatch?.expectedCoveredTopicsAfterCase).toBe(1);
  expect(syllabusDemoClass.batchId).not.toBe(syllabusDemoClass.secondBatchId);
});

test('model fixture accepts a quoted semantic suggestion but blocks invented quotes and topic IDs', () => {
  const source = syllabusDemoDiaryScenarios.find((scenario) => scenario.id === 'diary-010-meaning-match-needs-review')!.diaryText;
  const valid = validateModelClaims([syllabusDemoModelResponses.validQuote], source, [
    { topicId: 'MH10_PHY_CH01_T04', title: 'Free fall and equations of motion', aliases: ['free fall'] },
  ]);
  const forged = validateModelClaims([syllabusDemoModelResponses.inventedQuote, syllabusDemoModelResponses.unknownTopic], source, [
    { topicId: 'MH10_PHY_CH01_T04', title: 'Free fall and equations of motion', aliases: ['free fall'] },
  ]);
  expect(valid).toHaveLength(1);
  expect(valid[0].topicId).toBe('MH10_PHY_CH01_T04');
  expect(forged).toHaveLength(1);
  expect(forged[0].topicId).toBeNull();
});
