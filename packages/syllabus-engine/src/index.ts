export type SyllabusTopic = {
  topicId: string;
  title: string;
  aliases: string[];
  concepts?: string[];
  exclusions?: string[];
};

export type DiaryEvent =
  | 'new_teaching'
  | 'continued_teaching'
  | 'partial_teaching'
  | 'revision'
  | 'practice'
  | 'homework'
  | 'assessment'
  | 'unclear';

export type ReviewStatus = 'pending' | 'accepted' | 'rejected';

export type DiaryClaim = {
  topicId: string | null;
  event: DiaryEvent;
  confidence: number | null;
  evidenceText: string;
  explanation: string;
};

export type DiaryEvidence = DiaryClaim & {
  diaryEntryId: string;
  reviewStatus: ReviewStatus;
  matchMethod: 'exact_alias' | 'ai_suggestion' | 'teacher';
};

export type EvidenceDecision = {
  reviewStatus: ReviewStatus;
  countable: boolean;
  reason: string;
};

const COUNTABLE_EVENTS = new Set<DiaryEvent>(['new_teaching', 'continued_teaching']);
const NEGATIVE_OR_FUTURE_MARKER = /\b(not taught|not covered|did not teach|didn't teach|not completed|did not complete|didn't complete|will teach|will cover|next class|tomorrow)\b/i;
const NON_TEACHING_MARKERS: Array<[DiaryEvent, RegExp]> = [
  ['homework', /\b(homework|assignment|to do at home|read at home)\b/i],
  ['assessment', /\b(test|exam|quiz|assessment|unit test)\b/i],
  ['revision', /\b(revision|revise|revised|recap|recapped|reviewed old|revisited)\b/i],
  ['practice', /\b(practised|practiced|practice questions|solved questions|numericals|worksheet)\b/i],
  ['partial_teaching', /\b(started|starting|began|beginning|introduced|introducing|partly|halfway|intro(?:duction)? to)\b/i],
];
const TEACHING_MARKERS: Array<[DiaryEvent, RegExp]> = [
  ['continued_teaching', /\b(continued|resumed|carried on with)\b/i],
  ['new_teaching', /\b(taught|teaching|explained|covered|completed|finished|completed teaching|lesson on)\b/i],
];

export function normalizeSyllabusText(value: string): string {
  return value.normalize('NFKC').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' ');
}

export function findExactDiaryTopicCandidates(text: string, topics: SyllabusTopic[]) {
  const normalizedText = ` ${normalizeSyllabusText(text)} `;
  if (normalizedText.trim() === '') return [];
  return topics.flatMap((topic) => {
    const matchedLabel = [topic.title, ...topic.aliases]
      .map((label) => ({ label, normalized: normalizeSyllabusText(label) }))
      .filter((item) => item.normalized && normalizedText.includes(` ${item.normalized} `))
      .sort((left, right) => right.normalized.length - left.normalized.length)[0];
    return matchedLabel ? [{ topicId: topic.topicId, topicName: topic.title, matchedLabel: matchedLabel.label }] : [];
  });
}

/** Short one-word mentions can suggest a topic but are too broad for automatic approval. */
export function isSpecificExactSyllabusLabel(label: string): boolean {
  const normalized = normalizeSyllabusText(label);
  return normalized.length >= 8 && normalized.split(' ').filter(Boolean).length >= 2;
}

export function classifyDiaryEvent(text: string): DiaryEvent {
  if (NEGATIVE_OR_FUTURE_MARKER.test(text)) return 'unclear';
  for (const [event, marker] of NON_TEACHING_MARKERS) if (marker.test(text)) return event;
  for (const [event, marker] of TEACHING_MARKERS) if (marker.test(text)) return event;
  return 'unclear';
}

