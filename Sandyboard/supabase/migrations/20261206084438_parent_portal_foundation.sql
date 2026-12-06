-- Sandyboard's first production domain slice: guardian-facing home data.
-- All learner records are organization scoped and protected by RLS.

create type public.org_role as enum ('guardian', 'teacher', 'admin');
create type public.attendance_status as enum ('present', 'absent', 'late', 'excused');
create type public.class_session_status as enum ('scheduled', 'completed', 'cancelled');
create type public.remark_tone as enum ('positive', 'constructive', 'neutral');
create type public.announcement_audience as enum ('all', 'guardians', 'teachers');

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 160),
  timezone text not null default 'Asia/Kolkata',
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (full_name is null or char_length(full_name) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.organization_memberships (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.org_role not null,
  created_at timestamptz not null default now(),
  unique (organization_id, user_id, role)
);

create table public.learners (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 1 and 120),
  preferred_name text check (preferred_name is null or char_length(preferred_name) <= 80),
  created_at timestamptz not null default now(),
  unique (id, organization_id)
);

create table public.guardian_links (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  learner_id uuid not null,
  guardian_user_id uuid not null references public.profiles (id) on delete cascade,
  relationship text not null default 'Parent' check (char_length(relationship) between 1 and 40),
  created_at timestamptz not null default now(),
  foreign key (learner_id, organization_id)
    references public.learners (id, organization_id) on delete cascade,
  unique (organization_id, learner_id, guardian_user_id)
);

create table public.batches (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 100),
  grade_label text check (grade_label is null or char_length(grade_label) <= 40),
  academic_year text check (academic_year is null or char_length(academic_year) <= 20),
  created_at timestamptz not null default now(),
  unique (id, organization_id)
);

create table public.learner_enrollments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  learner_id uuid not null,
  batch_id uuid not null,
  started_on date not null,
  ended_on date,
  created_at timestamptz not null default now(),
  check (ended_on is null or ended_on >= started_on),
  foreign key (learner_id, organization_id)
    references public.learners (id, organization_id) on delete cascade,
  foreign key (batch_id, organization_id)
    references public.batches (id, organization_id) on delete restrict,
  unique (id, organization_id)
);

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 100),
  created_at timestamptz not null default now(),
  unique (id, organization_id),
  unique (organization_id, name)
);

create table public.batch_subjects (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  batch_id uuid not null,
  subject_id uuid not null,
  teacher_user_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (organization_id, batch_id, subject_id),
  foreign key (batch_id, organization_id)
    references public.batches (id, organization_id) on delete cascade,
  foreign key (subject_id, organization_id)
    references public.subjects (id, organization_id) on delete cascade
);

create table public.class_sessions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  batch_id uuid not null,
  subject_id uuid not null,
  session_date date not null,
  starts_at time,
  ends_at time,
  status public.class_session_status not null default 'scheduled',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check (starts_at is null or ends_at is null or ends_at > starts_at),
  foreign key (organization_id, batch_id, subject_id)
    references public.batch_subjects (organization_id, batch_id, subject_id) on delete restrict,
  unique (id, organization_id, batch_id),
  unique (organization_id, batch_id, subject_id, session_date, starts_at)
);

create table public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  batch_id uuid not null,
  session_id uuid not null,
  learner_id uuid not null,
  status public.attendance_status not null,
  marked_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (session_id, organization_id, batch_id)
    references public.class_sessions (id, organization_id, batch_id) on delete cascade,
  foreign key (learner_id, organization_id)
    references public.learners (id, organization_id) on delete cascade,
  unique (session_id, learner_id)
);

create table public.diary_entries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  batch_id uuid not null,
  session_id uuid not null,
  subject_id uuid not null,
  taught_summary text not null check (char_length(trim(taught_summary)) between 1 and 4000),
  homework text check (homework is null or char_length(homework) <= 4000),
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (session_id, organization_id, batch_id)
    references public.class_sessions (id, organization_id, batch_id) on delete cascade,
  foreign key (organization_id, batch_id, subject_id)
    references public.batch_subjects (organization_id, batch_id, subject_id) on delete restrict,
  unique (session_id)
);

