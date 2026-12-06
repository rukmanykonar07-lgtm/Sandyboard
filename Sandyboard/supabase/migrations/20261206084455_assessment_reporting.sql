-- Published parent-facing tests and exams with privacy-safe batch comparisons.
create type public.assessment_kind as enum ('test', 'exam');

create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  batch_id uuid not null,
  subject_id uuid not null,
  title text not null check (char_length(trim(title)) between 1 and 160),
  kind public.assessment_kind not null,
  maximum_score numeric(8, 2) not null check (maximum_score > 0),
  assessment_date date not null,
  published_at timestamptz,
  created_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (organization_id, batch_id, subject_id)
    references public.batch_subjects (organization_id, batch_id, subject_id) on delete restrict,
  unique (id, organization_id, batch_id)
);

create table public.assessment_scores (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  batch_id uuid not null,
  assessment_id uuid not null,
  learner_id uuid not null,
  score numeric(8, 2) not null check (score >= 0),
  created_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (assessment_id, organization_id, batch_id)
    references public.assessments (id, organization_id, batch_id) on delete cascade,
  foreign key (learner_id, organization_id)
    references public.learners (id, organization_id) on delete cascade,
  unique (assessment_id, learner_id)
);

create index assessments_published_batch_date_idx
  on public.assessments (organization_id, batch_id, assessment_date desc)
  where published_at is not null;
create index assessment_scores_learner_idx
  on public.assessment_scores (organization_id, learner_id, assessment_id);
create index assessment_scores_assessment_idx
  on public.assessment_scores (assessment_id, organization_id, batch_id);

create or replace function private.validate_assessment_score()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  allowed_maximum numeric(8, 2);
  assessment_day date;
begin
  select a.maximum_score, a.assessment_date into allowed_maximum, assessment_day
  from public.assessments a
  where a.id = new.assessment_id
    and a.organization_id = new.organization_id
    and a.batch_id = new.batch_id
  for share;

  if allowed_maximum is null then
    raise exception 'Assessment does not exist in this organization and batch.'
      using errcode = '23503';
  end if;
  if new.score > allowed_maximum then
    raise exception 'Score cannot exceed the assessment maximum.'
      using errcode = '23514';
  end if;
  if not exists (
    select 1 from public.learner_enrollments e
    where e.organization_id = new.organization_id
      and e.batch_id = new.batch_id
      and e.learner_id = new.learner_id
      and e.started_on <= assessment_day
      and (e.ended_on is null or e.ended_on >= assessment_day)
  ) then
    raise exception 'Learner must be enrolled in the assessment batch on the assessment date.'
      using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.validate_assessment_score() from public, anon, authenticated, service_role;

create trigger assessment_scores_validate_score
  before insert or update of score, assessment_id, organization_id, batch_id
  on public.assessment_scores
  for each row execute function private.validate_assessment_score();

create or replace function private.prevent_maximum_below_existing_scores()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.maximum_score < old.maximum_score and exists (
    select 1 from public.assessment_scores s
    where s.assessment_id = old.id and s.score > new.maximum_score
  ) then
    raise exception 'Maximum score cannot be lowered below an existing result.'
      using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.prevent_maximum_below_existing_scores() from public, anon, authenticated, service_role;

create trigger assessments_validate_maximum
  before update of maximum_score on public.assessments
  for each row execute function private.prevent_maximum_below_existing_scores();

create trigger assessments_touch_updated_at
  before update on public.assessments
  for each row execute function private.touch_updated_at();
create trigger assessment_scores_touch_updated_at
  before update on public.assessment_scores
  for each row execute function private.touch_updated_at();
create trigger assessments_audit
  after insert or update or delete on public.assessments
  for each row execute function private.audit_sensitive_change();
create trigger assessment_scores_audit
  after insert or update or delete on public.assessment_scores
  for each row execute function private.audit_sensitive_change();

alter table public.assessments enable row level security;
alter table public.assessment_scores enable row level security;

create policy assessments_read_by_audience
  on public.assessments for select to authenticated
  using (
    exists (
      select 1 from public.organization_memberships m
      where m.organization_id = assessments.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
    or exists (
      select 1 from public.batch_subjects bs
      where bs.organization_id = assessments.organization_id
        and bs.batch_id = assessments.batch_id
        and bs.subject_id = assessments.subject_id
        and bs.teacher_user_id = (select auth.uid())
    )
    or (
      published_at is not null
      and exists (
        select 1
        from public.learner_enrollments e
        join public.guardian_links gl
          on gl.organization_id = e.organization_id and gl.learner_id = e.learner_id
        where e.organization_id = assessments.organization_id
          and e.batch_id = assessments.batch_id
          and e.started_on <= assessments.assessment_date
          and (e.ended_on is null or e.ended_on >= assessments.assessment_date)
          and gl.guardian_user_id = (select auth.uid())
      )
    )
  );

create policy assessments_insert_assigned_staff
  on public.assessments for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (
      exists (
        select 1 from public.organization_memberships m
        where m.organization_id = assessments.organization_id
          and m.user_id = (select auth.uid()) and m.role = 'admin'
      )
      or exists (
        select 1 from public.batch_subjects bs
        where bs.organization_id = assessments.organization_id
          and bs.batch_id = assessments.batch_id
          and bs.subject_id = assessments.subject_id
          and bs.teacher_user_id = (select auth.uid())
      )
    )
  );

