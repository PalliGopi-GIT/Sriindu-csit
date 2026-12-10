# AD-5 Release 2 capability inventory

Date: 9 December 2026
Branch: `staff/portal-redesign`
Scope: staff-facing management of the 14 catalogued collections plus site settings.
Evidence: `tests/staff/ad5.spec.ts`, `findings.txt` and the screenshots in this directory.

## Shared behaviour

- One schema-driven screen at `/staff/manage/[collection]` provides list, search,
  per-collection filters, sorting, pagination (25 rows), create, edit, workflow
  actions, audit detail and permission-checked permanent removal.
- Fields come from the Payload collection definition. System fields (`id`,
  timestamps, `_status`, versions and internal locks) are hidden. Publisher-only
  fields are filtered out for editors and faculty before the form is rendered.
- The server action re-checks the session, collection access, object scope,
  version token, workflow transition and reference checks. Hiding a control is
  never the only control.
- Editors and faculty see only records they created in versioned collections.
  Publishers and administrators see all records. The native Payload access rules
  remain the authority and were exercised through direct API attempts.
- Slug derivation happens on create only. A partial update never rewrites an
  existing slug.
- `saveRecord` rejects `next: 'published'`. Publishing remains exclusive to
  `/staff/review`, which applies verification and media-approval gates.
- Permanent deletion is administrator-only, refuses self-deletion, and scans
  every managed collection and draft version for references before deleting.
- Audit entries are append-only. The portal exposes a read-only list and detail,
  not an edit or delete path.

## Collection inventory

| Collection | Who can open | Authoring and editing | Publication and public destination |
| --- | --- | --- | --- |
| Faculty directory | Editor, publisher, administrator; faculty through the linked profile flow | Editors create and edit their own drafts; publisher/admin edit all | Publisher/admin verify and publish. Published profiles get `/faculty/[slug]`; the published switch controls the original directory block. |
| Technical staff | Publisher, administrator | Publisher/admin create and edit | Publisher/admin publish. The staff switch controls the technical-staff list on the faculty page. |
| Achievements | Editor, publisher, administrator | Editor owns drafts; publisher/admin edit all | Publisher/admin verify and publish to `/achievements`. |
| Department pages | Editor, publisher, administrator | Editor owns drafts; publisher/admin edit all | Publisher/admin publish; shareable `/pages/[slug]` addresses. |
| Facilities | Editor, publisher, administrator | Editor owns drafts; publisher/admin edit all | Publisher/admin publish; facility detail pages. The four original infrastructure pages stay separate. |
| Academic resources | Editor, publisher, administrator | Editor owns drafts; publisher/admin edit all | Publisher/admin verify and publish. The resources switch controls the original resource lists. |
| Academic years | Publisher, administrator | Publisher/admin maintain reference data | Available to public API readers according to collection access. |
| Programs | Publisher, administrator | Publisher/admin maintain reference data | Public API reference data. |
| Regulations | Publisher, administrator | Publisher/admin maintain reference data | Public API reference data. |
| Subjects | Publisher, administrator | Publisher/admin maintain reference data | Public API reference data. |
| Companies | Publisher, administrator | Publisher/admin maintain verified data | Verified companies are available through the public API; the original placements page remains separately maintained. |
| Placement reports | Publisher, administrator | Publisher/admin maintain verified reports | Verified reports are available through the API; the original placements page remains separately maintained. |
| Staff accounts | Administrator only | Administrator creates named accounts, sets role/status/password; staff may update permitted own fields | Accounts are not public. Roles are explained in one line; the default is faculty. |
| Audit log | Any active staff member; results follow collection access | Read-only | Not public. Detail shows action, collection, record, actor, time and changed fields. |

## Controls verified in a browser

| Requirement | Evidence |
| --- | --- |
| Collection search, filters, sorting, empty state | Achievements search, category filter, workflow/verification filters, title sort and a no-match state. |
| Audit detail and filters | Read-only detail page; action, collection, actor, from and to filters; yesterday returns an empty state. |
| Role matrix, direct URLs and direct API | Editor, faculty, publisher and administrator menu/URL matrix; denied editor company writes, account creation, faculty updates and publisher account access. |
| Relationship pickers and private media | Editor saw their own pending media in the search picker and not another account's private media. |
| Rich text | Heading, paragraph formatting, linebreak, link URL, list item and an appended paragraph survived an in-place edit. Existing blocks were not replaced. |
| Accounts | Least-privilege account created; the new faculty user signed in; password and role fields behaved as configured. |
| Reference-checked deletion | Deletion was refused while a regulation referenced the record, then succeeded after the reference was removed. |
| Settings | Server validation, stale-version conflict, empty-collection warning with confirmation, stored clear of an optional field, and absence of the unused canonical URL field. |
| Workflow boundary | Submit and publisher approve were exercised through the review queue; the generic form never published directly. |
| Mobile and desktop layout | 1440 px and 390 px screenshots for lists, audit, rich text and settings; horizontal-overflow guard passed. |
| Automated accessibility | axe reported no serious or critical violations on the captured AD-5 screens. |

## AD-6 re-verification

Every capability above was re-verified on the final source by the AD-6 role/API matrix, the
staff regression suite, the Section 10 workflow and the clean-baseline parity gate. The results
are in `docs/audit/ADMIN-REDESIGN-VERIFICATION.md`.

## Known limits

- Screen-reader testing by a person was not performed in AD-6 and remains outstanding.
- The 10-minute lockout has no unlock UI; administrator-assisted recovery is the
  documented path.
- The relationship picker is a server-side lookup with a loading state; very
  large collections are capped by the existing query limits.
- Rich text edits text, formatting, link addresses and block order only. Adding
  new links, list types or embeds still needs the native CMS. Existing nodes are
  preserved.
- The raw Payload update remains last-write-wins under true concurrency; the
  portal's version token refuses a stale save, and that asymmetry stays recorded.
- No audit entry is written for media approval, and no album-level event date
  exists. Both are accepted scope limits, not hidden capabilities.
