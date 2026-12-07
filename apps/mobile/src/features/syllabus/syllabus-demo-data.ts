/** Fictional test data only. These records are for local preview and are never seeded into Supabase. */
export const syllabusDemoClass = {
  learnerName: 'Aayan Sharma',
  gradeLabel: 'Grade 10',
  batchName: 'Batch B',
  organizationId: 'b2222222-2222-4222-8222-222222222222',
  batchId: 'c3333333-3333-4333-8333-333333333333',
  secondBatchId: 'c4444444-4444-4444-8444-444444444444',
  standard: 'MH_SSC_10',
  subject: 'Science',
  academicYear: '2026-2027',
  termNumber: 1,
  selectedTopicIds: [
    'MH10_PHY_CH01_T01', 'MH10_PHY_CH01_T02', 'MH10_PHY_CH01_T03', 'MH10_PHY_CH01_T04',
    'MH10_PHY_CH01_T05', 'MH10_PHY_CH01_T06', 'MH10_PHY_CH01_T07', 'MH10_PHY_CH01_T08',
    'MH10_PHY_CH01_T09', 'MH10_PHY_CH01_T10',
  ],
} as const;

export type DemoDiaryScenario = {
  id: string;
  sessionId: string;
  batchId: string;
  diaryText: string;
  topicId: string | null;
  event: 'new_teaching' | 'continued_teaching' | 'partial_teaching' | 'revision' | 'practice' | 'homework' | 'assessment' | 'unclear';
  expectedState: 'accepted' | 'pending' | 'out_of_plan';
  expectedCoveredTopicsAfterCase: number;
};

export const syllabusDemoDiaryScenarios: DemoDiaryScenario[] = [
  {
    id: 'diary-001-first-coverage', sessionId: 'session-001', batchId: syllabusDemoClass.batchId,
    diaryText: 'Today we explained the concept of gravitation and how Earth attracts objects.',
    topicId: 'MH10_PHY_CH01_T01', event: 'new_teaching', expectedState: 'accepted', expectedCoveredTopicsAfterCase: 1,
  },
  {
    id: 'diary-002-duplicate-continued-coverage', sessionId: 'session-002', batchId: syllabusDemoClass.batchId,
    diaryText: 'We continued with the concept of gravitation using another Earth and Moon example.',
    topicId: 'MH10_PHY_CH01_T01', event: 'continued_teaching', expectedState: 'accepted', expectedCoveredTopicsAfterCase: 1,
  },
  {
    id: 'diary-003-partial-topic', sessionId: 'session-003', batchId: syllabusDemoClass.batchId,
    diaryText: "We started Kepler's first law and will continue next class.",
    topicId: 'MH10_PHY_CH01_T05', event: 'partial_teaching', expectedState: 'pending', expectedCoveredTopicsAfterCase: 1,
  },
  {
    id: 'diary-004-revision', sessionId: 'session-004', batchId: syllabusDemoClass.batchId,
    diaryText: 'We revised gravitation with a short recap.',
    topicId: 'MH10_PHY_CH01_T01', event: 'revision', expectedState: 'pending', expectedCoveredTopicsAfterCase: 1,
  },
  {
    id: 'diary-005-homework-only', sessionId: 'session-005', batchId: syllabusDemoClass.batchId,
    diaryText: "Homework: read Kepler's laws before Friday.",
    topicId: 'MH10_PHY_CH01_T05', event: 'homework', expectedState: 'pending', expectedCoveredTopicsAfterCase: 1,
  },
  {
    id: 'diary-006-assessment-only', sessionId: 'session-006', batchId: syllabusDemoClass.batchId,
    diaryText: 'We held a short test on free fall.',
    topicId: 'MH10_PHY_CH01_T13', event: 'assessment', expectedState: 'pending', expectedCoveredTopicsAfterCase: 1,
  },
  {
    id: 'diary-007-negative-evidence', sessionId: 'session-007', batchId: syllabusDemoClass.batchId,
    diaryText: 'We did not teach escape velocity today; it is planned for next class.',
    topicId: 'MH10_PHY_CH01_T15', event: 'unclear', expectedState: 'pending', expectedCoveredTopicsAfterCase: 1,
  },
  {
    id: 'diary-008-supplementary-outside-plan', sessionId: 'session-008', batchId: syllabusDemoClass.batchId,
    diaryText: 'We introduced gravitational waves from the extra reading box.',
    topicId: 'MH10_PHY_CH01_T17', event: 'partial_teaching', expectedState: 'out_of_plan', expectedCoveredTopicsAfterCase: 1,
  },
  {
    id: 'diary-009-other-batch', sessionId: 'session-009', batchId: syllabusDemoClass.secondBatchId,
    diaryText: 'Today we explained the concept of gravitation and how Earth attracts objects.',
    topicId: 'MH10_PHY_CH01_T01', event: 'new_teaching', expectedState: 'accepted', expectedCoveredTopicsAfterCase: 1,
  },
  {
    id: 'diary-010-meaning-match-needs-review', sessionId: 'session-010', batchId: syllabusDemoClass.batchId,
    diaryText: 'We discussed why objects fall back toward our planet.',
    topicId: 'MH10_PHY_CH01_T04', event: 'new_teaching', expectedState: 'pending', expectedCoveredTopicsAfterCase: 1,
  },
];

export const syllabusDemoModelResponses = {
  validQuote: { topic_id: 'MH10_PHY_CH01_T04', event: 'new_teaching', confidence: 0.77, evidence_text: 'We discussed why objects fall back toward our planet.', explanation: 'Meaning-based match; ask the teacher to confirm.' },
  inventedQuote: { topic_id: 'MH10_PHY_CH01_T04', event: 'new_teaching', confidence: 0.99, evidence_text: 'We completed the whole chapter.', explanation: 'This quote is not in the diary.' },
  unknownTopic: { topic_id: 'fake-topic-id', event: 'new_teaching', confidence: 1, evidence_text: 'We discussed why objects fall back toward our planet.', explanation: 'Model suggested an unlisted topic.' },
} as const;