create policy assessments_update_assigned_staff
  on public.assessments for update to authenticated
  using (
    exists (
      select 1 from public.organization_memberships m
      where m.organization_id = assessments.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
    or exists (
      select 1 from public.batch_subjects bs
      where bs.organization_id = assessments.organization_id
        and bs.batch_id = assessments.batch_id
        and bs.subject_id = assessments.subject_id
        and bs.teacher_user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.organization_memberships m
      where m.organization_id = assessments.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
    or exists (
      select 1 from public.batch_subjects bs
      where bs.organization_id = assessments.organization_id
        and bs.batch_id = assessments.batch_id
        and bs.subject_id = assessments.subject_id
        and bs.teacher_user_id = (select auth.uid())
    )
  );

create policy assessment_scores_read_by_audience
  on public.assessment_scores for select to authenticated
  using (
    exists (
      select 1 from public.organization_memberships m
      where m.organization_id = assessment_scores.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
    or exists (
      select 1 from public.assessments a
      join public.batch_subjects bs
        on bs.organization_id = a.organization_id
       and bs.batch_id = a.batch_id
       and bs.subject_id = a.subject_id
      where a.id = assessment_scores.assessment_id
        and a.organization_id = assessment_scores.organization_id
        and bs.teacher_user_id = (select auth.uid())
    )
    or exists (
      select 1 from public.assessments a
      join public.guardian_links gl
        on gl.organization_id = assessment_scores.organization_id
       and gl.learner_id = assessment_scores.learner_id
      where a.id = assessment_scores.assessment_id
        and a.organization_id = assessment_scores.organization_id
        and a.published_at is not null
        and gl.guardian_user_id = (select auth.uid())
    )
  );

create policy assessment_scores_insert_assigned_staff
  on public.assessment_scores for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (
      exists (
        select 1 from public.organization_memberships m
        where m.organization_id = assessment_scores.organization_id
          and m.user_id = (select auth.uid()) and m.role = 'admin'
      )
      or exists (
        select 1 from public.assessments a
        join public.batch_subjects bs
          on bs.organization_id = a.organization_id
         and bs.batch_id = a.batch_id
         and bs.subject_id = a.subject_id
        where a.id = assessment_scores.assessment_id
          and a.organization_id = assessment_scores.organization_id
          and bs.teacher_user_id = (select auth.uid())
      )
    )
  );

create policy assessment_scores_update_assigned_staff
  on public.assessment_scores for update to authenticated
  using (
    exists (
      select 1 from public.organization_memberships m
      where m.organization_id = assessment_scores.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
    or exists (
      select 1 from public.assessments a
      join public.batch_subjects bs
        on bs.organization_id = a.organization_id
       and bs.batch_id = a.batch_id
       and bs.subject_id = a.subject_id
      where a.id = assessment_scores.assessment_id
        and a.organization_id = assessment_scores.organization_id
        and bs.teacher_user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.organization_memberships m
      where m.organization_id = assessment_scores.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
    or exists (
      select 1 from public.assessments a
      join public.batch_subjects bs
        on bs.organization_id = a.organization_id
       and bs.batch_id = a.batch_id
       and bs.subject_id = a.subject_id
      where a.id = assessment_scores.assessment_id
        and a.organization_id = assessment_scores.organization_id
        and bs.teacher_user_id = (select auth.uid())
    )
  );

create policy assessment_scores_delete_admin
  on public.assessment_scores for delete to authenticated
  using (exists (
    select 1 from public.organization_memberships m
    where m.organization_id = assessment_scores.organization_id
      and m.user_id = (select auth.uid()) and m.role = 'admin'
  ));

-- Only the linked guardian can request a learner's published report. The
-- SECURITY DEFINER query returns one child's score plus aggregate class
-- statistics, never another learner's score rows.
create or replace function public.get_parent_assessment_report(_learner_id uuid)
returns table (
  assessment_id uuid,
  organization_id uuid,
  batch_id uuid,
  subject_name text,
  title text,
  kind public.assessment_kind,
  assessment_date date,
  score numeric,
  maximum_score numeric,
  score_percent numeric,
  class_average_percent numeric,
  scored_learners integer,
  subject_average_percent numeric,
  subject_class_average_percent numeric,
  subject_assessment_count integer,
  previous_score numeric,
  previous_maximum_score numeric,
  previous_score_percent numeric,
  previous_assessment_date date,
  previous_class_average_percent numeric,
  change_percentage_points numeric,
  overall_average_percent numeric,
  overall_class_average_percent numeric,
  total_assessments integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.guardian_links gl
    where gl.learner_id = _learner_id and gl.guardian_user_id = (select auth.uid())
  ) then
    raise exception 'Learner is not linked to this guardian.' using errcode = '42501';
  end if;

  return query
  with base as (
    select
      a.id as assessment_id,
      a.organization_id,
      a.batch_id,
      a.subject_id,
      subj.name as subject_name,
      a.title,
      a.kind,
      a.assessment_date,
      own_score.score,
      a.maximum_score,
      round((own_score.score / a.maximum_score) * 100, 1) as score_percent,
      round(avg((class_score.score / a.maximum_score) * 100), 1) as class_average_percent,
      count(class_score.id)::integer as scored_learners
    from public.assessments a
    join public.subjects subj
      on subj.organization_id = a.organization_id and subj.id = a.subject_id
    join public.assessment_scores own_score
      on own_score.assessment_id = a.id
     and own_score.organization_id = a.organization_id
     and own_score.batch_id = a.batch_id
     and own_score.learner_id = _learner_id
    join public.assessment_scores class_score
      on class_score.assessment_id = a.id
     and class_score.organization_id = a.organization_id
     and class_score.batch_id = a.batch_id
    where a.published_at is not null
      and exists (
        select 1 from public.learner_enrollments e
        where e.organization_id = a.organization_id
          and e.learner_id = _learner_id
          and e.batch_id = a.batch_id
          and e.started_on <= a.assessment_date
          and (e.ended_on is null or e.ended_on >= a.assessment_date)
      )
    group by a.id, subj.name, own_score.score
  ),
  with_subjects as (
    select
      b.*,
      round(avg(b.score_percent) over (partition by b.organization_id, b.batch_id, b.subject_id), 1) as subject_average_percent,
      round(avg(b.class_average_percent) over (partition by b.organization_id, b.batch_id, b.subject_id), 1) as subject_class_average_percent,
      count(*) over (partition by b.organization_id, b.batch_id, b.subject_id)::integer as subject_assessment_count,
      lag(b.score) over (partition by b.organization_id, b.batch_id, b.subject_id order by b.assessment_date, b.assessment_id) as prior_score,
      lag(b.maximum_score) over (partition by b.organization_id, b.batch_id, b.subject_id order by b.assessment_date, b.assessment_id) as prior_maximum_score,
      lag(b.score_percent) over (partition by b.organization_id, b.batch_id, b.subject_id order by b.assessment_date, b.assessment_id) as prior_score_percent,
      lag(b.assessment_date) over (partition by b.organization_id, b.batch_id, b.subject_id order by b.assessment_date, b.assessment_id) as prior_assessment_date,
      lag(b.class_average_percent) over (partition by b.organization_id, b.batch_id, b.subject_id order by b.assessment_date, b.assessment_id) as prior_class_average_percent,
      round(avg(b.score_percent) over (), 1) as overall_average_percent,
      round(avg(b.class_average_percent) over (), 1) as overall_class_average_percent,
      count(*) over ()::integer as total_assessments
    from base b
  )
  select
    w.assessment_id,
    w.organization_id,
    w.batch_id,
    w.subject_name,
    w.title,
    w.kind,
    w.assessment_date,
    w.score,
    w.maximum_score,
    w.score_percent,
    w.class_average_percent,
    w.scored_learners,
    w.subject_average_percent,
    w.subject_class_average_percent,
    w.subject_assessment_count,
    w.prior_score,
    w.prior_maximum_score,
    w.prior_score_percent,
    w.prior_assessment_date,
    w.prior_class_average_percent,
    case when w.prior_score_percent is null then null else round(round(w.score_percent) - round(w.prior_score_percent), 1) end,
    w.overall_average_percent,
    w.overall_class_average_percent,
    w.total_assessments
  from with_subjects w
  order by w.assessment_date desc, w.assessment_id;
end;
$$;
revoke all on function public.get_parent_assessment_report(uuid) from public, anon, authenticated;
grant execute on function public.get_parent_assessment_report(uuid) to authenticated;

grant usage on type public.assessment_kind to authenticated;
grant select on public.assessments, public.assessment_scores to authenticated;
grant insert (organization_id, batch_id, subject_id, title, kind, maximum_score, assessment_date, published_at, created_by)
  on public.assessments to authenticated;
grant update (title, kind, maximum_score, assessment_date, published_at)
  on public.assessments to authenticated;
grant insert (organization_id, batch_id, assessment_id, learner_id, score, created_by)
  on public.assessment_scores to authenticated;
grant update (score) on public.assessment_scores to authenticated;
grant delete on public.assessment_scores to authenticated;
