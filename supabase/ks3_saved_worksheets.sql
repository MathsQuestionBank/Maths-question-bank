-- KS3 worksheets are independent of GCSE assessment_questions, whose question_id
-- references the GCSE question bank. Store only IDs of original KS3 resources.
create table if not exists public.ks3_saved_worksheets (
 id uuid primary key default gen_random_uuid(),
 created_by uuid not null references auth.users(id) on delete cascade,
 title text not null check(length(trim(title)) between 1 and 150),
 year_group smallint not null default 7 check(year_group between 7 and 9),
 question_ids text[] not null check(cardinality(question_ids) between 1 and 250),
 include_scaffolds boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists ks3_saved_worksheets_user_idx
 on public.ks3_saved_worksheets(created_by,created_at desc);
alter table public.ks3_saved_worksheets enable row level security;
create policy "KS3 worksheet owner read" on public.ks3_saved_worksheets
 for select to authenticated using(created_by=(select auth.uid()));
create policy "KS3 worksheet owner create" on public.ks3_saved_worksheets
 for insert to authenticated with check(created_by=(select auth.uid()));
create policy "KS3 worksheet owner update" on public.ks3_saved_worksheets
 for update to authenticated using(created_by=(select auth.uid()))
 with check(created_by=(select auth.uid()));
create policy "KS3 worksheet owner delete" on public.ks3_saved_worksheets
 for delete to authenticated using(created_by=(select auth.uid()));
grant select,insert,update,delete on public.ks3_saved_worksheets to authenticated;
