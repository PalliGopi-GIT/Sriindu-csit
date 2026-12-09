# Next agent handoff

Written 9 December 2026 at a usage-limit halt. Everything below was read from the
repository and the working tree, not from memory.

## 1. Repository state

| Item | Value |
| --- | --- |
| Branch | `staff/portal-redesign` |
| HEAD | The AD-5 WIP checkpoint commit that contains this file. Its parent is `898e9c4`. |
| Last verified commit | `898e9c4` fix(staff): preserve notice content and complete AD-4 dashboard workflows |
| Earlier packages | AD-4 checkpoint `28ccf82`; AD-3 `470bce4`; AD-2 `e0bf8ff`; AD-1 `848e3cc` |
| Working tree after the checkpoint | Only the untracked `.commandcode/` tool directory. It must stay uncommitted. |
| Public site | Unchanged. `src/app/(public)`, `src/components/public`, `src/styles`, collections, access rules, hooks, migrations, `next.config.ts` and the Payload config were not modified in AD-3, AD-4 or AD-5. |

## 2. Completed packages

### AD-0 - baseline and capability map
Isolated upload, publisher approval and published-revision spikes passed. Recorded in
`docs/plans/ADMIN-PORTAL-REDESIGN.md`. No commit of its own.

### AD-1 - design system, login, shell, dashboard
Commit `848e3cc`. **PASSED** 6/6 browser tests on isolated resources; owner reviewed and
approved the screenshots. Evidence: `docs/audit/staff-ad1/`.

### AD-2 - upload component and media library
Commit `e0bf8ff`. **PASSED** 11/11 combined browser tests in 5.6 minutes. Evidence:
`docs/audit/staff-ad2/`.

### AD-3 - gallery albums and review queue
Commit `470bce4`. **PASSED** 17/17 full staff suite in 5.9 minutes, exit 0. Evidence:
`docs/audit/staff-ad3/`.

### AD-4 - announcements, events, faculty self-service
Commit `898e9c4`. **PASSED** the 5/5 AD-4 browser tests, the notice-preservation regression,
typecheck and lint. The isolated production build completed on Node 22.23.5 after ten
migrations. All nine AD-4 screenshots were inspected. Evidence: `docs/audit/staff-ad4/`.

## 3. AD-5 implementation status

**Status: implemented as a WIP checkpoint, NOT verified.** No AD-5 typecheck, lint, build,
browser test, screenshot review or capability inventory has been run on this code. Do not
describe AD-5 as complete.

### What exists

| Area | Files |
| --- | --- |
| Generic list/create/edit route | `src/app/(staff)/staff/manage/[collection]/[[...record]]/page.tsx` |
| Loading and error states | `src/app/(staff)/staff/manage/loading.tsx`, `error.tsx` |
| Site settings route | `src/app/(staff)/staff/settings/page.tsx` |
| Manage catalog and access rules | `src/components/staff/manage/catalog.ts` |
| Field extraction from Payload config | `src/components/staff/manage/fields.ts` |
| Save, workflow, archive and delete actions | `src/components/staff/manage/actions.ts` |
| Dynamic record form | `src/components/staff/manage/RecordForm.tsx` |
| Relationship picker | `src/components/staff/manage/RelationField.tsx` |
| Rich-text editor | `src/components/staff/manage/RichTextField.tsx` |
| Settings action and form | `src/components/staff/manage/settings.ts`, `SettingsForm.tsx` |
| Shell navigation (Manage records menu) | `src/components/staff/Frame.tsx` (modified) |
| Dashboard activity links | `src/app/(staff)/staff/page.tsx` (modified) |
| Three portal layout rules | `src/app/(staff)/portal.css` (modified) |

The manage route covers 14 collections: faculty, staff, achievements, pages, facilities,
resources, academic-years, programs, regulations, subjects, companies, placement-reports,
users and audit-logs.

Implemented behaviour:

- Text search, 25-row pagination, and newest-first sorting. Non-publishers with workflow
  collections see only records they created.
