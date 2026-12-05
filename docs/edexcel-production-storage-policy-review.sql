-- REVIEW DRAFT ONLY. Do not apply without explicit production approval.
-- Read-only audit, 5 December 2026: exam-materials-private is private; approved
-- owners already have SELECT/INSERT grants. Teacher SELECT requires a path in
-- a question row. These restrictive policies add intake isolation and
-- immutability without changing those grants or any publication control.

begin;

do $$
begin
  if not exists (
    select 1 from storage.buckets
    where id = 'exam-materials-private' and public = false
  ) then
    raise exception 'Private exam-materials bucket is required';
  end if;
end $$;

create policy edexcel_intake_owner_only_read
on storage.objects as restrictive for select to authenticated
using (
  bucket_id <> 'exam-materials-private'
  or name !~ '^edexcel-import-intake/'
  or (select is_approved_owner())
);

create policy edexcel_intake_owner_only_create
on storage.objects as restrictive for insert to authenticated
with check (
  bucket_id <> 'exam-materials-private'
  or name !~ '^edexcel-import-intake/'
  or (
    (select is_approved_owner())
    and name ~ '^edexcel-import-intake/(november-2025|june-2026)/[a-f0-9]{64}/((upload-claim|batch-manifest|crop-proposals)[.]json|[123][FH]/(question-paper[.]pdf|mark-scheme[.]pdf|crop-proposals/Q[0-9]{2}-(question|mark)[.]png))$'
  )
);

create policy edexcel_intake_immutable_update
on storage.objects as restrictive for update to authenticated
using (bucket_id <> 'exam-materials-private' or name !~ '^edexcel-import-intake/')
with check (bucket_id <> 'exam-materials-private' or name !~ '^edexcel-import-intake/');

create policy edexcel_intake_immutable_delete
on storage.objects as restrictive for delete to authenticated
using (bucket_id <> 'exam-materials-private' or name !~ '^edexcel-import-intake/');

create policy edexcel_intake_no_anon_access
on storage.objects as restrictive for all to anon
using (bucket_id <> 'exam-materials-private' or name !~ '^edexcel-import-intake/')
with check (bucket_id <> 'exam-materials-private' or name !~ '^edexcel-import-intake/');

commit;
