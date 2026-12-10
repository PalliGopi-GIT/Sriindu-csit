# Staff portal delivery record

The owner supplied [the master plan](ADMIN-PORTAL-MASTER-PLAN.md) on 8 December. The starting point is `ce503d8` on `upgrade/v2`. Implementation uses the separate `staff/portal-redesign` branch. The public Staff Login link still opens the native CMS.

## Capability map

| Content or action | Current authority | Portal destination and package |
| --- | --- | --- |
| Sign in, sign out, recovery instructions and account details | Named active staff; Payload authenticates and locks accounts | AD-1 login, help and account screens; password editing links to the existing self-service screen |
| Department activity | Publisher/admin can review all; editor sees own; faculty sees linked profile | AD-1 dashboard with scoped counts and links to native records |
| Files, captions, credits, posters, consent notes | All active staff can upload; owners can edit own private files; only publisher/admin approve consent and visibility | AD-2 media library, picker, resilient upload queue and explicit bulk review |
| Albums, covers, ordering, captions, credits and listing | Editor creates and edits own drafts; publisher/admin approve, return, archive and restore | AD-3 album editor, step saves, staff preview and review queue |
| Notices and events | Editor authors; publisher/admin approve; notices have expiry | AD-4 daily publishing screens |
| Own faculty profile | Faculty edits linked record and submits; publisher/admin verify and publish | AD-4 self-service; institutional linking managed by authorized staff |
| Faculty directory | Editors can create, update own; publisher/admin manage and verify | AD-5 people management |
| Technical staff | Publisher/admin manage | AD-5 staff directory |
| Achievements, pages, facilities, resources | Authoring scoped by owner, publication by publisher/admin; resources need verification; achievements also require verification | AD-5 content lists and editors, with target visibility per record |
| Academic years, programs, regulations, subjects | Publisher/admin maintain public reference data | AD-5 academics |
| Companies and placement reports | Publisher/admin maintain verified data | AD-5 placements with a notice about the restored public placements page |
| Site settings | Admin edits; selected collections feed their respective public views only when enabled | AD-5 configuration and empty-collection checks |
| Named accounts and role assignments | Admin manages others; staff may update permitted own fields | AD-5 account administration |
| Audit history | Scope follows collection access; no user edits history | AD-5 audit reader |
| Permanent removal | Admin only, subject to reference checks | AD-5 guarded action; test fixtures here are retained in isolation |
| Native CMS and staff preview | Existing per-collection and object rules | Available during transition; preview sign-in and return paths still use the CMS |

The detailed field and role inventory is in [the native admin audit](../audit/ADMIN-PORTAL-AUDIT.md). All staff-facing data reads in this slice resolve the current user on the server and apply collection access. The portal has no schema, auth provider or privileged write endpoint of its own.

## Decisions and dependencies

- AD-0 uses an empty password-protected loopback PostgreSQL 17 database migrated with the existing application migrations, and a dedicated private Neon bucket on the existing free development project. The site and provider credentials are never copied into screenshots.
- To edit a published album revision, request a draft save of the content fields. Explicitly setting the workflow status to draft requests a different transition and can be denied. Verify both anonymous and authorized draft reads.
- During AD-1, dashboard and account links take staff to functioning native operations. Queue actions, the five-step editor, cross-collection review submission times, upload retry reconciliation and native replacement are later deliverables.
- A pre-save timestamp comparison alone cannot guarantee concurrent updates are atomic. AD-3 must verify a conditional write under contention. If the existing API cannot guarantee this, record the protected-backend change for owner approval.
- Large uploads beyond the hosting request limit, audit entries for media approvals, an album-level event date, email recovery, session revocation and MFA require separate decisions. The portal must not advertise them as implemented.
- The 25-photo phone/desktop workflow is a release acceptance test. AD-0's single small photo proves the storage and revision boundary only.

## Progress

