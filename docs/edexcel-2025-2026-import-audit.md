# Edexcel GCSE Maths November 2025 and June 2026 — Import audit and safety gates

Status: **Audit complete; extraction and remote staging not yet started.** This branch must not be merged or deployed without the owner's explicit approval.

## Scope

- November 2025: 1F, 2F, 3F, 1H, 2H, 3H (6 x 80 = 480 marks)
- June 2026: 1F, 2F, 3F, 1H, 2H, 3H (6 x 80 = 480 marks)
- 24 source PDFs (12 papers and 12 mark schemes) plus 2 enhanced skills mapping XLSX files
- Two independent private intake batches; no searchable questions or exam_papers created before approval.
- Preserve the forecasting evaluation/validation split. No modifications to PR #168 or feature/exam-forecast-engine.

## Repository audit (main at 8e2d5308662a34ab944e4f05b255f26ac510077d)

Existing components:
- `src/NewExamPaperImporter.tsx`: owner-gated, private, no-overwrite source-PDF archival; validates basic paper identity and a registered-paper lookup. It is per-paper, not a resumable batch uploader.
- `src/EnhancedMappingImporter.tsx`: XLSX parsing, paper matching, topic/skill/AO/spec/marks/grade 1–5 columns, duplicate warning. Uses a Foundation-named sheet preference and should be checked against updated Higher sheets.
- `src/StagedPaperReview.tsx` and `src/PaperExtractionReview.tsx`: read private source PDFs, match mapping rows, suggest crops, save review state, manual question-level approvals, and finally publish via RPC.
- `src/paperExtraction.ts`: heuristic question and mark-scheme anchors, fallback proposals, single `Slice={page,top,bottom}` per question and mark. Not adequate by itself for multi-page questions/mark schemes.
- `src/paperPublication.ts`, `src/publishReviewedPaper.ts`, `docs/v15-atomic-reviewed-paper-publication.sql`: enforce review and 80 marks at publication, check duplicates, owner and private assets.
- `src/ZipImporter.tsx`: V6.2 recovery, not an appropriate bulk importer for these two new series.
- `docs/private-shadow-zip-staging.md`: resumable hashed private ZIP intake applies to *shadow* papers, not original papers. Its no-overwrite and checksum ideas can be reused, but do not reuse shadow-specific DB identities or publication semantics.

## Gaps to resolve before bulk staging

1. Source supply: verify all 24 PDFs and two mapping XLSXs, exact filenames, checksums and per-series manifests. These files are **not** committed to Git and have not been accessed in this audit.
2. Separate batch staging state with idempotent retry and content-hash verification. Existing original-paper uploader lacks batch manifest/hash reconciliation.
3. Confirm updated Foundation and Higher mapping workbooks parse, including row grouping, missing grade percentages (must remain null), and all six paper identities per series.
4. Ensure multi-page question and mark-scheme crops are represented without truncation, with complete question/part and numbering provenance.
5. Add non-visual QA: source/question/mark-scheme reference reconciliation, question sequence, part completeness, 80 marks per paper, 480 per series, duplicates, page coverage, empty/clipped-suspect images, private storage, and classification conventions.
6. Run relevant unit, integration and browser checks in a test environment, including sequential/advanced numbering, export paths, mark-scheme-only export, multipart dependency, Find Similar, Exam Trends and Crossover Skills. Browser/display validation cannot be claimed solely from unit tests.
7. Avoid treating a saved review or extracted crop as teacher approval. Flag genuinely ambiguous cases for human review and keep publication behind explicit owner authorization.
8. Forecast data cutoff must apply to source chronology, not the date the new papers were imported. Retain November 2025 as evaluation and June 2026 as held-out validation.

## Approval boundaries

- Safe to prepare code/tests and create private draft manifests on this branch.
- Do not merge into main, deploy to Cloudflare Pages, publish exam_papers/questions, or alter the forecasting branch or frozen prediction artifacts without explicit approval.
- Do not claim Supabase database/storage inspection or remote staging until authenticated read/write operations are actually verified.
- Note: a database migration would also require explicit production deployment review.

## Suggested verification

`npm test`, `npm run build`, and targeted `paperExtraction`, `paperPublication`, `examCrossover`, `examFrequency`, `questionSkillSearch`, export and browser tests, plus new import-batch fixtures.

## Expected expansion only after approval and successful import

90 -> 102 original papers; 15 -> 17 series; 7,200 -> 8,160 available marks. These are targets, not currently verified database counts.
