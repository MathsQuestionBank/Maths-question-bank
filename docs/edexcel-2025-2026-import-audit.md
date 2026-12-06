# Edexcel November 2025 and June 2026 private staging report

## Isolation and release status

Work remains on `codex/edexcel-2025-2026-import`. The two batches are under ignored `staging/edexcel-2025-2026/`; both have `publication_approved: false`. No new live paper or question rows, production Storage objects, production deployment, merge, or changes to PR #168 or the forecasting branch were made. Pushing the import branch triggered an automatic Cloudflare Pages preview. Local technical QA is not teacher or publication approval.

The live baseline checked before staging was 90 papers, 15 series and 7,200 marks. Future publication of these two batches would make 102 papers, 17 series and 8,160 marks.

## Source and mapping integrity

Both supplied ZIPs contain the expected six paper and six mark-scheme PDFs. All 24 PDFs were source-hashed and checked against their cover paper codes. Every paper has exactly 80 marks. All 288 printed whole-question totals match their mapped parts. No mapped part or complete question identity is missing or duplicated.

| Series | Paper | Questions | Parts | Marks |
| --- | --- | ---: | ---: | ---: |
| November 2025 | 1F | 27 | 42 | 80 |
| November 2025 | 2F | 26 | 39 | 80 |
| November 2025 | 3F | 23 | 43 | 80 |
| November 2025 | 1H | 22 | 28 | 80 |
| November 2025 | 2H | 21 | 27 | 80 |
| November 2025 | 3H | 20 | 35 | 80 |
| June 2026 | 1F | 27 | 42 | 80 |
| June 2026 | 2F | 27 | 42 | 80 |
| June 2026 | 3F | 29 | 42 | 80 |
| June 2026 | 1H | 22 | 30 | 80 |
| June 2026 | 2H | 22 | 28 | 80 |
| June 2026 | 3H | 22 | 31 | 80 |

November 2025 totals 139 questions, 214 parts and 480 marks. June 2026 totals 149 questions, 215 parts and 480 marks. June 2026 Paper 1 source covers say May 2026, so the conservative whole-series prediction cutoff date is `2026-05-01`; November 2025 uses `2025-11-01`. A historical forecast must exclude a series whose start date is on or after its prediction cutoff. The forecasting engine and frozen predictions were not edited.

## Crop QA and multi-page implementation

The staging verifier passes for all 576 PNGs: 278 November and 298 June. It checks source PDF and image hashes, dimensions, nonblank ink, ordered source segments, boundaries, marks and duplicate hashes. The superseding package supplied 38 replacements (16 November, 22 June). Ten further source-backed local repairs were made, including restoring three continuation mark schemes and June 2026 3H Q19's clipped heading and first row. Earlier corrected question crops for November 2025 3H Q18 and June 2026 3H Q10 include their missing opening content.

The final set has 11 multi-page question crops and 22 multi-page mark-scheme crops. The latter exceeds the original 19 because additional marking rows were found on continuation pages for November 2025 2F Q26, November 2025 2H Q21 and June 2026 3H Q22. The regenerated offline gallery contains all 288 question/mark pairs. Fifty cards carry technical or classification review labels, including the original 46 focused cases. These labels are review aids, not approvals. No specific remaining crop boundary requiring teacher judgement was identified. Final owner review and publication approval remain outstanding.

The owner review editor now handles ordered page segments through crop editing, preview, saved review state, PNG generation and numbering metadata. Single-page reviews remain compatible. Existing assessment pagination handles tall images and multipart groups.

## Classification and multipart dependencies

The seven combined source labels were checked against the source questions and marking methods and corrected at mapped-part level. Pythagoras and Trigonometry remain separate searchable skills under Geometry. The two circumference/coordinates problems retain Pythagoras as the assessed method; accepted trigonometric alternatives are preserved in the marking source rather than mislabelled as the primary assessed skill. A scan of both grids found no other combined labels.

The direct spreadsheet audit found 429 unique mapped parts in 288 complete questions. There are 105 multipart groups containing 246 parts, and 183 single-part questions. No multipart group mixes a bare whole-question row with lettered rows. The Assessment Builder expands selection of any part to the complete parent question, preserving shared diagrams, introductions and earlier-answer dependencies. Saved assessments use the same expansion; individual dependent parts cannot become incomplete assessments through this path.

## Historical grade performance

Direct XLSX XML verification found 2,503 valid non-null historical values. Foundation grades 1–5 each contain 250 values. Higher grades 3–9 each contain 179 values, including grades 6–9. The importer converts Excel fractions to percentages once, retains unavailable grades as null and serializes all grades 1–9 for publication. A previous read-only inspection of the live publication RPC confirmed `g6`–`g9` support. This was not a real publication rehearsal. Existing chart and grade-boundary tests passed with Higher examples and missing values.

## Secure, resumable private staging preparation

Separate local `private-staging-plan.json` files list 292 November and 312 June files: source PDFs, corrected PNGs and the two manifests per series. Every file was rehashed. The content-addressed remote prefixes are separate under the private `exam-materials-private` bucket. Both plans have `status: local-plan-only`. The prepared upload routine checks approved owner identity, creates without overwriting, reads every stored file back by SHA-256, resumes identical uploads, rejects conflicts and creates no selectable paper or question rows. It passed in-memory tests and the representative nonproduction Storage rehearsal below. No production upload occurred.

The live private bucket and relevant tables have RLS. Approved teachers can read only image paths referenced by eligible question rows, so unregistered staging assets are not teacher-visible. The prepared upload routine was subsequently exercised with representative files in the isolated test project; no production upload occurred.

## Automated checks and release gates

