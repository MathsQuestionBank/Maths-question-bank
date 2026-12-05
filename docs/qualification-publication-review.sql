-- REVIEW ONLY: not a deployed migration. The existing seven-argument GCSE
-- publication function remains untouched. Apply in test before production.
begin;
create schema if not exists qualification_private;
revoke all on schema qualification_private from public, anon, authenticated;
CREATE OR REPLACE FUNCTION qualification_private.publish_reviewed_qualification_paper(p_board text, p_qualification text, p_series text, p_code text, p_tier text, p_review_path text, p_items jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_paper uuid;
  v_item jsonb;
  v_part jsonb;
  v_parts jsonb;
  v_number integer;
  v_marks integer;
  v_total integer := 0;
  v_count integer := 0;
  v_question_path text;
  v_mark_path text;
  v_parts_seen text[] := array[]::text[];
  v_part_numbers_seen text[] := array[]::text[];
  v_numbers_seen integer[] := array[]::integer[];
  v_part_id text;
  v_part_number text;
  v_tags jsonb;
  v_metadata jsonb;
  v_prefix text;
  v_whole_marks integer;
begin
  if auth.uid() is null or public.is_approved_owner() is distinct from true then
    raise exception 'An approved owner session is required' using errcode='42501';
  end if;
  if p_board is null or p_qualification is null or p_series is null or p_code is null or p_tier is null or p_review_path is null
    or not (
      (p_qualification='GCSE Statistics' and p_board='Edexcel' and p_tier='Higher' and p_code ~ '^[12]H$')
      or (p_qualification='Level 2 Further Mathematics' and p_board='AQA' and p_tier='Untiered' and p_code ~ '^[12]$')
    )
    or p_series !~ '^(January|June|November|May|March|October|Summer|Autumn) 20[0-9]{2}$'
    then raise exception 'Invalid GCSE paper details'; end if;
  if jsonb_typeof(p_items) is distinct from 'array'
    or jsonb_array_length(p_items) < 1
    or jsonb_array_length(p_items) > 50
    then raise exception 'A full set of reviewed questions is required'; end if;
  v_prefix := 'published-qualifications/' || replace(lower(p_qualification),' ','-') || '/' || lower(p_board) || '/' ||
    replace(lower(p_series),' ','-') || '/' || lower(p_code) || '/' || auth.uid()::text || '/';
  if not (
      p_series = 'June 2025'
      and p_review_path ~ ('^qualification-pilot-intake/' || auth.uid()::text || '/[a-f0-9]{64}/owner-review-[a-f0-9]{64}[.]json$')
    ) or not exists (
      select 1 from storage.objects
      where bucket_id='exam-materials-private' and name=p_review_path
    ) then
    raise exception 'A saved owner review is required before publication'; end if;

  -- Storage is owned by the same approved user. Check all images before inserting anything.
  for v_item in select value from jsonb_array_elements(p_items) loop
    if v_item->'approved' is distinct from 'true'::jsonb then
      raise exception 'All questions must be approved and saved first'; end if;
    v_number := (v_item->>'number')::integer;
    if v_number is null or v_number < 1 or v_number > 50 or v_number=any(v_numbers_seen) then
      raise exception 'Invalid or repeated complete question number'; end if;
    v_numbers_seen := array_append(v_numbers_seen,v_number);
    v_question_path := v_item->>'question_path';
    v_mark_path := v_item->>'mark_path';
    if v_question_path is null or v_mark_path is null
      or left(v_question_path,length(v_prefix))<>v_prefix
      or left(v_mark_path,length(v_prefix))<>v_prefix
      or v_question_path !~ '\.png$' or v_mark_path !~ '\.png$'
      or not exists (
        select 1 from storage.objects where bucket_id='exam-materials-private' and name=v_question_path
      )
      or not exists (
        select 1 from storage.objects where bucket_id='exam-materials-private' and name=v_mark_path
      ) then raise exception 'One or more reviewed images are missing from private storage'; end if;
    v_parts := v_item->'parts';
    if jsonb_typeof(v_parts) is distinct from 'array' or jsonb_array_length(v_parts)<1
      or jsonb_array_length(v_parts)>20 then
      raise exception 'Each complete question must contain its mapped parts'; end if;
    if jsonb_array_length(v_parts)>1 and exists (
      select 1 from jsonb_array_elements(v_parts) as allocation(value)
      where regexp_replace(regexp_replace(btrim(allocation.value->>'question'), '[()]', '', 'g'), '^Q?0*', 'Q', 'i') ~* ('^Q0*'||v_number::text||'$')
    ) then raise exception 'Do not combine whole-question and part allocations'; end if;
    for v_part in select value from jsonb_array_elements(v_parts) loop
      v_part_number := regexp_replace(regexp_replace(btrim(v_part->>'question'), '[()]', '', 'g'), '^Q?0*', 'Q', 'i');
      v_part_id := btrim(v_part->>'id');
      if v_part_id is null or v_part_id='' or v_part_number is null
        or v_part_number !~* ('^Q0*'||v_number::text||'([a-z](i{1,3}|iv|v|vi{0,3}|ix|x)?)?$')
        or lower(v_part_id)=any(v_parts_seen)
        or lower(v_part_number)=any(v_part_numbers_seen) then
        raise exception 'Duplicate or mismatched question part'; end if;
      v_parts_seen := array_append(v_parts_seen,lower(v_part_id));
      v_part_numbers_seen := array_append(v_part_numbers_seen,lower(v_part_number));
      v_marks := (v_part->>'marks')::integer;
      if v_marks is null or v_marks<1 or v_marks>20
        or btrim(coalesce(v_part->>'topic',''))=''
        or btrim(coalesce(v_part->>'skill',''))=''
        or (case when p_qualification='GCSE Mathematics' then coalesce(v_part->>'ao','') not in ('AO1','AO2','AO3')
          when p_qualification='Level 2 Further Mathematics' then coalesce(v_part->>'ao','') !~ '^(AO1|AO2|AO1, AO2)$'
          else coalesce(v_part->>'ao','') !~ '^(AO1|AO2|AO3|AO1, AO2|AO1, AO3|AO2, AO3|AO1, AO2, AO3)$' end) then
        raise exception 'Invalid marks, topic, skill, or assessment objective'; end if;
      if jsonb_typeof(v_part->'grade_percent') is distinct from 'object' then
        raise exception 'Grade percentages must be an object with supplied values or null'; end if;
      if exists (
        select 1 from jsonb_each(v_part->'grade_percent') as g
        where g.key !~ '^[1-9]$' or (g.value <> 'null'::jsonb and
          case when jsonb_typeof(g.value) <> 'number' then true
           else (g.value #>> '{}')::numeric < 0 or (g.value #>> '{}')::numeric > 100 end)
      ) then raise exception 'Invalid grade-performance percentage'; end if;
      v_total := v_total+v_marks;
      v_count := v_count+1;
    end loop;
  end loop;

  if exists(select 1 from generate_series(1,jsonb_array_length(p_items)) as n where not n=any(v_numbers_seen)) then
    raise exception 'Complete question numbering must start at 1 with no gaps'; end if;
  if v_total<>80 then
    raise exception 'Qualification paper must total 80 marks; received %',v_total; end if;
  if v_count < jsonb_array_length(p_items) then
    raise exception 'Missing part mappings'; end if;
  perform pg_advisory_xact_lock(hashtextextended(concat_ws('|',lower(btrim(p_board)),lower(btrim(p_qualification)),lower(btrim(p_series)),lower(btrim(p_code)),lower(btrim(p_tier))),0));
  if exists(
    select 1 from public.exam_papers
    where lower(btrim(exam_board))=lower(btrim(p_board))
      and lower(btrim(qualification))=lower(btrim(p_qualification))
      and lower(btrim(series))=lower(btrim(p_series))
      and lower(btrim(paper_code))=lower(btrim(p_code))
      and lower(btrim(coalesce(tier,'')))=lower(btrim(p_tier))
  ) then
    raise exception 'This paper is already published; no records were changed'; end if;

  insert into public.exam_papers(exam_board,qualification,series,paper_code,tier)
  values (p_board,p_qualification,p_series,p_code,p_tier) returning id into v_paper;
  for v_item in select value from jsonb_array_elements(p_items) loop
    v_number := (v_item->>'number')::integer;
    v_question_path := v_item->>'question_path';
    v_mark_path := v_item->>'mark_path';
    v_whole_marks := 0;
    for v_part in select value from jsonb_array_elements(v_item->'parts') loop
      v_whole_marks := v_whole_marks + (v_part->>'marks')::integer;
    end loop;
    for v_part in select value from jsonb_array_elements(v_item->'parts') loop
      v_tags := case when jsonb_typeof(v_part->'tags')='array' then v_part->'tags'
        else jsonb_build_array(v_part->>'topic') end;
      v_metadata := jsonb_build_object(
        'id',v_part->>'id',
        'qnum',v_number,
        'question',v_part->>'question',
        'paper',p_code,
        'series',p_series,
        'tier',p_tier,
        'calculator',p_qualification='GCSE Statistics' or left(p_code,1)<>'1',
        'source','Reviewed Enhanced Skills Mapping',
        'mapping_review_status','teacher_approved',
        'topic_review_status','teacher_approved',
        'image_status','reviewed',
        'crop_review',jsonb_build_object('question','approved','mark','approved'),
        'spec',coalesce(v_part->>'spec',''),
        'original_skill',coalesce(v_part->>'original_skill',''),
        'mapping_basis',coalesce(v_part->>'mapping_basis',''),
        'mapping_review',coalesce(v_part->>'mapping_review',''),
        'tags',v_tags,
        'topics',v_tags,
        'skill',v_part->>'skill',
        'topic',v_part->>'topic',
        'marks',(v_part->>'marks')::integer,
        'ao',v_part->>'ao',
        'assessment_objective_marks',v_part->'assessment_objective_marks',
        'source_topic',v_part->'source_topic',
        'whole_key',p_board||'_'||p_qualification||'_'||p_series||'_'||p_code||'_Q'||lpad(v_number::text,2,'0'),
        'whole_marks',v_whole_marks,
        'grade',case when p_qualification<>'GCSE Mathematics' then null when p_tier='Foundation' then 3 else 7 end,
        'g1',(v_part->'grade_percent'->>'1')::numeric,
        'g2',(v_part->'grade_percent'->>'2')::numeric,
        'g3',(v_part->'grade_percent'->>'3')::numeric,
        'g4',(v_part->'grade_percent'->>'4')::numeric,
        'g5',(v_part->'grade_percent'->>'5')::numeric,
        'g6',(v_part->'grade_percent'->>'6')::numeric,
        'g7',(v_part->'grade_percent'->>'7')::numeric,
        'g8',(v_part->'grade_percent'->>'8')::numeric,
        'g9',(v_part->'grade_percent'->>'9')::numeric,
        'review_source',p_review_path,
        'published_by',auth.uid()::text
      );
      insert into public.questions(
        paper_id,question_number,topic,skill,assessment_objective,marks,
        metadata,question_storage_path,mark_scheme_storage_path
      )
      values (
        v_paper,v_part->>'question',v_part->>'topic',v_part->>'skill',
        v_part->>'ao',(v_part->>'marks')::integer,
        v_metadata,v_question_path,v_mark_path
      );
    end loop;
  end loop;
  return v_paper;
end;
$function$;
revoke all on function qualification_private.publish_reviewed_qualification_paper(text,text,text,text,text,text,jsonb) from public, anon, authenticated;

-- REVIEW ONLY. Apply together with reviewed paper function in test first.
create or replace function public.publish_qualification_pilot_bundle(p_papers jsonb,p_review_raw text)
returns uuid[]
language plpgsql
security definer
set search_path to 'public', 'qualification_private', 'extensions', 'pg_temp'
as $bundle$
declare
  p jsonb;
  ids uuid[] := array[]::uuid[];
  keys text[] := array[]::text[];
  k text;
  review_path text;
  review_hash text;
  bundle_hash text;
  review_data jsonb;
  review_entry jsonb;
  review_count integer := 0;
  image_hash text;
  mark_hash text;
  expected_key text;
  item jsonb;
  v_etag text;
  v_size bigint;
  v_progress_etag text;
  v_progress_size bigint;
begin
  if auth.uid() is null or public.is_approved_owner() is distinct from true then
    raise exception 'An approved owner session is required' using errcode='42501';
  end if;
  if jsonb_typeof(p_papers) is distinct from 'array' then
    raise exception 'Expected four pilot papers';
  end if;
  if jsonb_array_length(p_papers) <> 4 then raise exception 'Expected four pilot papers'; end if;
  if p_review_raw is null or octet_length(p_review_raw)>250000 or octet_length(p_review_raw)<100 then
    raise exception 'A complete owner review is required'; end if;
  for p in select value from jsonb_array_elements(p_papers) loop
    k := concat_ws('/',p->>'p_board',p->>'p_qualification',p->>'p_tier',p->>'p_code');
    if p->>'p_series' is distinct from 'June 2025' or k not in (
      'Edexcel/GCSE Statistics/Higher/1H','Edexcel/GCSE Statistics/Higher/2H',
      'AQA/Level 2 Further Mathematics/Untiered/1','AQA/Level 2 Further Mathematics/Untiered/2'
    ) or k=any(keys) then raise exception 'Invalid or duplicate pilot paper'; end if;
    keys:=array_append(keys,k);
    if p->>'p_review_path' is null or p->>'p_review_path' !~ ('^qualification-pilot-intake/' || auth.uid()::text || '/[a-f0-9]{64}/owner-review-[a-f0-9]{64}[.]json$') then
      raise exception 'Owner pilot review required';
    end if;
    if review_path is null then review_path:=p->>'p_review_path';
    elsif review_path is distinct from p->>'p_review_path' then raise exception 'All papers must share the same review'; end if;
  end loop;
  review_hash:=substring(review_path from 'owner-review-([a-f0-9]{64})[.]json$');
  bundle_hash:=substring(review_path from '^qualification-pilot-intake/[^/]+/([a-f0-9]{64})/');
  if bundle_hash is distinct from '64cb428d584f6bb9eccda220630e5874279c8a11045e2552a8f4304b01932e49' then
    raise exception 'Only the corrected June 2025 pilot bundle can be published'; end if;
  if review_hash is null or bundle_hash is null or
     encode(extensions.digest(convert_to(p_review_raw,'UTF8'),'sha256'),'hex')<>review_hash then
    raise exception 'Review bytes do not match the immutable review path'; end if;
  select trim(both '"' from metadata->>'eTag'),(metadata->>'size')::bigint
    into v_etag,v_size from storage.objects
    where bucket_id='exam-materials-private' and name=review_path;
  if v_etag is null or v_etag<>md5(p_review_raw) or v_size<>octet_length(p_review_raw) then
    raise exception 'Saved review object differs from submitted review bytes'; end if;
  select trim(both '"' from metadata->>'eTag'),(metadata->>'size')::bigint
    into v_progress_etag,v_progress_size from storage.objects
    where bucket_id='exam-materials-private'
      and name=regexp_replace(review_path,'owner-review-[a-f0-9]{64}[.]json$','review-progress.json');
  if v_progress_etag is null or v_progress_etag<>md5(p_review_raw)
    or v_progress_size<>octet_length(p_review_raw) then
    raise exception 'Latest saved owner review has changed'; end if;
  review_data:=p_review_raw::jsonb;
  if review_data->>'version' is distinct from '2'
    or review_data->>'status' is distinct from 'owner-reviewed-not-published'
    or review_data->>'reviewed_by' is distinct from auth.uid()::text
    or review_data->>'bundle_sha256' is distinct from bundle_hash
    or review_data->>'selection_policy' is distinct from 'whole-parent-only'
    or jsonb_typeof(review_data->'entries') is distinct from 'array'
    or jsonb_array_length(review_data->'entries')<>66 then
    raise exception 'Saved review is incomplete or belongs to another bundle'; end if;
  if (select count(distinct value->>'key') from jsonb_array_elements(review_data->'entries'))<>66
    or exists(select 1 from jsonb_array_elements(review_data->'entries') entry
      where entry.value->'approved' is distinct from 'true'::jsonb) then
    raise exception 'Review has duplicate or unapproved groups'; end if;
  for p in select value from jsonb_array_elements(p_papers) loop
    if jsonb_typeof(p->'p_items') is distinct from 'array' then raise exception 'Missing reviewed items'; end if;
    if jsonb_array_length(p->'p_items')<>
       (case p->>'p_qualification' when 'GCSE Statistics' then
         case p->>'p_code' when '1H' then 9 else 13 end
        else case p->>'p_code' when '1' then 23 else 21 end end) then
      raise exception 'Unexpected question group count'; end if;
    for item in select value from jsonb_array_elements(p->'p_items') loop
      expected_key:=(case p->>'p_qualification' when 'GCSE Statistics' then '1ST0' else '8365' end)
        ||'/June 2025/'||(p->>'p_code')||'/Q'||(item->>'number');
      image_hash:=substring(item->>'question_path' from 'question-([a-f0-9]{64})[.]png$');
      mark_hash:=substring(item->>'mark_path' from 'mark-([a-f0-9]{64})[.]png$');
      select value into review_entry from jsonb_array_elements(review_data->'entries')
        where value->>'key'=expected_key;
      if image_hash is null or mark_hash is null or review_entry is null
        or review_entry->>'question_sha256' is distinct from image_hash
        or review_entry->>'mark_sha256' is distinct from mark_hash
        or review_entry->'parts' is distinct from item->'parts'
        or review_entry->'approved' is distinct from 'true'::jsonb then
        raise exception 'Publication payload differs from owner review: %',expected_key; end if;
      review_count:=review_count+1;
    end loop;
  end loop;
  if review_count<>66 then raise exception 'Incomplete pilot payload'; end if;
  -- Stable ordering prevents competing bundle calls taking locks in opposite orders.
  for p in select value from jsonb_array_elements(p_papers) order by value->>'p_board',value->>'p_code' loop
    ids:=array_append(ids,qualification_private.publish_reviewed_qualification_paper(
      p->>'p_board',p->>'p_qualification',p->>'p_series',p->>'p_code',p->>'p_tier',p->>'p_review_path',p->'p_items'));
  end loop;
  return ids;
end;
$bundle$;
revoke all on function public.publish_qualification_pilot_bundle(jsonb,text) from public, anon;
grant execute on function public.publish_qualification_pilot_bundle(jsonb,text) to authenticated;

rollback;
