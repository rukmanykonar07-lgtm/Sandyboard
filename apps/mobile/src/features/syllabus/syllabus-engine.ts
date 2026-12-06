import { z } from 'zod';

export const syllabusTopicSchema = z.object({
  topic_id: z.string().min(1),
  canonical_name: z.string().min(1),
  textbook_section: z.string().min(1),
  diary_aliases: z.array(z.string()),
  concepts: z.array(z.string()),
  classification: z.string().optional(),
});

export const syllabusCatalogSchema = z.object({
  schema_version: z.string(),
  dataset_id: z.string().min(1),
  source: z.object({ official_pdf: z.string().url(), source_note: z.string() }),
  curriculum: z.object({
    standard_id: z.string(), book_id: z.string(), subject_id: z.string(),
    chapter_id: z.string(), chapter_display_name: z.string(),
    chapter_outline_from_textbook: z.array(z.string()).min(1),
  }),
  topics: z.array(syllabusTopicSchema).min(1),
});

export type SyllabusCatalog = z.infer<typeof syllabusCatalogSchema>;
export type DiaryTeachingEvent = 'new_teaching' | 'continued_teaching' | 'partial_teaching' | 'revision' | 'practice' | 'homework' | 'assessment' | 'unclear';
export type TopicEvidence = {
  diaryEntryId: string;
  topicId: string;
  event: DiaryTeachingEvent;
  teacherDecision: 'pending' | 'accepted' | 'rejected';
  confidence: number | null;
};

const COUNTING_EVENTS = new Set<DiaryTeachingEvent>(['new_teaching', 'continued_teaching']);

/** Computes progress only from unique selected syllabus topics with accepted teaching evidence. */
export function calculateTermTopicCoverage(selectedTopicIds: string[], evidence: TopicEvidence[]) {
  const selected = new Set(selectedTopicIds);
  const completed = new Set<string>();
  for (const item of evidence) {
    if (selected.has(item.topicId) && item.teacherDecision === 'accepted' && COUNTING_EVENTS.has(item.event)) completed.add(item.topicId);
  }
  const total = selected.size;
  const completedCount = completed.size;
  return {
    completedTopicIds: [...completed].sort(),
    completedCount,
    totalCount: total,
    percent: total ? Math.round((completedCount / total) * 100) : null,
  };
}

/** Exact title/alias matches are suggestions only; ambiguous language stays with teacher review. */
export function findExactDiaryTopicCandidates(text: string, catalog: SyllabusCatalog) {
  const normalize = (value: string) => value.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const normalizedText = normalize(text);
  if (!normalizedText) return [];
  return catalog.topics.flatMap((topic) => {
    const labels = [topic.canonical_name, ...topic.diary_aliases].map(normalize).filter(Boolean);
    const matches = labels.filter((label) => ` ${normalizedText} `.includes(` ${label} `));
    return matches.length ? [{ topicId: topic.topic_id, topicName: topic.canonical_name, matchedLabel: matches.sort((a, b) => b.length - a.length)[0] }] : [];
  });
}

export function findOutOfTermTopicCandidates(text: string, catalog: SyllabusCatalog, selectedTopicIds: string[]) {
  const selected = new Set(selectedTopicIds);
  return findExactDiaryTopicCandidates(text, catalog).filter((candidate) => !selected.has(candidate.topicId));
}

export function groupTopicsByStatus<T extends { status: 'planned' | 'in_progress' | 'completed' }>(topics: T[]) {
  return {
    completed: topics.filter((topic) => topic.status === 'completed'),
    inProgress: topics.filter((topic) => topic.status === 'in_progress'),
    planned: topics.filter((topic) => topic.status === 'planned'),
  };
}
