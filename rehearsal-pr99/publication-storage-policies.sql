-- Run only through an approved Storage administrator on the intended project.
-- These restrictive policies intersect with existing permissive policies.
-- The signed asset broker is the only browser path to published bundle assets.
create policy shadow_bundle_private_browser_reads on storage.objects
 as restrictive for select to authenticated using (
  bucket_id <> 'exam-materials-private' or name not like 'shadow-paper-intake/%/bundles/%'
  or ((select public.is_approved_owner()) and
     storage.allow_any_operation(array['object.list','object.get_authenticated','object.get_authenticated_info']))
 );
create policy shadow_bundle_immutable_update on storage.objects
 as restrictive for update to authenticated
 using (bucket_id <> 'exam-materials-private' or name not like 'shadow-paper-intake/%/bundles/%')
 with check (bucket_id <> 'exam-materials-private' or name not like 'shadow-paper-intake/%/bundles/%');
create policy shadow_bundle_immutable_delete on storage.objects
 as restrictive for delete to authenticated
 using (bucket_id <> 'exam-materials-private' or name not like 'shadow-paper-intake/%/bundles/%');
create policy shadow_bundle_no_anon_access on storage.objects
 as restrictive for all to anon
 using (bucket_id <> 'exam-materials-private' or name not like 'shadow-paper-intake/%/bundles/%')
 with check (bucket_id <> 'exam-materials-private' or name not like 'shadow-paper-intake/%/bundles/%');
