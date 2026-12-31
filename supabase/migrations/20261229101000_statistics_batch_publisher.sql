-- A private writer scoped to the exact Statistics owner batch. Existing pilot
-- and June 2024 1H publication functions are unchanged.
CREATE OR REPLACE FUNCTION qualification_private.publish_reviewed_statistics_batch_paper(p_board text, p_qualification text, p_series text, p_code text, p_tier text, p_review_path text, p_items jsonb)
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
  if not (p_board='Edexcel' and p_qualification='GCSE Statistics' and p_tier='Higher'
      and p_series in ('June 2019','November 2020','June 2022','June 2023','June 2024','June 2026')
      and (p_series<>'June 2024' or p_code='2H')
      and p_review_path ~ ('^qualification-batch-reviews/' || auth.uid()::text || '/[a-f0-9]{64}/owner-review-[a-f0-9]{64}[.]json$')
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
revoke all on function qualification_private.publish_reviewed_statistics_batch_paper(text,text,text,text,text,text,jsonb) from public, anon, authenticated;

create or replace function public.publish_statistics_reviewed_batch(p_papers jsonb,p_review_raw text,p_manifest_raws jsonb,p_review_path text)
returns uuid[]
language plpgsql security definer set search_path=''
as $publisher$
declare
 expected_sources jsonb := '[
  {"bundle_sha256":"057d5613e747740bc8ed5f86b84a3f3543a312b0e24f74fcb36bd458d1e0f860","manifest_sha256":"3a9e0d339f6c908e1c9982b3105bc475778cd1039f860d581463c0df609f34af","series":"June 2024"},
  {"bundle_sha256":"d8046ff31e651139a5752f5eca19b57b35408e054ba897bfc3b6077cf645870b","manifest_sha256":"c8b6e173978dc8e0400304dd2f6c565a0a3dc308074136bad4c196e1c64190d6","series":"June 2023"},
  {"bundle_sha256":"ab3f5b6a69be72c524dbfa80f750c29575d77b2771d068bc27ab0a0587373f5d","manifest_sha256":"2eeb6e2cb8c739f239fdd66caf47a43ccea51b842c45fba9e7f17e2754fd4520","series":"June 2022"},
  {"bundle_sha256":"3921e2aefa4a44bfaff94d602a0d2b2189f599a0dd34fc4b0d34a41c31dcd648","manifest_sha256":"82eaafe2ebf2555ad137d56fb3ee654ecaffc85ed4ab09612bcc63656ea3d5e8","series":"November 2020"},
  {"bundle_sha256":"bbff86b90c5f4e7ab80e51eb9ee2fafed06710264ed227c4f428eb9dc1d6b28d","manifest_sha256":"7aae3d18d72e3c380b4dd2b393dde190f9a7670aa4c3406b7d08fb15acf23533","series":"June 2019"},
  {"bundle_sha256":"4b8b6e6c2dabbc3218fb759c0350a9a4b6c7d1311f77154c719c5e44b5d766b5","manifest_sha256":"6b2c70e027e686586504581d9b013845a4bf06f4e8f0526bcc45939c512e6f87","series":"June 2026"}
 ]'::jsonb;
 source jsonb; submitted jsonb; manifest jsonb; manifests jsonb:='{}'::jsonb;
 paper jsonb; manifest_paper jsonb; item jsonb; source_question jsonb; part jsonb; source_part jsonb; entry jsonb;
 review jsonb; review_sources jsonb; review_key text; series text; code text; bundle text;
 source_path text; destination text; kind text; image_sha text;
 stage_etag text; dest_etag text; stage_size bigint; dest_size bigint;
 review_hash text; review_dir text; current_etag text; current_size bigint;
 ids uuid[]:=array[]::uuid[]; paper_keys text[]:=array[]::text[];
 group_count integer:=0; part_count integer:=0; mark_count integer:=0; image_count integer:=0;
 i integer; n integer; position integer;
