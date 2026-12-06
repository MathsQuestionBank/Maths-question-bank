# Edexcel production Storage security acceptance

## Baseline recorded before migration, 5 December 2026

The `exam-materials-private` bucket is private. `public.is_approved_owner()` is a stable SQL `SECURITY DEFINER` function with an empty search path and checks for `profiles.user_id = auth.uid()`, `role = 'owner'`, and `approved = true`. There was one approved owner and two approved teachers. There were no `edexcel-import-intake/` objects, November 2025 or June 2026 papers, or questions.

The relevant pre-existing `storage.objects` policies were:

| Policy | Type | Command | Effective condition |
| --- | --- | --- | --- |
| Owner private exam material read | Permissive, authenticated | SELECT | Private bucket and `is_approved_owner()` |
| Owner private exam material upload | Permissive, authenticated | INSERT | Private bucket and `is_approved_owner()` |
| Owner private exam material update | Permissive, authenticated | UPDATE | Private bucket and `is_approved_owner()` for old and new rows |
| Owner private exam material delete | Permissive, authenticated | DELETE | Private bucket and `is_approved_owner()` |
| Approved teachers read eligible Edexcel question images | Permissive, authenticated | SELECT | Private bucket, `is_approved_teacher()`, and a non-shadow `questions` row referencing the exact image path |
| shadow_bundle_immutable_update | Restrictive, authenticated | UPDATE | Excludes `shadow-paper-intake/%/bundles/%` |
| shadow_bundle_immutable_delete | Restrictive, authenticated | DELETE | Excludes `shadow-paper-intake/%/bundles/%` |
| shadow_bundle_no_anon_access | Restrictive, anon | ALL | Excludes `shadow-paper-intake/%/bundles/%` |
| shadow_bundle_private_browser_reads | Restrictive, authenticated | SELECT | Shadow bundles require approved owner and authenticated object read/list operation |

The private bucket contained existing assets under `enhanced-mapping-intake/`, `legacy-audits/`, `legacy-repairs/`, `new-paper-intake/`, `published-papers/`, `qualification-pilot-intake/`, `shadow-paper-intake/`, and `v6.2/`. The proposed Edexcel policies are conditional on `edexcel-import-intake/`, so those workflows remain under their existing grants and restrictions.

## Exact pre-existing policy snapshot

The following definitions were captured from `pg_policies` before and after the migration; they were unchanged. All are on `storage.objects`.

### Approved teachers read eligible Edexcel question images

- PERMISSIVE, {authenticated}, SELECT
- USING: `((bucket_id = 'exam-materials-private'::text) AND ( SELECT is_approved_teacher() AS is_approved_teacher) AND (EXISTS ( SELECT 1 FROM questions q WHERE ((q.shadow_paper_id IS NULL) AND ((q.question_storage_path = objects.name) OR (q.mark_scheme_storage_path = objects.name))))))`
- WITH CHECK: `—`

### Owner private exam material delete

- PERMISSIVE, {authenticated}, DELETE
- USING: `((bucket_id = 'exam-materials-private'::text) AND is_approved_owner())`
- WITH CHECK: `—`

### Owner private exam material read

- PERMISSIVE, {authenticated}, SELECT
- USING: `((bucket_id = 'exam-materials-private'::text) AND is_approved_owner())`
- WITH CHECK: `—`

### Owner private exam material update

- PERMISSIVE, {authenticated}, UPDATE
- USING: `((bucket_id = 'exam-materials-private'::text) AND is_approved_owner())`
- WITH CHECK: `((bucket_id = 'exam-materials-private'::text) AND is_approved_owner())`

### Owner private exam material upload

- PERMISSIVE, {authenticated}, INSERT
- USING: `—`
- WITH CHECK: `((bucket_id = 'exam-materials-private'::text) AND is_approved_owner())`

### shadow_bundle_immutable_delete

- RESTRICTIVE, {authenticated}, DELETE
- USING: `((bucket_id <> 'exam-materials-private'::text) OR (name !~~ 'shadow-paper-intake/%/bundles/%'::text))`
- WITH CHECK: `—`

### shadow_bundle_immutable_update

