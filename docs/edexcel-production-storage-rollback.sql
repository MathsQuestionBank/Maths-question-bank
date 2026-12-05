-- Emergency rollback of ONLY the Edexcel intake restrictions.
-- Review live policy names and object counts before executing.
-- Existing owner, teacher, shadow, and qualification policies are untouched.
begin;
drop policy if exists edexcel_intake_no_anon_access on storage.objects;
drop policy if exists edexcel_intake_immutable_delete on storage.objects;
drop policy if exists edexcel_intake_immutable_update on storage.objects;
drop policy if exists edexcel_intake_owner_only_create on storage.objects;
drop policy if exists edexcel_intake_owner_only_read on storage.objects;
commit;
