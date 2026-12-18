-- Versioned term plans, queued diary analysis, reviewed evidence and persistent read receipts.

create type public.syllabus_plan_state as enum ('draft', 'published', 'archived');
create type public.syllabus_event_kind as enum (
  'new_teaching', 'continued_teaching', 'partial_teaching', 'revision', 'practice', 'homework', 'assessment', 'unclear'
);
create type public.syllabus_match_state as enum ('pending', 'accepted', 'rejected', 'out_of_plan');
create type public.syllabus_job_state as enum ('pending', 'processing', 'retry', 'completed', 'dead');

create table public.curriculum_catalogs (
  id text primary key check (char_length(id) between 3 and 120),
  standard_id text not null,
  book_id text not null,
  subject_id text not null,
  subject_display_name text not null,
  chapter_id text not null,
  chapter_display_name text not null,
  source_url text not null check (source_url ~ '^https://'),
  source_edition text,
  chapter_outline jsonb not null default '[]'::jsonb check (jsonb_typeof(chapter_outline) = 'array'),
  dataset_version text not null,
  created_at timestamptz not null default now(),
  unique (id, subject_id)
);

create table public.curriculum_topics (
  id text primary key check (char_length(id) between 3 and 160),
  catalog_id text not null references public.curriculum_catalogs (id) on delete restrict,
  sequence_order integer not null check (sequence_order > 0),
  canonical_name text not null check (char_length(trim(canonical_name)) between 1 and 180),
  textbook_section text not null check (char_length(trim(textbook_section)) between 1 and 240),
  aliases jsonb not null default '[]'::jsonb check (jsonb_typeof(aliases) = 'array'),
  concepts jsonb not null default '[]'::jsonb check (jsonb_typeof(concepts) = 'array'),
  exclusions jsonb not null default '[]'::jsonb check (jsonb_typeof(exclusions) = 'array'),
  formulas jsonb not null default '[]'::jsonb check (jsonb_typeof(formulas) = 'array'),
  scope text not null default 'core' check (scope in ('core', 'supplementary')),
  created_at timestamptz not null default now(),
  unique (catalog_id, sequence_order),
  unique (id, catalog_id)
);

create table public.term_syllabus_versions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  batch_id uuid not null,
  subject_id uuid not null,
  catalog_id text not null references public.curriculum_catalogs (id) on delete restrict,
  term_number smallint not null check (term_number between 1 and 4),
  starts_on date not null default current_date,
  academic_year text not null check (char_length(trim(academic_year)) between 1 and 20),
  version_number integer not null check (version_number > 0),
  state public.syllabus_plan_state not null default 'draft',
  created_by uuid not null references public.profiles (id) on delete restrict,
  published_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  published_at timestamptz,
  archived_at timestamptz,
  foreign key (organization_id, batch_id, subject_id)
    references public.batch_subjects (organization_id, batch_id, subject_id) on delete restrict,
  unique (organization_id, batch_id, subject_id, academic_year, term_number, version_number),
  unique (id, catalog_id),
  check ((state = 'draft' and published_at is null and archived_at is null)
      or (state = 'published' and published_at is not null and archived_at is null)
      or (state = 'archived' and published_at is not null and archived_at is not null))
);
create unique index term_syllabus_one_published_version_idx
  on public.term_syllabus_versions (organization_id, batch_id, subject_id)
  where state = 'published';
create index term_syllabus_scope_idx
  on public.term_syllabus_versions (organization_id, batch_id, subject_id, academic_year, term_number, version_number desc);

create table public.term_syllabus_topics (
  version_id uuid not null,
  catalog_id text not null,
  topic_id text not null,
  sequence_order integer not null check (sequence_order > 0),
  created_at timestamptz not null default now(),
  primary key (version_id, topic_id),
  unique (version_id, sequence_order),
  foreign key (version_id, catalog_id) references public.term_syllabus_versions (id, catalog_id) on delete cascade,
  foreign key (topic_id, catalog_id) references public.curriculum_topics (id, catalog_id) on delete restrict
);
create index term_syllabus_topics_topic_idx on public.term_syllabus_topics (topic_id, version_id);

