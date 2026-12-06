-- Keep pilot review files in the existing private bucket. The production
-- owner policy is broader; these paths make the test project usable without
-- granting review access to department members.
drop policy if exists "Approved owner reads pilot reviews" on storage.objects;
create policy "Approved owner reads pilot reviews"
on storage.objects for select to authenticated
using (
  bucket_id='exam-materials-private'
  and public.is_approved_owner()
  and name ~ ('^qualification-pilot-intake/' || auth.uid()::text ||
    '/[a-f0-9]{64}/(review-progress[.]json|review-progress-[a-f0-9]{64}[.]json|owner-review-[a-f0-9]{64}[.]json)$')
);

drop policy if exists "Approved owner saves pilot reviews" on storage.objects;
create policy "Approved owner saves pilot reviews"
on storage.objects for insert to authenticated
with check (
  bucket_id='exam-materials-private'
  and public.is_approved_owner()
  and name ~ ('^qualification-pilot-intake/' || auth.uid()::text ||
    '/[a-f0-9]{64}/(review-progress[.]json|review-progress-[a-f0-9]{64}[.]json|owner-review-[a-f0-9]{64}[.]json)$')
);

drop policy if exists "Approved owner updates pilot progress pointer" on storage.objects;
create policy "Approved owner updates pilot progress pointer"
on storage.objects for update to authenticated
using (
  bucket_id='exam-materials-private'
  and public.is_approved_owner()
  and name ~ ('^qualification-pilot-intake/' || auth.uid()::text || '/[a-f0-9]{64}/review-progress[.]json$')
)
with check (
  bucket_id='exam-materials-private'
  and public.is_approved_owner()
  and name ~ ('^qualification-pilot-intake/' || auth.uid()::text || '/[a-f0-9]{64}/review-progress[.]json$')
);
