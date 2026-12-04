# Edexcel November 2025 and June 2026 private staging report

## Isolation and release status

Work remains on `codex/edexcel-2025-2026-import`. The two batches are under ignored `staging/edexcel-2025-2026/`; both have `publication_approved: false`. No new live paper or question rows, production Storage objects, deployment, merge, or changes to PR #168 or the forecasting branch were made. Local technical QA is not teacher or publication approval.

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

Separate local `private-staging-plan.json` files list 292 November and 312 June files: source PDFs, corrected PNGs and the two manifests per series. Every file was rehashed. The content-addressed remote prefixes are separate under the private `exam-materials-private` bucket. Both plans have `status: local-plan-only`. The prepared upload routine checks approved owner identity, creates without overwriting, reads every stored file back by SHA-256, resumes identical uploads, rejects conflicts and creates no selectable paper or question rows. It was tested only against an in-memory port. No production upload occurred.

The live private bucket and relevant tables have RLS. Approved teachers can read only image paths referenced by eligible question rows, so unregistered staging assets are not teacher-visible.

## Automated checks and release gates

The Windows filename case collision was resolved by renaming the dashboard module and checking its imports. TypeScript and production build pass. The unit and Chromium desktop/mobile browser suites exercise bank filters, search, Assessment Builder, multipart grouping, numbering, exports, saved assessments, grade performance, shadow assessments, similar questions and Insights. A separate local browser fixture loads one real corrected question/mark pair from every one of the 12 staged papers and verifies both series and tiers in the bank on desktop and mobile. Both local staging and mapping verifiers pass. Exact final test counts are in the accompanying task response after the final rerun.

Remaining gate: explicit owner approval before any remote upload, merge, deployment or publication. Fixture-based browser tests do not establish live visibility or a real Supabase publication round trip for these unpublished series. Technical checks confer no teacher approval.
