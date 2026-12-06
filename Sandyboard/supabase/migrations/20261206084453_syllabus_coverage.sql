-- Syllabus progress is structured so parents see honest percentages rather
-- than estimates inferred from free-text class diary notes.

create type public.syllabus_unit_status as enum ('planned', 'in_progress', 'completed');

create table public.syllabus_units (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  batch_id uuid not null,
  subject_id uuid not null,
  unit_code text check (unit_code is null or char_length(trim(unit_code)) between 1 and 40),
  title text not null check (char_length(trim(title)) between 1 and 180),
  sequence_order integer not null check (sequence_order > 0),
  status public.syllabus_unit_status not null default 'planned',
  started_on date,
  completed_on date,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (completed_on is null or status = 'completed'),
  check (status <> 'completed' or completed_on is not null),
  check (started_on is null or completed_on is null or completed_on >= started_on),
  foreign key (organization_id, batch_id, subject_id)
    references public.batch_subjects (organization_id, batch_id, subject_id) on delete cascade,
  unique (organization_id, batch_id, subject_id, sequence_order)
);

create unique index syllabus_units_code_idx
  on public.syllabus_units (organization_id, batch_id, subject_id, unit_code)
  where unit_code is not null;
create index syllabus_units_created_by_idx on public.syllabus_units (created_by);
create index syllabus_units_updated_by_idx on public.syllabus_units (updated_by);

create trigger syllabus_units_touch_updated_at
  before update on public.syllabus_units
  for each row execute function private.touch_updated_at();
create trigger syllabus_units_audit
  after insert or update or delete on public.syllabus_units
  for each row execute function private.audit_sensitive_change();

alter table public.syllabus_units enable row level security;

create policy syllabus_units_read_linked_or_staff
  on public.syllabus_units for select to authenticated
  using (
    exists (
      select 1 from public.organization_memberships m
      where m.organization_id = syllabus_units.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
    or exists (
      select 1 from public.batch_subjects bs
      where bs.organization_id = syllabus_units.organization_id
        and bs.batch_id = syllabus_units.batch_id
        and bs.subject_id = syllabus_units.subject_id
        and bs.teacher_user_id = (select auth.uid())
    )
    or exists (
      select 1
      from public.learner_enrollments e
      join public.guardian_links gl
        on gl.organization_id = e.organization_id and gl.learner_id = e.learner_id
      where e.organization_id = syllabus_units.organization_id
        and e.batch_id = syllabus_units.batch_id
        and gl.guardian_user_id = (select auth.uid())
    )
  );

create policy syllabus_units_insert_assigned_staff
  on public.syllabus_units for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (
      exists (
        select 1 from public.organization_memberships m
        where m.organization_id = syllabus_units.organization_id
          and m.user_id = (select auth.uid()) and m.role = 'admin'
      )
      or exists (
        select 1 from public.batch_subjects bs
        where bs.organization_id = syllabus_units.organization_id
          and bs.batch_id = syllabus_units.batch_id
          and bs.subject_id = syllabus_units.subject_id
          and bs.teacher_user_id = (select auth.uid())
      )
    )
  );

create policy syllabus_units_update_assigned_staff
  on public.syllabus_units for update to authenticated
  using (
    exists (
      select 1 from public.organization_memberships m
      where m.organization_id = syllabus_units.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
    or exists (
      select 1 from public.batch_subjects bs
      where bs.organization_id = syllabus_units.organization_id
        and bs.batch_id = syllabus_units.batch_id
        and bs.subject_id = syllabus_units.subject_id
        and bs.teacher_user_id = (select auth.uid())
    )
  )
  with check (
    updated_by = (select auth.uid())
    and (
      exists (
        select 1 from public.organization_memberships m
        where m.organization_id = syllabus_units.organization_id
          and m.user_id = (select auth.uid()) and m.role = 'admin'
      )
      or exists (
        select 1 from public.batch_subjects bs
        where bs.organization_id = syllabus_units.organization_id
          and bs.batch_id = syllabus_units.batch_id
          and bs.subject_id = syllabus_units.subject_id
          and bs.teacher_user_id = (select auth.uid())
      )
    )
  );

create policy syllabus_units_delete_assigned_staff
  on public.syllabus_units for delete to authenticated
  using (
    exists (
      select 1 from public.organization_memberships m
      where m.organization_id = syllabus_units.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
    or exists (
      select 1 from public.batch_subjects bs
      where bs.organization_id = syllabus_units.organization_id
        and bs.batch_id = syllabus_units.batch_id
        and bs.subject_id = syllabus_units.subject_id
        and bs.teacher_user_id = (select auth.uid())
    )
  );

grant select, insert, update, delete on public.syllabus_units to authenticated;
