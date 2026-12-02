-- Shadow publication. Install the paired managed Storage policies separately.
alter table public.questions
  add column shadow_publication_state text,
  add column shadow_publication_approval_id bigint references public.shadow_qa_events(id) on delete restrict,
  add column shadow_publication_run_id bigint references public.shadow_qa_events(id) on delete restrict,
  add constraint shadow_publication_valid check (
    (shadow_publication_state is null and shadow_publication_run_id is null and shadow_publication_approval_id is null)
    or (shadow_publication_state is not null and shadow_publication_state in ('published','withdrawn')
        and shadow_publication_run_id is not null and shadow_publication_approval_id is not null and shadow_paper_id is not null and shadow_of_question_id is not null
        and question_storage_path is not null and mark_scheme_storage_path is not null)
  );

create index questions_active_shadow_publication on public.questions(shadow_paper_id, shadow_publication_run_id)
  where shadow_publication_state = 'published';

create table public.shadow_publication_manifests (
  intake_id uuid not null references public.shadow_papers(id) on delete restrict,
  bundle_hash text not null,
  manifest_hash text not null,
  rule_version text not null,
  manifest_path text not null,
  manifest jsonb not null,
  primary key (intake_id,bundle_hash,manifest_hash,rule_version),
  foreign key (intake_id,bundle_hash,manifest_hash,rule_version)
    references public.shadow_qa_attestations(intake_id,bundle_hash,manifest_hash,rule_version) on delete restrict
);

create table public.shadow_publication_events (
  request_id uuid primary key,
  id bigint generated always as identity unique,
  intake_id uuid not null references public.shadow_papers(id) on delete restrict,
  run_id bigint not null references public.shadow_qa_events(id) on delete restrict,
  actor_id uuid not null references auth.users(id) on delete restrict,
  expected_qa_event bigint not null references public.shadow_qa_events(id) on delete restrict,
  action text not null check (action in ('publish','withdraw')),
  numbers integer[] not null,
  reason text not null check (length(btrim(reason)) between 1 and 4000),
  changes jsonb not null check (jsonb_typeof(changes)='array'),
  created_at timestamptz not null default now()
);

alter table public.shadow_publication_manifests enable row level security;
alter table public.shadow_publication_events enable row level security;
revoke all on public.shadow_publication_manifests, public.shadow_publication_events
  from public,anon,authenticated,service_role,mqb_shadow_qa_verifier;
revoke all on sequence public.shadow_publication_events_id_seq from public,anon,authenticated,service_role,mqb_shadow_qa_verifier;
grant select on public.shadow_publication_events to authenticated;
create policy shadow_publication_owner_history on public.shadow_publication_events
  for select to authenticated using ((select public.is_approved_owner()));
revoke truncate, trigger, references, maintain on public.questions, public.shadow_papers
  from public,anon,authenticated,service_role;

-- Check the final row after any BEFORE triggers. Identity is server-derived.
create function public.guard_shadow_publication_question() returns trigger
language plpgsql set search_path='' as $$
begin
 if current_user <> (select relowner::regrole::text from pg_catalog.pg_class
                      where oid='public.shadow_publication_events'::regclass) then
  if (tg_op <> 'INSERT' and (old.shadow_paper_id is not null or old.shadow_publication_state is not null))
     or (tg_op <> 'DELETE' and (new.shadow_paper_id is not null or new.shadow_publication_state is not null
          or new.shadow_publication_run_id is not null or new.shadow_publication_approval_id is not null)) then
   raise exception 'Shadow question rows require the publication workflow' using errcode='42501';
  end if;
 end if;
 return null;
end;
$$;
revoke all on function public.guard_shadow_publication_question() from public,anon,authenticated,service_role;
create trigger guard_shadow_publication_question after insert or update or delete on public.questions
 for each row execute function public.guard_shadow_publication_question();

-- The verifier supplies the exact bytes of an already attested manifest.
create function public.bind_shadow_publication_manifest(p_intake uuid,p_bundle text,p_rule text,p_path text,p_raw bytea)
 returns void language plpgsql security definer set search_path='' as $$
declare
 digest_text text;
 parsed jsonb;
 source_path text;