begin
 if auth.uid() is null or public.is_approved_owner() is distinct from true then
  raise exception 'An approved owner session is required' using errcode='42501';
 end if;
 if jsonb_typeof(p_papers) is distinct from 'array' or jsonb_array_length(p_papers)<>11
  or jsonb_typeof(p_manifest_raws) is distinct from 'array' or jsonb_array_length(p_manifest_raws)<>6
  or p_review_raw is null or octet_length(p_review_raw) not between 100 and 1000000 then
  raise exception 'Expected the complete eleven-paper Statistics batch';
 end if;
 if p_review_path is null or p_review_path !~ ('^qualification-batch-reviews/'||auth.uid()::text||'/[a-f0-9]{64}/owner-review-[a-f0-9]{64}[.]json$') then
  raise exception 'Saved owner batch review path is invalid';
 end if;
 review_hash:=substring(p_review_path from 'owner-review-([a-f0-9]{64})[.]json$');
 review_dir:=regexp_replace(p_review_path,'owner-review-[a-f0-9]{64}[.]json$','');
 if pg_catalog.encode(extensions.digest(pg_catalog.convert_to(p_review_raw,'UTF8'),'sha256'),'hex') is distinct from review_hash then
  raise exception 'Submitted owner review bytes differ from immutable path';
 end if;
 for position in 1..2 loop
  select trim(both '"' from metadata->>'eTag'),(metadata->>'size')::bigint
   into current_etag,current_size from storage.objects
   where bucket_id='exam-materials-private'
    and name=case when position=1 then p_review_path else review_dir||'review-progress.json' end for share;
  if not found or current_etag is distinct from pg_catalog.md5(p_review_raw)
   or current_size is distinct from octet_length(p_review_raw)::bigint then
   raise exception 'Saved owner batch review is missing or has changed';
  end if;
 end loop;
 review:=p_review_raw::jsonb;
 review_sources:=review->'sources';
 if review->>'version' is distinct from '3' or review->>'status' is distinct from 'owner-reviewed-not-published'
  or review->>'reviewed_by' is distinct from auth.uid()::text
  or review->>'selection_policy' is distinct from 'whole-parent-only'
  or jsonb_typeof(review_sources) is distinct from 'array' or jsonb_array_length(review_sources)<>6
  or jsonb_typeof(review->'entries') is distinct from 'array' or jsonb_array_length(review->'entries')<>130 then
  raise exception 'Incomplete or mismatched owner batch review';
 end if;
 if (select count(distinct value->>'key') from jsonb_array_elements(review->'entries'))<>130
  or exists(select 1 from jsonb_array_elements(review->'entries') e where e.value->'approved' is distinct from 'true'::jsonb) then
  raise exception 'Owner batch review has duplicate or unapproved groups';
 end if;
 for i in 0..5 loop
  source:=expected_sources->i;submitted:=p_manifest_raws->i;
  if review_sources->i is distinct from source-'series'
   or submitted->>'bundle_sha256' is distinct from source->>'bundle_sha256'
   or submitted->>'raw' is null
   or pg_catalog.encode(extensions.digest(pg_catalog.convert_to(submitted->>'raw','UTF8'),'sha256'),'hex') is distinct from source->>'manifest_sha256' then
   raise exception 'Staged manifest differs from audited Statistics source %',i;
  end if;
  select trim(both '"' from metadata->>'eTag'),(metadata->>'size')::bigint
   into current_etag,current_size from storage.objects
   where bucket_id='exam-materials-private'
    and name='qualification-pilot-intake/'||auth.uid()::text||'/'||(source->>'bundle_sha256')||'/intake-manifest.json' for share;
  if not found or current_etag is distinct from pg_catalog.md5(submitted->>'raw')
   or current_size is distinct from octet_length(submitted->>'raw')::bigint then
   raise exception 'Private staged manifest is missing or changed: %',source->>'series';
  end if;
  manifest:=(submitted->>'raw')::jsonb;
  if manifest->>'schema_version' is distinct from '1'
   or manifest->>'status' is distinct from 'private-intake-only-not-publishable'
   or jsonb_typeof(manifest->'papers') is distinct from 'array' then
   raise exception 'Invalid audited Statistics manifest';
  end if;
  manifests:=jsonb_set(manifests,array[source->>'series'],manifest);
 end loop;
 for paper in select value from jsonb_array_elements(p_papers) order by value->>'p_series',value->>'p_code' loop
  series:=paper->>'p_series';code:=paper->>'p_code';
  select value->>'bundle_sha256' into bundle from jsonb_array_elements(expected_sources)
   where value->>'series'=series;
  if bundle is null or paper->>'p_board' is distinct from 'Edexcel'
   or paper->>'p_qualification' is distinct from 'GCSE Statistics'
   or paper->>'p_tier' is distinct from 'Higher'
   or code not in ('1H','2H') or (series='June 2024' and code<>'2H')
   or paper->>'p_bundle' is distinct from bundle
   or series||'/'||code=any(paper_keys)
   or paper->>'p_review_path' is distinct from p_review_path then
   raise exception 'Invalid or duplicate Statistics batch paper';
  end if;
  paper_keys:=array_append(paper_keys,series||'/'||code);
  select value into manifest_paper from jsonb_array_elements(manifests->series->'papers')
   where value->>'exam_board'='Edexcel' and value->>'qualification'='GCSE Statistics'
    and value->>'paper_code'=code and value->>'tier'='Higher'
    and value->>'series'=series;
  if manifest_paper is null or manifest_paper->>'specification_code' is distinct from '1ST0'
   or jsonb_typeof(paper->'p_items') is distinct from 'array'
   or jsonb_array_length(paper->'p_items')<>jsonb_array_length(manifest_paper->'questions') then
   raise exception 'Publication paper differs from staged source: % %',series,code;
  end if;
  for item in select value from jsonb_array_elements(paper->'p_items') loop
   n:=(item->>'number')::integer;
   select value into source_question from jsonb_array_elements(manifest_paper->'questions')
    where (value->>'number')::integer=n;
   review_key:='1ST0/'||series||'/'||code||'/Q'||n::text;
   select value into entry from jsonb_array_elements(review->'entries') where value->>'key'=review_key;
   if source_question is null or entry is null or entry->>'bundle_sha256' is distinct from bundle
    or entry->'approved' is distinct from 'true'::jsonb or item->'approved' is distinct from 'true'::jsonb
    or item->'parts' is distinct from entry->'parts'
    or entry->>'question_sha256' is distinct from source_question->'question_asset'->>'sha256'
    or entry->>'mark_sha256' is distinct from source_question->'mark_asset'->>'sha256'
    or jsonb_array_length(item->'parts')<>jsonb_array_length(source_question->'parts') then
    raise exception 'Publication payload differs from owner review or source: %',review_key;
   end if;
   for part in select value from jsonb_array_elements(item->'parts') loop
    select value into source_part from jsonb_array_elements(source_question->'parts')
     where value->>'source_id'=part->>'id';
    if source_part is null or source_part->>'question_number' is distinct from part->>'question'
     or (source_part->>'marks')::integer is distinct from (part->>'marks')::integer then
     raise exception 'Scored part differs from source: %',review_key;
    end if;
    part_count:=part_count+1;mark_count:=mark_count+(part->>'marks')::integer;
   end loop;
   foreach kind in array array['question','mark'] loop
    image_sha:=source_question->(kind||'_asset')->>'sha256';
    source_path:='qualification-pilot-intake/'||auth.uid()::text||'/'||bundle||'/'||
     (source_question->(kind||'_asset')->>'path');
    destination:='published-qualifications/gcse-statistics/edexcel/'||
     replace(lower(series),' ','-')||'/'||lower(code)||'/'||auth.uid()::text||
     '/Q'||lpad(n::text,2,'0')||'/'||kind||'-'||image_sha||'.png';
    if image_sha !~ '^[a-f0-9]{64}$' or item->>(kind||'_path') is distinct from destination then
     raise exception 'Private image path differs from owner review: %',review_key;
    end if;
    select trim(both '"' from metadata->>'eTag'),(metadata->>'size')::bigint
     into stage_etag,stage_size from storage.objects
     where bucket_id='exam-materials-private' and name=source_path for share;
    if not found then raise exception 'Staged private image missing: %',review_key; end if;
    select trim(both '"' from metadata->>'eTag'),(metadata->>'size')::bigint
     into dest_etag,dest_size from storage.objects
     where bucket_id='exam-materials-private' and name=destination for share;
    if not found or stage_etag is null or stage_size is null or dest_etag is distinct from stage_etag
     or dest_size is distinct from stage_size then
     raise exception 'Archived private image missing or changed: %',review_key;
    end if;
    image_count:=image_count+1;
   end loop;
   group_count:=group_count+1;
  end loop;
 end loop;
 if array_length(paper_keys,1)<>11 or group_count<>130 or part_count<>429
  or mark_count<>880 or image_count<>260 then
  raise exception 'Incomplete eleven-paper Statistics batch';
 end if;
 -- The private writer enforces 80 marks and duplicate-paper locking. A failure
 -- in any writer raises from this one RPC transaction and rolls back all rows.
 for paper in select value from jsonb_array_elements(p_papers) order by value->>'p_series',value->>'p_code' loop
  ids:=array_append(ids,qualification_private.publish_reviewed_statistics_batch_paper(
   paper->>'p_board',paper->>'p_qualification',paper->>'p_series',paper->>'p_code',
   paper->>'p_tier',p_review_path,paper->'p_items'));
 end loop;
 return ids;
end;
$publisher$;
revoke all on function public.publish_statistics_reviewed_batch(jsonb,text,jsonb,text) from public,anon;
grant execute on function public.publish_statistics_reviewed_batch(jsonb,text,jsonb,text) to authenticated;
