-- REVIEW ONLY: not a deployed migration. Verify constraints, review paths, question references and role tests before activation.
begin;
CREATE OR REPLACE FUNCTION public.publish_reviewed_exam_paper(p_board text, p_qualification text, p_series text, p_code text, p_tier text, p_review_path text, p_items jsonb)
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
      (p_qualification='GCSE Mathematics' and p_board in ('Edexcel','AQA') and
       ((p_tier='Foundation' and p_code ~ '^[123]F
    or p_series !~ '^(January|June|November|May|March|October|Summer|Autumn) 20[0-9]{2}$'
    then raise exception 'Invalid GCSE paper details'; end if;
  if jsonb_typeof(p_items) is distinct from 'array'
    or jsonb_array_length(p_items) < 1
    or jsonb_array_length(p_items) > 50
    then raise exception 'A full set of reviewed questions is required'; end if;
  v_prefix := (case when p_qualification='GCSE Mathematics' then 'published-papers/' else 'published-qualifications/' || replace(lower(p_qualification),' ','-') || '/' end) || lower(p_board) || '/' ||
    replace(lower(p_series),' ','-') || '/' || lower(p_code) || '/' || auth.uid()::text || '/';
  if p_review_path <> ('new-paper-intake/' || p_board || '/' || replace(p_qualification,' ','-') || '/' || replace(p_series,' ','-') || '/' || p_code || '/' || auth.uid()::text || '/extraction-review.json')
    or not exists (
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
      where allocation.value->>'question' ~* ('^Q0*'||v_number::text||'$')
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
          when p_qualification='Level 2 Further Mathematics' then coalesce(v_part->>'ao','') !~ '^(AO1|AO2|AO1, AO2) then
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
    raise exception 'GCSE paper must total 80 marks; received %',v_total; end if;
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
$function$
) or (p_tier='Higher' and p_code ~ '^[123]H
    or p_series !~ '^(January|June|November|May|March|October|Summer|Autumn) 20[0-9]{2}$'
    then raise exception 'Invalid GCSE paper details'; end if;
  if jsonb_typeof(p_items) is distinct from 'array'
    or jsonb_array_length(p_items) < 1
    or jsonb_array_length(p_items) > 50
    then raise exception 'A full set of reviewed questions is required'; end if;
  v_prefix := 'published-papers/' || lower(p_board) || '/' ||
    replace(lower(p_series),' ','-') || '/' || lower(p_code) || '/' || auth.uid()::text || '/';
  if p_review_path <> ('new-paper-intake/' || p_board || '/GCSE-Mathematics/' || replace(p_series,' ','-') || '/' || p_code || '/' || auth.uid()::text || '/extraction-review.json')
    or not exists (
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
      where allocation.value->>'question' ~* ('^Q0*'||v_number::text||'$')
    ) then raise exception 'Do not combine whole-question and part allocations'; end if;
    for v_part in select value from jsonb_array_elements(v_parts) loop
      v_part_number := regexp_replace(btrim(v_part->>'question'), '^Q0*', 'Q', 'i');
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
        or coalesce(v_part->>'ao','') not in ('AO1','AO2','AO3') then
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
    raise exception 'GCSE paper must total 80 marks; received %',v_total; end if;
  if v_count < jsonb_array_length(p_items) then
    raise exception 'Missing part mappings'; end if;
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
        'calculator',left(p_code,1)<>'1',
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
        'whole_key',p_board||'_'||p_qualification||'_'||p_series||'_'||p_code||'_Q'||lpad(v_number::text,2,'0'),
        'whole_marks',v_whole_marks,
        'grade',case when p_tier='Foundation' then 3 else 7 end,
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
$function$
)))
      or (p_qualification='GCSE Statistics' and p_board='Edexcel' and p_tier='Higher' and p_code ~ '^[12]H
    or p_series !~ '^(January|June|November|May|March|October|Summer|Autumn) 20[0-9]{2}$'
    then raise exception 'Invalid GCSE paper details'; end if;
  if jsonb_typeof(p_items) is distinct from 'array'
    or jsonb_array_length(p_items) < 1
    or jsonb_array_length(p_items) > 50
    then raise exception 'A full set of reviewed questions is required'; end if;
  v_prefix := 'published-papers/' || lower(p_board) || '/' ||
    replace(lower(p_series),' ','-') || '/' || lower(p_code) || '/' || auth.uid()::text || '/';
  if p_review_path <> ('new-paper-intake/' || p_board || '/GCSE-Mathematics/' || replace(p_series,' ','-') || '/' || p_code || '/' || auth.uid()::text || '/extraction-review.json')
    or not exists (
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
      where allocation.value->>'question' ~* ('^Q0*'||v_number::text||'$')
    ) then raise exception 'Do not combine whole-question and part allocations'; end if;
    for v_part in select value from jsonb_array_elements(v_parts) loop
      v_part_number := regexp_replace(btrim(v_part->>'question'), '^Q0*', 'Q', 'i');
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
        or coalesce(v_part->>'ao','') not in ('AO1','AO2','AO3') then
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
    raise exception 'GCSE paper must total 80 marks; received %',v_total; end if;
  if v_count < jsonb_array_length(p_items) then
    raise exception 'Missing part mappings'; end if;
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
        'calculator',left(p_code,1)<>'1',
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
        'whole_key',p_board||'_'||p_qualification||'_'||p_series||'_'||p_code||'_Q'||lpad(v_number::text,2,'0'),
        'whole_marks',v_whole_marks,
        'grade',case when p_tier='Foundation' then 3 else 7 end,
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
$function$
)
      or (p_qualification='Level 2 Further Mathematics' and p_board='AQA' and p_tier='Untiered' and p_code ~ '^[12]
    or p_series !~ '^(January|June|November|May|March|October|Summer|Autumn) 20[0-9]{2}$'
    then raise exception 'Invalid GCSE paper details'; end if;
  if jsonb_typeof(p_items) is distinct from 'array'
    or jsonb_array_length(p_items) < 1
    or jsonb_array_length(p_items) > 50
    then raise exception 'A full set of reviewed questions is required'; end if;
  v_prefix := 'published-papers/' || lower(p_board) || '/' ||
    replace(lower(p_series),' ','-') || '/' || lower(p_code) || '/' || auth.uid()::text || '/';
  if p_review_path <> ('new-paper-intake/' || p_board || '/GCSE-Mathematics/' || replace(p_series,' ','-') || '/' || p_code || '/' || auth.uid()::text || '/extraction-review.json')
    or not exists (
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
      where allocation.value->>'question' ~* ('^Q0*'||v_number::text||'$')
    ) then raise exception 'Do not combine whole-question and part allocations'; end if;
    for v_part in select value from jsonb_array_elements(v_parts) loop
      v_part_number := regexp_replace(btrim(v_part->>'question'), '^Q0*', 'Q', 'i');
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
        or coalesce(v_part->>'ao','') not in ('AO1','AO2','AO3') then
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
    raise exception 'GCSE paper must total 80 marks; received %',v_total; end if;
  if v_count < jsonb_array_length(p_items) then
    raise exception 'Missing part mappings'; end if;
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
        'calculator',left(p_code,1)<>'1',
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
        'whole_key',p_board||'_'||p_qualification||'_'||p_series||'_'||p_code||'_Q'||lpad(v_number::text,2,'0'),
        'whole_marks',v_whole_marks,
        'grade',case when p_tier='Foundation' then 3 else 7 end,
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
$function$
)
    )
    or p_series !~ '^(January|June|November|May|March|October|Summer|Autumn) 20[0-9]{2}$'
    then raise exception 'Invalid GCSE paper details'; end if;
  if jsonb_typeof(p_items) is distinct from 'array'
    or jsonb_array_length(p_items) < 1
    or jsonb_array_length(p_items) > 50
    then raise exception 'A full set of reviewed questions is required'; end if;
  v_prefix := 'published-papers/' || lower(p_board) || '/' ||
    replace(lower(p_series),' ','-') || '/' || lower(p_code) || '/' || auth.uid()::text || '/';
  if p_review_path <> ('new-paper-intake/' || p_board || '/GCSE-Mathematics/' || replace(p_series,' ','-') || '/' || p_code || '/' || auth.uid()::text || '/extraction-review.json')
    or not exists (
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
      where allocation.value->>'question' ~* ('^Q0*'||v_number::text||'$')
    ) then raise exception 'Do not combine whole-question and part allocations'; end if;
    for v_part in select value from jsonb_array_elements(v_parts) loop
      v_part_number := regexp_replace(btrim(v_part->>'question'), '^Q0*', 'Q', 'i');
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
        or coalesce(v_part->>'ao','') not in ('AO1','AO2','AO3') then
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
    raise exception 'GCSE paper must total 80 marks; received %',v_total; end if;
  if v_count < jsonb_array_length(p_items) then
    raise exception 'Missing part mappings'; end if;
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
        'calculator',left(p_code,1)<>'1',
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
        'whole_key',p_board||'_'||p_qualification||'_'||p_series||'_'||p_code||'_Q'||lpad(v_number::text,2,'0'),
        'whole_marks',v_whole_marks,
        'grade',case when p_tier='Foundation' then 3 else 7 end,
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
$function$

          else coalesce(v_part->>'ao','') !~ '^(AO1|AO2|AO3|AO1, AO2|AO1, AO3|AO2, AO3|AO1, AO2, AO3) then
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
    raise exception 'GCSE paper must total 80 marks; received %',v_total; end if;
  if v_count < jsonb_array_length(p_items) then
    raise exception 'Missing part mappings'; end if;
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
        'calculator',left(p_code,1)<>'1',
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
        'whole_key',p_board||'_'||p_qualification||'_'||p_series||'_'||p_code||'_Q'||lpad(v_number::text,2,'0'),
        'whole_marks',v_whole_marks,
        'grade',case when p_tier='Foundation' then 3 else 7 end,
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
$function$
) or (p_tier='Higher' and p_code ~ '^[123]H
    or p_series !~ '^(January|June|November|May|March|October|Summer|Autumn) 20[0-9]{2}$'
    then raise exception 'Invalid GCSE paper details'; end if;
  if jsonb_typeof(p_items) is distinct from 'array'
    or jsonb_array_length(p_items) < 1
    or jsonb_array_length(p_items) > 50
    then raise exception 'A full set of reviewed questions is required'; end if;
  v_prefix := 'published-papers/' || lower(p_board) || '/' ||
    replace(lower(p_series),' ','-') || '/' || lower(p_code) || '/' || auth.uid()::text || '/';
  if p_review_path <> ('new-paper-intake/' || p_board || '/GCSE-Mathematics/' || replace(p_series,' ','-') || '/' || p_code || '/' || auth.uid()::text || '/extraction-review.json')
    or not exists (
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
      where allocation.value->>'question' ~* ('^Q0*'||v_number::text||'$')
    ) then raise exception 'Do not combine whole-question and part allocations'; end if;
    for v_part in select value from jsonb_array_elements(v_parts) loop
      v_part_number := regexp_replace(btrim(v_part->>'question'), '^Q0*', 'Q', 'i');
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
        or coalesce(v_part->>'ao','') not in ('AO1','AO2','AO3') then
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
    raise exception 'GCSE paper must total 80 marks; received %',v_total; end if;
  if v_count < jsonb_array_length(p_items) then
    raise exception 'Missing part mappings'; end if;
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
        'calculator',left(p_code,1)<>'1',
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
        'whole_key',p_board||'_'||p_qualification||'_'||p_series||'_'||p_code||'_Q'||lpad(v_number::text,2,'0'),
        'whole_marks',v_whole_marks,
        'grade',case when p_tier='Foundation' then 3 else 7 end,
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
$function$
)))
      or (p_qualification='GCSE Statistics' and p_board='Edexcel' and p_tier='Higher' and p_code ~ '^[12]H
    or p_series !~ '^(January|June|November|May|March|October|Summer|Autumn) 20[0-9]{2}$'
    then raise exception 'Invalid GCSE paper details'; end if;
  if jsonb_typeof(p_items) is distinct from 'array'
    or jsonb_array_length(p_items) < 1
    or jsonb_array_length(p_items) > 50
    then raise exception 'A full set of reviewed questions is required'; end if;
  v_prefix := 'published-papers/' || lower(p_board) || '/' ||
    replace(lower(p_series),' ','-') || '/' || lower(p_code) || '/' || auth.uid()::text || '/';
  if p_review_path <> ('new-paper-intake/' || p_board || '/GCSE-Mathematics/' || replace(p_series,' ','-') || '/' || p_code || '/' || auth.uid()::text || '/extraction-review.json')
    or not exists (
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
      where allocation.value->>'question' ~* ('^Q0*'||v_number::text||'$')
    ) then raise exception 'Do not combine whole-question and part allocations'; end if;
    for v_part in select value from jsonb_array_elements(v_parts) loop
      v_part_number := regexp_replace(btrim(v_part->>'question'), '^Q0*', 'Q', 'i');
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
        or coalesce(v_part->>'ao','') not in ('AO1','AO2','AO3') then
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
    raise exception 'GCSE paper must total 80 marks; received %',v_total; end if;
  if v_count < jsonb_array_length(p_items) then
    raise exception 'Missing part mappings'; end if;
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
        'calculator',left(p_code,1)<>'1',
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
        'whole_key',p_board||'_'||p_qualification||'_'||p_series||'_'||p_code||'_Q'||lpad(v_number::text,2,'0'),
        'whole_marks',v_whole_marks,
        'grade',case when p_tier='Foundation' then 3 else 7 end,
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
$function$
)
      or (p_qualification='Level 2 Further Mathematics' and p_board='AQA' and p_tier='Untiered' and p_code ~ '^[12]
    or p_series !~ '^(January|June|November|May|March|October|Summer|Autumn) 20[0-9]{2}$'
    then raise exception 'Invalid GCSE paper details'; end if;
  if jsonb_typeof(p_items) is distinct from 'array'
    or jsonb_array_length(p_items) < 1
    or jsonb_array_length(p_items) > 50
    then raise exception 'A full set of reviewed questions is required'; end if;
  v_prefix := 'published-papers/' || lower(p_board) || '/' ||
    replace(lower(p_series),' ','-') || '/' || lower(p_code) || '/' || auth.uid()::text || '/';
  if p_review_path <> ('new-paper-intake/' || p_board || '/GCSE-Mathematics/' || replace(p_series,' ','-') || '/' || p_code || '/' || auth.uid()::text || '/extraction-review.json')
    or not exists (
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
      where allocation.value->>'question' ~* ('^Q0*'||v_number::text||'$')
    ) then raise exception 'Do not combine whole-question and part allocations'; end if;
    for v_part in select value from jsonb_array_elements(v_parts) loop
      v_part_number := regexp_replace(btrim(v_part->>'question'), '^Q0*', 'Q', 'i');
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
        or coalesce(v_part->>'ao','') not in ('AO1','AO2','AO3') then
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
    raise exception 'GCSE paper must total 80 marks; received %',v_total; end if;
  if v_count < jsonb_array_length(p_items) then
    raise exception 'Missing part mappings'; end if;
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
        'calculator',left(p_code,1)<>'1',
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
        'whole_key',p_board||'_'||p_qualification||'_'||p_series||'_'||p_code||'_Q'||lpad(v_number::text,2,'0'),
        'whole_marks',v_whole_marks,
        'grade',case when p_tier='Foundation' then 3 else 7 end,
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
$function$
)
    )
    or p_series !~ '^(January|June|November|May|March|October|Summer|Autumn) 20[0-9]{2}$'
    then raise exception 'Invalid GCSE paper details'; end if;
  if jsonb_typeof(p_items) is distinct from 'array'
    or jsonb_array_length(p_items) < 1
    or jsonb_array_length(p_items) > 50
    then raise exception 'A full set of reviewed questions is required'; end if;
  v_prefix := 'published-papers/' || lower(p_board) || '/' ||
    replace(lower(p_series),' ','-') || '/' || lower(p_code) || '/' || auth.uid()::text || '/';
  if p_review_path <> ('new-paper-intake/' || p_board || '/GCSE-Mathematics/' || replace(p_series,' ','-') || '/' || p_code || '/' || auth.uid()::text || '/extraction-review.json')
    or not exists (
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
      where allocation.value->>'question' ~* ('^Q0*'||v_number::text||'$')
    ) then raise exception 'Do not combine whole-question and part allocations'; end if;
    for v_part in select value from jsonb_array_elements(v_parts) loop
      v_part_number := regexp_replace(btrim(v_part->>'question'), '^Q0*', 'Q', 'i');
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
        or coalesce(v_part->>'ao','') not in ('AO1','AO2','AO3') then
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
    raise exception 'GCSE paper must total 80 marks; received %',v_total; end if;
  if v_count < jsonb_array_length(p_items) then
    raise exception 'Missing part mappings'; end if;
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
        'calculator',left(p_code,1)<>'1',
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
        'whole_key',p_board||'_'||p_qualification||'_'||p_series||'_'||p_code||'_Q'||lpad(v_number::text,2,'0'),
        'whole_marks',v_whole_marks,
        'grade',case when p_tier='Foundation' then 3 else 7 end,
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
$function$
 end) then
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
    raise exception 'GCSE paper must total 80 marks; received %',v_total; end if;
  if v_count < jsonb_array_length(p_items) then
    raise exception 'Missing part mappings'; end if;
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
        'calculator',left(p_code,1)<>'1',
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
        'whole_key',p_board||'_'||p_qualification||'_'||p_series||'_'||p_code||'_Q'||lpad(v_number::text,2,'0'),
        'whole_marks',v_whole_marks,
        'grade',case when p_tier='Foundation' then 3 else 7 end,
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
$function$
) or (p_tier='Higher' and p_code ~ '^[123]H
    or p_series !~ '^(January|June|November|May|March|October|Summer|Autumn) 20[0-9]{2}$'
    then raise exception 'Invalid GCSE paper details'; end if;
  if jsonb_typeof(p_items) is distinct from 'array'
    or jsonb_array_length(p_items) < 1
    or jsonb_array_length(p_items) > 50
    then raise exception 'A full set of reviewed questions is required'; end if;
  v_prefix := 'published-papers/' || lower(p_board) || '/' ||
    replace(lower(p_series),' ','-') || '/' || lower(p_code) || '/' || auth.uid()::text || '/';
  if p_review_path <> ('new-paper-intake/' || p_board || '/GCSE-Mathematics/' || replace(p_series,' ','-') || '/' || p_code || '/' || auth.uid()::text || '/extraction-review.json')
    or not exists (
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
      where allocation.value->>'question' ~* ('^Q0*'||v_number::text||'$')
    ) then raise exception 'Do not combine whole-question and part allocations'; end if;
    for v_part in select value from jsonb_array_elements(v_parts) loop
      v_part_number := regexp_replace(btrim(v_part->>'question'), '^Q0*', 'Q', 'i');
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
        or coalesce(v_part->>'ao','') not in ('AO1','AO2','AO3') then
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
    raise exception 'GCSE paper must total 80 marks; received %',v_total; end if;
  if v_count < jsonb_array_length(p_items) then
    raise exception 'Missing part mappings'; end if;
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
        'calculator',left(p_code,1)<>'1',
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
        'whole_key',p_board||'_'||p_qualification||'_'||p_series||'_'||p_code||'_Q'||lpad(v_number::text,2,'0'),
        'whole_marks',v_whole_marks,
        'grade',case when p_tier='Foundation' then 3 else 7 end,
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
$function$
)))
      or (p_qualification='GCSE Statistics' and p_board='Edexcel' and p_tier='Higher' and p_code ~ '^[12]H
    or p_series !~ '^(January|June|November|May|March|October|Summer|Autumn) 20[0-9]{2}$'
    then raise exception 'Invalid GCSE paper details'; end if;
  if jsonb_typeof(p_items) is distinct from 'array'
    or jsonb_array_length(p_items) < 1
    or jsonb_array_length(p_items) > 50
    then raise exception 'A full set of reviewed questions is required'; end if;
  v_prefix := 'published-papers/' || lower(p_board) || '/' ||
    replace(lower(p_series),' ','-') || '/' || lower(p_code) || '/' || auth.uid()::text || '/';
  if p_review_path <> ('new-paper-intake/' || p_board || '/GCSE-Mathematics/' || replace(p_series,' ','-') || '/' || p_code || '/' || auth.uid()::text || '/extraction-review.json')
    or not exists (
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
      where allocation.value->>'question' ~* ('^Q0*'||v_number::text||'$')
    ) then raise exception 'Do not combine whole-question and part allocations'; end if;
    for v_part in select value from jsonb_array_elements(v_parts) loop
      v_part_number := regexp_replace(btrim(v_part->>'question'), '^Q0*', 'Q', 'i');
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
        or coalesce(v_part->>'ao','') not in ('AO1','AO2','AO3') then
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
    raise exception 'GCSE paper must total 80 marks; received %',v_total; end if;
  if v_count < jsonb_array_length(p_items) then
    raise exception 'Missing part mappings'; end if;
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
        'calculator',left(p_code,1)<>'1',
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
        'whole_key',p_board||'_'||p_qualification||'_'||p_series||'_'||p_code||'_Q'||lpad(v_number::text,2,'0'),
        'whole_marks',v_whole_marks,
        'grade',case when p_tier='Foundation' then 3 else 7 end,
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
$function$
)
      or (p_qualification='Level 2 Further Mathematics' and p_board='AQA' and p_tier='Untiered' and p_code ~ '^[12]
    or p_series !~ '^(January|June|November|May|March|October|Summer|Autumn) 20[0-9]{2}$'
    then raise exception 'Invalid GCSE paper details'; end if;
  if jsonb_typeof(p_items) is distinct from 'array'
    or jsonb_array_length(p_items) < 1
    or jsonb_array_length(p_items) > 50
    then raise exception 'A full set of reviewed questions is required'; end if;
  v_prefix := 'published-papers/' || lower(p_board) || '/' ||
    replace(lower(p_series),' ','-') || '/' || lower(p_code) || '/' || auth.uid()::text || '/';
  if p_review_path <> ('new-paper-intake/' || p_board || '/GCSE-Mathematics/' || replace(p_series,' ','-') || '/' || p_code || '/' || auth.uid()::text || '/extraction-review.json')
    or not exists (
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
      where allocation.value->>'question' ~* ('^Q0*'||v_number::text||'$')
    ) then raise exception 'Do not combine whole-question and part allocations'; end if;
    for v_part in select value from jsonb_array_elements(v_parts) loop
      v_part_number := regexp_replace(btrim(v_part->>'question'), '^Q0*', 'Q', 'i');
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
        or coalesce(v_part->>'ao','') not in ('AO1','AO2','AO3') then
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
    raise exception 'GCSE paper must total 80 marks; received %',v_total; end if;
  if v_count < jsonb_array_length(p_items) then
    raise exception 'Missing part mappings'; end if;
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
        'calculator',left(p_code,1)<>'1',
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
        'whole_key',p_board||'_'||p_qualification||'_'||p_series||'_'||p_code||'_Q'||lpad(v_number::text,2,'0'),
        'whole_marks',v_whole_marks,
        'grade',case when p_tier='Foundation' then 3 else 7 end,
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
$function$
)
    )
    or p_series !~ '^(January|June|November|May|March|October|Summer|Autumn) 20[0-9]{2}$'
    then raise exception 'Invalid GCSE paper details'; end if;
  if jsonb_typeof(p_items) is distinct from 'array'
    or jsonb_array_length(p_items) < 1
    or jsonb_array_length(p_items) > 50
    then raise exception 'A full set of reviewed questions is required'; end if;
  v_prefix := 'published-papers/' || lower(p_board) || '/' ||
    replace(lower(p_series),' ','-') || '/' || lower(p_code) || '/' || auth.uid()::text || '/';
  if p_review_path <> ('new-paper-intake/' || p_board || '/GCSE-Mathematics/' || replace(p_series,' ','-') || '/' || p_code || '/' || auth.uid()::text || '/extraction-review.json')
    or not exists (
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
      where allocation.value->>'question' ~* ('^Q0*'||v_number::text||'$')
    ) then raise exception 'Do not combine whole-question and part allocations'; end if;
    for v_part in select value from jsonb_array_elements(v_parts) loop
      v_part_number := regexp_replace(btrim(v_part->>'question'), '^Q0*', 'Q', 'i');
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
        or coalesce(v_part->>'ao','') not in ('AO1','AO2','AO3') then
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
    raise exception 'GCSE paper must total 80 marks; received %',v_total; end if;
  if v_count < jsonb_array_length(p_items) then
    raise exception 'Missing part mappings'; end if;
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
        'calculator',left(p_code,1)<>'1',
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
        'whole_key',p_board||'_'||p_qualification||'_'||p_series||'_'||p_code||'_Q'||lpad(v_number::text,2,'0'),
        'whole_marks',v_whole_marks,
        'grade',case when p_tier='Foundation' then 3 else 7 end,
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
$function$

rollback;
