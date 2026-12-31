-- One owner review for the six audited private Statistics sources. This adds
-- private review storage only; it does not enable image archiving or publishing.
drop policy if exists "Approved owner reads Statistics batch reviews" on storage.objects;
create policy "Approved owner reads Statistics batch reviews"
on storage.objects for select to authenticated
using (
 bucket_id='exam-materials-private' and public.is_approved_owner()
 and name ~ ('^qualification-batch-reviews/' || auth.uid()::text ||
  '/[a-f0-9]{64}/(review-progress[.]json|review-progress-[a-f0-9]{64}[.]json|owner-review-[a-f0-9]{64}[.]json)$')
);

drop policy if exists "Approved owner saves Statistics batch reviews" on storage.objects;
create policy "Approved owner saves Statistics batch reviews"
on storage.objects for insert to authenticated
with check (
 bucket_id='exam-materials-private' and public.is_approved_owner()
 and name ~ ('^qualification-batch-reviews/' || auth.uid()::text ||
  '/[a-f0-9]{64}/(review-progress[.]json|review-progress-[a-f0-9]{64}[.]json|owner-review-[a-f0-9]{64}[.]json)$')
);

drop policy if exists "Approved owner updates Statistics batch review progress" on storage.objects;
create policy "Approved owner updates Statistics batch review progress"
on storage.objects for update to authenticated
using (
 bucket_id='exam-materials-private' and public.is_approved_owner()
 and name ~ ('^qualification-batch-reviews/' || auth.uid()::text || '/[a-f0-9]{64}/review-progress[.]json$')
)
with check (
 bucket_id='exam-materials-private' and public.is_approved_owner()
 and name ~ ('^qualification-batch-reviews/' || auth.uid()::text || '/[a-f0-9]{64}/review-progress[.]json$')
);
