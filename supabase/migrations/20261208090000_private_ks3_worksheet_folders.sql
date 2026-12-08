-- Each teacher has a separate set of KS3 folders. A folder can only contain
-- worksheets belonging to the same account. Removing a folder unfiles its
-- worksheets without removing them or changing their ownership.
begin;
create table public.ks3_worksheet_folders (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 name text not null check (name = trim(name) and length(name) between 1 and 100
                          and lower(name) not in ('all','unfiled','department resources')),
 unique (owner_id, id)
);
create unique index ks3_worksheet_folders_owner_name_idx on public.ks3_worksheet_folders (owner_id, lower(name));
alter table public.ks3_worksheet_folders enable row level security;
create policy "Teachers manage their own KS3 folders" on public.ks3_worksheet_folders
 for all to authenticated
 using (owner_id = (select auth.uid()) and (select public.can_use_question_bank()))
 with check (owner_id = (select auth.uid()) and (select public.can_use_question_bank()));
revoke all on public.ks3_worksheet_folders from public, anon, authenticated;
grant select, insert, update, delete on public.ks3_worksheet_folders to authenticated;

alter table public.ks3_saved_worksheets add column folder_id uuid;
alter table public.ks3_saved_worksheets add constraint ks3_saved_worksheets_owned_folder
 foreign key (created_by, folder_id) references public.ks3_worksheet_folders (owner_id, id)
 on delete set null (folder_id);
create index ks3_saved_worksheets_folder_idx on public.ks3_saved_worksheets (created_by, folder_id) where folder_id is not null;
commit;
