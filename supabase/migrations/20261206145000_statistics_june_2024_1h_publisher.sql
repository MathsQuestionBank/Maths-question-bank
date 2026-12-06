-- Forward-only migration. Preserve the June 2025 RPC. Extend its private writer
-- for one additional paper, behind a separate owner-only entry point.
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
      (p_series = 'June 2025' or
        (p_board='Edexcel' and p_qualification='GCSE Statistics' and p_series='June 2024' and p_code='1H' and p_tier='Higher'))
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

create or replace function public.publish_statistics_june_2024_1h(p_papers jsonb, p_review_raw text)
returns uuid[]
language plpgsql
security definer
set search_path = ''
as $publisher$
declare
  p jsonb;
  items jsonb;
  item jsonb;
  review_data jsonb;
  entry jsonb;
  approval_path text;
  approval_hash text;
  review_dir text;
  prefix text;
  pos integer;
  kind text;
  suffix text;
  asset_path text;
  expected record;
  actual record;
  asset_evidence jsonb := '[
  {
    "name": "Q01/question-c0df5f851f51b0752afe69a6bf73a254482e44bdaa69380748e3c4f2969ec206.png",
    "md5": "209fcf9458c27ecf0328401c3a4b1c8d",
    "size": 139324
  },
  {
    "name": "Q01/mark-d72f4f131ad26d6e23474d4842647e96d9bd680df9376650152ccf69cd30b10f.png",
    "md5": "c228c1d46b29876fc81da6fa640f5745",
    "size": 115908
  },
  {
    "name": "Q02/question-cb7bff7e71c349a06e74f64ba1ecbe6e639d16dd71a8d0c10ab4dea72c6eb118.png",
    "md5": "d3581974e98f443fbe961ba761646892",
    "size": 159940
  },
  {
    "name": "Q02/mark-de64813f72e5bce446c38241c05b2002a72118b44651543b2b3a56857fdc500f.png",
    "md5": "f99c413ed2de9d0854d9eb1e40db8b72",
    "size": 218612
  },
  {
    "name": "Q03/question-a67d785e00c73974e94bcd5ce79aa57d90b26e448e2f37a6795bcf5ca35bf3b7.png",
    "md5": "65f2857041aed04a1e1fa76ca1e9588e",
    "size": 271083
  },
  {
    "name": "Q03/mark-0710d3b0211090c4e68162d233fc971c8523850532be92a628b538d01a7547b4.png",
    "md5": "63085eaf33860ce676b650f0c47476f5",
    "size": 113604
  },
  {
    "name": "Q04/question-c9c61fce3dd35ee5024e93e5f5e934b8f3e59746ecd9602b1a8bb393922ef44f.png",
    "md5": "1e1ae752a64a108657837e16cf151d36",
    "size": 146199
  },
  {
    "name": "Q04/mark-d8a21b1297dcde629aac5c6c6ed6cec11734bcb4f326c6ffe21e8bb550066fcb.png",
    "md5": "ca5f350e438c4f88ccb7994495378ae5",
    "size": 96960
  },
  {
    "name": "Q05/question-9ad6fbf2e3308fac95b50602bac9bede6336f6e88d0847cdf519013dbbd31d3f.png",
    "md5": "6627b5bf38c2b7ca8c314f2c2d1c533f",
    "size": 213240
  },
  {
    "name": "Q05/mark-2b1b165f56e23547707e3e0fe8d706cef95477db0fe7b68525f2b1327e47cc41.png",
    "md5": "9446ee31a7a19cb23c009eb0a67a0886",
    "size": 239329
  },
  {
    "name": "Q06/question-6bfa16fee7de62afa3d63b77a892408f7126f335ee3c47cdbfb095c2da09b2ab.png",
    "md5": "2c63c839403e3c3982f0c69482172a60",
    "size": 214118
  },
  {
    "name": "Q06/mark-63d4e2160b4fa461537ad7caaff01e929d77fdd83ee6c1a152db145a79cf038f.png",
    "md5": "2765224662297cdf442b0d6273b2518d",
    "size": 354610
  },
  {
    "name": "Q07/question-6df41d0280d1daba7979be1ae7c5e9327adf1205162978a27740083e6317d34f.png",
    "md5": "4db5aeb9af97e38e114f54108f1de32f",
    "size": 229204
  },
  {
    "name": "Q07/mark-30f992a356c6a179020ae7f5309154dad396c69f34e74103b435940b358cc314.png",
    "md5": "32099af1fa819f80a0671b4317f4456c",
    "size": 245081
  },
  {
    "name": "Q08/question-6b96c7798a7dadce2d6d80ca4ad83f1fb263a3a7b19494980199a318a67b447e.png",
    "md5": "b15eb4419ea64f2d8379d2052445eaa6",
    "size": 210330
  },
  {
    "name": "Q08/mark-83855f3d03954ef4cbb6ea5689fb9d1b1868100c30822f9a56941b3f636753ab.png",
    "md5": "55a956eddd1c94cb5f8dd52d0e760135",
    "size": 198388
  },
  {
    "name": "Q09/question-9874331e6310cb81184c01fe06ce9e5fa1a6e4e38c8bf28982828b9bda672bba.png",
    "md5": "1f932b89c1f6abfdc9f2861a901e367d",
    "size": 167771
  },
  {
    "name": "Q09/mark-507d2e8ac5904d7932828ae6de77e75852ec0a9560771151153351ce03f829f8.png",
    "md5": "d6582c1462b1f49bc8324659a71008ae",
    "size": 153745
  },
  {
    "name": "Q10/question-d40ca653113db019c755c55fa1a7f6d756805b3762d3bc00742428a589fba46b.png",
    "md5": "33a0cb460daec7e91f469a4275d91b8d",
    "size": 133604
  },
  {
    "name": "Q10/mark-09835b38c6e0cd2b493b0712523d6be2197a1ce16e442d60db97959b14877c6a.png",
    "md5": "aa22a02b4520ea861d426a977a8ee767",
    "size": 105357
  }
]'::jsonb;
begin
  if auth.uid() is null or public.is_approved_owner() is distinct from true then
    raise exception 'An approved owner session is required' using errcode='42501';
  end if;
  if jsonb_typeof(p_papers) is distinct from 'array' or jsonb_array_length(p_papers)<>1 then
    raise exception 'Expected exactly one June 2024 Statistics paper';
  end if;
  p:=p_papers->0;
  if p->>'p_board' is distinct from 'Edexcel' or p->>'p_qualification' is distinct from 'GCSE Statistics'
     or p->>'p_series' is distinct from 'June 2024' or p->>'p_code' is distinct from '1H'
     or p->>'p_tier' is distinct from 'Higher' then
    raise exception 'Only June 2024 Edexcel Statistics Higher Paper 1 is supported';
  end if;
  items:=p->'p_items';
  if jsonb_typeof(items) is distinct from 'array' or jsonb_array_length(items)<>10
     or p_review_raw is null or octet_length(p_review_raw) not between 100 and 250000 then
    raise exception 'Expected 10 reviewed groups and a complete saved owner review';
  end if;
  approval_path:=p->>'p_review_path';
  if approval_path is null or approval_path !~ ('^qualification-pilot-intake/'||auth.uid()::text||'/[a-f0-9]{64}/owner-review-[a-f0-9]{64}[.]json$') then
    raise exception 'Saved review must belong to the current owner';
  end if;
  approval_hash:=substring(approval_path from 'owner-review-([a-f0-9]{64})[.]json$');
  review_dir:=regexp_replace(approval_path,'owner-review-[a-f0-9]{64}[.]json$','');
  if encode(extensions.digest(convert_to(p_review_raw,'UTF8'),'sha256'),'hex')<>approval_hash then
    raise exception 'Review bytes do not match the immutable review path';
  end if;
  -- Hold read locks on metadata until publication commits. Both snapshots must
  -- match the submitted owner approval, including the mutable latest pointer.
  for pos in 1..2 loop
    select trim(both '"' from metadata->>'eTag') as etag,(metadata->>'size')::bigint as size
      into actual from storage.objects where bucket_id='exam-materials-private'
      and name=case when pos=1 then approval_path else review_dir||'review-progress.json' end
      for share;
    if not found or actual.etag is distinct from md5(p_review_raw)
       or actual.size is distinct from octet_length(p_review_raw)::bigint then
      raise exception 'Saved owner review is missing or has changed';
    end if;
  end loop;
  review_data:=p_review_raw::jsonb;
  if review_data->>'version' is distinct from '2'
     or review_data->>'status' is distinct from 'owner-reviewed-not-published'
     or review_data->>'reviewed_by' is distinct from auth.uid()::text
     or review_data->>'bundle_sha256' is distinct from substring(review_dir from '/([a-f0-9]{64})/$')
     or review_data->>'selection_policy' is distinct from 'whole-parent-only'
     or jsonb_typeof(review_data->'entries') is distinct from 'array'
     or jsonb_array_length(review_data->'entries')<>10 then
    raise exception 'Incomplete or mismatched owner review';
  end if;
  -- Pin the complete audited mapping and image hashes, not ZIP bytes (which
  -- can differ when the browser creates a new archive with the same content).
  if encode(extensions.digest(convert_to((review_data->'entries')::text,'UTF8'),'sha256'),'hex')
      is distinct from '319d5e5f096b2b10407f739ebd90fca37bd3e21eeb4b99e13ec52760c0db2a61' then
    raise exception 'Review differs from the audited June 2024 content';
  end if;
  prefix:='published-qualifications/gcse-statistics/edexcel/june-2024/1h/'||auth.uid()::text||'/';
  for pos in 1..10 loop
    item:=items->(pos-1);
    entry:=review_data->'entries'->(pos-1);
    if item->'number' is distinct from to_jsonb(pos) or item->'approved' is distinct from 'true'::jsonb
       or entry->'approved' is distinct from 'true'::jsonb
       or entry->>'key' is distinct from '1ST0/June 2024/1H/Q'||pos::text
       or entry->'parts' is distinct from item->'parts' then
      raise exception 'Publication payload differs from owner review: Q%',pos;
    end if;
    foreach kind in array array['question','mark'] loop
      suffix:='Q'||lpad(pos::text,2,'0')||'/'||kind||'-'||(entry->>(kind||'_sha256'))||'.png';
      asset_path:=prefix||suffix;
      if suffix is null or item->>(kind||'_path') is distinct from asset_path then
        raise exception 'Published image path differs from owner review: Q%',pos;
      end if;
      select value->>'md5' as etag,(value->>'size')::bigint as size
        into expected from jsonb_array_elements(asset_evidence) where value->>'name'=suffix;
      if not found then raise exception 'Image is outside the audited set: Q%',pos; end if;
      select trim(both '"' from metadata->>'eTag') as etag,(metadata->>'size')::bigint as size
        into actual from storage.objects where bucket_id='exam-materials-private' and name=asset_path
        for share;
      if not found or actual.etag is distinct from expected.etag or actual.size is distinct from expected.size then
        raise exception 'Missing or changed audited image: Q%',pos;
      end if;
    end loop;
  end loop;
  return array[qualification_private.publish_reviewed_qualification_paper(
    'Edexcel','GCSE Statistics','June 2024','1H','Higher',approval_path,items)];
end;
$publisher$;
revoke all on function public.publish_statistics_june_2024_1h(jsonb,text) from public, anon;
grant execute on function public.publish_statistics_june_2024_1h(jsonb,text) to authenticated;
