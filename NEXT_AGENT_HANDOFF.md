# Next agent handoff

Written 8 December 2026 at a development halt. Everything below was read from the
repository and the test reports, not from memory.

## 1. Repository state

| Item | Value |
| --- | --- |
| Branch | `staff/portal-redesign` |
| HEAD | `470bce4` feat(staff): complete AD-3 album editor, review queue and publication isolation |
| Parent of HEAD | `13c2330` wip(staff): AD-3 unfinished, untested |
| Working tree | AD-4 changes are committed as a WIP checkpoint (see section 9). `git status` shows only the untracked `.commandcode/` tool directory, which must stay uncommitted. |
| Public site | Unchanged. `src/app/(public)`, `src/components/public`, `src/styles`, collections, access rules, hooks, migrations, `next.config.ts` and the Payload config were not modified in AD-3 or AD-4. |

## 2. Completed packages

### AD-0 — baseline and capability map
Isolated upload, publisher approval and published-revision spikes passed. Recorded in
`docs/plans/ADMIN-PORTAL-REDESIGN.md`. No commit of its own; it produced that document.

### AD-1 — design system, login, shell, dashboard
Commit `848e3cc`. **PASSED** 6/6 browser tests on isolated resources; owner reviewed and
approved the screenshots. Evidence: `docs/audit/staff-ad1/` (login, error, disabled, locked,
dashboard at 1440 and 390, plus `public-parity.json`).

### AD-2 — upload component and media library
Commit `e0bf8ff`. **PASSED** 11/11 combined browser tests in 5.6 minutes. Evidence:
`docs/audit/staff-ad2/` (10 screenshots). Includes browser-side image preparation, a real 429
pause and resume, bulk review that reports failures per file, and an admin deletion that is
blocked while referenced.

### AD-3 — gallery albums and review queue
Commit `470bce4`. **PASSED** 17/17 full staff suite in 5.9 minutes, exit 0. Six AD-3 tests cover
the five-step editor, published-album revision isolation (title, captions, order, cover), return
with a required note, archive and restore-to-draft, editor scope, and the stale-save guard.
Evidence: `docs/audit/staff-ad3/` (16 screenshots, `playwright-full.json`, `verification.json`,
`findings.txt`).

AD-3 also fixed three real product defects: the arrange reorder buttons announced
"Move Photo 1 earlier" while showing "Move up" (WCAG 2.5.3); a returned item's confirmation
was invisible because the page stopped rendering it; and the sidebar listed "Events" twice.

## 3. AD-4 implementation status

**All five AD-4 browser tests pass** on isolated resources: 5/5 in 21 s, exit 0. Evidence:
`docs/audit/staff-ad4/` — 10 screenshots and `findings.txt`.

What exists and works:

| Area | Files |
| --- | --- |
| Notices list, create, edit | `src/app/(staff)/staff/announcements/{page.tsx,new/page.tsx,[id]/page.tsx}` |
| Notice actions | `src/components/staff/content/notice-actions.ts` |
| Notice form | `src/components/staff/content/NoticeForm.tsx` |
| Events list, create, edit | `src/app/(staff)/staff/events/{page.tsx,new/page.tsx,[id]/page.tsx}` |
| Event actions | `src/components/staff/content/event-actions.ts` |
| Event form | `src/components/staff/content/EventForm.tsx` |
| Faculty self-service | `src/app/(staff)/staff/profile/page.tsx` |
| Faculty actions | `src/components/staff/profile/profile-actions.ts` |
| Faculty form | `src/components/staff/profile/ProfileForm.tsx` |
| Shared date helpers | `src/components/staff/content/date-input.ts` |
| Shared slug rule | `src/components/staff/content/slug.ts` |
| Shell navigation | `src/components/staff/Frame.tsx` (Notices, Events, My profile; duplicate native-CMS Events link removed) |
| Dashboard | `src/app/(staff)/staff/page.tsx` (faculty "Open my profile" now opens the portal) |

