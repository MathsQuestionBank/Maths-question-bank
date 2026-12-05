# Qualification pilot publication gate, 5 December 2026

The corrected private ZIP is `64cb428d584f6bb9eccda220630e5874279c8a11045e2552a8f4304b01932e49`. The production staging path contains its 132 PNGs and manifest. The older bundle remains separate. Neither bundle has an owner review object in production. No pilot paper is currently published in production or test.

The test Supabase project `pyetsddztbxjmwdnqbnm` has the secure publication function and owner-review and teacher-read policies from the three `20261204` migrations. The production database has **not** received these migrations. The browser publication flag remains false. The existing seven-argument GCSE Maths publication function was left unchanged.

The four-paper pilot function is pinned to the corrected bundle SHA above. The older staged ZIP cannot pass client preflight or the database publication gate.

Test SQL executed with `SET LOCAL ROLE authenticated` and the test project's approved owner or approved department member claim. The claims were simulated inside rolled-back transactions; these are database authorization tests, **not** a live JWT or Storage API test.

- A department member was denied publication and denied review-object insertion. The approved owner could insert a private review-object row in a rolled-back transaction. The private helper function is not executable by `authenticated`.
- The corrected manifest's four-paper payload (66 groups, 134 parts, 320 marks) inserted all four papers and returned four IDs in one rolled-back test transaction. Repeating it in the same transaction was rejected as a duplicate.
- Removing one image object from the fourth paper caused publication to fail with **zero** qualification papers and **zero** qualification questions left in the transaction.
- A changed review byte stream, a changed latest review-progress pointer, one unapproved review entry, and a changed mapped topic were rejected. The database checks the saved review object's Storage ETag and size against the supplied exact bytes, its SHA-256 named path, the latest progress pointer, owner and bundle identity, all 66 approvals, image SHA-256 names, and every mapped part.
- An approved teacher could see two rolled-back reviewed test questions and their two referenced private images, including an older Statistics series; an unreviewed question and its image were hidden. This confirms that the GCSE Maths retention window is not imposed on Statistics. All synthetic rows were rolled back.
- The full local unit suite passed (715 tests), the production build passed, and the full browser suite passed (104 tests; 18 intentional skips). The browser test used real corrected ZIP images with mocked private-storage responses; it did not authenticate to live Supabase.

## Authenticated real-image rehearsal, 5 December 2026

An isolated, temporary Auth identity was created only in the test project. It signed in through Supabase Auth with a publishable key; `auth.getUser()` and `is_approved_owner()` confirmed its genuine JWT and approved owner profile. The test harness did not use a service-role key or a production JWT.

- Uploaded all 132 actual corrected PNGs to private test Storage and downloaded each to verify its SHA-256. Saved and read back the manifest, immutable owner review, and latest review pointer. The owner review contained all 66 groups, their full part mappings and image hashes, the corrected bundle hash, and explicit test approvals.
- Copied all 132 images from staged private paths to private publication paths. Each source and destination download matched the manifest hash. This exercised real Storage bytes, not synthetic `storage.objects` rows.
- An altered mapping, an unapproved publication item, and changed review bytes were rejected through the authenticated RPC. Removing a destination image in the fourth paper rejected the entire bundle; a database query immediately afterward found zero June 2025 pilot papers. The removed image was restored from the verified source.
- With the same JWT but its owner profile temporarily unapproved, the RPC and a private staged-image download were both denied. The profile was restored only for the successful rehearsal and cleanup.
- The authenticated RPC published four test papers. Database verification found 66 distinct parent groups, 134 part rows, 320 marks, and 132 distinct image paths; every part recorded the fixture owner and review path. A second publication call was rejected as a duplicate.
- The fixture signed out. Its 267 private Storage objects were deleted through the owner Storage API. Scoped database cleanup removed its 134 questions and four papers. The temporary Auth identity, profile, sessions, refresh tokens and fixture-only delete policy were removed. A final test query found zero of each.

After the rehearsal, the unit suite passed (715 tests), TypeScript passed and the Vite production build passed. The full browser suite passed against that build (103 tests, 19 skips). The browser suite uses mocked private-storage responses for the real-archive UI test; the authenticated test-project Storage and RPC results above cover the live API path.

Remaining release gates: review and deploy the secured code and production SQL, have the existing owner save explicit approval of the corrected bundle, and verify assessment/PDF output against published private resources. Keep `PILOT_PUBLICATION_ENABLED=false` until owner approval and production readiness are confirmed.
