# Teacher hub

Use **Account** to open three areas:

- **Department Resources**: an explicit share of a PDF, DOCX or PPTX (up to 20 MiB). Categories include predicted papers, assessments, worksheets and mark schemes. Notes can link a paper with its separately shared mark scheme by title. The same shared folder also opens from KS3 Worksheets and KS4 Assessments. Nothing in personal assessments or KS3 worksheets is automatically shared.
- **Teacher Insights**: eligible past-paper entries by bank, with the latest question-record addition date, and Edexcel GCSE Maths historical frequencies. An inventory entry is not a full paper/image audit. The separate per-paper search and per-series question badge deliberately use their existing, different denominators.
- **Quick-start Guide**: short, linked instructions for common teacher tasks.

## Access

The deployment is a single department. It uses the existing manual staff approval gate on the UI and on data and storage. Don't use this as a cross-school library; add department membership and scoped policies before approving accounts from another department. The bucket is private, downloads use fresh authenticated requests to avoid cached permissions, and files are not embedded on pages. Uploaders can remove their own contributions; the owner can moderate any contribution. Removing a share first removes access for other teachers, then cleans up the object. If cleanup fails, the owner can use the Storage dashboard to reconcile orphan objects. A file already downloaded cannot be recalled.

Share only materials licensed for this audience, with no pupil information. Use an original practice paper rather than a locked or restricted official exam paper as the first library item.

## Release order and acceptance checks

1. Apply only the teacher-hub migration to MathsQuestionBank-Test first. The local SQL tests cover RLS and database behavior, and the Playwright tests use synthetic API fixtures; neither is a hosted Storage test.
2. In Test, share a synthetic PDF as an approved teacher, download as a second approved teacher, check that a pending or revoked account cannot browse or download, then remove it as the uploader and verify it is gone. Check owner moderation separately. Compare library and inventory counts with the Test data; verify that no private assessments or draft imports appear.
3. With release approval, apply the reviewed migration before deploying the frontend to Production. Check with an approved non-owner account first. Do not seed the early June 2027 paper until it is explicitly approved for staff sharing. No existing publication or personal-work policies are altered by the migration.

### Organising your own resources

Open **KS4 Assessments** or **KS3 Worksheets**. Personal folder cards show how many
private items they contain. Open a card to see its contents, or use **All
assessments/worksheets** to see everything. Drag an item by its grip to another
folder, or use that item's Folder menu on a phone or with a keyboard. Deleting a
KS3 folder returns its worksheets to Unfiled; it does not delete the worksheets.

Drop a PDF, DOCX or PPTX onto **Department Resources**, or into its sharing
form, to fill in a draft. If you drag a saved worksheet or assessment instead,
the sharing form fills in its details; attach an exported copy. Nothing is
posted until you confirm you have permission and choose **Share with department**.
Moving a saved resource between personal folders never posts it to the department.

Deployment: apply `20261208090000_private_ks3_worksheet_folders.sql` before deploying
the new client. It adds a nullable worksheet folder reference and leaves existing
worksheets intact and Unfiled.
