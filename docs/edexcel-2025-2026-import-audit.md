# Edexcel November 2025 and June 2026 import audit

## Scope and isolation

Work is on `codex/edexcel-2025-2026-import`, based on `origin/main`. The separate forecasting branch and PR #168 were not changed. Source files and generated crop proposals are in the ignored `staging/edexcel-2025-2026/` directory. November 2025 and June 2026 have separate batch manifests, each with `publication_approved: false`. No new `exam_papers` or `questions` rows and no Supabase Storage assets were created.

The live baseline queried before staging was 90 original papers, 15 series, 7,200 marks, with every existing paper totalling 80 marks.

## Source and mapping checks

Both supplied ZIPs contain exactly the expected 1F, 2F, 3F, 1H, 2H and 3H paper/mark-scheme pairs. All 24 PDFs have valid signatures, readable pages, and matching 1MA1 paper codes on their covers. SHA-256 checksums are recorded in each batch. The two updated Pearson grids cover both series. The Foundation workbook stores series as text; the Higher workbook stores them as Excel dates. Their percentage columns are on a second header row.

| Series | Papers | Foundation parts | Higher parts | Complete questions | Marks |
| --- | ---: | ---: | ---: | ---: | ---: |
| November 2025 | 6 | 124 | 90 | 139 | 480 |
| June 2026 | 6 | 126 | 89 | 149 | 480 |

All 12 grid paper totals are exactly 80 marks. Within each paper, question numbers are contiguous and part labels are unique. All 288 printed `Total for Question` statements were found by PDF.js and matched the grid's whole-question marks. The grids have historical percentages for Foundation Grades 1–5 and Higher Grades 3–9. Unavailable grades remain null. Seven source skill labels combine Pythagoras and Trigonometry and are flagged for classification review.

The June 2026 Paper 1 filenames and covers say May 2026. Staging therefore records `2026-05-01` as the conservative start of that series for prediction-cutoff filtering; November 2025 records `2025-11-01`. A forecast with a cutoff on or before the start of a series must exclude that whole series. The forecasting engine and its predictions were not edited.

## Import pipeline findings

- `NewExamPaperImporter` privately archives source PDFs; `StagedPaperReview` and `PaperExtractionReview` create and review crops; `publishReviewedPaper` uploads images and calls an atomic 80-mark publication RPC.
- The prior `EnhancedMappingImporter` expected a different normalized workbook schema and only read Grades 1–5. This branch adds support for the supplied Pearson workbook layout, date cells and Grades 1–9. It retains missing values as null and flags combined Pythagoras/Trigonometry labels.
- The existing mark-scheme anchor search could mistake a leading number in the answer column for the next question. This branch limits marking anchors to the question-number column; the real supplied PDFs still yield all 288 mark-scheme starts.
- The browser review and publication model stores only one page per complete question and mark scheme. The local proposal renderer can combine multiple source-page segments, but those images are **unapproved staging evidence** and are not yet integrated into the owner publication path.
- The repository's older `docs/v15-atomic-reviewed-paper-publication.sql` shows `g1`–`g5` only, but a direct read-only check of the live `publish_reviewed_exam_paper` definition confirmed that it already writes `g6`–`g9`. No production schema or function change is needed for these grades; a publication rehearsal must still verify the values end to end.

## Image and asset QA

The local renderer created one question PNG and one mark-scheme PNG per complete question: 278 images for November and 298 for June. Each image has a SHA-256 checksum, source page segments, dimensions and a sampled ink ratio in the crop manifest. The independent verifier checks these files against the manifest, opens every PNG, checks dimensions and rejects blank or near-blank images. Source PDFs and grids are also checked against their original checksums. It refuses conflicting replacements on repeat staging.

The final local verification report passes: 576 PNGs open with matching hashes, recorded dimensions and nonblank ink; 288 printed whole-question totals match the grids; no source or cropped-image hash is duplicated. It flags nine multi-page question crops and eight multi-page marking crops in November, plus two and eleven respectively in June. These are focused review cases, not proof of an error.

The generated `staging/edexcel-2025-2026/review-gallery.html` shows all 288 question and mark-scheme pairs and opens on 46 focused review cards (multi-page crops, combined Pythagoras/Trigonometry labels, and final marking boundaries). The image QA does **not** prove every crop's semantic boundary or that every diagram and marking row is complete. Sample visual inspection found and corrected previous-page, next-page-header and answer-column-anchor errors. No crop has been marked teacher approved.

## Security and live-bank checks

The live `exam-materials-private` bucket is private. Its owner upload/read policies require `is_approved_owner()`; the approved-teacher read policy reaches only storage paths already referenced by question records. All relevant `public` and `storage` tables have RLS enabled. Since these batches remain local and create no question rows, teachers cannot see them through the bank. The existing unique index prevents duplicate paper identities at publication, and the local staging scripts verify file hashes before reuse.

## Tests and remaining gates

The full unit suite passed: 597 tests in 62 files using `vitest run src --no-cache`. The cache flag avoids a write-permission error from this worktree's linked dependencies. The local source and image verifier passed. A full TypeScript build is blocked by the pre-existing case-only collision between `QuestionBankInsights.ts` and `questionBankInsights.ts` on Windows; it is unrelated to this import branch.

Before publication: review multi-page and final marking crops; connect reviewed multi-page PNGs to the owner publication path with embedded numbering geometry; verify `g6`–`g9` end to end in a nonpublic rehearsal; check multipart dependencies where separate use is contemplated; run numbering, student/teacher/mark-scheme exports, search, Insights and forecast-cutoff integration checks. Publication, production deployment and merge require explicit owner approval.