create table public.diary_syllabus_jobs (
  id uuid primary key default gen_random_uuid(),
  diary_entry_id uuid not null references public.diary_entries (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  source_hash text not null check (source_hash ~ '^[0-9a-f]{32}$'),
  state public.syllabus_job_state not null default 'pending',
  attempt_count smallint not null default 0 check (attempt_count between 0 and 8),
  available_at timestamptz not null default now(),
  locked_by text,
  locked_until timestamptz,
  last_error_code text check (last_error_code is null or char_length(last_error_code) <= 100),
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (diary_entry_id, source_hash),
  check ((state = 'processing' and locked_by is not null and locked_until is not null) or state <> 'processing'),
  check ((state = 'completed' and completed_at is not null) or state <> 'completed')
);
create index diary_syllabus_jobs_claim_idx on public.diary_syllabus_jobs (available_at, created_at)
  where state in ('pending', 'retry', 'processing');

create table public.diary_topic_evidence (
  id uuid primary key default gen_random_uuid(),
  diary_entry_id uuid not null references public.diary_entries (id) on delete cascade,
  organization_id uuid not null,
  batch_id uuid not null,
  subject_id uuid not null,
  plan_version_id uuid references public.term_syllabus_versions (id) on delete set null,
  topic_id text references public.curriculum_topics (id) on delete restrict,
  source_hash text not null check (source_hash ~ '^[0-9a-f]{32}$'),
  claim_index smallint not null check (claim_index between 0 and 39),
  event_kind public.syllabus_event_kind not null,
  review_state public.syllabus_match_state not null,
  source_excerpt text not null check (char_length(trim(source_excerpt)) between 1 and 800),
  explanation text not null check (char_length(trim(explanation)) between 1 and 500),
  model_confidence numeric(4,3) check (model_confidence is null or model_confidence between 0 and 1),
  match_method text not null check (match_method in ('exact_alias', 'ai_suggestion', 'teacher')),
  auto_eligible boolean not null default false,
  analyzer_version text not null,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (organization_id, batch_id, subject_id)
    references public.batch_subjects (organization_id, batch_id, subject_id) on delete cascade,
  unique (diary_entry_id, source_hash, claim_index),
  check (
    (review_state in ('accepted', 'rejected') and reviewed_by is not null and reviewed_at is not null)
    or (review_state = 'accepted' and auto_eligible and match_method = 'exact_alias')
    or review_state in ('pending', 'out_of_plan')
  ),
  check ((review_state = 'out_of_plan' and topic_id is not null) or review_state <> 'out_of_plan')
);
create index diary_topic_evidence_review_idx
  on public.diary_topic_evidence (organization_id, batch_id, subject_id, review_state, created_at desc);
create index diary_topic_evidence_topic_idx on public.diary_topic_evidence (topic_id, review_state, diary_entry_id);

alter table public.announcements add constraint announcements_id_org_unique unique (id, organization_id);
create table public.announcement_reads (
  announcement_id uuid not null,
  organization_id uuid not null,
  guardian_user_id uuid not null references public.profiles (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (announcement_id, guardian_user_id),
  foreign key (announcement_id, organization_id)
    references public.announcements (id, organization_id) on delete cascade
);

create or replace function private.can_manage_syllabus(_organization_id uuid, _batch_id uuid, _subject_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.organization_memberships m
    where m.organization_id = _organization_id and m.user_id = (select auth.uid()) and m.role = 'admin'
  ) or exists (
    select 1 from public.batch_subjects bs
    where bs.organization_id = _organization_id and bs.batch_id = _batch_id
      and bs.subject_id = _subject_id and bs.teacher_user_id = (select auth.uid())
  );
$$;

create or replace function private.guardian_linked_to_batch(_organization_id uuid, _batch_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.learner_enrollments e
    join public.guardian_links gl on gl.organization_id = e.organization_id and gl.learner_id = e.learner_id
    where e.organization_id = _organization_id and e.batch_id = _batch_id
      and gl.guardian_user_id = (select auth.uid())
      and e.started_on <= current_date and (e.ended_on is null or e.ended_on >= current_date)
  );
$$;

revoke all on function private.can_manage_syllabus(uuid, uuid, uuid) from public, anon;
revoke all on function private.guardian_linked_to_batch(uuid, uuid) from public, anon;
grant execute on function private.can_manage_syllabus(uuid, uuid, uuid) to authenticated, service_role;
grant execute on function private.guardian_linked_to_batch(uuid, uuid) to authenticated, service_role;

alter table public.curriculum_catalogs enable row level security;
alter table public.curriculum_topics enable row level security;
alter table public.term_syllabus_versions enable row level security;
alter table public.term_syllabus_topics enable row level security;
alter table public.diary_syllabus_jobs enable row level security;
alter table public.diary_topic_evidence enable row level security;
alter table public.announcement_reads enable row level security;

create policy curriculum_catalogs_read_authenticated on public.curriculum_catalogs
  for select to authenticated using (true);
create policy curriculum_topics_read_authenticated on public.curriculum_topics
  for select to authenticated using (true);
create policy term_syllabus_versions_read_scope on public.term_syllabus_versions
  for select to authenticated using (
    (state = 'published' and (select private.guardian_linked_to_batch(organization_id, batch_id)))
    or (select private.can_manage_syllabus(organization_id, batch_id, subject_id))
  );
create policy term_syllabus_topics_read_scope on public.term_syllabus_topics
  for select to authenticated using (
    exists (
      select 1 from public.term_syllabus_versions v
      where v.id = term_syllabus_topics.version_id and (
        (v.state = 'published' and (select private.guardian_linked_to_batch(v.organization_id, v.batch_id)))
        or (select private.can_manage_syllabus(v.organization_id, v.batch_id, v.subject_id))
      )
    )
  );
create policy diary_topic_evidence_staff_read on public.diary_topic_evidence
  for select to authenticated using (
    (select private.can_manage_syllabus(organization_id, batch_id, subject_id))
    or (
      review_state = 'accepted' and topic_id is not null
      and exists (
        select 1 from public.diary_entries d
        where d.id = diary_topic_evidence.diary_entry_id and d.published_at is not null
      )
      and (select private.guardian_linked_to_batch(organization_id, batch_id))
    )
  );
create policy announcement_reads_select_own on public.announcement_reads
  for select to authenticated using (
    guardian_user_id = (select auth.uid())
    and exists (
      select 1 from public.guardian_links gl
      where gl.organization_id = announcement_reads.organization_id
        and gl.guardian_user_id = announcement_reads.guardian_user_id
    )
  );
create policy announcement_reads_insert_own on public.announcement_reads
  for insert to authenticated with check (
    guardian_user_id = (select auth.uid())
    and exists (
      select 1 from public.guardian_links gl
      where gl.organization_id = announcement_reads.organization_id
        and gl.guardian_user_id = announcement_reads.guardian_user_id
    )
    and exists (
      select 1 from public.announcements a
      where a.id = announcement_reads.announcement_id
        and a.organization_id = announcement_reads.organization_id
        and a.published_at is not null and a.audience in ('all', 'guardians')
    )
  );

create or replace function private.enqueue_published_diary_for_syllabus()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare _source_hash text;
begin
  if new.published_at is null then return new; end if;
  _source_hash := md5(new.taught_summary || E'\n' || coalesce(new.homework, ''));
  insert into public.diary_syllabus_jobs (diary_entry_id, organization_id, source_hash)
  values (new.id, new.organization_id, _source_hash)
  on conflict (diary_entry_id, source_hash) do nothing;
  return new;
end;
$$;
create trigger diary_entries_enqueue_syllabus
  after insert or update of taught_summary, homework, published_at on public.diary_entries
  for each row when (new.published_at is not null)
  execute function private.enqueue_published_diary_for_syllabus();
revoke all on function private.enqueue_published_diary_for_syllabus() from public, anon, authenticated;

create policy diary_syllabus_jobs_service_all on public.diary_syllabus_jobs
  for all to service_role using (true) with check (true);
create policy diary_topic_evidence_service_all on public.diary_topic_evidence
  for all to service_role using (true) with check (true);

create or replace function public.claim_syllabus_jobs(_worker_id text, _batch_size integer default 10)
returns table (id uuid, diary_entry_id uuid, organization_id uuid, source_hash text, attempt_count smallint)
language plpgsql security definer
set search_path = ''
as $$
begin
  if auth.role() <> 'service_role' then raise exception 'Worker role required.' using errcode = '42501'; end if;
  if _worker_id is null or char_length(trim(_worker_id)) not between 1 and 120 then raise exception 'Invalid worker id.'; end if;
  return query
  with due as (
    select j.id
    from public.diary_syllabus_jobs j
    where (j.state in ('pending', 'retry') and j.available_at <= now())
       or (j.state = 'processing' and j.locked_until < now())
    order by j.available_at, j.created_at
    for update skip locked
    limit greatest(1, least(coalesce(_batch_size, 10), 25))
  ), claimed as (
    update public.diary_syllabus_jobs j
    set state = 'processing', attempt_count = j.attempt_count + 1,
        locked_by = _worker_id, locked_until = now() + interval '4 minutes'
    from due where j.id = due.id
    returning j.id, j.diary_entry_id, j.organization_id, j.source_hash, j.attempt_count
  )
  select claimed.id, claimed.diary_entry_id, claimed.organization_id, claimed.source_hash, claimed.attempt_count
  from claimed;
end;
$$;

create or replace function public.finish_syllabus_job(_job_id uuid, _worker_id text)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
declare _changed integer;
begin
  if auth.role() <> 'service_role' then raise exception 'Worker role required.' using errcode = '42501'; end if;
  update public.diary_syllabus_jobs
  set state = 'completed', completed_at = now(), locked_by = null, locked_until = null, last_error_code = null
  where id = _job_id and state = 'processing' and locked_by = _worker_id;
  get diagnostics _changed = row_count;
  return _changed = 1;
end;
$$;

create or replace function public.fail_syllabus_job(_job_id uuid, _worker_id text, _error_code text)
returns public.syllabus_job_state
language plpgsql security definer
set search_path = ''
as $$
declare _state public.syllabus_job_state;
begin
  if auth.role() <> 'service_role' then raise exception 'Worker role required.' using errcode = '42501'; end if;
  update public.diary_syllabus_jobs j
  set state = case when j.attempt_count >= 8 then 'dead'::public.syllabus_job_state else 'retry'::public.syllabus_job_state end,
      available_at = now() + make_interval(secs => least(3600, 15 * power(2, greatest(0, j.attempt_count - 1))::integer)),
      locked_by = null, locked_until = null,
      last_error_code = left(regexp_replace(coalesce(_error_code, 'worker_error'), '[^a-zA-Z0-9_.-]', '_', 'g'), 100)
  where j.id = _job_id and j.state = 'processing' and j.locked_by = _worker_id
  returning j.state into _state;
  if _state is null then raise exception 'Job lease was lost.' using errcode = '40001'; end if;
  return _state;
end;
$$;

create or replace function public.create_term_syllabus_draft(
  _organization_id uuid, _batch_id uuid, _subject_id uuid, _catalog_id text,
  _term_number smallint, _source_version_id uuid default null, _starts_on date default current_date
)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  _academic_year text;
  _version_number integer;
  _version_id uuid;
begin
  if auth.uid() is null or not (select private.can_manage_syllabus(_organization_id, _batch_id, _subject_id)) then
    raise exception 'Assigned teacher or centre admin required.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.curriculum_catalogs c where c.id = _catalog_id) then
    raise exception 'Curriculum catalog was not found.' using errcode = '22023';
  end if;
  select b.academic_year into _academic_year from public.batches b
  where b.id = _batch_id and b.organization_id = _organization_id;
  _academic_year := coalesce(nullif(trim(_academic_year), ''), to_char(current_date, 'YYYY'));
  select coalesce(max(v.version_number), 0) + 1 into _version_number
  from public.term_syllabus_versions v
  where v.organization_id = _organization_id and v.batch_id = _batch_id
    and v.subject_id = _subject_id and v.academic_year = _academic_year and v.term_number = _term_number;
  insert into public.term_syllabus_versions (
    organization_id, batch_id, subject_id, catalog_id, term_number,
    academic_year, version_number, starts_on, state, created_by
  ) values (
    _organization_id, _batch_id, _subject_id, _catalog_id, _term_number,
    _academic_year, _version_number, coalesce(_starts_on, current_date), 'draft', auth.uid()
  ) returning id into _version_id;
  if _source_version_id is not null then
    if not exists (
      select 1 from public.term_syllabus_versions v
      where v.id = _source_version_id and v.organization_id = _organization_id
        and v.batch_id = _batch_id and v.subject_id = _subject_id
        and v.catalog_id = _catalog_id and v.state in ('published', 'archived')
    ) then raise exception 'Source plan is outside this class or catalog.' using errcode = '22023'; end if;
    insert into public.term_syllabus_topics (version_id, catalog_id, topic_id, sequence_order)
    select _version_id, st.catalog_id, st.topic_id, st.sequence_order
    from public.term_syllabus_topics st where st.version_id = _source_version_id;
  end if;
  return _version_id;
end;
$$;

create or replace function public.save_term_syllabus_topics(_version_id uuid, _topic_ids text[])
returns integer
language plpgsql security definer
set search_path = ''
as $$
declare
  _version public.term_syllabus_versions%rowtype;
  _requested_count integer;
  _inserted_count integer;
begin
  select * into _version from public.term_syllabus_versions v where v.id = _version_id for update;
  if not found or _version.state <> 'draft'
    or not (select private.can_manage_syllabus(_version.organization_id, _version.batch_id, _version.subject_id)) then
    raise exception 'Editable draft and assigned staff required.' using errcode = '42501';
  end if;
  if coalesce(array_length(_topic_ids, 1), 0) > 250 then raise exception 'A term can contain at most 250 topics.' using errcode = '22023'; end if;
  select count(distinct t) into _requested_count from unnest(coalesce(_topic_ids, '{}'::text[])) as t;
  if _requested_count <> coalesce(array_length(_topic_ids, 1), 0) then raise exception 'Duplicate topic ids are not allowed.' using errcode = '22023'; end if;
  if exists (
    select 1 from unnest(coalesce(_topic_ids, '{}'::text[])) as requested(topic_id)
    left join public.curriculum_topics t on t.id = requested.topic_id and t.catalog_id = _version.catalog_id
    where t.id is null
  ) then raise exception 'Every topic must belong to the selected catalog.' using errcode = '22023'; end if;
  delete from public.term_syllabus_topics where version_id = _version_id;
  insert into public.term_syllabus_topics (version_id, catalog_id, topic_id, sequence_order)
  select _version_id, _version.catalog_id, requested.topic_id, requested.ordinality::integer
  from unnest(coalesce(_topic_ids, '{}'::text[])) with ordinality as requested(topic_id, ordinality);
  get diagnostics _inserted_count = row_count;
  return _inserted_count;
end;
$$;

create or replace function public.publish_term_syllabus(_version_id uuid)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare _version public.term_syllabus_versions%rowtype;
begin
  select * into _version from public.term_syllabus_versions v where v.id = _version_id for update;
  if not found or _version.state <> 'draft'
    or not (select private.can_manage_syllabus(_version.organization_id, _version.batch_id, _version.subject_id)) then
    raise exception 'Editable draft and assigned staff required.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.term_syllabus_topics t where t.version_id = _version_id) then
    raise exception 'Select at least one topic before publishing.' using errcode = '22023';
  end if;
  update public.term_syllabus_versions v
  set state = 'archived', archived_at = now()
  where v.organization_id = _version.organization_id and v.batch_id = _version.batch_id
    and v.subject_id = _version.subject_id and v.state = 'published';
  -- Keep reviewed evidence attached to the replacement version only when the
  -- topic remains selected. Removed topics become candidates for teacher review.
  update public.diary_topic_evidence e
  set plan_version_id = case
        when exists (select 1 from public.term_syllabus_topics t where t.version_id = _version_id and t.topic_id = e.topic_id)
          then _version_id else null end,
      review_state = case
        when exists (select 1 from public.term_syllabus_topics t where t.version_id = _version_id and t.topic_id = e.topic_id)
          then e.review_state else 'out_of_plan'::public.syllabus_match_state end
  where e.plan_version_id in (
    select v.id from public.term_syllabus_versions v
    where v.organization_id = _version.organization_id and v.batch_id = _version.batch_id
      and v.subject_id = _version.subject_id and v.state = 'archived' and v.archived_at = now()
  ) and exists (
    select 1 from public.diary_entries d
    join public.class_sessions cs on cs.id = d.session_id
    where d.id = e.diary_entry_id and d.published_at is not null and cs.session_date >= _version.starts_on
  );
  update public.term_syllabus_versions
  set state = 'published', published_at = now(), published_by = auth.uid()
  where id = _version_id;
  update public.diary_topic_evidence e
  set review_state = case when e.auto_eligible then 'accepted'::public.syllabus_match_state else 'pending'::public.syllabus_match_state end,
      plan_version_id = _version_id
  where e.organization_id = _version.organization_id and e.batch_id = _version.batch_id
    and e.subject_id = _version.subject_id and e.review_state = 'out_of_plan'
    and exists (select 1 from public.term_syllabus_topics t where t.version_id = _version_id and t.topic_id = e.topic_id)
    and exists (
      select 1 from public.diary_entries d join public.class_sessions cs on cs.id = d.session_id
      where d.id = e.diary_entry_id and d.published_at is not null and cs.session_date >= _version.starts_on
    );
  -- Revisit already-published diaries against the newly selected textbook/term.
  -- Completed/dead jobs are reopened idempotently; an active worker lease is left alone.
  insert into public.diary_syllabus_jobs (diary_entry_id, organization_id, source_hash)
  select d.id, d.organization_id, md5(d.taught_summary || E'\n' || coalesce(d.homework, ''))
  from public.diary_entries d
  join public.class_sessions cs on cs.id = d.session_id
  where d.organization_id = _version.organization_id and d.batch_id = _version.batch_id
    and d.subject_id = _version.subject_id and d.published_at is not null and cs.session_date >= _version.starts_on
  on conflict (diary_entry_id, source_hash) do update
  set state = 'pending', attempt_count = 0, available_at = now(), locked_by = null,
      locked_until = null, completed_at = null, last_error_code = null
  where public.diary_syllabus_jobs.state in ('completed', 'dead');
  return _version_id;
end;
$$;

create or replace function public.review_diary_topic_evidence(
  _evidence_id uuid, _decision public.syllabus_match_state, _term_number smallint,
  _corrected_topic_id text default null, _corrected_event public.syllabus_event_kind default null
)
returns public.diary_topic_evidence
language plpgsql security definer
set search_path = ''
as $$
declare
  _evidence public.diary_topic_evidence%rowtype;
  _topic_id text;
  _active_plan_id uuid;
  _active_catalog_id text;
begin
  if _decision not in ('accepted', 'rejected') then raise exception 'Decision must be accepted or rejected.' using errcode = '22023'; end if;
  select * into _evidence from public.diary_topic_evidence e where e.id = _evidence_id for update;
  if not found or not (select private.can_manage_syllabus(_evidence.organization_id, _evidence.batch_id, _evidence.subject_id)) then
    raise exception 'Assigned teacher or centre admin required.' using errcode = '42501';
  end if;
  _topic_id := coalesce(_corrected_topic_id, _evidence.topic_id);
  if _decision = 'accepted' then
    select v.id, v.catalog_id into _active_plan_id, _active_catalog_id
    from public.term_syllabus_versions v
    where v.organization_id = _evidence.organization_id and v.batch_id = _evidence.batch_id
      and v.subject_id = _evidence.subject_id and v.term_number = _term_number and v.state = 'published'
    order by v.published_at desc limit 1;
    if _active_plan_id is null then
      raise exception 'Publish a term plan before confirming syllabus coverage.' using errcode = '22023';
    end if;
    if _topic_id is null or not exists (
      select 1 from public.curriculum_topics t
      join public.term_syllabus_topics st on st.topic_id = t.id and st.version_id = _active_plan_id
      where t.id = _topic_id and t.catalog_id = _active_catalog_id
    ) then
      raise exception 'Choose a topic in the currently published term plan before confirming coverage.' using errcode = '22023';
    end if;
  end if;
  update public.diary_topic_evidence e set
    topic_id = case when _decision = 'accepted' then _topic_id else e.topic_id end,
    plan_version_id = case when _decision = 'accepted' then _active_plan_id else e.plan_version_id end,
    event_kind = coalesce(_corrected_event, e.event_kind),
    review_state = _decision,
    match_method = case when _corrected_topic_id is not null or _corrected_event is not null then 'teacher' else e.match_method end,
    auto_eligible = false,
    reviewed_by = auth.uid(), reviewed_at = now()
  where e.id = _evidence_id returning * into _evidence;
  return _evidence;
end;
$$;

create or replace view public.parent_syllabus_topic_progress
with (security_invoker = true)
as
select
  v.organization_id,
  v.batch_id,
  v.subject_id,
  v.id as plan_version_id,
  v.term_number,
  v.academic_year,
  s.name as subject_name,
  t.topic_id,
  t.sequence_order,
  ct.canonical_name as topic_title,
  ct.id as topic_code,
  case
    when bool_or(d.id is not null and cs.session_date >= v.starts_on and e.review_state = 'accepted' and e.event_kind in ('new_teaching', 'continued_teaching')) then 'completed'
    when bool_or(d.id is not null and cs.session_date >= v.starts_on and e.review_state in ('accepted', 'pending') and e.event_kind in ('new_teaching', 'continued_teaching', 'partial_teaching')) then 'in_progress'
    else 'planned'
  end as progress_status,
  max(cs.session_date) filter (where d.id is not null and cs.session_date >= v.starts_on and e.review_state = 'accepted' and e.event_kind in ('new_teaching', 'continued_teaching')) as completed_on
from public.term_syllabus_versions v
join public.term_syllabus_topics t on t.version_id = v.id
join public.curriculum_topics ct on ct.id = t.topic_id
join public.subjects s on s.id = v.subject_id and s.organization_id = v.organization_id
left join public.diary_topic_evidence e
  on e.organization_id = v.organization_id and e.batch_id = v.batch_id and e.subject_id = v.subject_id
  and e.plan_version_id = v.id and e.topic_id = t.topic_id and e.review_state in ('accepted', 'pending')
left join public.diary_entries d on d.id = e.diary_entry_id and d.published_at is not null
  and e.source_hash = md5(d.taught_summary || E'\n' || coalesce(d.homework, ''))
left join public.class_sessions cs on cs.id = d.session_id
where v.state = 'published'
group by v.organization_id, v.batch_id, v.subject_id, v.id, v.term_number, v.academic_year,
  s.name, t.topic_id, t.sequence_order, ct.canonical_name, ct.id;

create policy announcement_reads_staff_read on public.announcement_reads
  for select to authenticated using (
    exists (
      select 1 from public.announcements a
      where a.id = announcement_reads.announcement_id and a.organization_id = announcement_reads.organization_id
    ) and exists (
      select 1 from public.organization_memberships m
      where m.organization_id = announcement_reads.organization_id
        and m.user_id = (select auth.uid()) and m.role in ('teacher', 'admin')
    )
  );

grant select on public.curriculum_catalogs, public.curriculum_topics to authenticated;
grant select on public.term_syllabus_versions, public.term_syllabus_topics to authenticated;
grant select on public.diary_topic_evidence to authenticated;
grant select, insert on public.announcement_reads to authenticated;
grant select on public.parent_syllabus_topic_progress to authenticated;
grant all on public.curriculum_catalogs, public.curriculum_topics, public.diary_syllabus_jobs, public.diary_topic_evidence to service_role;
grant all on public.announcement_reads to service_role;

revoke all on function public.claim_syllabus_jobs(text, integer) from public, anon, authenticated;
revoke all on function public.finish_syllabus_job(uuid, text) from public, anon, authenticated;
revoke all on function public.fail_syllabus_job(uuid, text, text) from public, anon, authenticated;
grant execute on function public.claim_syllabus_jobs(text, integer) to service_role;
grant execute on function public.finish_syllabus_job(uuid, text) to service_role;
grant execute on function public.fail_syllabus_job(uuid, text, text) to service_role;

revoke all on function public.create_term_syllabus_draft(uuid, uuid, uuid, text, smallint, uuid, date) from public, anon;
revoke all on function public.save_term_syllabus_topics(uuid, text[]) from public, anon;
revoke all on function public.publish_term_syllabus(uuid) from public, anon;
revoke all on function public.review_diary_topic_evidence(uuid, public.syllabus_match_state, smallint, text, public.syllabus_event_kind) from public, anon;
grant execute on function public.create_term_syllabus_draft(uuid, uuid, uuid, text, smallint, uuid, date) to authenticated;
grant execute on function public.save_term_syllabus_topics(uuid, text[]) to authenticated;
grant execute on function public.publish_term_syllabus(uuid) to authenticated;
grant execute on function public.review_diary_topic_evidence(uuid, public.syllabus_match_state, smallint, text, public.syllabus_event_kind) to authenticated;



