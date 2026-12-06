-- Keep unit metadata scoped to assessments that the existing parent report exposes.
create or replace function public.get_parent_assessment_units(_learner_id uuid)
returns table (assessment_id uuid, unit_code text, unit_title text)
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
  select a.id, u.unit_code, u.title
  from public.assessments a
  left join public.syllabus_units u
    on u.id = a.syllabus_unit_id
   and u.organization_id = a.organization_id
   and u.batch_id = a.batch_id
   and u.subject_id = a.subject_id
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

revoke all on function public.get_parent_assessment_units(uuid) from public, anon;
grant execute on function public.get_parent_assessment_units(uuid) to authenticated;