create table public.remarks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  batch_id uuid not null,
  session_id uuid not null,
  learner_id uuid not null,
  tone public.remark_tone not null default 'neutral',
  message text not null check (char_length(trim(message)) between 1 and 2000),
  parent_visible boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (session_id, organization_id, batch_id)
    references public.class_sessions (id, organization_id, batch_id) on delete cascade,
  foreign key (learner_id, organization_id)
    references public.learners (id, organization_id) on delete cascade
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  audience public.announcement_audience not null default 'all',
  title text not null check (char_length(trim(title)) between 1 and 160),
  body text not null check (char_length(trim(body)) between 1 and 5000),
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.audit_events (
  id bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  actor_user_id uuid references public.profiles (id) on delete set null,
  entity_type text not null,
  entity_id uuid not null,
  action text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default now()
);

-- Index foreign keys and the predicates used by tenant/guardian RLS policies.
create index organization_memberships_user_org_idx
  on public.organization_memberships (user_id, organization_id, role);
create index organization_memberships_org_role_idx
  on public.organization_memberships (organization_id, role, user_id);
create index guardian_links_guardian_learner_idx
  on public.guardian_links (guardian_user_id, learner_id, organization_id);
create index guardian_links_learner_idx
  on public.guardian_links (learner_id, organization_id);
create index learner_enrollments_learner_dates_idx
  on public.learner_enrollments (learner_id, organization_id, started_on, ended_on);
create index learner_enrollments_batch_idx
  on public.learner_enrollments (batch_id, organization_id, learner_id);
create index batch_subjects_teacher_idx
  on public.batch_subjects (teacher_user_id, organization_id, batch_id)
  where teacher_user_id is not null;
create index batch_subjects_subject_idx
  on public.batch_subjects (subject_id, organization_id);
create index class_sessions_batch_date_idx
  on public.class_sessions (batch_id, organization_id, session_date desc);
create index class_sessions_subject_idx
  on public.class_sessions (subject_id, organization_id, session_date desc);
create index attendance_records_learner_date_idx
  on public.attendance_records (learner_id, organization_id, session_id);
create index attendance_records_session_idx
  on public.attendance_records (session_id, organization_id);
create index diary_entries_session_published_idx
  on public.diary_entries (session_id, organization_id, published_at desc);
create index diary_entries_learner_feed_idx
  on public.diary_entries (batch_id, organization_id, published_at desc)
  where published_at is not null;
create index remarks_parent_feed_idx
  on public.remarks (learner_id, organization_id, created_at desc)
  where parent_visible;
create index announcements_published_feed_idx
  on public.announcements (organization_id, published_at desc)
  where published_at is not null;
create index audit_events_org_created_idx
  on public.audit_events (organization_id, created_at desc);

