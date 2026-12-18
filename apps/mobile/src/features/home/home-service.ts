import { z } from 'zod';
import { addDays, dateKey } from './home-date';
import { summarizeSyllabusUnits } from './syllabus-utils';
import type { HomeSession, ParentHomeSnapshot, ParentLearner, ParentSyllabusProgress } from './home-types';
import { supabase } from '@/lib/supabase';

const linkedLearnersSchema = z.array(
  z.object({
    organization_id: z.string().uuid(),
    learner: z
      .object({
        id: z.string().uuid(),
        full_name: z.string(),
        preferred_name: z.string().nullable(),
        enrollments: z.array(
          z.object({
            batch_id: z.string().uuid(),
            started_on: z.string(),
            ended_on: z.string().nullable(),
            batch: z
              .object({ id: z.string().uuid(), name: z.string(), grade_label: z.string().nullable() })
              .nullable(),
          }),
        ),
      })
      .nullable(),
    relationship: z.string(),
  }),
);

const sessionsSchema = z.array(
  z.object({
    id: z.string().uuid(),
    organization_id: z.string().uuid(),
    batch_id: z.string().uuid(),
    session_date: z.string(),
    starts_at: z.string().nullable(),
    status: z.enum(['scheduled', 'completed', 'cancelled']),
    attendance: z.array(
      z.object({
        learner_id: z.string().uuid(),
        status: z.enum(['present', 'absent', 'late', 'excused']),
      }),
    ),
    diary: z.array(
      z.object({
        taught_summary: z.string(),
        homework: z.string().nullable(),
        published_at: z.string().nullable(),
      }),
    ),
    batch_subject: z
      .object({ subject: z.object({ name: z.string() }).nullable() })
      .nullable(),
  }),
);

const remarksSchema = z.array(
  z.object({
    id: z.string().uuid(),
    organization_id: z.string().uuid(),
    learner_id: z.string().uuid(),
    tone: z.enum(['positive', 'constructive', 'neutral']),
    message: z.string(),
    created_at: z.string(),
  }),
);

const announcementsSchema = z.array(
  z.object({
    id: z.string().uuid(),
    organization_id: z.string().uuid(),
    title: z.string(),
    body: z.string(),
    published_at: z.string(),
  }),
);

const syllabusTopicRowsSchema = z.array(z.object({
  organization_id: z.string().uuid(),
  batch_id: z.string().uuid(),
  subject_id: z.string().uuid(),
  plan_version_id: z.string().uuid(),
  term_number: z.number().int().min(1).max(4),
  academic_year: z.string(),
  subject_name: z.string(),
  topic_id: z.string(),
  sequence_order: z.number().int(),
  topic_title: z.string(),
  topic_code: z.string(),
  progress_status: z.enum(['planned', 'in_progress', 'completed']),
  completed_on: z.string().nullable(),
}));

const syllabusUnitsSchema = z.array(
  z.object({
    id: z.string().uuid(),
    organization_id: z.string().uuid(),
    batch_id: z.string().uuid(),
    subject_id: z.string().uuid(),
    unit_code: z.string().nullable(),
    title: z.string(),
    sequence_order: z.number().int(),
    status: z.enum(['planned', 'in_progress', 'completed']),
    completed_on: z.string().nullable(),
    batch_subject: z
      .object({ subject: z.object({ name: z.string() }).nullable() })
      .nullable(),
  }),
);

type FeedRows<T> = { rows: T[]; unavailable: boolean };

async function readFeed<T>(
  label: string,
  request: PromiseLike<{ data: T[] | null; error: { code?: string } | null }>,
): Promise<FeedRows<T>> {
  const { data, error } = await request;
  if (error) {
    if (__DEV__) console.warn(`[Sandyboard] ${label} feed unavailable (${error.code ?? 'network'})`);
    return { rows: [], unavailable: true };
  }
  return { rows: data ?? [], unavailable: false };
}

function isEnrollmentActiveOn(enrollment: { started_on: string; ended_on: string | null }, date: string) {
  return enrollment.started_on <= date && (enrollment.ended_on === null || enrollment.ended_on >= date);
}