begin
 if not pg_has_role(session_user,'mqb_shadow_qa_verifier','member') then
   raise exception 'Dedicated QA verifier required' using errcode='42501';
 end if;
 if p_raw is null or octet_length(p_raw)>2097152 then raise exception 'Invalid manifest size'; end if;
 if not public.shadow_publication_storage_ready() then raise exception 'Storage protections are required before binding'; end if;
 digest_text := encode(sha256(p_raw),'hex');
 parsed := convert_from(p_raw,'UTF8')::jsonb;
 select s.intake_manifest_path into source_path from public.shadow_papers s where s.id=p_intake for update;
 if jsonb_typeof(parsed->'parts') is distinct from 'array'
    or jsonb_typeof(parsed->'assets') is distinct from 'array'
    or jsonb_array_length(parsed->'parts') not between 1 and 300
    or jsonb_array_length(parsed->'assets') not between 2 and 100
    or not exists (select 1 from public.shadow_qa_attestations a join public.shadow_papers s on s.id=a.intake_id
      where a.intake_id=p_intake and a.bundle_hash=p_bundle and a.manifest_hash=digest_text and a.rule_version=p_rule
        and source_path=p_path
        and source_path ~ ('^shadow-paper-intake/' || s.original_paper_id::text ||
          '/[a-z0-9-]+/[0-9a-f-]{36}/bundles/' || a.bundle_hash || '/intake[.]json$')
        and parsed->>'original_paper_id'=s.original_paper_id::text) then
  raise exception 'Manifest does not match the verified intake';
 end if;
 insert into public.shadow_publication_manifests values(p_intake,p_bundle,digest_text,p_rule,source_path,parsed)
 on conflict do nothing;
end;
$$;
revoke all on function public.bind_shadow_publication_manifest(uuid,text,text,text,bytea) from public,anon,authenticated,service_role;
grant execute on function public.bind_shadow_publication_manifest(uuid,text,text,text,bytea) to mqb_shadow_qa_verifier;

-- Require the separate Storage protection bundle before making anything visible.
create function public.shadow_publication_storage_ready() returns boolean
language sql stable security definer set search_path='' as $$
 select count(*)=4 from pg_catalog.pg_policy p
 where p.polrelid='storage.objects'::regclass and not p.polpermissive
 and ((p.polroles=array['authenticated'::regrole::oid] and
       ((p.polname='shadow_bundle_private_browser_reads' and p.polcmd='r'
           and pg_get_expr(p.polqual,p.polrelid) like '%allow_any_operation%')
        or (p.polname='shadow_bundle_immutable_update' and p.polcmd='w'
           and pg_get_expr(p.polwithcheck,p.polrelid) like '%shadow-paper-intake/%/bundles/%')
        or (p.polname='shadow_bundle_immutable_delete' and p.polcmd='d')))
      or (p.polroles=array['anon'::regrole::oid] and p.polname='shadow_bundle_no_anon_access'
          and p.polcmd='*' and pg_get_expr(p.polwithcheck,p.polrelid) like '%shadow-paper-intake/%/bundles/%'))
 and pg_get_expr(p.polqual,p.polrelid) like '%shadow-paper-intake/%/bundles/%'
 and exists (select 1 from storage.buckets where id='exam-materials-private' and not public)
$$;
revoke all on function public.shadow_publication_storage_ready() from public,anon,authenticated,service_role;

-- An older approval becomes unavailable when a new QA run supersedes it.
create function public.shadow_publication_current(p_intake uuid,p_run bigint,p_paper uuid)
 returns boolean language sql stable security definer set search_path='' as $$
 select public.shadow_publication_storage_ready() and exists (
  select 1 from public.shadow_papers s join public.shadow_qa_events e on e.intake_id=s.id
  where s.id=p_intake and s.original_paper_id=p_paper and e.id=p_run and e.kind='run'
    and e.payload->'batchVerified'='true'::jsonb
    and exists (select 1 from public.shadow_publication_manifests m where m.intake_id=s.id
      and m.bundle_hash=e.payload->>'bundleHash' and m.manifest_hash=e.payload->>'manifestHash'
      and m.rule_version=e.payload->>'ruleVersion' and m.manifest_path=s.intake_manifest_path)
    and not exists (select 1 from public.shadow_qa_events newer where newer.intake_id=s.id and newer.kind='run' and newer.id>e.id)
    and not exists (select 1 from public.shadow_qa_events failed where failed.run_id=e.id
      and failed.kind='audit' and failed.payload->>'outcome'='substantive-error')
 )
$$;
revoke all on function public.shadow_publication_current(uuid,bigint,uuid) from public,anon,authenticated,service_role;

create function public.teacher_can_read_published_shadow(p_intake uuid,p_run bigint,p_paper uuid)
 returns boolean language sql stable security definer set search_path='' as $$
 select public.is_approved_teacher() and public.shadow_publication_current(p_intake,p_run,p_paper)
    and exists (select 1 from public.exam_papers p where p.id=p_paper and p.exam_board='Edexcel'
      and p.qualification='GCSE Mathematics' and public.eligible_edexcel_series(p.series))