- RESTRICTIVE, {authenticated}, UPDATE
- USING: `((bucket_id <> 'exam-materials-private'::text) OR (name !~~ 'shadow-paper-intake/%/bundles/%'::text))`
- WITH CHECK: `((bucket_id <> 'exam-materials-private'::text) OR (name !~~ 'shadow-paper-intake/%/bundles/%'::text))`

### shadow_bundle_no_anon_access

- RESTRICTIVE, {anon}, ALL
- USING: `((bucket_id <> 'exam-materials-private'::text) OR (name !~~ 'shadow-paper-intake/%/bundles/%'::text))`
- WITH CHECK: `((bucket_id <> 'exam-materials-private'::text) OR (name !~~ 'shadow-paper-intake/%/bundles/%'::text))`

### shadow_bundle_private_browser_reads

- RESTRICTIVE, {authenticated}, SELECT
- USING: `((bucket_id <> 'exam-materials-private'::text) OR (name !~~ 'shadow-paper-intake/%/bundles/%'::text) OR (( SELECT is_approved_owner() AS is_approved_owner) AND storage.allow_any_operation(ARRAY['object.list'::text, 'object.get_authenticated'::text, 'object.get_authenticated_info'::text])))`
- WITH CHECK: `—`

## Migration and rollback

The reviewed migration is [edexcel-production-storage-policy-review.sql](edexcel-production-storage-policy-review.sql). It adds five restrictive policies without changing the existing policies or `is_approved_owner()`. [edexcel-production-storage-rollback.sql](edexcel-production-storage-rollback.sql) removes only those five policies if a check fails. Rollback restores the baseline grants; it does not delete Storage files.

## Administrative synthetic-asset cleanup procedure

Storage objects must be removed through the Storage API, not by deleting rows from `storage.objects`, because metadata deletion leaves the underlying object behind. Before cleanup, verify that every object under `edexcel-import-intake/` is one of the recorded synthetic QA paths and that no examination material has been uploaded. Temporarily remove only `edexcel_intake_immutable_delete`, use an approved-owner session to remove the exact synthetic paths through the Storage API, then recreate that same restrictive DELETE policy from the reviewed migration. Verify that the paths are gone, all five policies are present, and authenticated DELETE remains denied for the intake prefix. If a permission test fails, use the rollback SQL after recording the failure and before any examination upload.

## Acceptance results, 5 December 2026

The reviewed five-policy restriction was applied to production. An initial migration-history write collided with a concurrent migration version after the explicit SQL transaction had committed. A subsequent migration verified and recorded all five policies. No baseline owner, teacher, shadow, or qualification policy or the approved-owner function was changed.

Two one-pixel synthetic PNG files were uploaded, one under each distinct series prefix. The approved-owner account downloaded both and matched both SHA-256 checksums. Anonymous, approved teacher, and unapproved account downloads were denied; teacher and unapproved uploads were denied. Duplicate create, owner overwrite, invalid path, and authenticated deletion were denied. The Storage API returned no error for the denied delete request, so deletion prevention was confirmed by subsequent owner readback and object metadata, not by that response alone.

An approved teacher successfully downloaded an existing, eligible November 2022 Edexcel question image. The initial November 2021 sample was ineligible under the pre-existing `eligible_edexcel_series` rule; its denial was expected. An approved owner downloaded five existing resources: an Edexcel question image, enhanced mapping intake, new-paper intake, qualification intake, and shadow-paper intake. The assessment table remained accessible; its 19 existing rows were unchanged. The new restrictive expressions evaluate to true outside `edexcel-import-intake/`, preserving existing Storage paths and publication controls.

For administrative cleanup, only the restrictive intake DELETE policy was temporarily removed, both exact synthetic paths were deleted via the Storage API, and the same policy was recreated. Final verification found five Edexcel policies, zero intake objects, zero November 2025/June 2026 paper or question records, and 19 existing assessments. The temporary synthetic account was deleted. No examination materials were uploaded.

Both batches remain separate and `publication_approved: false`. The Storage security gate is ready for a separately authorised private production staging run; this acceptance does not authorise publication, merger, or deployment.
