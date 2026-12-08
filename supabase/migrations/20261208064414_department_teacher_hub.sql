-- One manually approved department, using the existing owner/member access gate.
-- No changes to exam assets, import policies or personal saved assessments.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('department-resources','department-resources',false,20971520,array[
 'application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document',
 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
]);

create table public.department_resources (
 id uuid primary key,
 owner_id uuid not null default auth.uid(),
 title text not null check (length(btrim(title)) between 1 and 120),
 description text not null default '' check (length(description)<=400),
 category text not null check (category in ('Predicted paper','Assessment','Worksheet','Mark scheme','Other')),
 stage text not null check (stage in ('KS3','GCSE Maths','Further Maths','GCSE Statistics','Other')),
 extension text not null check (extension in ('pdf','docx','pptx')),
 object_path text generated always as (owner_id::text || '/' || id::text || '.' || extension) stored unique,
 created_at timestamptz not null default now()
);
create index department_resources_recent_idx on public.department_resources(created_at desc,id desc);
alter table public.department_resources enable row level security;
revoke all on public.department_resources from public,anon,authenticated;
grant select,delete on public.department_resources to authenticated;
grant insert(id,title,description,category,stage,extension) on public.department_resources to authenticated;
create policy "Approved staff see department resources" on public.department_resources
for select to authenticated using ((select public.can_use_question_bank()));
create policy "Approved staff share own resources" on public.department_resources
for insert to authenticated with check ((select public.can_use_question_bank()) and owner_id=(select auth.uid()));
create policy "Uploader or owner removes department resources" on public.department_resources
for delete to authenticated using ((select public.can_use_question_bank()) and
 (owner_id=(select auth.uid()) or (select public.is_approved_owner())));

-- Before the catalogue row is created the file is private to the uploader (and site owner).
create policy "Department resource uploads use staff namespace" on storage.objects
for insert to authenticated with check (
 bucket_id='department-resources' and (select public.can_use_question_bank())
 and split_part(name,'/',1)=(select auth.uid())::text
 and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(pdf|docx|pptx)$'
);
create policy "Department resource downloads require current approval" on storage.objects
for select to authenticated using (
 bucket_id='department-resources' and (select public.can_use_question_bank()) and (
  split_part(name,'/',1)=(select auth.uid())::text or (select public.is_approved_owner())
  or exists (select 1 from public.department_resources r where r.object_path=objects.name)
 )
);
create policy "Uploader or owner removes department files" on storage.objects
for delete to authenticated using (
 bucket_id='department-resources' and (select public.can_use_question_bank()) and (
  split_part(name,'/',1)=(select auth.uid())::text or (select public.is_approved_owner())
 )
);

-- Validate the uploaded object before exposing the catalogue entry. This is an
-- invoker trigger: the uploader must already have access to the object.
create function public.check_department_resource_object() returns trigger language plpgsql
security invoker set search_path='' as $$
begin
 if not exists(select 1 from storage.objects o
    where o.bucket_id='department-resources'
    and o.name=new.owner_id::text || '/' || new.id::text || '.' || new.extension
    and o.metadata->>'mimetype'=case new.extension
     when 'pdf' then 'application/pdf'
     when 'docx' then 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
     when 'pptx' then 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    end) then
  raise exception 'Upload the matching department file before sharing it';
 end if;
 return new;
end
$$;
revoke all on function public.check_department_resource_object() from public,anon,authenticated;
create trigger check_department_resource_object before insert on public.department_resources
for each row execute function public.check_department_resource_object();

-- Only teacher-visible originals with stored question and mark scheme assets.
-- Invoker RLS remains in force; no records, private paths or draft status are returned.
create function public.teacher_paper_inventory()
returns table(qualification text,exam_board text,series text,paper_code text,tier text,
 last_added timestamptz)
language sql stable security invoker set search_path='' as $$
 select p.qualification,p.exam_board,p.series,p.paper_code,p.tier,max(q.created_at)::timestamptz
 from public.exam_papers p join public.questions q on q.paper_id=p.id
 where (select public.can_use_question_bank())
 and q.shadow_paper_id is null and q.shadow_of_question_id is null
 and q.shadow_publication_state is null
 and nullif(btrim(q.question_storage_path),'') is not null
 and nullif(btrim(q.mark_scheme_storage_path),'') is not null
 and (
  (p.exam_board='Edexcel' and p.qualification='GCSE Mathematics'
   and public.eligible_edexcel_series(p.series) and p.paper_code ~ '^[123][FH]$')
  or ((
   (p.exam_board='AQA' and p.qualification='Level 2 Further Mathematics' and p.tier='Untiered' and p.paper_code in ('1','2'))
   or (p.exam_board='Edexcel' and p.qualification='GCSE Statistics' and p.tier='Higher' and p.paper_code in ('1H','2H'))
  ) and q.metadata->>'mapping_review_status'='teacher_approved'
    and q.metadata->>'image_status'='reviewed'
    and q.question_storage_path like 'published-qualifications/%'
    and q.mark_scheme_storage_path like 'published-qualifications/%')
 )
 group by p.qualification,p.exam_board,p.series,p.paper_code,p.tier
 order by max(q.created_at) desc nulls last,p.qualification,p.exam_board,p.series,p.paper_code,p.tier;
$$;
revoke all on function public.teacher_paper_inventory() from public,anon,authenticated;
grant execute on function public.teacher_paper_inventory() to authenticated;
