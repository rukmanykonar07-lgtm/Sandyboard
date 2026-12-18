import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { SupabaseClient } from '@supabase/supabase-js';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, BookOpenCheck, Check, CircleHelp, Clock3, RotateCcw, Send, ShieldCheck } from 'lucide-react-native';
import catalogJson from './catalogs/MH_SSC_Standard10_SciencePart1_Chapter01_Gravitation.json';
import { syllabusDemoClass, syllabusDemoDiaryScenarios } from './syllabus-demo-data';
import { AppText as Text } from '@/design/AppText';
import { colors, radii, spacing, typeScale } from '@/design/tokens';
import { useSession } from '@/providers/SessionProvider';
import { supabase } from '@/lib/supabase';
import { classifyDiaryEvent, decideDiaryEvidence, findExactDiaryTopicCandidates, isSpecificExactSyllabusLabel, type DiaryEvent } from '../../../../../packages/syllabus-engine/src/index';

type CatalogTopic = { id: string; canonical_name: string; textbook_section: string; aliases: string[]; concepts: string[]; scope: string };
type Catalog = { id: string; standard_id: string; subject_id: string; subject_display_name: string; chapter_display_name: string };
type TeachingAssignment = { organization_id: string; batch_id: string; subject_id: string; batch_name: string; grade_label: string | null; academic_year: string | null; subject_name: string };
type ProgressSummary = { key: string; batch_id: string; subject_id: string; grade_label: string | null; batch_name: string; subject_name: string; term_number: number; completed: number; total: number; inProgress: number; percent: number };
type Evidence = { id: string; topic_id: string | null; event_kind: string; review_state: string; source_excerpt: string; explanation: string; model_confidence: number | null; topic_name: string | null; session_date: string | null };
type Workspace = { assignments: TeachingAssignment[]; catalogs: Catalog[] };
type DiarySession = { id: string; session_date: string; starts_at: string | null; diary_id: string | null; taught_summary: string; homework: string | null; published_at: string | null };

const demoTopics = (catalogJson as unknown as { topics: Array<{ topic_id: string; canonical_name: string; textbook_section: string; diary_aliases: string[]; concepts: string[]; classification?: string }> }).topics;
const demoCoreTopics = demoTopics.filter((topic) => topic.classification !== 'supplementary_textbook_callout');
const demoChapterId = (catalogJson as unknown as { curriculum: { chapter_display_name: string } }).curriculum.chapter_display_name;
const scenarioReasons: Record<string, string> = {
  'diary-001-first-coverage': 'Exact textbook alias and explicit teaching language.',
  'diary-002-duplicate-continued-coverage': 'Same topic on another day; this stays one completed topic in the total.',
  'diary-003-partial-topic': 'Partial teaching needs teacher confirmation before it counts as complete.',
  'diary-004-revision': 'Revision stays in the history but does not add new coverage.',
  'diary-005-homework-only': 'Homework alone does not show that the class taught the topic.',
  'diary-006-assessment-only': 'A test checks learning; it does not count as new teaching.',
  'diary-007-negative-evidence': 'The wording says this topic was not taught and is planned for later.',
  'diary-008-supplementary-outside-plan': 'This supplementary topic is outside the selected term plan.',
  'diary-010-meaning-match-needs-review': 'Meaning-based matches wait for a teacher to confirm them.',
};
type DemoStory = { id: string; topicId: string; event: DiaryEvent; state: 'pending' | 'accepted' | 'rejected' | 'out_of_plan'; quote: string; reason: string };
const demoStories: DemoStory[] = syllabusDemoDiaryScenarios.filter((story) => story.batchId === syllabusDemoClass.batchId).map((story) => ({
  id: story.id,
  topicId: story.topicId ?? '',
  event: story.event,
  state: story.expectedState,
  quote: story.diaryText,
  reason: scenarioReasons[story.id] ?? 'Review this diary entry before changing progress.',
}));
const localDateInput = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};
const isValidDateInput = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

function dbClient(): SupabaseClient<any> | null {
  return supabase as unknown as SupabaseClient<any> | null;
}

async function getWorkspace(userId: string): Promise<Workspace> {
  const db = dbClient();
  if (!db) throw new Error('Sandyboard is not connected to its data service.');
  const [{ data: assignments, error: assignmentError }, { data: catalogs, error: catalogError }] = await Promise.all([
    db.from('batch_subjects').select('organization_id,batch_id,subject_id,batch:batches!inner(name,grade_label,academic_year),subject:subjects!inner(name)')
      .eq('teacher_user_id', userId),
    db.from('curriculum_catalogs').select('id,standard_id,subject_id,subject_display_name,chapter_display_name').order('standard_id').order('subject_display_name'),
  ]);
  if (assignmentError || catalogError) throw new Error('Teaching classes could not be loaded. Check your account access and try again.');
  return {
    assignments: (assignments ?? []).map((row: any) => ({
      organization_id: row.organization_id, batch_id: row.batch_id, subject_id: row.subject_id,
      batch_name: row.batch?.name ?? 'Class', grade_label: row.batch?.grade_label ?? null,
      academic_year: row.batch?.academic_year ?? null, subject_name: row.subject?.name ?? 'Subject',
    })),
    catalogs: catalogs ?? [],
  };
}

async function getTeacherProgress(assignments: TeachingAssignment[]): Promise<ProgressSummary[]> {
  const db = dbClient();
  if (!db || !assignments.length) return [];
  const batchIds = [...new Set(assignments.map((assignment) => assignment.batch_id))];
  const { data, error } = await db.from('parent_syllabus_topic_progress')
    .select('organization_id,batch_id,subject_id,term_number,subject_name,topic_title,progress_status')
    .in('batch_id', batchIds);
  if (error) throw new Error('Your assigned syllabus progress could not be loaded.');
  const allowed = new Map(assignments.map((assignment) => [`${assignment.organization_id}:${assignment.batch_id}:${assignment.subject_id}`, assignment]));
  const groups = new Map<string, { assignment: TeachingAssignment; term: number; completed: number; total: number; inProgress: number }>();
  for (const row of data ?? []) {
    const assignment = allowed.get(`${row.organization_id}:${row.batch_id}:${row.subject_id}`);
    if (!assignment) continue;
    const key = `${row.organization_id}:${row.batch_id}:${row.subject_id}:${row.term_number}`;
    const group = groups.get(key) ?? { assignment, term: row.term_number, completed: 0, total: 0, inProgress: 0 };
    group.total += 1;
    if (row.progress_status === 'completed') group.completed += 1;
    if (row.progress_status === 'in_progress') group.inProgress += 1;
    groups.set(key, group);
  }
  return [...groups.entries()].map(([key, group]) => ({
    key, batch_id: group.assignment.batch_id, subject_id: group.assignment.subject_id,
    grade_label: group.assignment.grade_label, batch_name: group.assignment.batch_name,
    subject_name: group.assignment.subject_name, term_number: group.term,
    completed: group.completed, total: group.total, inProgress: group.inProgress,
    percent: group.total ? Math.round(group.completed / group.total * 100) : 0,
  }));
}

function catalogMatchesAssignment(catalog: Catalog, assignment: TeachingAssignment) {
  const gradeNumber = assignment.grade_label?.match(/\d+/)?.[0];
  const catalogGradeNumber = catalog.standard_id.match(/\d+/)?.[0];
  const gradeMatches = !gradeNumber || !catalogGradeNumber || gradeNumber === catalogGradeNumber;
  const subjectNeedle = assignment.subject_name.trim().toLocaleLowerCase();
  const subjectHaystack = `${catalog.subject_display_name} ${catalog.subject_id}`.toLocaleLowerCase();
  const subjectMatches = subjectNeedle.length > 0 && subjectHaystack.includes(subjectNeedle);
  return gradeMatches && subjectMatches;
}

