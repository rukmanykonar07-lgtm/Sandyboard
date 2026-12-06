-- Terms are centre-defined assessment periods, separate from syllabus units.
alter table public.assessments
  add column term_number smallint check (term_number between 1 and 4);

create index assessments_published_term_idx
  on public.assessments (organization_id, batch_id, term_number, assessment_date desc)
  where published_at is not null;

create or replace function public.get_parent_assessment_terms(_learner_id uuid)
returns table (assessment_id uuid, term_number smallint)
language plpgsql
stable
security definer
set search_path to ''
as $function$
begin
  if not exists (
    select 1
    from public.guardian_links gl
    where gl.learner_id = _learner_id
      and gl.guardian_user_id = (select auth.uid())
  ) then
    raise exception 'Learner is not linked to this guardian.' using errcode = '42501';
  end if;

  return query
  select a.id, a.term_number
  from public.assessments a
  where a.published_at is not null
    and exists (
      select 1
      from public.learner_enrollments e
      where e.organization_id = a.organization_id
        and e.learner_id = _learner_id
        and e.batch_id = a.batch_id
        and e.started_on <= a.assessment_date
        and (e.ended_on is null or e.ended_on >= a.assessment_date)
    )
    and exists (
      select 1
      from public.assessment_scores own_score
      where own_score.assessment_id = a.id
        and own_score.organization_id = a.organization_id
        and own_score.batch_id = a.batch_id
        and own_score.learner_id = _learner_id
    );
end;
$function$;

revoke all on function public.get_parent_assessment_terms(uuid) from public, anon;
grant execute on function public.get_parent_assessment_terms(uuid) to authenticated;