| Package | Status | Evidence |
| --- | --- | --- |
| AD-0 | **Done** | Isolated upload, publisher approval and published-revision spikes passed |
| AD-1 | **Done, owner approved** | 6/6 browser tests, 45/45 visuals, 51/51 interactions, screenshots reviewed |
| AD-2 | **Done, verification passed** | 11/11 combined browser tests, 10 screenshots, axe and 390 px checks; full suite teardown error recorded |
| AD-3 | **Done, verification passed** | 6/6 AD-3 browser tests; full suite 17/17 in 5.9 min; 16 screenshots; axe clean; published-edit isolation proven |
| AD-4 | Done | Five saved browser workflows at `28ccf82`, plus a fresh production-build regression covering dashboard navigation, notice field preservation and editor controls |
| AD-5 | **Done, verification passed** | 8/8 AD-5 browser tests in 1.0 min; production build and smoke passed; 16 screenshots; axe clean; capability inventory written |
| AD-6 | **Done, ready for owner acceptance** | 35/35 staff browser tests on the final source; 138/138 Vitest; 51/51 interactions and 45/45 visuals on the clean baseline; axe and keyboard on 43 screens; screen-reader testing outstanding |

**AD-1 delivered:** branded sign-in, password help, role-scoped dashboard, account screen, staff-only shell, sign-out, noindex layout, disabled and locked account handling. The final isolated run passed on 8 December. Any later changes must keep the 45 visual comparisons and 51 interaction assertions at their approved values.

**AD-2 delivered:** browser-prepared photo uploads with alt text, bounded concurrency, per-file and overall progress, cancel, retry and safe de-duplication; a real 429 pause and resume; the media library with search, filters, grid/list, previews and used-in; metadata editing; publisher bulk approval that reports failures individually; admin-only permanent deletion blocked while a record references the file. The final isolated run passed 11/11 browser tests in 5.6 minutes. Full evidence, leftover rows and limitations are in the verification document.

**AD-3 delivered:** the five-step gallery album editor (details, media, arrange, preview, submit) with server-saved drafts at every step; cover selection, caption, credit and ordering; video poster and captions; the cross-type review queue with submitter and submission time read from the audit log, a detail page that shows the currently live version beside the draft revision, approval, return-with-note and archive/restore. Editors may only edit their own albums, and the update rule is enforced by the existing access policy rather than by hiding buttons. Proven: editing a published album's title, captions, order and cover changes nothing publicly until a publisher approves, then every change appears. The stale-save guard refuses a stale version token; the raw backend update is last-write-wins, which is recorded as a known limit rather than hidden.

**AD-5 delivered:** the schema-driven management route for all 14 catalogued collections, including per-collection filters, sorting, empty states, create/edit forms, relationship pickers scoped to the real session, in-place rich-text editing that preserves existing Lexical nodes, workflow submit/archive/restore, reference-checked administrator deletion, account administration, a read-only audit detail with action/collection/actor/date filters, and validated settings with stale-version and empty-collection protection. Publishing remains exclusive to the review queue. The isolated suite passed 8/8 browser tests in 1.0 minute after a production build and route smoke check; axe found no serious or critical violations, 16 screenshots were inspected at 1440 and 390 px, and the written capability inventory is `docs/audit/staff-ad5/capability-inventory.md`.

**AD-6 delivered:** the security, accessibility and regression pass on the final source: the full anonymous/editor/faculty/publisher/administrator direct-URL and direct-API matrix including disabled and locked accounts; axe and a keyboard traversal with a recorded focus trace on every signed-in and anonymous screen; the complete Section 10 acceptance workflow with 25 photos and the linked faculty profile; 34 regression tests plus the acceptance test, 138 Vitest tests and the clean-baseline public parity at 51 interactions and 45 visuals. Documentation, the capability inventory and the scope inventory are current. Manual screen-reader testing was not performed and is the only outstanding accessibility activity. Evidence: `docs/audit/ADMIN-REDESIGN-VERIFICATION.md` and `docs/audit/staff-ad6/`.

## Gates

The owner approved AD-1 and waived the later review stops, including the Release 1 review. AD-2 through AD-6 are complete and verified; AD-6 is awaiting owner acceptance. Production cutover and real content migration remain separate owner decisions.

See [verification](../audit/ADMIN-REDESIGN-VERIFICATION.md) for results, screenshots and scope.
