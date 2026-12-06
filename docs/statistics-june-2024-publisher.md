# June 2024 Statistics Higher Paper 1: scoped publication

This implementation adds an approved-owner path for the audited June 2024 Pearson Edexcel GCSE Statistics Higher **1ST0/1H** archive only. **No Production migration, deployment or paper publication is part of this change.** The existing four-paper June 2025 RPC stays unchanged. The private writer now accepts this one additional paper behind a separate RPC; no new tables or permission policies are introduced.

Use **Account → Import exam papers → Review qualification pilot ZIP**. The canonical question/mark-scheme hashes and mapped parts must match the audited paper. Recreating the same ZIP from the workbook changes ZIP metadata, not the accepted content. Stage the ZIP privately, visually review all 10 groups (no bulk approval for this paper), save the owner review, and prepare the private destination images. Only a separate explicit publish click can write exam-paper/question rows.

The database checks the owner session, immutable review and current review pointer, the pinned content fingerprint, exact destination filenames, Storage checksums and sizes, and the 80-mark total. The existing transaction-level duplicate check and reviewed teacher-access policies apply. Staged material remains private.

## Verification and release

- Automated: `npx --no-install vitest run tools/qualificationJune2024Publication.test.ts` runs synthetic data against a disposable local Postgres-compatible database. Its fixture substitutes the audited fingerprint and image evidence only in the test process.
- Real-archive rehearsal: set `MQB_LOCAL_JUNE_2024_ARCHIVE` to the corrected, private June 2024 1H ZIP, then run `npx --no-install vitest run tools/qualificationJune2024Publication.test.ts tools/qualificationJune2024Client.test.ts`. The first test uses the migration unchanged; the second uses in-memory Storage and captures the client RPC. Do not commit the ZIP or put it into CI artifacts.
- Before release: apply the migration to the designated Supabase Test project and verify realistic Storage metadata, owner review staging and the test publication. Review the migration separately before applying to Production. Deploying the UI is not consent to publish a paper.