const assignmentKey = (assignment: TeachingAssignment) => `${assignment.organization_id}:${assignment.batch_id}:${assignment.subject_id}`;

async function getCatalogTopics(catalogId: string): Promise<CatalogTopic[]> {
  const db = dbClient();
  if (!db) return [];
  const { data, error } = await db.from('curriculum_topics').select('id,canonical_name,textbook_section,aliases,concepts,scope')
    .eq('catalog_id', catalogId).order('sequence_order');
  if (error) throw new Error('The topics for this textbook could not be loaded.');
  return data ?? [];
}

async function getEvidence(assignment: TeachingAssignment): Promise<Evidence[]> {
  const db = dbClient();
  if (!db) return [];
  const { data, error } = await db.from('diary_topic_evidence')
    .select('id,topic_id,event_kind,review_state,source_excerpt,explanation,model_confidence,topic:curriculum_topics(canonical_name),diary:diary_entries(session:class_sessions(session_date))')
    .eq('organization_id', assignment.organization_id).eq('batch_id', assignment.batch_id).eq('subject_id', assignment.subject_id)
    .in('review_state', ['pending', 'out_of_plan']).order('created_at', { ascending: false }).limit(50);
  if (error) throw new Error('Diary suggestions could not be loaded.');
  return (data ?? []).map((row: any) => ({
    id: row.id, topic_id: row.topic_id, event_kind: row.event_kind, review_state: row.review_state,
    source_excerpt: row.source_excerpt, explanation: row.explanation, model_confidence: row.model_confidence,
    topic_name: row.topic?.canonical_name ?? null, session_date: row.diary?.session?.session_date ?? null,
  }));
}

async function getDiarySessions(assignment: TeachingAssignment): Promise<DiarySession[]> {
  const db = dbClient();
  if (!db) return [];
  const since = new Date();
  since.setDate(since.getDate() - 90);
  const fromDate = `${since.getFullYear()}-${String(since.getMonth() + 1).padStart(2, '0')}-${String(since.getDate()).padStart(2, '0')}`;
  const { data, error } = await db.from('class_sessions')
    .select('id,session_date,starts_at,diary:diary_entries(id,taught_summary,homework,published_at)')
    .eq('organization_id', assignment.organization_id).eq('batch_id', assignment.batch_id).eq('subject_id', assignment.subject_id)
    .gte('session_date', fromDate).lte('session_date', localDateInput()).order('session_date', { ascending: false }).limit(60);
  if (error) throw new Error('Class dates could not be loaded.');
  return (data ?? []).map((row: any) => ({
    id: row.id, session_date: row.session_date, starts_at: row.starts_at,
    diary_id: row.diary?.[0]?.id ?? null, taught_summary: row.diary?.[0]?.taught_summary ?? '',
    homework: row.diary?.[0]?.homework ?? null, published_at: row.diary?.[0]?.published_at ?? null,
  }));
}