- Create and edit from Payload collection definitions. System fields are hidden; publisher-only
  fields (`verificationStatus`, `verifiedSource`, `emailApproved`, `user`, `verified`) are not
  sent to editors.
- Users are limited to name, email, role, status and password. Role defaults to `faculty`.
  The form explains each role. Only administrators can open or change accounts.
- Stale saves are refused by comparing `updatedAt`. Workflow transitions use the existing role
  rules; archive, restore-to-draft and submit are offered only when permitted.
- Permanent deletion is administrator-only, blocks deleting your own account, and checks every
  collection (including draft versions) for an outstanding relationship before deleting.
- Array fields add and remove rows. Relationship fields support searchable remote lookup.
  Rich text exposes paragraphs and bold/italic while preserving other Lexical nodes.
- Site settings edits college/department identity, contact fields and the four published-content
  switches. It compares a version token before saving, and warns with a required confirmation
  before enabling a switch whose collection currently has no published records. The unused
  canonical URL field is not offered.
- The shell has one "Manage records" disclosure listing only collections the current role may
  open, plus a Site settings link for administrators. Dashboard activity links now point at the
  portal management screen instead of the native CMS.

### Unfinished AD-5 requirements

1. **No verification at all on this WIP checkpoint:** typecheck, lint, production build, browser
   tests and screenshot review are all NOT RUN.
2. **No capability inventory.** The plan's AD-5 exit is a written map proving every Release 2
   capability has a screen. It does not exist yet.
3. **Audit log reader is list-only.** Search and pagination work, but there is no detail view and
   no actor/action/date filters. Decide whether the plan requires them.
4. **No per-collection filters or sort.** The generic list has text search and fixed
   newest-first order, not the filters/sort named in the plan.
5. **Relationship picker needs verification.** It calls the public `/api/{collection}` endpoint.
   Confirm it can select private/draft media and the scoped users list in a real staff session.
6. **Rich text coverage needs verification.** The editor handles paragraphs and bold/italic and
   preserves links/lists as read-only nodes. Confirm every rich-text record in use can be edited
   without losing content.
7. **Settings warning is untested.** The empty-collection confirmation and the version conflict
   path have not been exercised in a browser.
8. **Per-screen state coverage is uneven.** Manage has loading and error boundaries; settings has
   inline action errors only. Every screen still needs the AD-6 empty/loading/error review.
9. **Faculty directory and technical staff are served by the generic management list.** Confirm
   that satisfies the capability map, or add dedicated screens.

## 4. Remaining work after AD-5

### AD-6 - security, accessibility, regression and documentation
- Full per-role direct-URL and direct-API matrix, including disabled and locked accounts.
- Manual keyboard pass on every portal screen; axe on every screen. Screen-reader testing is
  still outstanding and must be stated as such.
- `docs/architecture/ADMIN-FRONTEND.md`; updated `ADMIN-USER-GUIDE.md` and
  `ADMIN-PORTAL-AUDIT.md`; a final scope inventory proving no protected file changed.
- Run the section 10 acceptance workflow once on final code, including the synthetic faculty
  profile linked to the faculty account proving edit, submit, approve and public update.
- Run every section 11 gate once on final code and record PASSED / FAILED / NOT RUN / BLOCKED
  with evidence.

### Known limitations to keep stating
No email recovery, no MFA, no session revocation, no bulk media audit entries, no album-level
event date, no direct-to-storage upload beyond the hosting request limit, and no unlock UI for
the 10-minute lockout.

## 5. Harnesses, resources and evidence

| Purpose | Command |
| --- | --- |
| Full staff suite, fresh cluster | `powershell -File tests/staff/isolated.ps1` |
| One package only, plus smoke check | `powershell -File tests/staff/focus.ps1` (set `testMatch` in `tests/staff/playwright.focus.config.ts` first) |
| Authenticated route smoke check only | `powershell -File tests/staff/focus.ps1 -SmokeOnly` |
| Public visual and interaction parity | run inside `isolated.ps1`; `tests/staff/parity.mjs` |