AD-4 requirements still outstanding: **nothing from the plan's AD-4 line is missing**. The
Release 1 owner review is a human step and has not been scheduled.

## 4. Test failures encountered and their status

### Resolved — the server/client boundary defect (the important one)

The console reported:

```text
Attempted to call toLocalInput() from the server but toLocalInput is on the client.
```

`toLocalInput()` (in `NoticeForm.tsx`) and `toDateInput()` (in `EventForm.tsx`) were defined and
re-exported from modules marked `'use client'`. Next.js turns such exports into client references,
so a Server Component that imported them crashed at render time. Every affected page returned a
500-equivalent error boundary.

**Fix applied and verified.** Both helpers now live in `src/components/staff/content/date-input.ts`,
which has no directive and is therefore importable from both sides. The four page files import
the helper from that module. A script checked all 16 client modules, all 5 server-action modules
and all 21 staff Server Components: **zero boundary violations and zero synchronous exports in a
`'use server'` module**. Timezone behaviour is unchanged: `toLocalInput` still builds a
`datetime-local` value from the viewer's offset, and `toDateInput` still returns `YYYY-MM-DD`.

### Resolved — other AD-4 defects

1. **A published faculty profile could not be submitted for approval.** The submit action only
   rendered for `draft` or `rejected`, but after saving an edit of a published profile the record
   still reads `published` with a draft revision. The form now tracks `revisionPending` and offers
   "Send for approval" in that state.
2. **Test fixtures wrote publisher-only fields as an editor.** `consentStatus`, `visibility`,
   `verificationStatus` and the profile-to-user link are publisher-only. Fixtures and the AD-3
   spec now let the publisher approve media before publishing.
3. **An event fixture owned by the publisher was invisible to the editor**, because `updateEvents`
   and the editor's read are scoped to `createdBy`. The test now asserts the list controls rather
   than a record the editor cannot reach.
4. **`selectOption('workshop')` on the event form threw**, because events have no `workshop`
   category (albums do). Corrected to a real option.
5. **A locator matched two elements** — "Create event" (header action plus empty state), the
   `Notices`/`Events` headings (h1 plus a list heading), and a success notice sharing the word
   "Published" with the status badge. Each is now scoped or exact.

### Not failures, recorded as limits

- The raw Payload bulk update is last-write-wins. The portal's own version token refuses a stale
  save; the asymmetry is asserted in `ad3-conflict.spec.ts` rather than hidden.
- `/api/users/me` returns no user when called without the session cookie. Tests that need the role
  use the page session, not the request fixture.

## 5. Remaining work

### AD-5 — Release 2 screens
Every capability in the map still needs a portal screen: faculty directory and technical staff,
achievements, pages, facilities, resources, academic years, programs, regulations, subjects,
companies, placement reports, site settings, user accounts, and the audit log reader. Permanent
deletion is admin-only and reference-checked. Site settings must warn before enabling a switch
whose collection is empty. Accounts default to least privilege with a one-line role explanation.

### AD-6 — security, accessibility, regression, documentation
Full per-role direct-URL and direct-API matrix; disabled and locked account checks; manual
keyboard pass on every portal screen; axe on every screen; `docs/architecture/ADMIN-FRONTEND.md`;
updated `ADMIN-USER-GUIDE.md` and `ADMIN-PORTAL-AUDIT.md`; a final scope inventory proving no
protected file changed. Screen-reader testing is outstanding and must be stated as such.

### Known limitations to keep stating
No email recovery, no MFA, no session revocation, no bulk media audit entries, no album-level
event date, no direct-to-storage upload beyond the hosting request limit, and no unlock UI for the
10-minute lockout.

## 6. Harnesses, resources and evidence