-- Profiles are display-only. Authorization roles live in organization_memberships.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- These helpers run only from RLS policies. They use the caller's signed-in
-- identity and are kept outside every schema exposed by the Data API.
create or replace function private.is_teacher_assigned_to_learner(
  _organization_id uuid,
  _learner_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null and exists (
    select 1
    from public.learner_enrollments e
    join public.batch_subjects bs
      on bs.organization_id = e.organization_id and bs.batch_id = e.batch_id
    where e.organization_id = _organization_id
      and e.learner_id = _learner_id
      and bs.teacher_user_id = (select auth.uid())
  );
$$;

create or replace function private.can_teacher_mark_attendance(
  _organization_id uuid,
  _batch_id uuid,
  _session_id uuid,
  _learner_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null and exists (
    select 1
    from public.class_sessions cs
    join public.batch_subjects bs
      on bs.organization_id = cs.organization_id
     and bs.batch_id = cs.batch_id
     and bs.subject_id = cs.subject_id
    join public.learner_enrollments e
      on e.organization_id = cs.organization_id and e.batch_id = cs.batch_id
    where cs.organization_id = _organization_id
      and cs.batch_id = _batch_id
      and cs.id = _session_id
      and e.learner_id = _learner_id
      and e.started_on <= cs.session_date
      and (e.ended_on is null or e.ended_on >= cs.session_date)
      and cs.status <> 'cancelled'
      and bs.teacher_user_id = (select auth.uid())
  );
$$;

grant usage on schema private to authenticated;
revoke all on function private.is_teacher_assigned_to_learner(uuid, uuid)
  from public, anon, authenticated, service_role;
revoke all on function private.can_teacher_mark_attendance(uuid, uuid, uuid, uuid)
  from public, anon, authenticated, service_role;
grant execute on function private.is_teacher_assigned_to_learner(uuid, uuid)
  to authenticated;
grant execute on function private.can_teacher_mark_attendance(uuid, uuid, uuid, uuid)
  to authenticated;
grant usage on type public.org_role, public.attendance_status,
  public.class_session_status, public.remark_tone,
  public.announcement_audience to authenticated;

create or replace function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    nullif(left(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 120), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function private.handle_new_auth_user() from public, anon, authenticated;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_auth_user();

create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function private.touch_updated_at() from public, anon, authenticated;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function private.touch_updated_at();
create trigger attendance_records_touch_updated_at
  before update on public.attendance_records
  for each row execute function private.touch_updated_at();
create trigger diary_entries_touch_updated_at
  before update on public.diary_entries
  for each row execute function private.touch_updated_at();

create or replace function private.audit_sensitive_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  row_data jsonb;
  old_row jsonb;
  new_row jsonb;
  org_id uuid;
  entity_id uuid;
begin
  if tg_op = 'INSERT' then
    new_row := to_jsonb(new);
    org_id := (new_row ->> 'organization_id')::uuid;
    entity_id := (new_row ->> 'id')::uuid;
  elsif tg_op = 'UPDATE' then
    old_row := to_jsonb(old);
    new_row := to_jsonb(new);
    org_id := (new_row ->> 'organization_id')::uuid;
    entity_id := (new_row ->> 'id')::uuid;
  else
    old_row := to_jsonb(old);
    org_id := (old_row ->> 'organization_id')::uuid;
    entity_id := (old_row ->> 'id')::uuid;
  end if;

  insert into public.audit_events (
    organization_id, actor_user_id, entity_type, entity_id,
    action, before_data, after_data
  ) values (
    org_id, (select auth.uid()), tg_table_name, entity_id, tg_op, old_row, new_row
  );

  return null;
end;
$$;

revoke all on function private.audit_sensitive_change() from public, anon, authenticated;
create trigger attendance_records_audit
  after insert or update or delete on public.attendance_records
  for each row execute function private.audit_sensitive_change();
create trigger diary_entries_audit
  after insert or update or delete on public.diary_entries
  for each row execute function private.audit_sensitive_change();
create trigger remarks_audit
  after insert or update or delete on public.remarks
  for each row execute function private.audit_sensitive_change();

alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.organization_memberships enable row level security;
alter table public.learners enable row level security;
alter table public.guardian_links enable row level security;
alter table public.batches enable row level security;
alter table public.learner_enrollments enable row level security;
alter table public.subjects enable row level security;
alter table public.batch_subjects enable row level security;
alter table public.class_sessions enable row level security;
alter table public.attendance_records enable row level security;
alter table public.diary_entries enable row level security;
alter table public.remarks enable row level security;
alter table public.announcements enable row level security;
alter table public.audit_events enable row level security;

create policy organizations_read_member
  on public.organizations for select to authenticated
  using (exists (
    select 1 from public.organization_memberships m
    where m.organization_id = organizations.id and m.user_id = (select auth.uid())
  ));

create policy profiles_read_self
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy profiles_update_self
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy memberships_read_self
  on public.organization_memberships for select to authenticated
  using (user_id = (select auth.uid()));

create policy learners_read_linked_or_staff
  on public.learners for select to authenticated
  using (
    exists (
      select 1 from public.guardian_links gl
      where gl.learner_id = learners.id
        and gl.organization_id = learners.organization_id
        and gl.guardian_user_id = (select auth.uid())
    )
    or exists (
      select 1 from public.organization_memberships m
      where m.organization_id = learners.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
    or (select private.is_teacher_assigned_to_learner(learners.organization_id, learners.id))
  );

create policy guardian_links_read_linked_or_admin
  on public.guardian_links for select to authenticated
  using (
    guardian_user_id = (select auth.uid())
    or exists (
      select 1 from public.organization_memberships m
      where m.organization_id = guardian_links.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
  );

create policy batches_read_assigned_or_linked
  on public.batches for select to authenticated
  using (
    exists (
      select 1 from public.organization_memberships m
      where m.organization_id = batches.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
    or exists (
      select 1 from public.batch_subjects bs
      where bs.organization_id = batches.organization_id and bs.batch_id = batches.id
        and bs.teacher_user_id = (select auth.uid())
    )
    or exists (
      select 1
      from public.learner_enrollments e
      join public.guardian_links gl
        on gl.learner_id = e.learner_id and gl.organization_id = e.organization_id
      where e.batch_id = batches.id and e.organization_id = batches.organization_id
        and gl.guardian_user_id = (select auth.uid())
    )
  );

create policy enrollments_read_linked_or_staff
  on public.learner_enrollments for select to authenticated
  using (
    exists (
      select 1 from public.guardian_links gl
      where gl.learner_id = learner_enrollments.learner_id
        and gl.organization_id = learner_enrollments.organization_id
        and gl.guardian_user_id = (select auth.uid())
    )
    or exists (
      select 1 from public.organization_memberships m
      where m.organization_id = learner_enrollments.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
    or (select private.is_teacher_assigned_to_learner(
      learner_enrollments.organization_id, learner_enrollments.learner_id
    ))
  );

create policy subjects_read_linked_or_staff
  on public.subjects for select to authenticated
  using (
    exists (
      select 1 from public.organization_memberships m
      where m.organization_id = subjects.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
    or exists (
      select 1
      from public.batch_subjects bs
      join public.learner_enrollments e
        on e.organization_id = bs.organization_id and e.batch_id = bs.batch_id
      join public.guardian_links gl
        on gl.organization_id = e.organization_id and gl.learner_id = e.learner_id
      where bs.subject_id = subjects.id
        and bs.organization_id = subjects.organization_id
        and gl.guardian_user_id = (select auth.uid())
    )
  );

create policy batch_subjects_read_assigned_or_linked
  on public.batch_subjects for select to authenticated
  using (
    teacher_user_id = (select auth.uid())
    or exists (
      select 1 from public.organization_memberships m
      where m.organization_id = batch_subjects.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
    or exists (
      select 1
      from public.learner_enrollments e
      join public.guardian_links gl
        on gl.organization_id = e.organization_id and gl.learner_id = e.learner_id
      where e.organization_id = batch_subjects.organization_id
        and e.batch_id = batch_subjects.batch_id
        and gl.guardian_user_id = (select auth.uid())
    )
  );

create policy class_sessions_read_by_audience
  on public.class_sessions for select to authenticated
  using (
    exists (
      select 1 from public.organization_memberships m
      where m.organization_id = class_sessions.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
    or exists (
      select 1 from public.batch_subjects bs
      where bs.organization_id = class_sessions.organization_id
        and bs.batch_id = class_sessions.batch_id
        and bs.subject_id = class_sessions.subject_id
        and bs.teacher_user_id = (select auth.uid())
    )
    or exists (
      select 1
      from public.learner_enrollments e
      join public.guardian_links gl
        on gl.organization_id = e.organization_id and gl.learner_id = e.learner_id
      where e.organization_id = class_sessions.organization_id
        and e.batch_id = class_sessions.batch_id
        and e.started_on <= class_sessions.session_date
        and (e.ended_on is null or e.ended_on >= class_sessions.session_date)
        and gl.guardian_user_id = (select auth.uid())
    )
  );

create policy attendance_records_read_by_audience
  on public.attendance_records for select to authenticated
  using (
    exists (
      select 1 from public.guardian_links gl
      where gl.organization_id = attendance_records.organization_id
        and gl.learner_id = attendance_records.learner_id
        and gl.guardian_user_id = (select auth.uid())
    )
    or exists (
      select 1 from public.organization_memberships m
      where m.organization_id = attendance_records.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
    or (select private.can_teacher_mark_attendance(
      attendance_records.organization_id, attendance_records.batch_id,
      attendance_records.session_id, attendance_records.learner_id
    ))
  );

create policy attendance_records_insert_assigned_teacher
  on public.attendance_records for insert to authenticated
  with check (
    marked_by = (select auth.uid())
    and exists (
      select 1 from public.organization_memberships m
      where m.organization_id = attendance_records.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
    or (
      marked_by = (select auth.uid())
      and (select private.can_teacher_mark_attendance(
        attendance_records.organization_id, attendance_records.batch_id,
        attendance_records.session_id, attendance_records.learner_id
      ))
    )
  );

create policy attendance_records_update_assigned_teacher
  on public.attendance_records for update to authenticated
  using (
    exists (
      select 1 from public.organization_memberships m
      where m.organization_id = attendance_records.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
    or (select private.can_teacher_mark_attendance(
      attendance_records.organization_id, attendance_records.batch_id,
      attendance_records.session_id, attendance_records.learner_id
    ))
  )
  with check (
    marked_by = (select auth.uid())
    and (
      exists (
        select 1 from public.organization_memberships m
        where m.organization_id = attendance_records.organization_id
          and m.user_id = (select auth.uid()) and m.role = 'admin'
      )
      or (select private.can_teacher_mark_attendance(
        attendance_records.organization_id, attendance_records.batch_id,
        attendance_records.session_id, attendance_records.learner_id
      ))
    )
  );

create policy diary_entries_read_published_or_staff
  on public.diary_entries for select to authenticated
  using (
    (
      published_at is not null
      and exists (
        select 1
        from public.learner_enrollments e
        join public.guardian_links gl
          on gl.organization_id = e.organization_id and gl.learner_id = e.learner_id
        where e.organization_id = diary_entries.organization_id
          and e.batch_id = diary_entries.batch_id
          and gl.guardian_user_id = (select auth.uid())
      )
    )
    or exists (
      select 1 from public.organization_memberships m
      where m.organization_id = diary_entries.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
    or exists (
      select 1 from public.batch_subjects bs
      where bs.organization_id = diary_entries.organization_id
        and bs.batch_id = diary_entries.batch_id
        and bs.subject_id = diary_entries.subject_id
        and bs.teacher_user_id = (select auth.uid())
    )
  );

create policy diary_entries_write_assigned_teacher
  on public.diary_entries for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (
      exists (
        select 1 from public.organization_memberships m
        where m.organization_id = diary_entries.organization_id
          and m.user_id = (select auth.uid()) and m.role = 'admin'
      )
      or exists (
        select 1 from public.batch_subjects bs
        where bs.organization_id = diary_entries.organization_id
          and bs.batch_id = diary_entries.batch_id
          and bs.subject_id = diary_entries.subject_id
          and bs.teacher_user_id = (select auth.uid())
      )
    )
  );
create policy diary_entries_update_assigned_teacher
  on public.diary_entries for update to authenticated
  using (
    exists (
      select 1 from public.organization_memberships m
      where m.organization_id = diary_entries.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
    or exists (
      select 1 from public.batch_subjects bs
      where bs.organization_id = diary_entries.organization_id
        and bs.batch_id = diary_entries.batch_id
        and bs.subject_id = diary_entries.subject_id
        and bs.teacher_user_id = (select auth.uid())
    )
  )
  with check (
    created_by = (select auth.uid())
    and (
      exists (
        select 1 from public.organization_memberships m
        where m.organization_id = diary_entries.organization_id
          and m.user_id = (select auth.uid()) and m.role = 'admin'
      )
      or exists (
        select 1 from public.batch_subjects bs
        where bs.organization_id = diary_entries.organization_id
          and bs.batch_id = diary_entries.batch_id
          and bs.subject_id = diary_entries.subject_id
          and bs.teacher_user_id = (select auth.uid())
      )
    )
  );

create policy remarks_read_by_audience
  on public.remarks for select to authenticated
  using (
    (
      parent_visible
      and exists (
        select 1 from public.guardian_links gl
        where gl.organization_id = remarks.organization_id
          and gl.learner_id = remarks.learner_id
          and gl.guardian_user_id = (select auth.uid())
      )
    )
    or exists (
      select 1 from public.organization_memberships m
      where m.organization_id = remarks.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
    or exists (
      select 1 from public.batch_subjects bs
      where bs.organization_id = remarks.organization_id
        and bs.batch_id = remarks.batch_id
        and bs.teacher_user_id = (select auth.uid())
    )
  );

create policy remarks_insert_assigned_teacher
  on public.remarks for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (
      exists (
        select 1 from public.organization_memberships m
        where m.organization_id = remarks.organization_id
          and m.user_id = (select auth.uid()) and m.role = 'admin'
      )
      or exists (
        select 1 from public.batch_subjects bs
        where bs.organization_id = remarks.organization_id
          and bs.batch_id = remarks.batch_id
          and bs.teacher_user_id = (select auth.uid())
      )
    )
  );
create policy remarks_update_assigned_teacher
  on public.remarks for update to authenticated
  using (
    exists (
      select 1 from public.organization_memberships m
      where m.organization_id = remarks.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
    or exists (
      select 1 from public.batch_subjects bs
      where bs.organization_id = remarks.organization_id
        and bs.batch_id = remarks.batch_id
        and bs.teacher_user_id = (select auth.uid())
    )
  )
  with check (
    created_by = (select auth.uid())
    and (
      exists (
        select 1 from public.organization_memberships m
        where m.organization_id = remarks.organization_id
          and m.user_id = (select auth.uid()) and m.role = 'admin'
      )
      or exists (
        select 1 from public.batch_subjects bs
        where bs.organization_id = remarks.organization_id
          and bs.batch_id = remarks.batch_id
          and bs.teacher_user_id = (select auth.uid())
      )
    )
  );

create policy announcements_read_published_by_role
  on public.announcements for select to authenticated
  using (
    published_at is not null
    and exists (
      select 1 from public.organization_memberships m
      where m.organization_id = announcements.organization_id
        and m.user_id = (select auth.uid())
        and (
          m.role = 'admin'
          or announcements.audience = 'all'
          or (announcements.audience = 'guardians' and m.role = 'guardian')
          or (announcements.audience = 'teachers' and m.role = 'teacher')
        )
    )
  );
create policy announcements_insert_admin
  on public.announcements for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and exists (
      select 1 from public.organization_memberships m
      where m.organization_id = announcements.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
  );
create policy announcements_update_admin
  on public.announcements for update to authenticated
  using (exists (
    select 1 from public.organization_memberships m
    where m.organization_id = announcements.organization_id
      and m.user_id = (select auth.uid()) and m.role = 'admin'
  ))
  with check (exists (
    select 1 from public.organization_memberships m
    where m.organization_id = announcements.organization_id
      and m.user_id = (select auth.uid()) and m.role = 'admin'
  ));

create policy audit_events_read_admin
  on public.audit_events for select to authenticated
  using (exists (
    select 1 from public.organization_memberships m
    where m.organization_id = audit_events.organization_id
      and m.user_id = (select auth.uid()) and m.role = 'admin'
  ));

grant select on public.organizations, public.profiles, public.organization_memberships,
  public.learners, public.guardian_links, public.batches, public.learner_enrollments,
  public.subjects, public.batch_subjects, public.class_sessions,
  public.attendance_records, public.diary_entries, public.remarks,
  public.announcements, public.audit_events to authenticated;
grant update (full_name) on public.profiles to authenticated;
grant insert, update on public.attendance_records, public.diary_entries, public.remarks,
  public.announcements to authenticated;
revoke all on public.audit_events from anon, authenticated;
grant select on public.audit_events to authenticated;
