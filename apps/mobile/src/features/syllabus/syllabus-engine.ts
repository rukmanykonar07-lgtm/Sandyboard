import { z } from 'zod';
import {
  calculateTermTopicCoverage as calculateCoverage,
  findExactDiaryTopicCandidates as findCandidates,
  findOutOfTermTopicCandidates as findOutsidePlan,
  type DiaryEvidence,
  type SyllabusTopic,
} from '../../../../../packages/syllabus-engine/src/index';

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
    standard_id: z.string(), book_id: z.string(), subject_id: z.string(), chapter_id: z.string(), chapter_display_name: z.string(),
    chapter_outline_from_textbook: z.array(z.string()).min(1),
  }),
  topics: z.array(syllabusTopicSchema).min(1),
});

export type SyllabusCatalog = z.infer<typeof syllabusCatalogSchema>;
export type TopicEvidence = {
  diaryEntryId: string;
  topicId: string;
  event: DiaryEvidence['event'];
  teacherDecision: 'pending' | 'accepted' | 'rejected';
  confidence: number | null;
};

function toSharedTopic(topic: SyllabusCatalog['topics'][number]): SyllabusTopic {
  return { topicId: topic.topic_id, title: topic.canonical_name, aliases: topic.diary_aliases, concepts: topic.concepts };
}

export function calculateTermTopicCoverage(selectedTopicIds: string[], evidence: TopicEvidence[]) {
  return calculateCoverage(selectedTopicIds, evidence.map((item) => ({
    topicId: item.topicId,
    event: item.event,
    reviewStatus: item.teacherDecision,
  })));
}

export function findExactDiaryTopicCandidates(text: string, catalog: SyllabusCatalog) {
  return findCandidates(text, catalog.topics.map(toSharedTopic));
}

export function findOutOfTermTopicCandidates(text: string, catalog: SyllabusCatalog, selectedTopicIds: string[]) {
  return findOutsidePlan(text, catalog.topics.map(toSharedTopic), selectedTopicIds);
}