$$;
revoke all on function public.teacher_can_read_published_shadow(uuid,bigint,uuid) from public,anon,authenticated,service_role;
grant execute on function public.teacher_can_read_published_shadow(uuid,bigint,uuid) to authenticated;
create policy teacher_read_published_shadow on public.questions for select to authenticated
 using (shadow_publication_state='published'
   and public.teacher_can_read_published_shadow(shadow_paper_id,shadow_publication_run_id,paper_id));

-- Bind continued visibility to the exact approval event. A later individual
-- decision supersedes the stored approval, even when the QA run stays the same.
create function public.shadow_publication_question_current(
 p_intake uuid,p_run bigint,p_paper uuid,p_part text,p_approval bigint
) returns boolean language sql stable security definer set search_path='' as $$
 select public.shadow_publication_current(p_intake,p_run,p_paper)
   and exists (
    select 1 from public.shadow_qa_events approval
    cross join lateral (select substring(p_part from '^[Qq]([0-9]{2})[A-Za-z]*$')::integer as number) part
    where approval.id=p_approval and approval.run_id=p_run and part.number is not null
     and (case approval.kind
      when 'batch' then approval.payload->'numbers' @> jsonb_build_array(part.number)
       and not exists(select 1 from public.shadow_qa_events d where d.run_id=p_run and d.kind='decision'
         and d.payload->>'number'=part.number::text)
      when 'decision' then approval.payload->>'number'=part.number::text and approval.payload->>'outcome'='approved'
       and not exists(select 1 from public.shadow_qa_events d where d.run_id=p_run and d.kind='decision'
         and d.payload->>'number'=part.number::text and d.id>approval.id)
      else false end)
   )
$$;
revoke all on function public.shadow_publication_question_current(uuid,bigint,uuid,text,bigint) from public,anon,authenticated,service_role;
grant execute on function public.shadow_publication_question_current(uuid,bigint,uuid,text,bigint) to authenticated;
create policy bank_hide_inactive_shadow_publication on public.questions
 as restrictive for select to authenticated using (
  shadow_publication_state is null or (shadow_publication_state='published'
    and public.shadow_publication_question_current(shadow_paper_id,shadow_publication_run_id,paper_id,question_number,shadow_publication_approval_id))
 );
-- Saved teachers can still see and remove the IDs in their own assessments.
create policy teacher_keep_saved_question_references on public.assessment_questions
 for select to authenticated using ((select public.is_approved_teacher()) and exists(
  select 1 from public.assessments a where a.id=assessment_id and a.created_by=(select auth.uid())));
create policy teacher_remove_saved_question_references on public.assessment_questions
 for delete to authenticated using ((select public.is_approved_teacher()) and exists(
  select 1 from public.assessments a where a.id=assessment_id and a.created_by=(select auth.uid())));

-- Saved assessments keep their references after withdrawal. New links must
-- resolve to a currently selectable question, even for an owner.
create policy assessment_link_selectable_question on public.assessment_questions
 as restrictive for insert to authenticated with check (exists (
  select 1 from public.questions q where q.id=question_id
    and q.shadow_publication_state is distinct from 'withdrawn'));
create policy assessment_link_retarget_selectable_question on public.assessment_questions
 as restrictive for update to authenticated with check (exists (
  select 1 from public.questions q where q.id=question_id
    and q.shadow_publication_state is distinct from 'withdrawn'));

-- Asset broker input is question IDs, never client-chosen object paths.
create function public.shadow_publication_asset_paths(p_ids uuid[])
 returns table(question_id uuid,question_path text,mark_path text)
 language sql stable security definer set search_path='' as $$
 select q.id,q.question_storage_path,q.mark_scheme_storage_path from public.questions q
 where cardinality(p_ids) between 1 and 100 and q.id=any(p_ids)
   and q.shadow_publication_state='published'
   and public.shadow_publication_question_current(q.shadow_paper_id,q.shadow_publication_run_id,q.paper_id,q.question_number,q.shadow_publication_approval_id)
   and (public.is_approved_owner() or public.teacher_can_read_published_shadow(q.shadow_paper_id,q.shadow_publication_run_id,q.paper_id))
$$;
revoke all on function public.shadow_publication_asset_paths(uuid[]) from public,anon,authenticated,service_role;
grant execute on function public.shadow_publication_asset_paths(uuid[]) to authenticated;