The Windows filename case collision was resolved by renaming the dashboard module and checking its imports. TypeScript and production build pass. The unit and Chromium desktop/mobile browser suites exercise bank filters, search, Assessment Builder, multipart grouping, numbering, exports, saved assessments, grade performance, shadow assessments, similar questions and Insights. A separate local browser fixture loads one real corrected question/mark pair from every one of the 12 staged papers and verifies both series and tiers in the bank on desktop and mobile. Both local staging and mapping verifiers pass. Exact final test counts are in the accompanying task response after the final rerun.

Remaining gate: explicit owner approval before production remote upload, merge, deployment or publication. Fixture-based browser tests do not establish live visibility or a real Supabase publication round trip for these unpublished series. Technical checks confer no teacher approval.

## Nonproduction technical acceptance, 5 December 2026

Draft [PR #177](https://github.com/MathsQuestionBank/Maths-question-bank/pull/177) points to `5ace480` on the import branch. Its public diff contains code, tests and documentation, with no new source PDFs, spreadsheets, crops or local staging files. The PR currently reports a merge conflict against `main`, and no GitHub Actions build was recorded for its head. The branch push did trigger an automatic Cloudflare Pages preview. No merge or production deployment was requested or performed.

The separate Supabase project MathsQuestionBank-Test (`pyetsddztbxjmwdnqbnm`) was used for the Storage rehearsal. Its existing private bucket lacked an effective owner grant for the Edexcel intake paths. Four narrowly scoped Storage RLS policies were added in the test project only: approved-owner SELECT and INSERT, plus authenticated UPDATE and DELETE restrictions for those paths. The bucket remains private. A synthetic PNG was uploaded first. Its owner readback SHA-256 matched; anonymous download, duplicate create and overwrite were denied. An approved ordinary teacher could neither download nor upload an intake asset. Both that teacher and an anonymous client were denied downloads of the two actual staged examination crops.

One corrected question PNG from each series was then staged in distinct content-addressed prefixes with the production staging routine. Remote readback hashes matched both local manifests. A simulated lost upload response was recovered by readback, and an identical rerun performed no new uploads. A direct duplicate upload was denied. The test project retained its original 11 question rows, one paper and two assessments. Five private intake objects remain there for audit; no searchable paper or question row was created. The temporary test login and identity were deleted, and its ignored local credential file was removed. This representative round trip does not certify a full 604-file remote upload or publication.

A clean archive of `5ace480` was built in Linux containers without source or staging materials. Node 20 ran 599 unit tests but could not load the spreadsheet importer suite because the current Supabase dependency requires a native WebSocket available with Node 22. With Node 22, all 602 unit tests and the TypeScript/Vite production build passed. The local GitHub Actions workflow has been updated to Node 22; this correction is held locally pending a safe push because another branch push would trigger a Cloudflare preview. The temporary Linux build directory was removed.

Read-only inspection of the separate forecasting branch found that its history filter requires source series dates strictly before the prediction cutoff. Thus November 2025 and June 2026 are excluded at or before their respective dates; no forecasting code or frozen predictions were changed. The test-only private assets cannot enter forecast history because they have no question rows.

Private production staging is still gated: its Storage policies have not been changed or exercised, and the test-project grant must not be assumed to exist there. Both local batch plans remain unapproved. The PR merge conflict and absent GitHub Actions run remain GitHub acceptance items; the independent clean Linux build establishes build compatibility for `5ace480`.

## Main branch integration, 5 December 2026

The import branch was merged locally with `main` at `95cc3b2` (126 commits beyond their common ancestor). Conflicts in the Question Bank, Insights filename, mapping importer, multi-page extraction/review, and publication paths were resolved. Main's qualification-aware imports, shadow workflows, access controls, and newer assessment functionality were retained. Its `QuestionBankInsightsView.tsx` is byte-identical to the import branch's `InsightsDashboard.tsx`; the former is used to avoid a Windows filename collision. The mapping importer retains Edexcel part-level corrections and grades 1–9 while also accepting main's Statistics and Further Mathematics formats. Ordered crop segments and main's page-range crops both remain supported. Publication serializes grades 1–9, including Higher grades 6–9.

The resolved Git tree passed 723 unit tests and TypeScript plus a production Vite build in a clean Node 22 Linux container. The Windows build passed. The full desktop/mobile browser suite passed 105 tests with 19 intentional skips. The local Edexcel fixture needed a qualification field because main now scopes question queries by qualification; both affected browser tests passed after that fixture correction. All 13 CI Python audit tests passed on the clean Git archive, and the synthetic shadow ZIP browser check passed on desktop and mobile. The staging verifier again passed all 12 papers, 576 images, 429 mapped parts, and 960 marks. No examination-content corrections were required.

The production `exam-materials-private` bucket was audited read-only and is private. Existing approved-owner SELECT/INSERT grants cover it; the teacher SELECT policy requires a matching question image path, so the unpublished intake assets have no teacher path. [The policy review draft](edexcel-production-storage-policy-review.sql) adds restrictive intake-path checks and immutability without broadening existing grants. It is documentation only and has not been applied. The storage round trip was not repeated because the staged upload routine and test-project policies did not change during conflict resolution.

[Cloudflare Pages supports `.node-version`](https://developers.cloudflare.com/pages/configuration/build-image/); the branch pins Node 22 so preview builds use the tested runtime even on an older Pages build image. No Edexcel source PDF, spreadsheet, crop image, local staging manifest, or credential is tracked by Git. The code-only Git archive and Vite `dist` output were checked for those materials. The two ignored batches remain separate with `publication_approved: false` and `local-plan-only` plans. No production Storage or database policy was changed.