export function validateModelClaims(
  claims: Array<Record<string, unknown>>,
  diaryText: string,
  topics: SyllabusTopic[],
): DiaryClaim[] {
  const allowedTopicIds = new Set(topics.map((topic) => topic.topicId));
  const allowedEvents = new Set<DiaryEvent>(['new_teaching', 'continued_teaching', 'partial_teaching', 'revision', 'practice', 'homework', 'assessment', 'unclear']);
  return claims.flatMap((raw) => {
    const evidenceText = typeof raw.evidence_text === 'string' ? raw.evidence_text.trim() : '';
    if (!splitDiaryIntoEvidenceText({ topicId: null, event: 'unclear', confidence: null, evidenceText, explanation: '' }, diaryText)) return [];
    const event = typeof raw.event === 'string' && allowedEvents.has(raw.event as DiaryEvent) ? raw.event as DiaryEvent : 'unclear';
    const requestedTopicId = typeof raw.topic_id === 'string' && allowedTopicIds.has(raw.topic_id) ? raw.topic_id : null;
    const confidence = typeof raw.confidence === 'number' && Number.isFinite(raw.confidence) ? Math.min(1, Math.max(0, raw.confidence)) : null;
    const explanation = typeof raw.explanation === 'string' ? raw.explanation.slice(0, 400) : 'The model did not provide a reason.';
    return [{ topicId: requestedTopicId, event, confidence, evidenceText, explanation }];
  });
}

export function retryDelaySeconds(attemptNumber: number): number {
  if (!Number.isInteger(attemptNumber) || attemptNumber < 1) return 0;
  return Math.min(3600, 15 * (2 ** Math.min(attemptNumber - 1, 8)));
}

/** ISO date comparison keeps evidence from earlier terms out of a new plan. */
export function isSessionOnOrAfterTermStart(sessionDate: string, startsOn: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(sessionDate) && /^\d{4}-\d{2}-\d{2}$/.test(startsOn) && sessionDate >= startsOn;
}

/** AI confidence alone never approves evidence. Auto-accept is limited to exact aliases plus explicit teaching language. */
export function decideDiaryEvidence(claim: DiaryClaim, topic: SyllabusTopic | null, exactAliasMatch: boolean): EvidenceDecision {
  if (!topic || !claim.topicId) return { reviewStatus: 'pending', countable: false, reason: 'No textbook topic was matched.' };
  if (!COUNTABLE_EVENTS.has(claim.event)) return { reviewStatus: 'pending', countable: false, reason: `${claim.event.replaceAll('_', ' ')} does not count as new syllabus coverage.` };
  if (!claim.evidenceText.trim()) return { reviewStatus: 'pending', countable: false, reason: 'The diary has no quoted evidence for this match.' };
  if (!exactAliasMatch) return { reviewStatus: 'pending', countable: false, reason: 'A teacher must confirm this meaning-based match.' };
  if (classifyDiaryEvent(claim.evidenceText) !== claim.event) return { reviewStatus: 'pending', countable: false, reason: 'The quoted diary wording does not clearly support this teaching type.' };
  return { reviewStatus: 'accepted', countable: true, reason: 'Exact topic wording and explicit teaching language found in the published diary.' };
}

export function calculateTermTopicCoverage(selectedTopicIds: string[], evidence: Array<Pick<DiaryEvidence, 'topicId' | 'event' | 'reviewStatus'>>) {
  const selected = new Set(selectedTopicIds);
  const completed = new Set<string>();
  for (const item of evidence) {
    if (item.topicId && selected.has(item.topicId) && item.reviewStatus === 'accepted' && COUNTABLE_EVENTS.has(item.event)) {
      completed.add(item.topicId);
    }
  }
  const totalCount = selected.size;
  const completedCount = completed.size;
  return {
    completedTopicIds: [...completed].sort(),
    completedCount,
    totalCount,
    percent: totalCount ? Math.round((completedCount / totalCount) * 100) : null,
  };
}

export function findOutOfTermTopicCandidates(text: string, topics: SyllabusTopic[], selectedTopicIds: string[]) {
  const selected = new Set(selectedTopicIds);
  return findExactDiaryTopicCandidates(text, topics).filter((candidate) => !selected.has(candidate.topicId));
}

export function makeDiaryIdempotencyKey(diaryEntryId: string, sourceText: string): string {
  // FNV-1a is used only as a stable deduplication key, never as a security hash.
  const input = `${diaryEntryId}\u0000${sourceText.normalize('NFKC').trim()}`;
  let hash = 0x811c9dc5;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function splitDiaryIntoEvidenceText(claim: DiaryClaim, diaryText: string): boolean {
  const quote = normalizeSyllabusText(claim.evidenceText);
  const source = normalizeSyllabusText(diaryText);
  return quote.length >= 4 && source.includes(quote);
}