create function public.set_shadow_publication(p_intake uuid,p_expected bigint,p_request uuid,
 p_action text,p_numbers integer[],p_reason text) returns jsonb
 language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid();
 intake public.shadow_papers%rowtype;
 run public.shadow_qa_events%rowtype;
 previous public.shadow_publication_events%rowtype;
 source jsonb;
 report jsonb;
 decision text;
 approval_id bigint;
 part jsonb;
 original public.questions%rowtype;
 existing public.questions%rowtype;
 n integer;
 changes jsonb:='[]'::jsonb;
 paths text[];
 folder text;
 base_ref text;
 expected_parts integer;
 actual_parts integer;
 question_id uuid;
 numbers integer[];
 reason text:=btrim(p_reason);
begin
 if actor is null or not coalesce(public.is_approved_owner(),false) then
  raise exception 'Approved owner required' using errcode='42501';
 end if;
 if p_request is null or p_expected is null or p_action is null or p_action not in ('publish','withdraw')
   or reason is null or length(reason) not between 1 and 4000
   or p_numbers is null or cardinality(p_numbers) not between 1 and 50
   or exists(select 1 from unnest(p_numbers) x where x is null or x not between 1 and 50) then
  raise exception 'Invalid publication request';
 end if;
 select array_agg(distinct x order by x) into numbers from unnest(p_numbers) x;
 if cardinality(numbers)<>cardinality(p_numbers) then raise exception 'Duplicate question selection'; end if;

 select * into intake from public.shadow_papers where id=p_intake for update;
 if not found then raise exception 'Unknown shadow intake'; end if;
 select * into previous from public.shadow_publication_events where request_id=p_request;
 if found then
  if previous.intake_id<>p_intake or previous.actor_id<>actor or previous.action<>p_action
     or previous.numbers<>numbers or previous.reason<>reason or previous.expected_qa_event<>p_expected then
   raise exception 'Publication request ID has already been used';
  end if;
  return previous.changes;
 end if;
 if (select max(id) from public.shadow_qa_events where intake_id=p_intake) is distinct from p_expected then
  raise exception 'QA changed; refresh before publishing or withdrawing' using errcode='40001';
 end if;
 select * into run from public.shadow_qa_events where intake_id=p_intake and kind='run' order by id desc limit 1;
 if not found then raise exception 'A QA run is required'; end if;

 if p_action='publish' then
  if not public.shadow_publication_current(p_intake,run.id,intake.original_paper_id) then
   raise exception 'Current QA approval and installed Storage protections are required';
  end if;
  select manifest into source from public.shadow_publication_manifests
   where intake_id=p_intake and bundle_hash=run.payload->>'bundleHash'
     and manifest_hash=run.payload->>'manifestHash' and rule_version=run.payload->>'ruleVersion'
     and manifest_path=intake.intake_manifest_path;
  if source is null then raise exception 'Ask the verifier to bind the attested manifest first'; end if;
  folder:=left(intake.intake_manifest_path,-length('intake.json'));
 end if;

 foreach n in array numbers loop
  base_ref:='Q'||lpad(n::text,2,'0');
  if p_action='withdraw' then
   actual_parts:=0;
   for existing in select * from public.questions q where q.shadow_paper_id=p_intake
       and upper(q.question_number) ~ ('^'||base_ref||'[A-Z]*$') and q.shadow_publication_state='published'
       order by q.id for update loop
    update public.questions set shadow_publication_state='withdrawn' where id=existing.id;
    changes:=changes||jsonb_build_array(jsonb_build_object('question_id',existing.id,'part',existing.question_number,
      'original_question_id',existing.shadow_of_question_id,'from','published','to','withdrawn',
      'question_path',existing.question_storage_path,'mark_path',existing.mark_scheme_storage_path,
      'source_run',existing.shadow_publication_run_id,'approval_event',existing.shadow_publication_approval_id));
    actual_parts:=actual_parts+1;
   end loop;
   if actual_parts=0 then raise exception 'Question % is not published',base_ref; end if;
   continue;
  end if;

  select q into report from jsonb_array_elements(run.payload->'questions') q where q->>'number'=n::text;
  if report is null then raise exception 'No verified QA evidence for %',base_ref; end if;
  select payload->>'outcome',id into decision,approval_id from public.shadow_qa_events
   where run_id=run.id and kind='decision' and payload->>'number'=n::text order by id desc limit 1;
  -- A judgement-only marking exception may be resolved explicitly. Calculation,
  -- classification or crop changes require corrected evidence and a new run.
  if decision is not null then
   if decision <> 'approved' or report->'mathematics'->>'state' is distinct from 'pass'
     or report->'skill'->>'state' is distinct from 'pass' then
    raise exception 'Question % requires resolved, current evidence',base_ref;
   end if;
  else
   select id into approval_id from public.shadow_qa_events where run_id=run.id and kind='batch'
     and payload->'numbers' @> jsonb_build_array(n);
   if report->>'status' is distinct from 'qa-passed' or approval_id is null then
    raise exception 'Question % has no current publication approval',base_ref;
   end if;
  end if;

  select array_agg(folder||(a->>'relative_storage_path') order by a->>'kind') into paths
   from jsonb_array_elements(source->'assets') a
   where a->>'number'=n::text and a->>'kind' in ('mark','question')
    and a->>'sha256' ~ '^[0-9a-f]{64}$'
    and a->>'relative_storage_path'='drafts/'||base_ref||'/'||(a->>'kind')||'-'||(a->>'sha256')||'.png';
  if cardinality(paths) is distinct from 2 or paths[1] not like '%/mark-%' or paths[2] not like '%/question-%'
     or (select count(*) from storage.objects where bucket_id='exam-materials-private' and name=any(paths)
           and archived_at is null and not coalesce(is_delete_marker,false)) <> 2 then
   raise exception 'Missing exact verified assets for %',base_ref;
  end if;
  select count(*) into expected_parts from public.questions q where q.paper_id=intake.original_paper_id
    and q.shadow_paper_id is null and upper(q.question_number) ~ ('^'||base_ref||'[A-Z]*$');
  actual_parts:=0;
  for part in select x from jsonb_array_elements(source->'parts') x
    where upper(x->>'question') ~ ('^'||base_ref||'[A-Z]*$') order by x->>'question' loop
   select * into original from public.questions where id=(part->>'proposed_original_question_id')::uuid
     and paper_id=intake.original_paper_id and shadow_paper_id is null for share;
   if not found or lower(original.question_number) is distinct from lower(part->>'question')
     or original.marks is distinct from (part->>'marks')::integer
     or not exists (select 1 from jsonb_array_elements(report->'links') l
       where l->>'part'=part->>'question' and l->>'kind' in ('exact-replacement','skill-variant','lower-demand-variant')) then
    raise exception 'Original part or verified relationship changed for %',base_ref;
   end if;
   select * into existing from public.questions where shadow_paper_id=p_intake and shadow_of_question_id=original.id for update;
   if found and existing.shadow_publication_state is distinct from 'withdrawn' then
    raise exception 'Question % already exists as published or legacy shadow content',base_ref;
   end if;
   if existing.id is null then
    insert into public.questions(paper_id,question_number,topic,skill,marks,metadata,
     question_storage_path,mark_scheme_storage_path,shadow_paper_id,shadow_of_question_id,
     shadow_publication_state,shadow_publication_run_id,shadow_publication_approval_id)
    values(intake.original_paper_id,part->>'question',part->>'topic',part->>'skill',(part->>'marks')::integer,
     jsonb_build_object('shadow_set',intake.shadow_set,'calculator',source->'metadata'->'calculator'),
     paths[2],paths[1],p_intake,original.id,'published',run.id,approval_id) returning id into question_id;
   else
    update public.questions set shadow_publication_state='published',shadow_publication_run_id=run.id,shadow_publication_approval_id=approval_id,
      question_number=part->>'question',topic=part->>'topic',skill=part->>'skill',marks=(part->>'marks')::integer,
      question_storage_path=paths[2],mark_scheme_storage_path=paths[1]
    where id=existing.id returning id into question_id;
   end if;
   changes:=changes||jsonb_build_array(jsonb_build_object('question_id',question_id,'part',part->>'question',
     'original_question_id',original.id,'from',existing.shadow_publication_state,'to','published',
     'question_path',paths[2],'mark_path',paths[1],'source_run',run.id,
     'approval_event',approval_id,'manifest_hash',run.payload->>'manifestHash','bundle_hash',run.payload->>'bundleHash'));
   actual_parts:=actual_parts+1;
  end loop;
  if actual_parts=0 or actual_parts<>expected_parts then raise exception 'Incomplete multipart question %',base_ref; end if;
 end loop;
 insert into public.shadow_publication_events(request_id,intake_id,run_id,actor_id,expected_qa_event,action,numbers,reason,changes)
 values(p_request,p_intake,run.id,actor,p_expected,p_action,numbers,reason,changes);
 return changes;
end;
$$;
revoke all on function public.set_shadow_publication(uuid,bigint,uuid,text,integer[],text) from public,anon,authenticated,service_role;
grant execute on function public.set_shadow_publication(uuid,bigint,uuid,text,integer[],text) to authenticated;
