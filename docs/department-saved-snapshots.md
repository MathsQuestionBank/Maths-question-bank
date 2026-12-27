# Native shared worksheet copies (draft, requires database migration)
This additive release introduces immutable snapshots of saved KS3/KS4 resources.
It does not generate PDFs, transfer ownership, write to the original resource, or
change existing PDF/Word/PowerPoint sharing. Existing uploads keep working even
if the new native snapshot table is unavailable.

From a personal resource choose Share a copy or drag to Department Resources.
Review the exact saved title and question count, select an existing department
folder, and explicitly confirm permission/no pupil personal information. The
database captures the owned saved revision and ordered question references
itself; stale sources are rejected. Sharing uses current approved-staff RLS.
The stored source ID, version and confirmation input are cleared before insert,
and only placement may be changed; publisher or owner may move/remove.

A colleague opens the native copy tile, then explicitly chooses Copy to my
account and open. This creates a new private account record before using the
existing builder and printable layout. Copying rechecks current question
availability; unavailable questions cannot silently disappear from the copy.
This is not a frozen PDF: source-bank corrections may change rendering.
Manual numbering review markers, image paths, private folders, shadow linkage
and targeted provenance are deliberately not copied. Numbering is rechecked
in the usual builder, which may request manual review; use the existing PDF
upload workflow if the precise finalized layout must remain frozen.

Migration 20261227190000_department_saved_snapshots.sql is draft only. Run
isolated database policy tests and approved teacher browser fixtures first;
verify on Test project, then install migration before releasing this UI.
