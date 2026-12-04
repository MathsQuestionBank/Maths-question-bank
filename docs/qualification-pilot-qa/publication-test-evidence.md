# Qualification pilot publication gate, 4 December 2026

The corrected private ZIP is `64cb428d584f6bb9eccda220630e5874279c8a11045e2552a8f4304b01932e49`. The production staging path contains its 132 PNGs and manifest. The older bundle remains separate. Neither bundle has an owner review object in production. No pilot paper has been published in production or test.

The test Supabase project `pyetsddztbxjmwdnqbnm` has the secure publication function and owner-review and teacher-read policies from the three `20261204` migrations. The production database has **not** received these migrations. The browser publication flag remains false. The existing seven-argument GCSE Maths publication function was left unchanged.

Test SQL executed with `SET LOCAL ROLE authenticated` and the test project's approved owner or approved department member claim. The claims were simulated inside rolled-back transactions; these are database authorization tests, **not** a live JWT or Storage API test.

- A department member was denied publication and denied review-object insertion. The approved owner could insert a private review-object row in a rolled-back transaction. The private helper function is not executable by `authenticated`.
- The corrected manifest's four-paper payload (66 groups, 134 parts, 320 marks) inserted all four papers and returned four IDs in one rolled-back test transaction. Repeating it in the same transaction was rejected as a duplicate.
- Removing one image object from the fourth paper caused publication to fail with **zero** qualification papers and **zero** qualification questions left in the transaction.
- A changed review byte stream, a changed latest review-progress pointer, one unapproved review entry, and a changed mapped topic were rejected. The database checks the saved review object's Storage ETag and size against the supplied exact bytes, its SHA-256 named path, the latest progress pointer, owner and bundle identity, all 66 approvals, image SHA-256 names, and every mapped part.
- An approved teacher could see two rolled-back reviewed test questions and their two referenced private images, including an older Statistics series; an unreviewed question and its image were hidden. This confirms that the GCSE Maths retention window is not imposed on Statistics. All synthetic rows were rolled back.
- The full local unit suite passed (715 tests), the production build passed, and the full browser suite passed (104 tests; 18 intentional skips). The browser test used real corrected ZIP images with mocked private-storage responses; it did not authenticate to live Supabase.

Remaining release gates: an authenticated test-project Storage API copy and byte-for-byte readback of actual images, a real JWT-backed four-paper publication and rollback rehearsal, the approved owner's saved review of the corrected bundle, and assessment/PDF verification against published private resources. The synthetic Storage rows above do not contain image bytes and cannot satisfy those gates. Keep `PILOT_PUBLICATION_ENABLED=false` until they pass.