function SampleTeacherSyllabus({ initialTerm }: { initialTerm: number }) {
  const router = useRouter();
  const [tab, setTab] = useState<'plan' | 'diary' | 'review'>('plan');
  const [term, setTerm] = useState<number>(initialTerm);
  const [startsOn, setStartsOn] = useState(localDateInput());
  const [selected, setSelected] = useState(() => new Set<string>(demoCoreTopics.map((topic) => topic.topic_id)));
  const [stories, setStories] = useState<DemoStory[]>(demoStories);
  const [diaryText, setDiaryText] = useState('');
  const [homeworkText, setHomeworkText] = useState('');
  const [notice, setNotice] = useState('Changes in this sample stay on this device preview.');
  const completed = stories.filter((story) => story.state === 'accepted' && ['new_teaching', 'continued_teaching'].includes(story.event) && selected.has(story.topicId)).length;
  const percent = selected.size ? Math.round((new Set(stories.filter((story) => story.state === 'accepted' && ['new_teaching', 'continued_teaching'].includes(story.event) && selected.has(story.topicId)).map((story) => story.topicId)).size / selected.size) * 100) : 0;
  const topicsById = new Map(demoTopics.map((topic) => [topic.topic_id, topic]));
  const chapterIsSelected = demoCoreTopics.every((topic) => selected.has(topic.topic_id));

  const reviewStory = (id: string, accepted: boolean) => {
    setStories((current) => current.map((story) => story.id === id ? { ...story, state: accepted ? 'accepted' : 'rejected', event: accepted && story.event === 'partial_teaching' ? 'new_teaching' : story.event } : story));
    setNotice(accepted ? 'Confirmed complete. The topic counts once in the selected term.' : 'Suggestion set aside. It will not change progress.');
  };

  const toggleDemoChapter = () => setSelected(chapterIsSelected ? new Set() : new Set(demoCoreTopics.map((topic) => topic.topic_id)));

  const publishSampleDiary = () => {
    const summary = diaryText.trim();
    if (!summary) { setNotice('Write what the class covered before publishing the sample diary.'); return; }
    const event = classifyDiaryEvent(summary);
    const candidates = findExactDiaryTopicCandidates(summary, demoTopics.map((topic) => ({ topicId: topic.topic_id, title: topic.canonical_name, aliases: topic.diary_aliases, concepts: topic.concepts })));
    const created: DemoStory[] = candidates.length ? candidates.map((candidate, index) => {
      const sourceTopic = demoTopics.find((topic) => topic.topic_id === candidate.topicId)!;
      const exact = isSpecificExactSyllabusLabel(candidate.matchedLabel);
      const decision = decideDiaryEvidence({ topicId: candidate.topicId, event, confidence: null, evidenceText: summary, explanation: '' }, { topicId: sourceTopic.topic_id, title: sourceTopic.canonical_name, aliases: sourceTopic.diary_aliases }, exact);
      const outside = !selected.has(candidate.topicId);
      return {
        id: `demo-teacher-diary-${Date.now()}-${index}`, topicId: candidate.topicId, event,
        state: outside ? 'out_of_plan' : decision.reviewStatus,
        quote: summary,
        reason: outside ? 'The diary names a topic outside the selected term plan.' : decision.reason,
      };
    }) : [{ id: `demo-teacher-diary-${Date.now()}`, topicId: '', event, state: 'pending', quote: summary, reason: 'No exact textbook topic was found. A real meaning-based suggestion waits for the configured matcher and teacher review.' }];
    setStories((current) => [...created, ...current]);
    setNotice('Sample diary published. Its matching suggestions are now in Diary review.');
    setDiaryText('');
    setHomeworkText('');
    setTab('review');
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <View style={styles.topbar}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back to parent preview" style={styles.backButton}><ArrowLeft size={19} color={colors.ink} /></Pressable>
        <View style={styles.topbarText}><Text style={styles.kicker}>TEACHER WORKSPACE · SAMPLE</Text><Text style={styles.title}>Syllabus tracker</Text></View>
        <View style={styles.sampleTag}><Text style={styles.sampleTagText}>DEMO</Text></View>
      </View>
      <View style={styles.infoCard}><ShieldCheck size={18} color={colors.primaryDark} /><Text style={styles.infoText}>A teacher reviews diary suggestions and chooses what belongs in each term. Partial teaching, revision, practice and homework never complete a topic by themselves.</Text></View>
      <View style={styles.classCard}><Text style={styles.classEyebrow}>YOUR CLASS</Text><Text style={styles.classTitle}>{syllabusDemoClass.gradeLabel} · {syllabusDemoClass.batchName}</Text><Text style={styles.classSubtitle}>Science · Maharashtra SSC · Gravitation</Text></View>
      <View style={styles.tabs}>
        <TabButton title="Term plan" active={tab === 'plan'} onPress={() => setTab('plan')} />
        <TabButton title="Class diary" active={tab === 'diary'} onPress={() => setTab('diary')} />
        <TabButton title="Diary review" badge={stories.filter((story) => ['pending', 'out_of_plan'].includes(story.state)).length} active={tab === 'review'} onPress={() => setTab('review')} />
      </View>
      {tab === 'plan' ? (
        <>
          <View style={styles.sectionHeading}><View><Text style={styles.sectionTitle}>Choose term chapters</Text><Text style={styles.subhead}>Choosing a chapter includes its core textbook topics.</Text></View><BookOpenCheck size={20} color={colors.primaryDark} /></View>
          <View style={styles.termRow}>{[1, 2, 3, 4].map((item) => <Pressable key={item} onPress={() => setTerm(item)} style={[styles.termButton, term === item && styles.termButtonActive]} accessibilityRole="button" accessibilityState={{ selected: term === item }}><Text style={[styles.termLabel, term === item && styles.termLabelActive]}>Term {item}</Text></Pressable>)}</View>
          <Text style={styles.fieldLabel}>TERM START DATE · YYYY-MM-DD</Text>
          <TextInput accessibilityLabel="Term start date" value={startsOn} onChangeText={setStartsOn} placeholder="2026-06-15" keyboardType="numbers-and-punctuation" autoCapitalize="none" style={styles.dateInput} />
          <View style={styles.planSummary}><View><Text style={styles.summaryLabel}>TERM {term} · SELECTED CHAPTERS</Text><Text style={styles.summaryValue}>{chapterIsSelected ? '1 chapter' : '0 chapters'}</Text></View><View style={styles.coveragePill}><Text style={styles.coverageValue}>{percent}% covered</Text></View></View>
          <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: chapterIsSelected }} onPress={toggleDemoChapter} style={[styles.chapterChoice, chapterIsSelected && styles.chapterChoiceSelected]}>
            <View style={[styles.checkbox, chapterIsSelected && styles.checkboxChecked]}>{chapterIsSelected ? <Check size={14} color={colors.white} strokeWidth={2.6} /> : null}</View>
            <View style={styles.chapterChoiceIcon}><BookOpenCheck size={19} color={colors.primaryDark} /></View>
            <View style={styles.topicCopy}><Text style={styles.topicName}>{demoChapterId}</Text><Text style={styles.topicMeta}>{demoCoreTopics.length} core topics are included automatically</Text></View>
            <Text style={styles.topicNumber}>{chapterIsSelected ? 'INCLUDED' : 'ADD'}</Text>
          </Pressable>
          <View style={styles.chapterMappingNote}><ShieldCheck size={15} color={colors.positive} /><Text style={styles.chapterMappingText}>The chapter catalog supplies the topic IDs. This preview includes all {demoCoreTopics.length} core topic IDs with the chapter selection.</Text></View>
          <View style={styles.chapterConstraintNote}><Clock3 size={15} color={colors.caution} /><Text style={styles.chapterConstraintText}>The current term-plan database supports one chapter per plan. Multi-chapter terms need a database update.</Text></View>
          <Pressable accessibilityRole="button" disabled={!chapterIsSelected || !isValidDateInput(startsOn)} onPress={() => { setStories((current) => current.map((story) => story.state === 'out_of_plan' && selected.has(story.topicId) ? { ...story, state: 'pending', reason: 'Now inside the selected term. Review the original diary before deciding if it is complete.' } : story)); setNotice(`Term ${term} draft saved with 1 chapter and ${selected.size} topics from ${startsOn}. In a connected teacher account, Publish shares this version with parents.`); }} style={[styles.primaryButton, (!chapterIsSelected || !isValidDateInput(startsOn)) && styles.buttonDisabled]}><Send size={17} color={colors.white} /><Text style={styles.primaryButtonText}>Save term {term} plan</Text></Pressable>
          <Text style={styles.smallPrint}>A live plan stays a draft until you publish it. Existing published versions remain in history.</Text>
        </>
      ) : tab === 'diary' ? (
        <>
          <View style={styles.sectionHeading}><View><Text style={styles.sectionTitle}>Publish class diary</Text><Text style={styles.subhead}>Write the lesson in your own words. The matcher separates teaching from homework.</Text></View><BookOpenCheck size={20} color={colors.primaryDark} /></View>
          <View style={styles.diaryContext}><Text style={styles.classEyebrow}>TODAY’S SAMPLE CLASS</Text><Text style={styles.topicName}>Science · Gravitation</Text><Text style={styles.topicMeta}>This entry stays in the local sample and never reaches Supabase.</Text></View>
          <Text style={styles.fieldLabel}>WHAT DID THE CLASS COVER?</Text>
          <TextInput accessibilityLabel="Class diary lesson" value={diaryText} onChangeText={setDiaryText} multiline textAlignVertical="top" placeholder="Example: We completed free fall and started escape velocity…" style={styles.diaryInput} />
          <Text style={styles.fieldLabel}>HOMEWORK · OPTIONAL</Text>
          <TextInput accessibilityLabel="Class diary homework" value={homeworkText} onChangeText={setHomeworkText} multiline textAlignVertical="top" placeholder="Example: Read the next section before Friday." style={styles.diaryInputSmall} />
          <Pressable accessibilityRole="button" disabled={!diaryText.trim()} onPress={publishSampleDiary} style={[styles.primaryButton, !diaryText.trim() && styles.buttonDisabled]}><Send size={17} color={colors.white} /><Text style={styles.primaryButtonText}>Publish sample diary</Text></Pressable>
          <Text style={styles.smallPrint}>Real class dates trigger the background matcher after a teacher publishes. This preview uses local suggestions to test the screen flow.</Text>
        </>
      ) : (
        <>
          <View style={styles.sectionHeading}><View><Text style={styles.sectionTitle}>Review diary matches</Text><Text style={styles.subhead}>Approve only when the quote supports the topic and teaching status.</Text></View><CircleHelp size={20} color={colors.primaryDark} /></View>
          {stories.map((story) => {
            const topic = topicsById.get(story.topicId);
            return <View key={story.id} testID={`diary-review-${story.id}`} style={styles.evidenceCard}>
              <View style={styles.evidenceTop}><View style={[styles.statusPill, story.state === 'accepted' ? styles.statusAccepted : story.state === 'rejected' ? styles.statusRejected : story.state === 'out_of_plan' ? styles.statusOutside : styles.statusPending]}><Text style={styles.statusText}>{story.state.replace('_', ' ').toUpperCase()}</Text></View><Text style={styles.eventType}>{story.event.replaceAll('_', ' ')}</Text></View>
              <Text style={styles.quote}>“{story.quote}”</Text>
              <View style={styles.evidenceMatch}><BookOpenCheck size={15} color={colors.primaryDark} /><Text style={styles.evidenceTopic}>{topic?.canonical_name ?? 'No clear textbook match'}</Text></View>
              <Text style={styles.reason}>{story.reason}</Text>
              {story.state === 'pending' ? <View style={styles.reviewActions}><Pressable accessibilityRole="button" onPress={() => reviewStory(story.id, false)} style={styles.secondaryButton}><Text style={styles.secondaryButtonText}>Set aside</Text></Pressable><Pressable accessibilityRole="button" disabled={!story.topicId} onPress={() => reviewStory(story.id, true)} style={[styles.acceptButton, !story.topicId && styles.buttonDisabled]}><Check size={15} color={colors.white} /><Text style={styles.acceptText}>{story.event === 'partial_teaching' ? 'Confirm complete' : 'Confirm'}</Text></Pressable></View> : story.state === 'out_of_plan' ? <View style={styles.reviewActions}><Pressable accessibilityRole="button" onPress={() => { setSelected((current) => new Set([...current, story.topicId])); setTab('plan'); setNotice('Topic added to the draft selection. Save the term plan, then review its diary evidence.'); }} style={styles.secondaryButton}><Text style={styles.secondaryButtonText}>Add to term plan</Text></Pressable></View> : <Text style={styles.reviewedLabel}>{story.state === 'accepted' ? 'Reviewed · confirmed' : 'Reviewed · not counted'}</Text>}
            </View>;
          })}
          <View style={styles.reminder}><Clock3 size={16} color={colors.caution} /><Text style={styles.reminderText}>If a diary mentions a topic outside the current plan, review the term plan before adding it. The engine will not guess that a new term has started.</Text></View>
        </>
      )}
      <View style={styles.notice}><RotateCcw size={14} color={colors.muted} /><Text style={styles.noticeText}>{notice}</Text></View>
    </ScrollView>
  );
}

