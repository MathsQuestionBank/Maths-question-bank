-- Native worksheet copies share content references, not the original private record,
-- signed URLs, student data, or arbitrary client-provided configuration.
begin;
create table public.department_saved_snapshots (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid(),
 kind text not null check(kind in ('ks3','ks4')),
 folder_id uuid references public.department_resource_folders(id) on delete restrict,
 title text not null check(char_length(btrim(title)) between 1 and 150),
 question_ids text[] not null check(cardinality(question_ids) between 1 and 500),
 configuration jsonb not null,
 created_at timestamptz not null default now(),
 -- Insert-only inputs, cleared by the capture trigger before storing.
 source_id uuid check(source_id is null),
 source_version text check(source_version is null),
 confirmed boolean check(confirmed is null)
);
create index department_saved_snapshots_folder_idx on public.department_saved_snapshots(folder_id,created_at desc,id);
alter table public.department_saved_snapshots enable row level security;
revoke all on public.department_saved_snapshots from public,anon,authenticated;
grant select,delete on public.department_saved_snapshots to authenticated;
grant insert(kind,folder_id,source_id,source_version,confirmed) on public.department_saved_snapshots to authenticated;
grant update(folder_id) on public.department_saved_snapshots to authenticated;
create policy "Approved staff read shared snapshots" on public.department_saved_snapshots for select to authenticated
using ((select public.can_use_question_bank()));
create policy "Approved staff share own snapshots" on public.department_saved_snapshots for insert to authenticated
with check ((select public.can_use_question_bank()) and owner_id=(select auth.uid()));
create policy "Uploader or owner removes snapshot" on public.department_saved_snapshots for delete to authenticated
using ((select public.can_use_question_bank()) and (owner_id=(select auth.uid()) or (select public.is_approved_owner())));
create policy "Uploader or owner moves snapshot" on public.department_saved_snapshots for update to authenticated
using ((select public.can_use_question_bank()) and (owner_id=(select auth.uid()) or (select public.is_approved_owner())))
with check ((select public.can_use_question_bank()) and (owner_id=(select auth.uid()) or (select public.is_approved_owner())));

-- Invoker permissions and existing question RLS apply. Copy the selected saved
-- source revision atomically; do not trust a supplied content payload.
create function public.capture_department_saved_snapshot() returns trigger
language plpgsql security invoker set search_path='' as $$
declare a record; cfg jsonb; visible_count integer;
begin
 if not public.can_use_question_bank() or new.confirmed is distinct from true or new.source_id is null or new.source_version is null then
  raise exception 'Confirm sharing an owned saved resource first' using errcode='42501';
 end if;
 if new.kind='ks4' then
  select s.title,s.revision,s.configuration into a from public.assessments s
   where s.id=new.source_id and s.created_by=auth.uid() for share;
  if not found or a.revision::text is distinct from new.source_version then raise exception 'Saved assessment changed; reopen it before sharing'; end if;
  new.title=a.title;
  select array_agg(question_id::text order by position) into new.question_ids
   from public.assessment_questions where assessment_id=new.source_id;
  select count(*) into visible_count from public.questions where id::text=any(new.question_ids);
  if visible_count is distinct from cardinality(new.question_ids) then raise exception 'Some source questions are no longer accessible'; end if;
  cfg=a.configuration;
  -- Do not copy private folder, original IDs, free-form provenance, or mask
  -- review identities containing private object URLs. Numbering is rechecked.
  new.configuration=jsonb_build_object(
   'minutes',case when jsonb_typeof(cfg->'minutes')='number' and (cfg->>'minutes')::numeric between 1 and 300 then (cfg->>'minutes')::numeric else 45 end,
   'nameBox',coalesce(cfg->'nameBox'='true'::jsonb,true),'classBox',coalesce(cfg->'classBox'='true'::jsonb,false),
   'paperTier',case when cfg->>'paperTier' in ('Higher','Foundation','Crossover') then cfg->>'paperTier' else 'Any' end,
   'paperCalc',case when cfg->>'paperCalc' in ('Calculator','Non-calculator') then cfg->>'paperCalc' else 'Any' end,
   'cover',coalesce(cfg->'cover'='true'::jsonb,true),
   'exportMode',case when cfg->>'exportMode' in ('questions','teacher','marks','both') then cfg->>'exportMode' when cfg->'answers'='true'::jsonb then 'both' else 'questions' end,
   'teacherSourceMode',case when cfg->>'teacherSourceMode' in ('inline','sheet','none') then cfg->>'teacherSourceMode' else 'inline' end,
   'performanceGrade',case when cfg->>'performanceGrade' ~ '^[1-9]$' then cfg->>'performanceGrade' else 'All grades' end,
   'printTeacherStats',coalesce(cfg->'printTeacherStats'='true'::jsonb,false),
   'renumberStudentQuestions',coalesce(cfg->'renumberStudentQuestions'='true'::jsonb,false),
   'replaceSourceTotals',coalesce(cfg->'replaceSourceTotals'='true'::jsonb,true));
 elsif new.kind='ks3' then
  select s.title,s.updated_at,s.question_ids,s.year_group,s.include_scaffolds into a from public.ks3_saved_worksheets s
   where s.id=new.source_id and s.created_by=auth.uid() for share;
  if not found or a.updated_at is distinct from new.source_version::timestamptz then raise exception 'Saved worksheet changed; reopen it before sharing'; end if;
  new.title=a.title;new.question_ids=a.question_ids;
  if a.year_group not in (7,8,9) or cardinality(new.question_ids)>250 or exists(select 1 from unnest(new.question_ids) id where id !~ '^ks3-[a-zA-Z0-9_-]{1,145}$') then
   raise exception 'Unsupported worksheet question references';
  end if;
  new.configuration=jsonb_build_object('yearGroup',a.year_group,'includeScaffolds',a.include_scaffolds);
 else raise exception 'Unknown resource type';
 end if;
 if new.question_ids is null or cardinality(new.question_ids)<>(select count(distinct id) from unnest(new.question_ids) id) then
  raise exception 'Invalid source question references';
 end if;
 new.source_id=null;new.source_version=null;new.confirmed=null;
 return new;
end $$;
revoke all on function public.capture_department_saved_snapshot() from public,anon,authenticated;
create trigger capture_department_saved_snapshot before insert on public.department_saved_snapshots
for each row execute function public.capture_department_saved_snapshot();
commit;