export async function getParentHomeSnapshot(userId: string): Promise<ParentHomeSnapshot> {
  if (!supabase) throw new Error('Sandyboard is not connected to its data service.');

  const { data: rawLinks, error: linksError } = await supabase
    .from('guardian_links')
    .select(
      `
        organization_id,
        relationship,
        learner:learners!guardian_links_learner_id_organization_id_fkey (
          id,
          full_name,
          preferred_name,
          enrollments:learner_enrollments!learner_enrollments_learner_id_organization_id_fkey (
            batch_id,
            started_on,
            ended_on,
            batch:batches!learner_enrollments_batch_id_organization_id_fkey (
              id,
              name,
              grade_label
            )
          )
        )
      `,
    )
    .eq('guardian_user_id', userId);

  if (linksError) throw new Error('We couldn’t load the learners linked to this account.');
  const links = linkedLearnersSchema.parse(rawLinks ?? []);
  const today = dateKey(new Date());

  const learners = links
    .flatMap((link) => {
      if (!link.learner) return [];
      const activeEnrollments = link.learner.enrollments
        .filter((enrollment) => isEnrollmentActiveOn(enrollment, today))
        .sort((a, b) => b.started_on.localeCompare(a.started_on));
      const currentBatch = activeEnrollments[0]?.batch ?? null;

      return [
        {
          id: link.learner.id,
          organizationId: link.organization_id,
          fullName: link.learner.full_name,
          preferredName: link.learner.preferred_name,
          relationship: link.relationship,
          gradeLabel: currentBatch?.grade_label ?? null,
          batchName: currentBatch?.name ?? null,
          enrollmentHistory: link.learner.enrollments.map((enrollment) => ({
            batchId: enrollment.batch_id,
            startedOn: enrollment.started_on,
            endedOn: enrollment.ended_on,
          })),
        },
      ];
    })
    .sort((a, b) => a.fullName.localeCompare(b.fullName));

  if (learners.length === 0) {
    return {
      learners: [],
      sessions: [],
      remarks: [],
      announcements: [],
      syllabus: [],
      unavailable: { sessions: false, remarks: false, announcements: false, syllabus: false },
      fetchedAt: new Date().toISOString(),
    };
  }

  const batchIds = [...new Set(learners.flatMap((learner) => learner.enrollmentHistory.map((item) => item.batchId)))];
  const learnerIds = learners.map((learner) => learner.id);
  const organizationIds = [...new Set(learners.map((learner) => learner.organizationId))];
  const fromDate = dateKey(addDays(new Date(), -35));
  const throughDate = dateKey(addDays(new Date(), 7));

  const [sessionFeed, remarkFeed, announcementFeed, syllabusFeed, syllabusTopicFeed] = await Promise.all([
    batchIds.length
      ? readFeed(
          'class and attendance',
          supabase
            .from('class_sessions')
            .select(
              `
                id,
                organization_id,
                batch_id,
                session_date,
                starts_at,
                status,
                attendance:attendance_records!attendance_records_session_id_organization_id_batch_id_fkey (
                  learner_id,
                  status
                ),
                diary:diary_entries!diary_entries_session_id_organization_id_batch_id_fkey (
                  taught_summary,
                  homework,
                  published_at
                ),
                batch_subject:batch_subjects!class_sessions_organization_id_batch_id_subject_id_fkey (
                  subject:subjects!batch_subjects_subject_id_organization_id_fkey (name)
                )
              `,
            )
            .in('batch_id', batchIds)
            .gte('session_date', fromDate)
            .lte('session_date', throughDate)
            .order('session_date', { ascending: false })
            .limit(140),
        )
      : Promise.resolve({ rows: [], unavailable: false }),
    readFeed(
      'remarks',
      supabase
        .from('remarks')
        .select('id, organization_id, learner_id, tone, message, created_at')
        .in('learner_id', learnerIds)
        .eq('parent_visible', true)
        .order('created_at', { ascending: false })
        .limit(20),
    ),
    readFeed(
      'announcements',
      supabase
        .from('announcements')
        .select('id, organization_id, title, body, published_at')
        .in('organization_id', organizationIds)
        .not('published_at', 'is', null)
        .order('published_at', { ascending: false })
        .limit(10),
    ),
    readFeed(
      'syllabus',
      supabase
        .from('syllabus_units')
        .select(
          `
            id,
            organization_id,
            batch_id,
            subject_id,
            unit_code,
            title,
            sequence_order,
            status,
            completed_on,
            batch_subject:batch_subjects!syllabus_units_organization_id_batch_id_subject_id_fkey (
              subject:subjects!batch_subjects_subject_id_organization_id_fkey (name)
            )
          `,
        )
        .in('batch_id', batchIds)
        .in('organization_id', organizationIds)
        .order('sequence_order', { ascending: true })
        .limit(500),
    ),
    readFeed(
      'term syllabus topics',
      supabase.from('parent_syllabus_topic_progress')
        .select('organization_id, batch_id, subject_id, plan_version_id, term_number, academic_year, subject_name, topic_id, sequence_order, topic_title, topic_code, progress_status, completed_on')
        .in('batch_id', batchIds)
        .in('organization_id', organizationIds)
        .order('term_number', { ascending: true })
        .order('sequence_order', { ascending: true })
        .limit(2000),
    ),
  ]);

  const rawSessions = sessionsSchema.parse(sessionFeed.rows);
  const sessions: HomeSession[] = rawSessions.flatMap((session) => {
    const sessionDiary = session.diary.find((entry) => entry.published_at !== null) ?? null;
    const subjectName = session.batch_subject?.subject?.name ?? 'Class';

    return learners.flatMap((learner) => {
      const enrollment = learner.enrollmentHistory.find(
        (item) =>
          item.batchId === session.batch_id &&
          item.startedOn <= session.session_date &&
          (item.endedOn === null || item.endedOn >= session.session_date),
      );
      if (!enrollment) return [];

      const attendance = session.attendance.find((item) => item.learner_id === learner.id);
      const status =
        attendance?.status ??
        (session.status === 'cancelled'
          ? 'no-class'
          : session.session_date > today
            ? 'upcoming'
            : 'not-recorded');

      return [
        {
          id: session.id,
          learnerId: learner.id,
          organizationId: session.organization_id,
          batchId: session.batch_id,
          date: session.session_date,
          startsAt: session.starts_at,
          status,
          subjectName,
          taughtSummary: sessionDiary?.taught_summary ?? null,
          homework: sessionDiary?.homework ?? null,
        },
      ];
    });
  });

  const remarksData = remarksSchema.parse(remarkFeed.rows).map((remark) => ({
    id: remark.id,
    learnerId: remark.learner_id,
    tone: remark.tone,
    message: remark.message,
    createdAt: remark.created_at,
  }));

  const rawAnnouncements = announcementsSchema.parse(announcementFeed.rows);
  const announcementIds = rawAnnouncements.map((announcement) => announcement.id);
  const readFeedResult = announcementIds.length
    ? await readFeed('announcement read receipts', supabase.from('announcement_reads')
        .select('announcement_id, read_at')
        .in('announcement_id', announcementIds)
        .eq('guardian_user_id', userId))
    : { rows: [], unavailable: false };
  const readAtByAnnouncement = new Map(readFeedResult.rows.map((receipt) => [
    (receipt as { announcement_id: string; read_at: string }).announcement_id,
    (receipt as { announcement_id: string; read_at: string }).read_at,
  ]));
  const announcements = rawAnnouncements.map((item) => ({
    id: item.id,
    organizationId: item.organization_id,
    title: item.title,
    body: item.body,
    publishedAt: item.published_at,
    readAt: readAtByAnnouncement.get(item.id) ?? null,
  }));

  const unitRows = syllabusUnitsSchema.parse(syllabusFeed.rows);
  const topicRows = syllabusTopicRowsSchema.parse(syllabusTopicFeed.rows);
  const syllabus: ParentSyllabusProgress[] = learners.flatMap((learner) => {
    const currentBatchIds = new Set(
      learner.enrollmentHistory
        .filter((enrollment) => isEnrollmentActiveOn({ started_on: enrollment.startedOn, ended_on: enrollment.endedOn }, today))
        .map((enrollment) => enrollment.batchId),
    );
    const newPlanGroups = new Map<string, typeof topicRows>();
    for (const topic of topicRows) {
      if (topic.organization_id !== learner.organizationId || !currentBatchIds.has(topic.batch_id)) continue;
      const groupKey = `${topic.batch_id}:${topic.subject_id}:${topic.plan_version_id}`;
      const group = newPlanGroups.get(groupKey) ?? [];
      group.push(topic);
      newPlanGroups.set(groupKey, group);
    }
    const groupsWithPublishedPlans = new Set([...newPlanGroups.values()].map((group) => `${group[0].batch_id}:${group[0].subject_id}`));

    const subjectGroups = new Map<string, typeof unitRows>();

    for (const unit of unitRows) {
      if (unit.organization_id !== learner.organizationId || !currentBatchIds.has(unit.batch_id)) continue;
      if (groupsWithPublishedPlans.has(`${unit.batch_id}:${unit.subject_id}`)) continue;
      const groupKey = `${unit.batch_id}:${unit.subject_id}`;
      const group = subjectGroups.get(groupKey) ?? [];
      group.push(unit);
      subjectGroups.set(groupKey, group);
    }

    const legacySummaries = [...subjectGroups.entries()].flatMap(([id, units]) => {
      const summary = summarizeSyllabusUnits(
        `${learner.id}:${id}`,
        units[0]?.batch_subject?.subject?.name ?? 'Subject',
        units,
      );
      return summary ? [summary] : [];
    });
    const termSummaries = [...newPlanGroups.entries()].flatMap(([groupId, rows]) => {
      const sorted = [...rows].sort((a, b) => a.sequence_order - b.sequence_order);
      const topics = sorted.map((row) => ({
        id: row.topic_id,
        code: row.topic_code,
        title: row.topic_title,
        status: row.progress_status,
        completedOn: row.completed_on,
      }));
      const completedTopics = topics.filter((topic) => topic.status === 'completed');
      const inProgressTopic = topics.find((topic) => topic.status === 'in_progress');
      const percentComplete = topics.length ? Math.round((completedTopics.length / topics.length) * 100) : null;
      if (percentComplete === null) return [];
      return [{
        id: `${learner.id}:${groupId}`,
        subjectName: sorted[0].subject_name,
        completedUnits: completedTopics.length,
        totalUnits: topics.length,
        percentComplete,
        currentUnit: inProgressTopic?.title ?? null,
        completedUnitDates: completedTopics.flatMap((topic) => topic.completedOn ? [topic.completedOn] : []).sort(),
        topics,
        termNumber: sorted[0].term_number as 1 | 2 | 3 | 4,
      } satisfies ParentSyllabusProgress];
    });
    return [...termSummaries, ...legacySummaries];
  });

  return {
    learners,
    sessions,
    remarks: remarksData,
    announcements,
    syllabus,
    unavailable: {
      sessions: sessionFeed.unavailable,
      remarks: remarkFeed.unavailable,
      announcements: announcementFeed.unavailable,
      syllabus: syllabusFeed.unavailable && syllabusTopicFeed.unavailable,
    },
    fetchedAt: new Date().toISOString(),
  };
}