| Purpose | Command |
| --- | --- |
| Full staff suite, fresh cluster | `powershell -File tests/staff/isolated.ps1` |
| One package only, plus smoke check | `powershell -File tests/staff/focus.ps1` (set `testMatch` in `tests/staff/playwright.focus.config.ts` first) |
| Authenticated route smoke check only | `powershell -File tests/staff/focus.ps1 -SmokeOnly` |
| Public visual and interaction parity | run inside `isolated.ps1`; `tests/staff/parity.mjs` |

Isolation: a throwaway PostgreSQL 17 cluster on `127.0.0.1:55446` from
`%TEMP%\csit-wp7-pg17\pgsql\bin`, migrations applied fresh, fixtures from
`tests/staff/fixtures.ts`, the production build served on port 3494, and the dedicated
`staff-portal-ad-dev` bucket. Fixtures assert both the database host and the bucket name. The
harness now fails fast when port 55446 is already bound instead of hanging.

Durable reports: `tests/docs/audit/.staff-focus.json` (focused) and
`docs/audit/staff-ad3/playwright-full.json` (full). The focused report path resolves relative to
the config file, which is why it lands under `tests/docs`; that folder is temporary and should not
be committed.

## 7. Working-tree hygiene

Committed here: all AD-4 source and its evidence. **Never commit** `.commandcode/`, `.env`,
`.env.local`, `tests/docs/`, `test-results/`, `playwright-report/`, or any `tmp-*` file.

## 8. Exact next action

1. Read `docs/plans/ADMIN-PORTAL-MASTER-PLAN.md` §9–§12 and this file.
2. Run `powershell -File tests/staff/focus.ps1 -SmokeOnly` to confirm the AD-4 routes still render
   for every role (it should print `SMOKE PASSED`).
3. Run `powershell -File tests/staff/focus.ps1` exactly once to reconfirm 5/5 AD-4 browser tests.
4. Begin AD-5 with the audit-log reader and user-account screens, which reuse the existing
   list-plus-form pattern from `src/app/(staff)/staff/announcements/`.
5. Keep the gates in the plan: typecheck, lint, build, tests, inspect screenshots, update the
   delivery record, commit locally — per package.

## 9. Continuation prompt for the incoming agent

> You are continuing the staff portal on branch `staff/portal-redesign` in this repository. AD-0
> through AD-3 are complete and verified; AD-4 is implemented and its five browser tests pass. Read
> `NEXT_AGENT_HANDOFF.md`, `docs/plans/ADMIN-PORTAL-MASTER-PLAN.md` and the AD-4 section of
> `PROJECT_STATUS.md` first.
>
> Your job is AD-5 and then AD-6 exactly as the master plan defines them. Build the Release 2
> screens in `src/app/(staff)/` and `src/components/staff/` only. Reuse the established pattern:
> a `'use server'` action module that resolves the session and passes `user` with
> `overrideAccess: false`, a `'use client'` form, and a Server Component page that reads with the
> same access. Never export a non-async function from a `'use server'` module, and never import a
> value from a `'use client'` module into a Server Component — put shared pure helpers in a plain
> module such as `src/components/staff/content/date-input.ts`. Never send publisher-only fields
> (`consentStatus`, `visibility`, `verificationStatus`, `emailApproved`, the faculty `user` link)
> from an editor's form.
>
> Do not modify the public site, collections, access rules, hooks, migrations, `next.config.ts`,
> dependencies, or existing tests. Test only with the isolated harness on port 55446 and the
> `staff-portal-ad-dev` bucket. Verify each package with typecheck, lint, production build, targeted
> browser tests and a screenshot review, then update `docs/plans/ADMIN-PORTAL-REDESIGN.md`,
> `docs/audit/ADMIN-REDESIGN-VERIFICATION.md` and `PROJECT_STATUS.md`, and commit locally. Never
> push, deploy, or delete data. If a feature needs a change outside the allowed locations, stop and
> record it as needing owner approval. Report plainly what passed, what failed and what was not
> done.
