-- Department-wide folders. Only root folders may be parents. Storage and
-- download policies remain unchanged: grouping never grants file access.
create table public.department_resource_folders (
 id uuid primary key default gen_random_uuid(),
 name text not null check (name = btrim(name) and char_length(name) between 1 and 120),
 parent_id uuid,
 root_id uuid generated always as (case when parent_id is null then id else null end) stored unique,
 created_at timestamptz not null default now(),
 constraint department_resource_folder_parent_must_be_root
  foreign key (parent_id) references public.department_resource_folders (root_id) on delete restrict
);
create unique index department_resource_folders_root_name_key
 on public.department_resource_folders (lower(name)) where parent_id is null;
create unique index department_resource_folders_child_name_key
 on public.department_resource_folders (parent_id, lower(name)) where parent_id is not null;
alter table public.department_resource_folders enable row level security;
revoke all on public.department_resource_folders from public, anon, authenticated;
grant select (id, name, parent_id) on public.department_resource_folders to authenticated;
grant insert (name, parent_id) on public.department_resource_folders to authenticated;

create policy "Approved staff see department folders"
 on public.department_resource_folders for select to authenticated
 using ((select public.can_use_question_bank()));
create policy "Approved owner creates department folders"
 on public.department_resource_folders for insert to authenticated
 with check ((select public.is_approved_owner()));

insert into public.department_resource_folders (name) values
 ('Year 7'), ('Year 8'), ('Year 9'), ('Year 10'), ('Year 11'), ('Predicted 2027 rough guesses');

-- Existing files remain in the library root. Staff can choose an existing
-- folder when sharing a new file but cannot change a resource's placement.
alter table public.department_resources add column folder_id uuid
 references public.department_resource_folders (id) on delete restrict;
grant insert (folder_id) on public.department_resources to authenticated;
create index department_resources_folder_recent_idx
 on public.department_resources (folder_id, created_at desc, id desc);
