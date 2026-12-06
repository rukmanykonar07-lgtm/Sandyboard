-- Keep the privileged aggregation implementation outside the exposed API
-- schema. The public RPC is an invoker wrapper and the private function
-- verifies the authenticated guardian before returning cohort aggregates.
create or replace function private.get_parent_assessment_report_impl(_learner_id uuid)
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
revoke all on function private.get_parent_assessment_report_impl(uuid) from public, anon, authenticated, service_role;
grant execute on function private.get_parent_assessment_report_impl(uuid) to authenticated;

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
language sql
stable
security invoker
set search_path = ''
as $$
  select * from private.get_parent_assessment_report_impl(_learner_id);
$$;
revoke all on function public.get_parent_assessment_report(uuid) from public, anon, authenticated;
grant execute on function public.get_parent_assessment_report(uuid) to authenticated;