Isolation: a throwaway PostgreSQL 17 cluster on `127.0.0.1:55446` from
`%TEMP%\csit-wp7-pg17\pgsql\bin`, migrations applied fresh, fixtures from
`tests/staff/fixtures.ts`, the production build served on port 3494, and the dedicated
`staff-portal-ad-dev` bucket. Fixtures assert both the database host and the bucket name.

Durable reports: `tests/docs/audit/.staff-focus.json` (focused) and
`docs/audit/staff-ad3/playwright-full.json` (full). `tests/docs` is temporary and must not be
committed.

## 6. Working-tree hygiene

Never commit `.commandcode/`, `.env`, `.env.local`, `tests/docs/`, `test-results/`,
`playwright-report/`, or any `tmp-*` file. Do not push, deploy, delete data or modify protected
files. Authorized AD-5 locations: `src/app/(staff)/`, `src/components/staff/`, `public/staff/`,
new staff tests, `docs/`, plus `PROJECT_STATUS.md` and the single approved `.gitignore` rule
narrowing.

## 7. Exact next actions

1. Read this file and `docs/plans/ADMIN-PORTAL-MASTER-PLAN.md` sections 8.7, 9 and 10-11.
2. Run `npm run typecheck` and `npm run lint` on the checkpoint and fix every error.
3. Run `powershell -File tests/staff/focus.ps1 -SmokeOnly` to confirm every portal route still
   renders for every role.
4. Write `tests/staff/ad5.spec.ts` and fixtures covering: list/create/edit/delete, editor refusal
   of accounts and audit data, reference-checked deletion, workflow transitions, audit visibility,
   settings save/conflict and the empty-collection warning. Add it to the staff `testMatch`.
5. Run the isolated suite once; inspect every AD-5 screenshot at desktop and 390 px; record the
   exact results.
6. Write the capability inventory, close any missing capability, update
   `docs/plans/ADMIN-PORTAL-REDESIGN.md`, `docs/audit/ADMIN-REDESIGN-VERIFICATION.md` and
   `PROJECT_STATUS.md`, then commit AD-5 locally.
7. Only then start AD-6 and the final section 10/11 acceptance run.

## 8. Continuation prompt for the incoming agent

> Continue the staff portal on branch `staff/portal-redesign`. AD-0 through AD-4 are complete
> and verified; AD-4 is `898e9c4`. The current HEAD is an unverified AD-5 WIP checkpoint that
> adds a generic management screen for 14 collections, user accounts, an audit-log list and site
> settings. Read `NEXT_AGENT_HANDOFF.md`, the AD-5 section of `PROJECT_STATUS.md` and the master
> plan before editing.
>
> Finish AD-5 only in `src/app/(staff)/`, `src/components/staff/`, `public/staff/`, new staff
> tests and `docs/`. Do not change the public site, collections, access rules, hooks, migrations,
> `next.config.ts`, dependencies, existing tests or the approved staff design. Never commit
> `.env` or `.commandcode/`. No push, deploy, data deletion or paid service.
>
> First verify the checkpoint: `npm run typecheck`, `npm run lint`, the smoke check, then add
> `tests/staff/ad5.spec.ts` for list/create/edit/delete, role denials, reference-checked deletion,
> workflow actions, audit visibility, settings save/conflict and the empty-collection warning.
> Run the isolated suite once on the dedicated database and bucket, inspect screenshots at 1440
> and 390 px, and write the capability inventory required by the plan's AD-5 exit. Fix only real
> defects; do not weaken tests or claim an unrun check. Update the plan, verification document
> and `PROJECT_STATUS.md`, then commit AD-5 locally.
>
> After AD-5 passes, run AD-6: the per-role direct-URL/direct-API matrix, disabled/locked accounts,
> manual keyboard pass and axe on every portal screen, `docs/architecture/ADMIN-FRONTEND.md`, the
> updated user guide and audit, and the final scope inventory. Finally run the section 10 workflow
> once (including the synthetic faculty profile linked to the faculty account proving edit,
> submit, approve and public update) and every section 11 gate once on the final code. Report
> PASSED / FAILED / NOT RUN / BLOCKED with evidence and stop for owner acceptance. No push.
