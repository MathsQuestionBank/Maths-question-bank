-- Carry explicitly approved, versioned teacher marking guidance beside immutable source crops.
-- Requires the installed current-original-skill publication function.
do $$
begin
 if md5(pg_get_functiondef(to_regprocedure('public.set_shadow_publication(uuid,bigint,uuid,text,integer[],text)')))
    <> 'bac336e461f370c586c9f3dec0ff6d93' then
  raise exception 'Publication function drift; marking guidance not applied';
 end if;
end;
$$;
CREATE OR REPLACE FUNCTION public.set_shadow_publication(p_intake uuid, p_expected bigint, p_request uuid, p_action text, p_numbers integer[], p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 actor uuid:=auth.uid();
 intake public.shadow_papers%rowtype;
 run public.shadow_qa_events%rowtype;
 previous public.shadow_publication_events%rowtype;
 source jsonb;
 report jsonb;
 decision text;
 guidance_note text;
 guidance jsonb;
 mark_hash text;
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
  select payload->>'outcome',id,payload->>'note' into decision,approval_id,guidance_note from public.shadow_qa_events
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
  guidance:='{}'::jsonb;
  if decision='approved' and left(guidance_note,length('Teacher marking guidance v1: '))='Teacher marking guidance v1: ' then
   if nullif(btrim(substr(guidance_note,length('Teacher marking guidance v1: ')+1)),'') is null then
    raise exception 'Empty approved marking guidance for %',base_ref;
   end if;
   select a->>'sha256' into mark_hash from jsonb_array_elements(source->'assets') a
    where a->>'number'=n::text and a->>'kind'='mark';
   guidance:=jsonb_build_object('shadow_marking_guidance_v1',jsonb_build_object(
    'version',1,'text',btrim(substr(guidance_note,length('Teacher marking guidance v1: ')+1)),
    'approval_event_id',approval_id,'source_mark_sha256',mark_hash));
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
     or original.assessment_objective is null or original.assessment_objective not in ('AO1','AO2','AO3')
     or nullif(btrim(original.skill),'') is null or original.skill='Unmapped'
     or not exists (select 1 from jsonb_array_elements(report->'links') l
       where l->>'part'=part->>'question' and l->>'kind' in ('exact-replacement','skill-variant','lower-demand-variant')) then
    raise exception 'Original part or verified relationship changed for %',base_ref;
   end if;
   select * into existing from public.questions where shadow_paper_id=p_intake and shadow_of_question_id=original.id for update;
   if found and existing.shadow_publication_state is distinct from 'withdrawn' then
    raise exception 'Question % already exists as published or legacy shadow content',base_ref;
   end if;
   if existing.id is null then
    insert into public.questions(paper_id,question_number,topic,skill,assessment_objective,marks,metadata,
     question_storage_path,mark_scheme_storage_path,shadow_paper_id,shadow_of_question_id,
     shadow_publication_state,shadow_publication_run_id,shadow_publication_approval_id)
    values(intake.original_paper_id,part->>'question',part->>'topic',original.skill,original.assessment_objective,(part->>'marks')::integer,
     jsonb_build_object('shadow_set',intake.shadow_set,'calculator',source->'metadata'->'calculator') || guidance,
     paths[2],paths[1],p_intake,original.id,'published',run.id,approval_id) returning id into question_id;
   else
    update public.questions set shadow_publication_state='published',shadow_publication_run_id=run.id,shadow_publication_approval_id=approval_id,
      question_number=part->>'question',topic=part->>'topic',skill=original.skill,assessment_objective=original.assessment_objective,marks=(part->>'marks')::integer,
      question_storage_path=paths[2],mark_scheme_storage_path=paths[1],
      metadata=(existing.metadata - 'shadow_marking_guidance_v1') || guidance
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
$function$