export function TeacherSyllabusScreen() {
  const { state } = useSession();
  const params = useLocalSearchParams<{ term?: string }>();
  const initialTerm = Math.min(5, Math.max(1, Number(params.term) || syllabusDemoClass.termNumber));
  if (state.status === 'demo') return <SampleTeacherSyllabus initialTerm={initialTerm} />;
  if (state.status !== 'signed-in') return <NotConnected />;
  return <RemoteTeacherSyllabus userId={state.session.user.id} initialTerm={initialTerm} />;
}

function RemoteTeacherSyllabus({ userId, initialTerm }: { userId: string; initialTerm: number }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [assignmentIndex, setAssignmentIndex] = useState(0);
  const [catalogIndex, setCatalogIndex] = useState(0);
  const [selectedProgressKeys, setSelectedProgressKeys] = useState<string[]>([]);
  const [progressSelectionReady, setProgressSelectionReady] = useState(false);
  const [progressSelectorOpen, setProgressSelectorOpen] = useState(false);
  const [chapterTopicsOpen, setChapterTopicsOpen] = useState(false);
  const [term, setTerm] = useState(initialTerm);
  const [startsOn, setStartsOn] = useState(localDateInput());
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState('Choose the chapter for this term. Its topics will be included automatically.');
  const [tab, setTab] = useState<'plan' | 'diary' | 'review'>('plan');
  const [busy, setBusy] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [diaryText, setDiaryText] = useState('');
  const [homeworkText, setHomeworkText] = useState('');
  const workspaceQuery = useQuery({ queryKey: ['teacher-syllabus-workspace', userId], queryFn: () => getWorkspace(userId) });
  const workspace = workspaceQuery.data;
  const assignment = workspace?.assignments[assignmentIndex];
  const eligibleCatalogs = assignment ? (workspace?.catalogs ?? []).filter((item) => catalogMatchesAssignment(item, assignment)) : [];
  const catalog = eligibleCatalogs[catalogIndex];
  const topicsQuery = useQuery({ queryKey: ['syllabus-catalog-topics', catalog?.id], enabled: !!catalog?.id, queryFn: () => getCatalogTopics(catalog!.id) });
  const evidenceQuery = useQuery({ queryKey: ['diary-topic-review', assignment?.batch_id, assignment?.subject_id], enabled: !!assignment, queryFn: () => getEvidence(assignment!) });
  const diarySessionsQuery = useQuery({ queryKey: ['teacher-diary-sessions', assignment?.batch_id, assignment?.subject_id], enabled: !!assignment && tab === 'diary', queryFn: () => getDiarySessions(assignment!) });
  const assignedProgressKeys = useMemo(() => (workspace?.assignments ?? []).map(assignmentKey), [workspace?.assignments]);
  const selectedProgressAssignments = useMemo(() => (workspace?.assignments ?? []).filter((item) => selectedProgressKeys.includes(assignmentKey(item))), [selectedProgressKeys, workspace?.assignments]);
  const progressQuery = useQuery({
    queryKey: ['teacher-syllabus-progress', userId, [...selectedProgressKeys].sort()],
    enabled: progressSelectionReady && selectedProgressAssignments.length > 0,
    queryFn: () => getTeacherProgress(selectedProgressAssignments),
  });
  const db = dbClient();
  const topics = topicsQuery.data ?? [];
  const diarySessions = diarySessionsQuery.data ?? [];
  const selectedSession = diarySessions.find((session) => session.id === selectedSessionId) ?? diarySessions[0] ?? null;
  useEffect(() => {
    if (!workspace || progressSelectionReady) return;
    setSelectedProgressKeys(assignedProgressKeys);
    setProgressSelectionReady(true);
  }, [assignedProgressKeys, progressSelectionReady, workspace]);
  useEffect(() => {
    if (!selectedSession || selectedSession.id === selectedSessionId) return;
    setSelectedSessionId(selectedSession.id);
    setDiaryText(selectedSession.taught_summary);
    setHomeworkText(selectedSession.homework ?? '');
  }, [selectedSession, selectedSessionId]);
  useEffect(() => {
    if (!catalog || !topicsQuery.data) return;
    setSelected(new Set(topicsQuery.data.map((topic) => topic.id)));
  }, [catalog?.id, topicsQuery.data]);
  const toggleProgressAssignment = (item: TeachingAssignment) => {
    const key = assignmentKey(item);
    setSelectedProgressKeys((current) => current.includes(key) ? current.filter((value) => value !== key) : [...current, key]);
  };

  const publishPlan = async () => {
    if (!db || !assignment || !catalog || selected.size === 0) return;
    setBusy(true);
    try {
      const { data: draftId, error: draftError } = await db.rpc('create_term_syllabus_draft', {
        _organization_id: assignment.organization_id, _batch_id: assignment.batch_id,
        _subject_id: assignment.subject_id, _catalog_id: catalog.id, _term_number: term,
        _source_version_id: null, _starts_on: startsOn,
      });
      if (draftError || !draftId) throw draftError ?? new Error('Draft could not be created.');
      const { error: saveError } = await db.rpc('save_term_syllabus_topics', { _version_id: draftId, _topic_ids: [...selected] });
      if (saveError) throw saveError;
      const { error: publishError } = await db.rpc('publish_term_syllabus', { _version_id: draftId });
      if (publishError) throw publishError;
      setNotice(`Term ${term} plan published with ${selected.size} topics from ${startsOn}. Earlier diaries are matched from that date.`);
      await queryClient.invalidateQueries({ queryKey: ['parent-home'] });
      await workspaceQuery.refetch();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'The term plan could not be published.');
    } finally { setBusy(false); }
  };

  const reviewEvidence = async (evidenceId: string, accept: boolean, topicId: string | null, eventKind: string) => {
    if (!db) return;
    setBusy(true);
    try {
      const { error } = await db.rpc('review_diary_topic_evidence', {
        _evidence_id: evidenceId, _decision: accept ? 'accepted' : 'rejected', _term_number: term,
        _corrected_topic_id: topicId, _corrected_event: accept && eventKind === 'partial_teaching' ? 'new_teaching' : null,
      });
      if (error) throw error;
      setNotice(accept ? 'Suggestion confirmed and syllabus progress recalculated.' : 'Suggestion set aside. It will not count as completed.' );
      await evidenceQuery.refetch();
      await queryClient.invalidateQueries({ queryKey: ['parent-home'] });
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'This suggestion could not be reviewed.');
    } finally { setBusy(false); }
  };

  const publishDiary = async () => {
    if (!db || !assignment || !selectedSession || !diaryText.trim()) return;
    setBusy(true);
    try {
      const content = {
        organization_id: assignment.organization_id,
        batch_id: assignment.batch_id,
        session_id: selectedSession.id,
        subject_id: assignment.subject_id,
        taught_summary: diaryText.trim(),
        homework: homeworkText.trim() || null,
        published_at: new Date().toISOString(),
      };
      const result = selectedSession.diary_id
        ? await db.from('diary_entries').update(content).eq('id', selectedSession.diary_id)
        : await db.from('diary_entries').insert({ ...content, created_by: userId });
      if (result.error) throw result.error;
      setNotice('Class diary published. Syllabus matching will run in the background; suggestions will appear for teacher review.');
      await diarySessionsQuery.refetch();
      await queryClient.invalidateQueries({ queryKey: ['diary-topic-review', assignment.batch_id, assignment.subject_id] });
      await queryClient.invalidateQueries({ queryKey: ['parent-home'] });
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Class diary could not be published.');
    } finally { setBusy(false); }
  };

  if (workspaceQuery.isLoading) return <LoadingState />;
  if (workspaceQuery.isError) return <ErrorState message={workspaceQuery.error.message} onRetry={() => void workspaceQuery.refetch()} />;
  if (!workspace?.assignments.length) return <EmptyAssignment onBack={() => router.back()} />;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <View style={styles.topbar}><Pressable onPress={() => router.back()} style={styles.backButton}><ArrowLeft size={19} color={colors.ink} /></Pressable><View style={styles.topbarText}><Text style={styles.kicker}>TEACHER WORKSPACE</Text><Text style={styles.title}>Syllabus tracker</Text></View><ShieldCheck size={20} color={colors.positive} /></View>
      <View style={styles.infoCard}><ShieldCheck size={18} color={colors.primaryDark} /><Text style={styles.infoText}>Only confirmed new or continued teaching changes parent progress. Partial teaching, revision, practice, homework and tests stay outside the completed count.</Text></View>
      <Text style={styles.fieldLabel}>CLASS AND SUBJECT</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalChoices}>{workspace.assignments.map((item, index) => <Pressable key={assignmentKey(item)} onPress={() => { setAssignmentIndex(index); setCatalogIndex(0); void evidenceQuery.refetch(); }} style={[styles.choice, assignmentIndex === index && styles.choiceSelected]}><Text style={[styles.choiceText, assignmentIndex === index && styles.choiceTextSelected]}>{item.grade_label ?? item.batch_name} · {item.subject_name}</Text></Pressable>)}</ScrollView>
      <View style={styles.classCard}><Text style={styles.classEyebrow}>SELECTED CLASS</Text><Text style={styles.classTitle}>{assignment?.grade_label ?? 'Class'} · {assignment?.batch_name}</Text><Text style={styles.classSubtitle}>{assignment?.subject_name} · {assignment?.academic_year ?? 'Current year'}</Text></View>
      <View style={styles.progressOverview}>
        <View style={styles.progressOverviewHeader}><View style={styles.progressOverviewCopy}><Text style={styles.progressOverviewTitle}>My syllabus progress</Text><Text style={styles.progressOverviewSubtitle}>Choose one or more assigned class and subject pairs.</Text></View><Pressable accessibilityRole="button" accessibilityState={{ expanded: progressSelectorOpen }} onPress={() => setProgressSelectorOpen((value) => !value)} style={styles.progressSelectButton}><Text style={styles.progressSelectText}>{selectedProgressAssignments.length} selected</Text></Pressable></View>
        {progressSelectorOpen ? <View style={styles.progressSubjectPicker}>{workspace.assignments.map((item) => {
          const checked = selectedProgressKeys.includes(assignmentKey(item));
          return <Pressable key={assignmentKey(item)} accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={() => toggleProgressAssignment(item)} style={styles.progressSubjectOption}><View style={[styles.checkbox, checked && styles.checkboxChecked]}>{checked ? <Check size={13} color={colors.white} /> : null}</View><View style={styles.topicCopy}><Text style={styles.progressSubjectName}>{item.subject_name}</Text><Text style={styles.topicMeta}>{item.grade_label ?? item.batch_name} · {item.batch_name}</Text></View></Pressable>;
        })}</View> : null}
        {progressSelectionReady && selectedProgressAssignments.length === 0 ? <View style={styles.progressEmpty}><Text style={styles.emptyCopy}>Select at least one assigned class and subject to see its progress.</Text></View> : null}
        {progressQuery.isLoading ? <ActivityIndicator color={colors.primary} style={styles.loader} /> : progressQuery.isError ? <View style={styles.progressError}><Text style={styles.emptyCopy}>{progressQuery.error.message}</Text><Pressable onPress={() => void progressQuery.refetch()} style={styles.progressRetry}><Text style={styles.secondaryButtonText}>Try again</Text></Pressable></View> : progressQuery.data?.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.progressCards}>{progressQuery.data.map((item) => <View key={item.key} style={styles.progressSummaryCard}><View style={styles.progressSummaryTop}><View style={styles.progressSummaryIcon}><BookOpenCheck size={17} color={colors.primaryDark} /></View><Text style={styles.progressSummaryTerm}>TERM {item.term_number}</Text></View><Text style={styles.progressSummarySubject}>{item.subject_name}</Text><Text style={styles.progressSummaryClass}>{item.grade_label ?? item.batch_name} · {item.batch_name}</Text><View style={styles.progressSummaryNumbers}><Text style={styles.progressSummaryPercent}>{item.percent}%</Text><Text style={styles.progressSummaryCount}>{item.completed} of {item.total} complete</Text></View><View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${item.percent}%` }]} /></View>{item.inProgress ? <Text style={styles.progressSummaryPending}>{item.inProgress} in progress</Text> : null}</View>)}</ScrollView> : progressSelectionReady && selectedProgressAssignments.length ? <View style={styles.progressEmpty}><Text style={styles.emptyCopy}>No published term plans yet for the selected subjects.</Text></View> : null}
      </View>
      <View style={styles.tabs}><TabButton title="Term plan" active={tab === 'plan'} onPress={() => setTab('plan')} /><TabButton title="Class diary" active={tab === 'diary'} onPress={() => setTab('diary')} /><TabButton title="Diary review" badge={evidenceQuery.data?.length} active={tab === 'review'} onPress={() => setTab('review')} /></View>
      {tab === 'plan' ? <>
        <Text style={styles.fieldLabel}>CHAPTERS FOR {assignment?.subject_name.toLocaleUpperCase()}</Text>
        {eligibleCatalogs.length ? <View style={styles.chapterOptions}>{eligibleCatalogs.map((item, index) => {
          const active = item.id === catalog?.id;
          return <Pressable key={item.id} accessibilityRole="radio" accessibilityState={{ selected: active }} onPress={() => { setCatalogIndex(index); setSelected(new Set()); setChapterTopicsOpen(false); }} style={[styles.chapterOption, active && styles.chapterOptionSelected]}><View style={[styles.checkbox, active && styles.checkboxChecked]}>{active ? <Check size={13} color={colors.white} /> : null}</View><View style={styles.topicCopy}><Text style={styles.chapterOptionTitle}>{item.chapter_display_name}</Text><Text style={styles.topicMeta}>{item.standard_id} · {item.subject_display_name}</Text></View><Text style={styles.chapterOptionAction}>{active ? 'SELECTED' : 'CHOOSE'}</Text></Pressable>;
        })}</View> : <View style={styles.emptyCard}><Text style={styles.emptyTitle}>No matching textbook chapters</Text><Text style={styles.emptyCopy}>There is no chapter catalog matching this assigned grade and subject yet.</Text></View>}
        <View style={styles.chapterConstraintNote}><Clock3 size={15} color={colors.caution} /><Text style={styles.chapterConstraintText}>A plan currently stores one chapter catalog. The selected chapter’s full topic list is sent to the database; selecting multiple chapters in one term needs a schema update.</Text></View>
        <View style={styles.termRow}>{[1, 2, 3, 4].map((item) => <Pressable key={item} onPress={() => setTerm(item)} style={[styles.termButton, term === item && styles.termButtonActive]}><Text style={[styles.termLabel, term === item && styles.termLabelActive]}>Term {item}</Text></Pressable>)}</View>
        <View style={styles.planSummary}><View><Text style={styles.summaryLabel}>CHAPTER TOPICS INCLUDED</Text><Text style={styles.summaryValue}>{topicsQuery.isLoading ? 'Loading…' : `${topics.length} topics`}</Text></View><Text style={styles.smallPrintInline}>All topics are added together.</Text></View>
        {topicsQuery.isLoading ? <ActivityIndicator color={colors.primary} style={styles.loader} /> : topics.length ? <>
          <View style={styles.chapterIncludedCard}><View style={styles.chapterChoiceIcon}><BookOpenCheck size={19} color={colors.primaryDark} /></View><View style={styles.topicCopy}><Text style={styles.chapterOptionTitle}>{catalog?.chapter_display_name}</Text><Text style={styles.topicMeta}>{topics.length} textbook topics · chapter selection includes every row</Text></View><View style={styles.chapterIncludedTag}><Text style={styles.chapterIncludedTagText}>IN PLAN</Text></View></View>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: chapterTopicsOpen }} onPress={() => setChapterTopicsOpen((value) => !value)} style={styles.chapterTopicToggle}><Text style={styles.chapterTopicToggleText}>{chapterTopicsOpen ? 'Hide included topics' : 'Review included topics'}</Text><Text style={styles.chapterTopicToggleCount}>{topics.length}</Text></Pressable>
          {chapterTopicsOpen ? <View style={styles.chapterTopicList}>{topics.map((topic, index) => <View key={topic.id} style={styles.chapterTopicRow}><Text style={styles.chapterTopicNumber}>{String(index + 1).padStart(2, '0')}</Text><View style={styles.topicCopy}><Text style={styles.chapterTopicName}>{topic.canonical_name}</Text><Text style={styles.topicMeta}>{topic.textbook_section}{topic.scope === 'supplementary' ? ' · supplementary' : ''}</Text></View></View>)}</View> : null}
        </> : <View style={styles.emptyCard}><Text style={styles.emptyTitle}>No topics are linked to this chapter</Text><Text style={styles.emptyCopy}>This chapter cannot be added until its textbook topic mapping is loaded.</Text></View>}
        <Text style={styles.fieldLabel}>TERM START DATE · YYYY-MM-DD</Text><TextInput accessibilityLabel="Term start date" value={startsOn} onChangeText={setStartsOn} placeholder="2026-06-15" keyboardType="numbers-and-punctuation" autoCapitalize="none" style={styles.dateInput} />
        <Pressable accessibilityRole="button" disabled={busy || selected.size !== topics.length || !catalog || !topics.length || !isValidDateInput(startsOn)} onPress={() => void publishPlan()} style={[styles.primaryButton, (busy || selected.size !== topics.length || !catalog || !topics.length || !isValidDateInput(startsOn)) && styles.buttonDisabled]}>{busy ? <ActivityIndicator color={colors.white} /> : <Send size={16} color={colors.white} />}<Text style={styles.primaryButtonText}>Publish term {term} chapter plan</Text></Pressable>
      </> : tab === 'diary' ? <>
        <View style={styles.sectionHeading}><View><Text style={styles.sectionTitle}>Publish class diary</Text><Text style={styles.subhead}>Choose a recent class, then write the lesson and optional homework.</Text></View><BookOpenCheck size={20} color={colors.primaryDark} /></View>
        <Text style={styles.fieldLabel}>CLASS DATE</Text>
        {diarySessionsQuery.isLoading ? <ActivityIndicator color={colors.primary} style={styles.loader} /> : diarySessions.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalChoices}>{diarySessions.map((session) => <Pressable key={session.id} onPress={() => { setSelectedSessionId(session.id); setDiaryText(session.taught_summary); setHomeworkText(session.homework ?? ''); }} style={[styles.choice, session.id === selectedSession?.id && styles.choiceSelected]} accessibilityRole="button" accessibilityState={{ selected: session.id === selectedSession?.id }}><Text style={[styles.choiceText, session.id === selectedSession?.id && styles.choiceTextSelected]}>{new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(`${session.session_date}T12:00:00`))}{session.published_at ? ' · EDIT' : ''}</Text></Pressable>)}</ScrollView> : <View style={styles.emptyCard}><Text style={styles.emptyTitle}>No recent class dates</Text><Text style={styles.emptyCopy}>An admin needs to add a class session before a diary can be published.</Text></View>}
        {selectedSession ? <>
          <View style={styles.diaryContext}><Text style={styles.classEyebrow}>{selectedSession.published_at ? 'PUBLISHED DIARY · EDITING WILL REPROCESS IT' : 'NEW DIARY · MATCHING STARTS AFTER PUBLISH'}</Text><Text style={styles.topicName}>{assignment?.grade_label ?? assignment?.batch_name} · {assignment?.subject_name}</Text><Text style={styles.topicMeta}>{selectedSession.session_date}</Text></View>
          <Text style={styles.fieldLabel}>WHAT DID THE CLASS COVER?</Text>
          <TextInput accessibilityLabel="Class diary lesson" value={diaryText} onChangeText={setDiaryText} multiline textAlignVertical="top" placeholder="Write what was taught in clear, natural wording." style={styles.diaryInput} />
          <Text style={styles.fieldLabel}>HOMEWORK · OPTIONAL</Text>
          <TextInput accessibilityLabel="Class diary homework" value={homeworkText} onChangeText={setHomeworkText} multiline textAlignVertical="top" placeholder="Add homework separately so it is not counted as taught content." style={styles.diaryInputSmall} />
          <Pressable accessibilityRole="button" disabled={busy || !diaryText.trim()} onPress={() => void publishDiary()} style={[styles.primaryButton, (busy || !diaryText.trim()) && styles.buttonDisabled]}>{busy ? <ActivityIndicator color={colors.white} /> : <Send size={16} color={colors.white} />}<Text style={styles.primaryButtonText}>{selectedSession.diary_id ? 'Update and republish diary' : 'Publish class diary'}</Text></Pressable>
          <Text style={styles.smallPrint}>Published diaries can be edited. Each change is matched again; old text versions never count toward current progress.</Text>
        </> : null}
      </> : <>
        <View style={styles.sectionHeading}><View><Text style={styles.sectionTitle}>Diary suggestions</Text><Text style={styles.subhead}>Teacher confirmation is saved as reviewed evidence.</Text></View><BookOpenCheck size={20} color={colors.primaryDark} /></View>
        <Text style={styles.fieldLabel}>REVIEW FOR TERM</Text><View style={styles.termRow}>{[1, 2, 3, 4].map((item) => <Pressable key={item} onPress={() => setTerm(item)} style={[styles.termButton, term === item && styles.termButtonActive]}><Text style={[styles.termLabel, term === item && styles.termLabelActive]}>Term {item}</Text></Pressable>)}</View>
        {evidenceQuery.isLoading ? <ActivityIndicator color={colors.primary} style={styles.loader} /> : evidenceQuery.data?.length ? evidenceQuery.data.map((item) => <View key={item.id} style={styles.evidenceCard}><View style={styles.evidenceTop}><View style={[styles.statusPill, item.review_state === 'out_of_plan' ? styles.statusOutside : styles.statusPending]}><Text style={styles.statusText}>{item.review_state.replace('_', ' ').toUpperCase()}</Text></View><Text style={styles.eventType}>{item.event_kind.replaceAll('_', ' ')}</Text></View><Text style={styles.quote}>“{item.source_excerpt}”</Text><View style={styles.evidenceMatch}><BookOpenCheck size={15} color={colors.primaryDark} /><Text style={styles.evidenceTopic}>{item.topic_name ?? 'No topic match'}</Text></View><Text style={styles.reason}>{item.explanation}</Text><View style={styles.reviewActions}><Pressable disabled={busy} onPress={() => void reviewEvidence(item.id, false, item.topic_id, item.event_kind)} style={styles.secondaryButton}><Text style={styles.secondaryButtonText}>Set aside</Text></Pressable><Pressable disabled={busy || !item.topic_id} onPress={() => void reviewEvidence(item.id, true, item.topic_id, item.event_kind)} style={styles.acceptButton}><Check size={15} color={colors.white} /><Text style={styles.acceptText}>{item.event_kind === 'partial_teaching' ? 'Confirm complete' : 'Confirm'}</Text></Pressable></View></View>) : <View style={styles.emptyCard}><Text style={styles.emptyTitle}>No diary suggestions to review</Text><Text style={styles.emptyCopy}>New published class diaries appear here when the syllabus matcher finds a topic.</Text></View>}
        <Pressable onPress={() => void evidenceQuery.refetch()} style={styles.secondaryButtonWide}><RotateCcw size={15} color={colors.primaryDark} /><Text style={styles.secondaryButtonText}>Refresh suggestions</Text></Pressable>
      </>}
      <View style={styles.notice}><Clock3 size={14} color={colors.muted} /><Text style={styles.noticeText}>{notice}</Text></View>
    </ScrollView>
  );
}

function TabButton({ title, badge, active, onPress }: { title: string; badge?: number; active: boolean; onPress: () => void }) {
  return <Pressable onPress={onPress} style={[styles.tabButton, active && styles.tabButtonActive]} accessibilityRole="tab" accessibilityState={{ selected: active }}><Text style={[styles.tabText, active && styles.tabTextActive]}>{title}</Text>{badge ? <View style={styles.tabBadge}><Text style={styles.tabBadgeText}>{badge}</Text></View> : null}</Pressable>;
}

function NotConnected() { return <View style={styles.center}><Text style={styles.sectionTitle}>Sign in as a teacher</Text><Text style={styles.emptyCopy}>This workspace is available to a teacher assigned to a class.</Text></View>; }
function LoadingState() { return <View style={styles.center}><ActivityIndicator color={colors.primary} /><Text style={styles.emptyCopy}>Loading assigned classes…</Text></View>; }
function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) { return <View style={styles.center}><Text style={styles.emptyTitle}>Could not load the teacher workspace</Text><Text style={styles.emptyCopy}>{message}</Text><Pressable style={styles.primaryButton} onPress={onRetry}><Text style={styles.primaryButtonText}>Try again</Text></Pressable></View>; }
function EmptyAssignment({ onBack }: { onBack: () => void }) { return <View style={styles.center}><Text style={styles.emptyTitle}>No classes are assigned yet</Text><Text style={styles.emptyCopy}>Ask the centre admin to assign a subject to your account, then come back here.</Text><Pressable style={styles.secondaryButtonWide} onPress={onBack}><ArrowLeft size={15} color={colors.primaryDark} /><Text style={styles.secondaryButtonText}>Back</Text></Pressable></View>; }

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas }, content: { paddingHorizontal: spacing.lg, paddingTop: 18, paddingBottom: 40, maxWidth: 760, width: '100%', alignSelf: 'center' },
  topbar: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 }, backButton: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line }, topbarText: { flex: 1 }, kicker: { fontSize: 11, color: colors.muted, fontWeight: '800', letterSpacing: 1.1 }, title: { ...typeScale.sectionTitle, color: colors.ink }, sampleTag: { backgroundColor: colors.primaryTint, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 6 }, sampleTagText: { fontSize: 11, color: colors.primaryDark, fontWeight: '800', letterSpacing: 0.7 },
  infoCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 14, borderRadius: radii.md, backgroundColor: colors.primaryTint, marginBottom: 16 }, infoText: { flex: 1, fontSize: 12, lineHeight: 18, color: colors.primaryDark }, classCard: { backgroundColor: colors.hero, borderRadius: radii.lg, padding: 18, marginBottom: 18 }, classEyebrow: { fontSize: 11, fontWeight: '800', letterSpacing: 1, color: '#C4D2FF' }, classTitle: { fontSize: 20, fontWeight: '800', color: colors.white, marginTop: 6 }, classSubtitle: { color: '#D9E2FF', fontSize: 12, marginTop: 5 },
  tabs: { flexDirection: 'row', backgroundColor: '#EAE8DF', padding: 4, borderRadius: 15, marginBottom: 22 }, tabButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingVertical: 11, borderRadius: 12 }, tabButtonActive: { backgroundColor: colors.surface, shadowColor: colors.shadow, shadowOpacity: 0.08, shadowRadius: 5, elevation: 1 }, tabText: { color: colors.muted, fontSize: 13, fontWeight: '700' }, tabTextActive: { color: colors.ink }, tabBadge: { minWidth: 19, height: 19, borderRadius: 10, backgroundColor: colors.absent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }, tabBadgeText: { color: colors.white, fontSize: 11, fontWeight: '800' },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }, sectionTitle: { ...typeScale.cardTitle, color: colors.ink, fontSize: 17 }, subhead: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 3 }, termRow: { flexDirection: 'row', gap: 8, marginBottom: 14 }, termButton: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line }, termButtonActive: { borderColor: colors.primary, backgroundColor: colors.primaryTint }, termLabel: { fontSize: 12, color: colors.muted, fontWeight: '700' }, termLabelActive: { color: colors.primaryDark }, planSummary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface, borderRadius: 15, borderWidth: 1, borderColor: colors.line, padding: 14, marginBottom: 10 }, summaryLabel: { fontSize: 11, color: colors.muted, fontWeight: '800', letterSpacing: 0.9 }, summaryValue: { color: colors.ink, fontSize: 19, fontWeight: '800', marginTop: 3 }, coveragePill: { borderRadius: 99, backgroundColor: colors.positiveTint, paddingHorizontal: 10, paddingVertical: 7 }, coverageValue: { color: colors.positive, fontWeight: '800', fontSize: 11 },
  topicRow: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: colors.line }, checkbox: { width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: '#B6BDB7', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface }, checkboxChecked: { backgroundColor: colors.primary, borderColor: colors.primary }, topicCopy: { flex: 1 }, topicName: { fontSize: 13, lineHeight: 19, color: colors.ink, fontWeight: '700' }, topicMeta: { fontSize: 11, lineHeight: 15, color: colors.muted, marginTop: 2 }, topicNumber: { fontSize: 11, color: colors.muted, fontWeight: '700' },
  primaryButton: { minHeight: 48, borderRadius: 15, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, paddingHorizontal: 16, marginTop: 18 }, primaryButtonText: { color: colors.white, fontWeight: '800', fontSize: 13 }, buttonDisabled: { opacity: 0.5 }, smallPrint: { fontSize: 11, lineHeight: 17, color: colors.muted, textAlign: 'center', marginTop: 10 }, smallPrintInline: { maxWidth: 150, textAlign: 'right', fontSize: 11, lineHeight: 14, color: colors.muted },
  evidenceCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radii.md, padding: 15, marginBottom: 11 }, evidenceTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, statusPill: { borderRadius: 99, paddingHorizontal: 9, paddingVertical: 5 }, statusPending: { backgroundColor: colors.cautionTint }, statusOutside: { backgroundColor: colors.primaryTint }, statusAccepted: { backgroundColor: colors.positiveTint }, statusRejected: { backgroundColor: colors.absentTint }, statusText: { color: colors.ink, fontSize: 11, fontWeight: '800', letterSpacing: 0.5 }, eventType: { color: colors.muted, fontSize: 11, textTransform: 'capitalize' }, quote: { color: colors.ink, fontSize: 13, lineHeight: 20, marginTop: 12, fontStyle: 'italic' }, evidenceMatch: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 11 }, evidenceTopic: { color: colors.primaryDark, fontWeight: '800', fontSize: 12 }, reason: { color: colors.muted, fontSize: 11, lineHeight: 17, marginTop: 6 }, reviewActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 9, marginTop: 14 }, secondaryButton: { minHeight: 38, borderRadius: 12, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface }, secondaryButtonText: { fontSize: 11, color: colors.primaryDark, fontWeight: '800' }, acceptButton: { minHeight: 38, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 12, backgroundColor: colors.positive, paddingHorizontal: 14 }, acceptText: { color: colors.white, fontWeight: '800', fontSize: 11 }, reviewedLabel: { marginTop: 12, color: colors.muted, fontSize: 11, fontWeight: '700' }, reminder: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 12, borderRadius: 13, backgroundColor: colors.cautionTint, marginTop: 5 }, reminderText: { flex: 1, color: colors.caution, fontSize: 11, lineHeight: 17 }, notice: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: '#EAE8DF', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, marginTop: 18 }, noticeText: { flex: 1, fontSize: 11, lineHeight: 15, color: colors.muted },
  fieldLabel: { color: colors.muted, fontSize: 11, fontWeight: '800', letterSpacing: 0.9, marginBottom: 8, marginTop: 4 }, dateInput: { minHeight: 44, borderWidth: 1, borderColor: colors.line, borderRadius: 12, backgroundColor: colors.surface, color: colors.ink, fontSize: 13, paddingHorizontal: 13, marginBottom: 8 }, horizontalChoices: { gap: 8, paddingBottom: 10 }, choice: { borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 9 }, choiceSelected: { borderColor: colors.primary, backgroundColor: colors.primaryTint }, choiceText: { fontSize: 11, color: colors.muted, fontWeight: '700' }, choiceTextSelected: { color: colors.primaryDark }, emptyCard: { borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, borderRadius: radii.md, padding: 17 }, emptyTitle: { color: colors.ink, fontSize: 15, fontWeight: '800' }, emptyCopy: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 5 }, secondaryButtonWide: { minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderColor: colors.line, borderRadius: 13, backgroundColor: colors.surface, marginTop: 12 }, loader: { padding: 18 }, center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 25, gap: 12, backgroundColor: colors.canvas },
  diaryContext: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 15, padding: 14, marginBottom: 16 }, diaryInput: { minHeight: 120, borderWidth: 1, borderColor: colors.line, borderRadius: 14, backgroundColor: colors.surface, color: colors.ink, fontSize: 13, lineHeight: 20, paddingHorizontal: 13, paddingVertical: 12, marginBottom: 13 }, diaryInputSmall: { minHeight: 72, borderWidth: 1, borderColor: colors.line, borderRadius: 14, backgroundColor: colors.surface, color: colors.ink, fontSize: 12, lineHeight: 18, paddingHorizontal: 13, paddingVertical: 10, marginBottom: 8 },
  chapterChoice: { minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: colors.line, borderRadius: 15, backgroundColor: colors.surface, padding: 12, marginBottom: 9 }, chapterChoiceSelected: { borderColor: colors.primary, backgroundColor: '#F5F7FF' }, chapterChoiceIcon: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.primaryTint }, chapterMappingNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderRadius: 13, backgroundColor: colors.positiveTint, padding: 12, marginTop: 3, marginBottom: 9 }, chapterMappingText: { flex: 1, color: colors.positive, fontSize: 11, lineHeight: 16 }, chapterConstraintNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderRadius: 13, backgroundColor: colors.cautionTint, padding: 12, marginTop: 3, marginBottom: 12 }, chapterConstraintText: { flex: 1, color: colors.caution, fontSize: 11, lineHeight: 16 },
  progressOverview: { borderWidth: 1, borderColor: colors.line, borderRadius: 17, backgroundColor: colors.surface, padding: 13, marginBottom: 17 }, progressOverviewHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }, progressOverviewCopy: { flex: 1 }, progressOverviewTitle: { color: colors.ink, fontSize: 15, fontWeight: '800' }, progressOverviewSubtitle: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 3 }, progressSelectButton: { minHeight: 35, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: 11, backgroundColor: '#F8F9FC', paddingHorizontal: 10 }, progressSelectText: { color: colors.primaryDark, fontSize: 11, fontWeight: '800' }, progressSubjectPicker: { borderTopWidth: 1, borderTopColor: colors.line, marginTop: 12, paddingTop: 4 }, progressSubjectOption: { minHeight: 49, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: '#EEF0F4' }, progressSubjectName: { color: colors.ink, fontSize: 12, fontWeight: '800' }, progressError: { borderRadius: 12, backgroundColor: colors.absentTint, padding: 11, marginTop: 10 }, progressRetry: { alignSelf: 'flex-start', minHeight: 34, justifyContent: 'center', marginTop: 4 }, progressEmpty: { borderRadius: 12, backgroundColor: '#F7F8FB', padding: 11, marginTop: 10 }, progressCards: { gap: 9, paddingTop: 11, paddingRight: 2 }, progressSummaryCard: { width: 220, borderWidth: 1, borderColor: colors.line, borderRadius: 14, backgroundColor: '#FCFCFE', padding: 12 }, progressSummaryTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, progressSummaryIcon: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: colors.primaryTint }, progressSummaryTerm: { color: colors.muted, fontSize: 11, letterSpacing: .6, fontWeight: '800' }, progressSummarySubject: { color: colors.ink, fontSize: 13, fontWeight: '800', marginTop: 9 }, progressSummaryClass: { color: colors.muted, fontSize: 11, marginTop: 3 }, progressSummaryNumbers: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 4, marginTop: 11 }, progressSummaryPercent: { color: colors.primaryDark, fontSize: 19, fontWeight: '800' }, progressSummaryCount: { color: colors.muted, fontSize: 11, fontWeight: '700' }, progressTrack: { height: 7, borderRadius: 99, backgroundColor: '#E7EAF1', overflow: 'hidden', marginTop: 6 }, progressFill: { height: 7, borderRadius: 99, backgroundColor: colors.primary }, progressSummaryPending: { color: colors.caution, fontSize: 11, fontWeight: '700', marginTop: 7 },
  chapterOptions: { gap: 1, marginBottom: 2 }, chapterOption: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: colors.line, borderRadius: 14, backgroundColor: colors.surface, paddingHorizontal: 11, paddingVertical: 9, marginBottom: 8 }, chapterOptionSelected: { borderColor: colors.primary, backgroundColor: '#F5F7FF' }, chapterOptionTitle: { color: colors.ink, fontSize: 12, lineHeight: 17, fontWeight: '800' }, chapterOptionAction: { color: colors.primaryDark, fontSize: 11, letterSpacing: .4, fontWeight: '800' }, chapterIncludedCard: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: '#C9E2D4', borderRadius: 14, backgroundColor: '#F5FAF7', padding: 11, marginBottom: 8 }, chapterIncludedTag: { borderRadius: 99, backgroundColor: colors.positiveTint, paddingHorizontal: 8, paddingVertical: 6 }, chapterIncludedTagText: { color: colors.positive, fontSize: 11, letterSpacing: .4, fontWeight: '800' }, chapterTopicToggle: { minHeight: 41, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: colors.line, borderRadius: 11, backgroundColor: colors.surface, paddingHorizontal: 11 }, chapterTopicToggleText: { color: colors.primaryDark, fontSize: 11, fontWeight: '800' }, chapterTopicToggleCount: { color: colors.muted, fontSize: 11, fontWeight: '700' }, chapterTopicList: { borderWidth: 1, borderColor: colors.line, borderRadius: 12, backgroundColor: colors.surface, paddingHorizontal: 11, marginTop: 7 }, chapterTopicRow: { minHeight: 43, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: '#EEF0F4' }, chapterTopicNumber: { width: 23, color: colors.muted, fontSize: 11, fontWeight: '800' }, chapterTopicName: { color: colors.ink, fontSize: 11, fontWeight: '700' },
});