export async function markAnnouncementRead(announcementId: string, organizationId: string, userId: string): Promise<void> {
  if (!supabase) throw new Error('Sandyboard is not connected to its data service.');
  const { error } = await supabase.from('announcement_reads').upsert({
    announcement_id: announcementId,
    organization_id: organizationId,
    guardian_user_id: userId,
  }, { onConflict: 'announcement_id,guardian_user_id', ignoreDuplicates: true });
  if (error) throw new Error('We couldn’t save this announcement as read.');
}

export async function getAttendanceForMonth(
  learner: ParentLearner,
  month: Date,
): Promise<HomeSession[]> {
  if (!supabase) throw new Error('Sandyboard is not connected to its data service.');
  const batchIds = [...new Set(learner.enrollmentHistory.map((enrollment) => enrollment.batchId))];
  if (batchIds.length === 0) return [];

  const firstDay = dateKey(new Date(month.getFullYear(), month.getMonth(), 1, 12));
  const nextMonth = dateKey(new Date(month.getFullYear(), month.getMonth() + 1, 1, 12));
  const { data, error } = await supabase
    .from('class_sessions')
    .select(
      `
        id,
        organization_id,
        batch_id,
        session_date,
        starts_at,
        status,
        attendance:attendance_records!attendance_records_session_id_organization_id_batch_id_fkey (
          learner_id,
          status
        )
      `,
    )
    .in('batch_id', batchIds)
    .gte('session_date', firstDay)
    .lt('session_date', nextMonth)
    .order('session_date', { ascending: true })
    .limit(200);

  if (error) throw new Error('We couldn’t load attendance for this month.');
  const rows = z
    .array(
      z.object({
        id: z.string().uuid(),
        organization_id: z.string().uuid(),
        batch_id: z.string().uuid(),
        session_date: z.string(),
        starts_at: z.string().nullable(),
        status: z.enum(['scheduled', 'completed', 'cancelled']),
        attendance: z.array(
          z.object({
            learner_id: z.string().uuid(),
            status: z.enum(['present', 'absent', 'late', 'excused']),
          }),
        ),
      }),
    )
    .parse(data ?? []);

  return rows.flatMap((row) => {
    const enrollment = learner.enrollmentHistory.find(
      (item) =>
        item.batchId === row.batch_id &&
        item.startedOn <= row.session_date &&
        (item.endedOn === null || item.endedOn >= row.session_date),
    );
    if (!enrollment) return [];

    const attendance = row.attendance.find((item) => item.learner_id === learner.id);
    return [
      {
        id: row.id,
        learnerId: learner.id,
        organizationId: row.organization_id,
        batchId: row.batch_id,
        date: row.session_date,
        startsAt: row.starts_at,
        subjectName: 'Class',
        taughtSummary: null,
        homework: null,
        status:
          attendance?.status ??
          (row.status === 'cancelled'
            ? 'no-class'
            : row.session_date > dateKey(new Date())
              ? 'upcoming'
              : 'not-recorded'),
      },
    ];
  });
}
