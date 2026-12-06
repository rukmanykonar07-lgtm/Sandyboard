-- Cover foreign-key lookups used for joins and cascading deletes.
create index announcements_created_by_idx
  on public.announcements (created_by);
create index attendance_records_marked_by_idx
  on public.attendance_records (marked_by);
create index attendance_records_organization_idx
  on public.attendance_records (organization_id);
create index attendance_records_session_org_batch_idx
  on public.attendance_records (session_id, organization_id, batch_id);
create index audit_events_actor_idx
  on public.audit_events (actor_user_id);
create index batch_subjects_batch_org_idx
  on public.batch_subjects (batch_id, organization_id);
create index batches_organization_idx
  on public.batches (organization_id);
create index class_sessions_created_by_idx
  on public.class_sessions (created_by);
create index diary_entries_created_by_idx
  on public.diary_entries (created_by);
create index diary_entries_org_batch_subject_idx
  on public.diary_entries (organization_id, batch_id, subject_id);
create index diary_entries_organization_idx
  on public.diary_entries (organization_id);
create index diary_entries_session_org_batch_idx
  on public.diary_entries (session_id, organization_id, batch_id);
create index learner_enrollments_organization_idx
  on public.learner_enrollments (organization_id);
create index learners_organization_idx
  on public.learners (organization_id);
create index remarks_created_by_idx
  on public.remarks (created_by);
create index remarks_organization_idx
  on public.remarks (organization_id);
create index remarks_session_org_batch_idx
  on public.remarks (session_id, organization_id, batch_id);
