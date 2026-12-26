# PROJECT STATUS — Sri Indu CSIT Department Platform

**Consolidated single source for current state, completed and outstanding work, blockers, decisions, acceptance criteria, roadmap and project history**

- **Consolidation date:** 17 December 2026 (IST); latest full status audit in Part I dated 17 December 2026, with a 26 December 2026 hardening addendum in §3.5.
- **Latest hardening addendum (26 December 2026):** branch `release/production-readiness`, HEAD `dd312fd9817ab977da3754123f2fcc495f65127f` (uncommitted working-tree changes; no commit, push, deploy, DB write or secret change). Details and checks are in §3.5; the 17 December **NO-GO** verdict remains unchanged.
- **Repository state at 17 December 2026 capture:** branch `staff/portal-redesign`, HEAD `c4202f9` (unpushed, no upstream; `main` and `upgrade/v2` untouched); working tree dirty — 176 modified tracked files plus ~45 untracked entries (AD-14 and earlier audit work remain uncommitted).
- **Current verdict:** **`NO-GO` — do not deploy, do not enable indexing.** Two **Critical** defects exist in the operational (`.env`-configured Neon `main`) database: (1) **30 active `@example.test` fixture accounts with known test credentials** (IDs 352–432, including admin/publisher/editor/faculty) beside the two intended accounts (105 editor, 106 admin); (2) **published synthetic/probe records are publicly reachable** (`/announcements`, `/events`, `/gallery/synthetic-campus-album`, `/faculty/synthetic-faculty-a`, `/search?q=synthetic`). Details and evidence are in Part I §2/§3/§9. No data was changed by this audit or consolidation.
- **Canonical documentation layout (owner consolidation, 17 December 2026):**
  - `AGENTS.md` — project specification, permissions, owner approval boundaries, project constraints.
  - `README.md` — concise entry point, overview, local setup and links.
  - `PROJECT_STATUS.md` — this document: current state, decisions, acceptance criteria, roadmap, history.
  - `PROJECT_REFERENCE.md` — detailed architecture, ADRs, plans, audits, evidence, test records, runbooks, migration, backup/restore, staff publishing, IGRIS and handoff records.
- **No application code, scripts, tests, configuration, database/migrations, secrets or Git history were changed** by this documentation consolidation.

<a id="how-to-read"></a>
## How to read this document

- **Part I — Current status, audit, decisions, acceptance criteria and roadmap (17 December 2026)** is the authoritative current record. It preserves the former `PROGRESS.md` verbatim except heading levels and the documentation-layout amendment noted there. Start with its Executive Overview and §9 findings.
- **Part II — Historical project status log** preserves the former `PROJECT_STATUS.md` (working-tree snapshot through AD-12, including uncommitted changes) for project history. It is superseded for current status by Part I wherever they differ; no historical numbers were edited.
- **Other dated status/readiness/handoff snapshots** (AD-8 final status, AD-14 partial progress, production-readiness registers, AD-13 report, next-agent handoff, AD-8 plans, etc.) are preserved in `PROJECT_REFERENCE.md` with a source map; see the index at the end of this document.
- **Binding instructions** remain in `AGENTS.md`; documentation-only work must not alter app code, scripts, tests, config, database or Git history.

<a id="current-status"></a>
## Part I — Current status, audit, decisions, acceptance criteria and roadmap (17 December 2026)

> **Documentation consolidation amendment (owner directive, 17 December 2026).** The owner consolidated project Markdown into exactly four canonical project documents. This file (`PROJECT_STATUS.md`) is now the single current status/roadmap entry point. The former `PROGRESS.md` §17 cleanup proposal (archiving/deleting individual docs) and references to `PROGRESS.md` as the only status source are retained below as historical text but superseded in form by this consolidation: every unique source document is preserved in `PROJECT_STATUS.md` (Parts I–II) or `PROJECT_REFERENCE.md` with provenance; standalone old files await explicit owner approval before deletion. The `NO-GO` verdict, two Critical operational-DB findings, §18 open owner questions, §19 acceptance criteria and §20 provisional roadmap remain as recorded. No application code, scripts, tests, config, database or Git history changed.

<a id="src-progress-md"></a>
### Part I source — `PROGRESS.md` — original heading: PROGRESS — Sri Indu CSIT Department Platform

> **Authoritative current status snapshot (17 December 2026 audit).** Original path: `PROGRESS.md`; 120023 bytes; 719 lines; SHA-256 `c75ec3697b68cc420bff6509c3e0b621a1fe129deebf71d6993ecd15d2e9a743`. This is the latest verified status and roadmap, captured from the working tree. The owner’s documentation-consolidation amendment below supersedes only its documentation-layout statements (§17 cleanup proposal, §20.10 item 1 path name, §18 Q15 form); all other content remains as recorded. Formatting: headings re-leveled, line endings normalized to LF; wording unchanged.

**Single authoritative status, audit record, documentation-cleanup proposal and provisional roadmap**

- **Audit date:** 17 December 2026 (IST)
- **Branch / HEAD:** `staff/portal-redesign` / `c4202f9` (unpushed, no upstream; `main` and `upgrade/v2` untouched)
- **Working tree:** dirty — 176 modified tracked files plus ~45 untracked entries at inspection (AD-14 changes and earlier audit evidence remain uncommitted)
- **Node used:** 22.23.5 (pinned; required `>=22.23.5`)
- **Supersedes as the "current status" entry point:** `PROJECT_STATUS.md`, `docs/audit/PRODUCTION-READINESS.md`, `docs/audit/PRODUCTION-READINESS-AD13.md`, `docs/audit/AD-14-PROGRESS.md`, `NEXT_AGENT_HANDOFF.md` and other handoff/status docs — all retained as history under §16.

> ## Current verdict: `NO-GO` — do not deploy, do not enable indexing
>
> This audit found two **Critical** defects in the operational (`.env`-configured Neon `main`) database that override the AD-13 readiness register:
>
> 1. **30 active `@example.test` fixture accounts with known test credentials** (IDs 352–432, including admin, publisher, editor and faculty roles) exist alongside the two intended accounts. `verify-content.mjs` FAILS on this.
> 2. **Published synthetic/test records are publicly reachable** on `/announcements`, `/events`, `/gallery/synthetic-campus-album`, `/faculty/synthetic-faculty-a` and `/search?q=synthetic`, contradicting AD-13's PASS for "no synthetic/probe records public".
>
> Consequently AD-13's register tally (26 PASS / 19 FAIL / 16 BLOCKED / 11 PARTIAL) is stale. Gates **C3a** and **C3** must be re-marked **FAIL**; if nothing else in AD-13's 72-gate register is re-scored, the arithmetic becomes **24 PASS / 21 FAIL / 16 BLOCKED / 11 PARTIAL** (provisional, not a full re-run).
>
> **What this audit did NOT do:** no application code changes; no other Markdown files created, edited or deleted; no DB writes; no commits, pushes or history rewrites; no deploy, billing change or new external resources; no secret values inspected/printed. The roadmap in §20 is **provisional** until the owner answers §18.

---

#### 1. Purpose, Scope, Method & Evidence Rules

**Objective:** inspect every Markdown document and the whole application, verify actual status at the working tree, create one authoritative progress record, propose documentation cleanup without deleting anything, and prepare a roadmap that stops for owner decisions before being finalised.

**What was inspected**

- Every substantive Markdown document (47 files incl. `legacy/README.md`): requirements, ADRs, architecture, plans, audits/evidence, migration docs, runbooks, handoff/status docs.
- Full application surface: 27 static/dynamic route entries in the Next.js build, Payload collections/hooks/access, `/staff` portal, preview, REST/GraphQL/IGRIS APIs, storage/upload path, migrations/seeds, tests, CI, security headers/CSP, build scripts and env template.
- Runtime: existing production build served on `http://127.0.0.1:3000`; read-only HTTP/API probes; read-only SQL (`SELECT` only) against operational Neon.

**Evidence labels used throughout**

| Label | Meaning |
|---|---|
| **PASSED / FAILED** | Command/output observed in this audit with the stated scope. |
| **Reported** | Prior artifact/doc, cited by path and not re-run this audit. Never upgraded to PASSED here. |
| **NOT RUN** | Available check that this audit did not execute. |
| **BLOCKED** | Cannot be completed without owner/external input or human testing. |
| **Estimate** | Planning estimate (e.g. completion percentages), not a measured quality metric. |

**Feature status vocabulary:** `COMPLETED AND VERIFIED` · `IMPLEMENTED BUT NOT VERIFIED` · `PARTIALLY IMPLEMENTED` · `NOT STARTED` · `BLOCKED` · `NEEDS FIXING` · `NEEDS IMPROVEMENT`.

**Limits of this audit:** no hosted CI execution, no full test-suite re-run, no Lighthouse campaign re-run, no manual screen-reader/keyboard session, no S3 storage verifier, no browser-driven E2E, no real content, no secret inspection. Code inspection proves existence/configuration only, not end-to-end behaviour.

---

#### 2. Executive Overview & Verified Status

**What exists and is real:** a substantial Next.js 16 App Router + TypeScript + Payload 3 modular monolith on Neon PostgreSQL with S3-compatible/local media support, 18 Payload collections, a 10-collection server-enforced publishing workflow, a custom role-scoped `/staff` portal (notices, events, album wizard, media review, management screens, settings, accounts), legacy visual parity via 14 generated legacy TSX views, a media build pipeline (588 AVIF/WebP/JPEG variants, Font Awesome subset, lazy legacy media), IGRIS Phase A protections, structured SEO/redirects/headers, and a large local test inventory.

**Why it is still NO-GO:** production readiness is held back by (a) live operational data contamination/account takeover risk, (b) no approved real content imported and unsourced claims still publicly displayed, (c) mobile LCP and initial transfer still failing targets, (d) missing large-video upload path, MFA/email recovery/session revocation, scheduled backups and monitoring, (e) unverified CI/E2E/manual accessibility/storage, and (f) unresolved owner decisions on domain, plan, budget, content sources, consents and launch bar.

**Planning estimates (not measured quality):**

| Dimension | Estimate | Basis |
|---|---|---|
| Feature/code implementation vs locked baseline | **~70%** | Core architecture, workflows, portal, routes and media exist; large-video upload, auth recovery/MFA, monitoring/backups, production wiring and real data are missing. |
| Verified working / test evidence | **~45%** | Strong local unit/integration artifacts and runtime smoke; many suites not re-run, E2E not green, CI never run, manual a11y/storage/backup/real-device not done, operational gates failing. |
| Production deployment/readiness | **~10%** | No real content, dirty unpushed branch, no rehearsal on production-like env, CI not run, no scheduled backup/monitoring, critical account/data findings, most owner gates open. |

**Verified in this session (headline):** Node guard, TypeScript, ESLint, preview/local production security check, `verify-runtime` 81/81, `ad14-gates` 13/13 PASSED; `prettier --check` FAILED on two untracked probe scripts; `verify-content` FAILED; read-only SQL/HTTP found active fixtures and public synthetic records.

---

#### 3. Verified Check Results (17 December 2026)

##### 3.1 Commands and checks

| Check | Result | Evidence / scope |
|---|---|---|
| `scripts/ad8/check-node-version.mjs` | **PASSED** | Node 22.23.5 satisfies `>=22.23.5`. |
| `tsc --noEmit` | **PASSED** | Exit 0. |
| `eslint .` | **PASSED** | Exit 0. |
| `prettier --check .` | **FAILED** | Only `scripts/ad8/ad14-contact-check.mjs` and `scripts/ad8/ad14-home-attrib.mjs` flagged (untracked probe scripts). |
| `scripts/ad8/check-production-security.mjs` (`verify:prod`) | **PASSED (preview/local only)** | Output `[security] passed (preview/local)`. Not production-attested: env indicators (`VERCEL_ENV=production` / `DEPLOY_TARGET=production` / `AD8_ENFORCE_PRODUCTION=true`) are not set. |
| `SMOKE_BASE=http://127.0.0.1:3000 verify-runtime.mjs` | **PASSED 81/81** | Hero `/media-optimized/campus-main-block-960.dcbb121e09.jpg` 171 KB delivered; srcset 6/9, dimensions 7/9, noindex, robots, sitemap, headers checks pass. |
| `SMOKE_BASE=http://127.0.0.1:3000 scripts/ad8/ad14-gates.mjs` | **PASSED 13/13** | P4: 0 video requests / 0 bytes / `readyState=0` / `preload="none"`. P10: AVIF/WebP/JPG variants present, `/media-optimized/*` `max-age=31536000, immutable`, `/Assets/` not immutable. P3: hero `<200 KB` (53 KB 768w AVIF in this mobile context). |
| `scripts/ad8/verify-content.mjs` | **FAILED (1 failure)** | Against operational Neon: 41 users total, 32 active, **30 active `@example.test` fixture accounts** (IDs 352–432). Its synthetic-marker scan reported clean, but direct SQL/HTTP refute that (see §3.3). |
| Production build + variant/font inventory | **Reported (earlier this session; not re-run here)** | Final build 27/27 static pages and 588 variants; current `public/media-optimized`: 196 AVIF + 196 WebP + 196 JPG = 588 files; subset CSS 18,819 B + font 9,756 B; `legacy/Assets` 70 files = 53,916,994 B; `public/Assets` copy 70 files. |
| Vitest `151/151` (51 suites) | **Reported** | `docs/audit/evidence/ad14-vitest.json`; not re-run in this audit. Static source review counts 12 unit files (99 tests) + 9 integration files (52 cases incl. conditional skips); integration requires `DATABASE_URL`. |
| AD-13 Lighthouse / P1 / P2 | **Reported latest full register** | Mobile LCP `/` 4119 ms and `/gallery` 4989 ms FAIL ≤2.5 s; initial transfer FAIL (`/faculty` 1823 KB, `/gallery` 1352 KB; target ≤~1 MB); SEO 69 by design (`ALLOW_INDEXING=false`); a11y 98–100. |
| AD-14 performance measurement | **Reported / partial, NOT full Lighthouse** | AD-14 progress records Playwright-throttled LCP `/` 3236 ms, `/gallery` 2788 ms and `/gallery` transfer 1164 KB — still failing P1/P2. AD-14 Lighthouse campaign/report/gate-register update **NOT RUN**. |
| CI workflow | **NOT RUN / unverified** | `.github/workflows/wp2.yml` triggers only `pull_request` and push to `upgrade/v2`; current branch has no upstream and was never pushed. |
| E2E (`tests/e2e`, 33 tests) + staff suite (`tests/staff`, 38 tests) | **NOT VERIFIED** | Not re-run here. A Playwright invocation earlier this session produced 69 failure artifacts (its `test-results/` output was removed as a session artifact); do not cite E2E as green. |
| `verify:storage`, `verify:migration`, `verify:fresh`, `verify:invalidation`, `migrate:legacy`, `link-check`, backup restore rehearsal | **NOT RUN** | Available scripts; prior results quoted in §13 where relevant. |
| Manual keyboard/screen-reader pass, real-device Release 1 acceptance | **NOT RUN / BLOCKED** | Requires human/device; AD-8/13/14 and AD-6 recorded it as outstanding. |

##### 3.2 HTTP / API probes against `http://127.0.0.1:3000` (read-only)

- **200:** `/`, `/objectives`, `/academics/calendar`, `/faculty`, `/faculty/technical-staff`, `/infrastructure/laboratories`, `/infrastructure/classrooms`, `/infrastructure/library`, `/infrastructure/seminar-hall`, `/placements`, `/placement-guide`, `/resources`, `/events`, `/gallery`, `/achievements`, `/announcements`, `/igris`, `/search`, `/contact`, `/privacy`, `/accessibility`, `/admin`, `/admin/login`, `/staff/login`, `/sitemap.xml`, `/robots.txt`.
- **307 redirects:** `/about` → `/objectives`; `/academics` → `/objectives`; `/infrastructure` → `/infrastructure/laboratories`; `/staff` → `/staff/login`; `/faculty/publications` → `/`; `/preview/announcements/1` → `/admin/login`.
- **404:** `/research`, `/industry`, `/alumni`, `/accreditation`, `/pages/privacy` (the public statement is `/privacy`), unknown route. The first four are proposed extension modules in AGENTS §7, not built baseline routes.
- **API methods/visibility:** GET `/api/chat/stream` and `/api/study/chat` → 405 (POST-only); anonymous `/api/users` → 403; `/api/announcements` 200 (anonymous totalDocs=1 even with `draft=true`; published-only filter holds); `/api/gallery-albums` 200 (1 synthetic public record); `/api/media` 200 (anonymous totalDocs=22, filtered); `/api/faculty` 200 totalDocs=2; `/api/pages` 200 totalDocs=1; `/api/globals/site-settings` 200 exposes public settings.
- **Headers observed:** public root `Cache-Control: public, max-age=0, s-maxage=60, stale-while-revalidate=300`; CSP has `default-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, `script-src`/`style-src` include `'unsafe-inline'`, img/media allow object-storage host configured in env. `/staff/login` returns `Cache-Control: private, no-store` and `X-Robots-Tag: noindex, nofollow, noarchive`. No HSTS on HTTP localhost. `robots.txt` returns `Disallow: /` and `Sitemap: http://localhost:3000/sitemap.xml` (because indexing is off and origin is localhost).

##### 3.3 Operational database findings (read-only `SELECT`; no secrets printed)

Environment loaded from gitignored `.env`/`.env.local`: `NEON_BRANCH=main`, `NEXT_PUBLIC_SITE_URL=http://localhost:3000`, `ALLOW_INDEXING` unset (off), `IGRIS_ENABLED` unset (off), `S3_BUCKET` set; DB/table contents below are from the operational Neon connection.

| Data | Observed |
|---|---|
| Users | **41 total; 32 active**. Active IDs include **352–432 = 30 `@example.test` fixtures** (admin/publisher/editor/faculty roles incl. "WP7 Upload Fixture") with known test passwords. Only non-fixture active accounts: **105** (editor, `CSIT Faculty Uploader`) and **106** (admin, Palli Gopi). This contradicts the AD-9 "two active accounts" state and `docs/audit/AD-9-ACCOUNT-CLEANUP.sql` (which targets old fixture IDs 1,2,3,4,108,115 only). |
| Announcements | 5 rows; 2 `_status=published`: `synthetic-published-notice` (public 200) and `synthetic-expired-notice` (correctly 404/hidden). |
| Faculty | 3 rows; 2 `_status=published` (`synthetic-faculty-a`, public 200; plus `wp5-faculty-mxobn924`). `/faculty` index clean because CMS switch is off/static; detail routes still serve CMS records. |
| Gallery albums | 2 rows; 1 `_status=published`: `synthetic-campus-album` (`list_on_campus_gallery=false`, yet `/gallery/synthetic-campus-album` returns 200); 1 draft `wp7-memories-*`. |
| Other content | Events: `synthetic-event-album` published, `/events` shows synthetic text. Resources: `synthetic-ds-notes` published. Achievements/facilities/pages/staff: 1 row each (synthetic/probe). Companies: 1 row. Placement reports: 1 row `_status=published` (not verified/public per legacy script). Media: **86 rows** total (anonymous API exposes only 22). |
| Public reachability probes | `/announcements` matches 6 synthetic strings; `/events` 8; `/faculty/synthetic-faculty-a` 30; `/gallery/synthetic-campus-album` 200; `/search?q=synthetic` 60. `/`, `/gallery`, `/resources`, `/placements`, `/faculty` index, `/faculty/technical-staff`, laboratories returned no synthetic matches. |
| Site switches | Four CMS switches (`usePublishedNews/Faculty/Staff/Resources`) exist and default `false`; observed public pages behave as static legacy, consistent with switches off. |

**Interpretation:** test/seed activity reached the database configured as operational `main`. Root cause is not established (seed has no non-local guard; fixture accounts have been created repeatedly), but public reachability is proven. `scripts/ad8/verify-content.mjs` must be fixed: it missed the public synthetic records. Existing cleanup SQL cannot be reused for IDs 352–432. No cleanup was performed — owner approval, backup and a reviewed transaction are required first.

##### 3.4 PR #1 CI repair (20 December 2026)

Branch `release/production-readiness`, PR #1 (`main` ← `release/production-readiness`), release commit `9354f80`. Read-only diagnosis followed by an owner-approved repair; no merge, push, deploy, Vercel or Neon change.

| Check | Result | Evidence / scope |
|---|---|---|
| GitHub Actions run `50524778993` (`WP2 verification`) | **FAILED** | `npm ci`, `npm audit`, migrate ×2 + `verify:migration`, `seed`, `lint`, `format:check`, `typecheck` passed. `vitest`: 169/170 — `tests/integration/staff-accounts.test.ts > keeps the owner administrator and the uploader enabled` failed (`enabled non-fixture accounts: expected 1 to be >= 2`). `build`, E2E, `link-check`, `lhci:wp4` **skipped**. |
| Root cause | Confirmed | The test filtered out `@example.test` and required ≥2 active non-fixture accounts (admin + editor). CI's fresh disposable Postgres with `SEED_CREATE_ACTOR=1` creates exactly one active non-fixture admin and no editor; `SEED_TEST_ACCOUNTS` is unset and fixtures are disabled by design. The assertion encoded operational-DB state (ids 105/106), not a code invariant. |
| Fix A — `tests/integration/staff-accounts.test.ts` | **APPLIED, typecheck/lint/prettier PASSED** | Operational-account assertion now gated by `EXPECTED_ACTIVE_USER_IDS` (same opt-in convention as `verify-content.mjs`); three unconditional tests still run. Verified locally against the `.env` database: 3 passed, 1 skipped. |
| Fix C — E2E fixture accounts | **APPLIED, typecheck/lint/prettier PASSED; E2E NOT RUN** | New `scripts/ci/provision-e2e-users.ts` (`npm run ci:provision-e2e-users`) enables the four `wp2.*@example.test` accounts with `SEED_PASSWORD`; guarded by `assertSeedTarget()`, `NODE_ENV !== 'production'`, localhost-only host, and password ≥ 12 chars. Workflow runs it after `npm run build`, before Playwright. Refusal against the operational `.env` target confirmed (`NEON_BRANCH=main`). |
| Vercel Preview | **FAILED (external), log NOT RETRIEVABLE** | Automatic preview build failed; raw log unavailable from the local session (no CLI/token/`.vercel` link). Deterministic build gates that fail closed on missing/partial preview env: `scripts/ad8/check-production-security.mjs` (`NEXT_PUBLIC_SITE_URL` unset, `PAYLOAD_SECRET < 32`), `src/payload.config.ts` + `src/lib/env.ts` (`DATABASE_URL`/`PAYLOAD_SECRET` missing, partial S3 set). Owner-side Preview env configuration and log retrieval required; no Vercel setting changed. |
| `npm run test:unit` (local, no DB) | **PASSED 118/118** | 16 files. |
| `npm run typecheck`, `npm run lint`, `prettier --check` on changed files | **PASSED** | Exit 0. |
| Local disposable-Postgres CI replay | **BLOCKED** | No Docker or local Postgres available in this session; not run against operational Neon. |

**Disclosure:** one verification command (`vitest run tests/integration/staff-accounts.test.ts` with `DATABASE_URL` cleared) loaded `.env` via `dotenv/config` and executed **read-only** `payload.find` queries against the operational Neon database (`push: false`); no writes occurred. The run confirmed 30 active `@example.test` fixtures remain (existing NO-GO finding unchanged).

##### 3.5 Hardening addendum — `release/production-readiness` (26 December 2026)

Read-only inspection plus local changes on branch `release/production-readiness` at HEAD `dd312fd9817ab977da3754123f2fcc495f65127f` (uncommitted; no commit, push, deploy, DB/migration/seed write, secret access or production change). The 17 December **NO-GO** verdict and the operational-DB contamination findings in §2/§3.3 remain unchanged.

| Area | Change and evidence |
|---|---|
| Secure session cookie | Added `src/lib/secure-cookies.ts` (`shouldUseSecureCookies`): `Secure` is true for Vercel production/preview (`VERCEL_ENV`) or an HTTPS configured site origin, false for localhost/HTTP/malformed origins, and never read from request headers. Wired to `Users.auth.cookies` (`sameSite: 'Lax'`, `secure`) in `src/collections/Users.ts`. Unit tests `tests/unit/secure-cookies.test.ts` (5) PASSED in focused and full unit runs. |
| Staff server-side auth gate | Uses existing `src/components/staff/session.ts` (`session`, `requireSession`): resolves Payload auth, reloads the user with `overrideAccess:false`, rejects missing/inactive accounts and redirects to `/staff/login`. Added `src/app/(staff)/staff/(protected)/layout.tsx` above route `loading.tsx` boundaries; moved the 24 non-login staff route files under `(protected)` with identical contents, leaving only `login` and `login/help` public. `tests/unit/staff-session.test.ts` (8) covers anonymous, disabled-token, disabled-reloaded-row, missing-row, success and redirect paths and PASSED. `tests/staff/ad6.spec.ts` now requires status `307` and a `Location` header containing `/staff/login` for `/staff`, `/staff/account`, `/staff/media`, `/staff/settings`, `/staff/manage/faculty` and `/staff/manage/users`; `tests/staff/ad5.spec.ts` path expectations updated. E2E/staff suites NOT RUN (need isolated DB/browser fixtures). |
| Viewer strict read-only | Added `updateUser` in `src/access/index.ts` and wired it to `Users.access.update`: anonymous, disabled and `viewer` are denied (including the viewer's own row); admin is allowed; other active roles are self-only. Unit coverage in `tests/unit/access-viewer.test.ts` PASSED; added self-PATCH denial expecting HTTP 403 in `tests/e2e/viewer.spec.ts` and Payload `update` rejection in `tests/integration/viewer-role.test.ts` (both suites NOT RUN; need isolated DB/bucket). |
| Anonymous `/admin` 200 investigation | **Expected Payload/Next.js behavior; no additional server-side protection needed.** Installed-source inspection (`@payloadcms/next` 3.94.2 `views/Root/index.js:125-140` and `utilities/isPublicAdminRoute.js`, `payload` 3.94.2 `auth/getAccessResults.js`) confirms the generated admin page's async `generateMetadata` resolves the generic `Dashboard` title without auth while Next.js 16.5 streaming metadata can flush a `200` shell (recorded in `docs/audit/final-evidence/http-probe.json`: no `Location`, `Cache-Control: no-store`, `X-Robots-Tag: noindex, nofollow, noarchive`). Before resolving route data or rendering the admin view, `RootPage` checks `permissions.canAccessAdmin` (computed by `initReq` via `getAccessResults`/`Users.access.admin`; false for anonymous/denied roles) and calls `redirect(handleAuthRedirect(...))` to `/admin/login`; the browser receives the RSC redirect and lands on the login form. No admin view or protected content is rendered, and `/admin` is not a public admin route (only login/forgot/reset/verify/logout/etc. are). `/preview/[collection]/[id]` has static `metadata`, so its redirect still returns `307` with `location: /admin/login`. No middleware or extra redirect was added (redundant with Payload's gate). Documented in `PROJECT_REFERENCE.md` §3.1; `tests/staff/ad6.spec.ts` allows `200/302/307/308` for `/admin` then asserts the browser reaches `/admin/login` and the login form renders (E2E not run). |
| OpenCode agent integration | Added native `.opencode/agents/agency-{architect,backend,code-review,database,frontend,lead,security,testing}.md`, `.opencode/skills/agency-lead/SKILL.md` and `.opencode/` in `.gitignore`; `.commandcode/` untouched. All agents read-deny `*.env` and `*.env.*` (with `*.env.example` allowed); read-only specialists deny edit/shell/web/subagent; frontend/backend allow edit but deny shell/web/subagent; testing allows shell with gated destructive and test-runner denies while allowing bare `npm run test:unit`; lead allows only `agency-*` subagents. Every agent denies `execute` (OpenCode V2 Code Mode, not shell) per the official permissions docs. `opencode` v2.5.1 `opencode debug agents` parses all 8 agents with expected modes, and `GET /api/skill` lists `agency-lead` from `.opencode/skills/agency-lead/SKILL.md`. |

**Checks run (26 December 2026; final verification on pinned Node v22.23.5):**

The official `node-v22.23.5-win-x64.zip` was downloaded from `nodejs.org/dist/v22.23.5/`, its SHA-256 was verified against `SHASUMS256.txt` (`4a191082e9706866830379d577d2cc8a50c776fcd9436a8d061b063ed0d9a0e3`), and it was extracted user-scoped under `%LOCALAPPDATA%\Programs\node-v22.23.5-win-x64`; the system-wide Node v22.23.2 was untouched. Checks marked PASSED below were run with that directory prepended only to the shell `PATH` (`node -v` = `v22.23.5`, `npm -v` = `10.9.9`).

| Check | Result | Evidence |
|---|---|---|
| `npm run check:node` | **PASSED** | Node `v22.23.5` satisfies declared `>=22.23.5 <23` (an earlier run failed on system Node v22.23.2 before the pinned runtime was available). |
| `npm run typecheck` | **PASSED** | Exit 0 (`tsc --noEmit`). |
| `npm run lint` | **PASSED** | Exit 0 (`eslint .`). |
| `npm run format:check` | **PASSED** | Prettier reports all matched files formatted. |
| `npx vitest run tests/unit/secure-cookies.test.ts tests/unit/access-viewer.test.ts --reporter=verbose` | **PASSED** | 2 files, 14 tests (earlier focused run on Node v22.23.2; both files are included in the final 19-file unit suite below). |
| `npx vitest run tests/unit/staff-session.test.ts --reporter=verbose` | **PASSED** | 1 file, 8 tests (earlier focused run on Node v22.23.2; included in the final 19-file unit suite below). |
| `npm run test:unit` | **PASSED** | 19 files, 143 tests (Vitest 5.1.2 on Node v22.23.5). |
| `git diff --check` | **PASSED** | No whitespace errors (CRLF conversion warnings only). |
| `npm run build` | **NOT RUN** | `prepare-deploy.mjs` rewrites tracked generated legacy views and variants; not run without a preservation plan. |
| `npm run test:integration`, `npm run test:e2e`, `npm run test:a11y`, `npm run verify:storage`, `npm run verify:content`, `npm run lhci*` | **NOT RUN / BLOCKED** | Require an isolated Neon branch/DB and dedicated bucket; the working `.env` targets operational Neon `main`, so running them would risk operational data and violate `AGENTS.md` §18. |

**Independent review (26 December 2026):** `agency-code-review` initially returned **APPROVE WITH SUGGESTIONS** (no blockers); all suggestions were addressed (OpenCode `execute` confirmation, broader `.env.*` read denies, `agency-testing` test-runner denies, `Location` wording, focused `staff-session` tests, status-header label), the follow-up verdict was **APPROVE**, and a final review of the complete uncommitted diff also returned **APPROVE** with no blockers, suggestions or nits. The review covered the uncommitted diff only; it is not owner approval to commit or deploy, and the **NO-GO** verdict remains unchanged.

---

#### 4. Architecture (As Built)

```
Visitor ──► Next.js 16 App Router (public route group) ──► Payload Local API / Neon PostgreSQL (published projections)
                │                                             └─► public media objects (local/S3-compatible; legacy variants at build)
Staff   ──► /staff portal (custom React server actions + Payload auth) ──► workflow/access hooks ──► Neon + S3/local media
Admin   ──► /admin (Payload built-in admin; fallback/manage)  ──► same collections/access/hooks
IGRIS   ──► /api/chat/stream, /api/study/chat ──► shared handler ──► Postgres limits/leases ──► TokenRouter LLM (disabled by default)
Publish ──► Payload hooks ──► Next revalidation of affected paths / sitemap
```

- **Single modular monolith:** Next.js App Router + Payload 3 embedded (`withPayload`), PostgreSQL via `@payloadcms/db-postgres`, no Express/Redis/Docker/WebSocket/microservices. `pg` pools used for upload-limit and IGRIS atomic counters/leases.
- **Public rendering:** server components fetch through `src/server/content.ts` with `overrideAccess: false`; legacy views are generated checked-in TSX under `src/components/public/legacy/views` from `docs/audit/legacy-views/*.html`; a client `LegacyRuntime` handles navigation/data hooks, mobile nav, hero/news rotation, filter chips, lazy media promotion and scroll-top. `LegacyHashRedirect` maps old hash URLs.
- **Hybrid data states:** `/`, `/faculty`, `/faculty/technical-staff`, `/resources` are **flag-gated** (static legacy unless Site Settings switch true). `/gallery` always fetches published albums but appends them to four static Google Photos cards. `/announcements`, `/events`, `/faculty/[slug]`, `/infrastructure/[slug]`, `/gallery/[slug]`, `/achievements`, `/pages/[slug]`, `/search` always use DB. `/objectives`, `/academics/calendar`, `/placements`, `/placement-guide`, `/contact`, `/privacy`, `/accessibility`, four infrastructure category pages are static checked-in views.
- **CMS:** 18 collections + `site-settings` global. Workflow-enabled (drafts/versions): announcements, faculty, staff, events, resources, gallery-albums, facilities, placement-reports, achievements, pages. `workflowStatus` (draft/in_review/published/archived/rejected) is enforced server-side by `enforceWorkflow` (also on Local API), with `setCreatedBy`, `auditWorkflowChange`, `revalidateContent` after-change hooks, `requireApprovedMedia`, verification gates, placement percentage derivation, URL validation and media-delete reference guard. Public projections enforce published + verified/consent where applicable.
- **Staff portal:** `/staff` group with role-scoped dashboard, notice/event forms, 5-step album wizard, profile self-service (linked faculty), publisher review queue, media library/review/bulk approval, schema-driven manage screens for 14 catalogues, admin settings and account admin, `/staff/upload` POST route with idempotency + rate limit.
- **Storage/media:** legacy assets stay in `legacy/Assets` (LFS) and are copied to gitignored `public/Assets` at build; `prepare-deploy.mjs` builds hashed variants (`[240,480,768,960,1600]`, AVIF/WebP/JPEG), Font Awesome subset, `<picture>`/srcset/dimensions/eager-active-slide rewrites and `preload="none"` videos. CMS media uses Payload uploads (local `/media` or S3-compatible bucket when configured), sharp re-encode, magic-byte checks, 5 MB file / 25 MB video limits, approval/consent fields, `next/image` helper and 60 s signed draft downloads.
- **Preview/admin:** Payload `/admin`, `/api/*`, `/api/graphql`, `/api/graphql-playground`; custom `/preview/[collection]/[id]` (session required, redirects unauthenticated). Private routes/caches are `no-store` + noindex.
- **Known architectural quirks:** build mutates tracked generated TSX files and `ContactView.tsx` in place; `workflowRead` has no faculty-role branch at collection level (profile path is separate); media-delete guard omits `gallery-albums.videos.video` and `media.poster`; CMS media only offers Payload image sizes, not legacy hashed pipeline.

---

#### 5. Technology Stack & Repository Map

**Runtime/deps (pinned in `package.json`, lockfile committed):** Next.js 16.5.0, React/React-DOM 19.3.1, Payload 3.94.2 (`db-postgres`, `next`, `richtext-lexical`, `storage-s3`), `pg` 8.23.1, `sharp` 0.35.6, `zod` 4.6.7, `dotenv`, `server-only`, `graphql` 16, `@fortawesome/fontawesome-free` 6.5.1 (subset at build). Dev: TypeScript ^5.9 strict, ESLint ^10 + `eslint-config-next` 16.5.0, Prettier 3.10.2, Tailwind 4.3.3, Vitest 5.1.2, Playwright 1.65.2 + axe 4.14.1, `@lhci/cli` 0.16.1, `linkinator` 8.1.0, `tsx`, `@neon/config`. Engine `>=22.23.5`; `.nvmrc` 22.23.5. Source ~28.4k lines TS/TSX/CSS; tests ~7.9k lines.

**Key tree**

```
AGENTS.md, README.md, PROJECT_STATUS.md, PROGRESS.md (this file), NEXT_AGENT_HANDOFF.md
src/
  app/(public)/…            public routes, layout, not-found, robots.ts/sitemap.ts (under src/app)
  app/(staff)/staff/…        dashboard, login/login help/account/profile, media, media/review, review,
                            albums, announcements, events, manage/[collection]/[[...record]], settings, upload/route.ts
  app/(payload)/…            Payload admin catch-all, REST /api/[...slug], GraphQL, GraphQL playground
  app/(preview)/preview/[collection]/[id]/page.tsx
  app/api/chat/stream, app/api/study/chat   IGRIS routes
  collections/ (18)          Users, Media, Announcements, Events, Faculty, Staff, GalleryAlbums, Resources,
                             PlacementReports, Achievements, Pages, Facilities, AuditLogs, AcademicYears,
                             Programs, Regulations, Subjects, Companies
  globals/SiteSettings.ts
  payload.config.ts, payload-types.ts
  payload/collections/…      workflow.ts + hooks (enforceWorkflow, auditWorkflowChange, revalidateContent,
                             preventReferencedMediaDelete, setCreatedBy, workflow fields/actions)
  access/index.ts, lib/{roles,workflow,upload-limit,slug,announcement,media,revalidate-paths,site-url,indexing}.ts
  server/content.ts          public read helpers (overrideAccess:false)
  components/{public,staff,admin,igris}/…
  features/igris/            config, validation, limits, storage, handler, provider, prompt, runtime
  styles/                    globals.css, legacy.css, parity-overrides.css, fontawesome-subset.css, staff portal CSS
db/
  migrations/ (10 migrations + index.ts; first 5 with JSON snapshots; later 5 hand-written TS SQL)
  seeds/seed.ts              synthetic content + optional SEED_TEST_ACCOUNTS=1 fixture users (no non-local environment guard)
scripts/
  ad8/ (24 scripts)          verify-runtime/content/invalidation, prepare-deploy, image variants, font subset,
                             security check, node check, ad13/ad14 measurement & attribution scripts
  audit/, parity/, backup/rehearse.ps1, migrate-legacy/, check-neon.ts, verify-migration.ts,
  replay-migration.ts, reset-db.ts, link-check.mjs, verify-storage.mjs, verify-prod.ts?, verify-invalidation.ts?
tests/
  unit/ (12 files, 99 tests), integration/ (9 files, 52 cases; skipped without DATABASE_URL),
  e2e/ (6 specs, 33 tests; Chromium only; root config excludes staff),
  staff/ (10 specs, 38 tests; hardcoded ports 55446/3494, Windows/PG17 temp path, S3_BUCKET assertion)
docs/ (audits, architecture, adr, plans, migration, runbooks, evidence)
legacy/                      original static site, assets (LFS), API handlers, README.md; archival reference
.github/workflows/wp2.yml    only CI workflow (pull_request / push upgrade/v2)
public/                      logos, icons, fonts/fa-solid-subset.woff2; generated gitignored Assets/ and media-optimized/
next.config.ts, tsconfig.json, eslint.config.mjs, .prettierrc.json, vitest.config.ts, playwright.config.ts,
.env.example, .gitignore, .gitattributes, .nvmrc
```

**Missing/extra at root:** no `middleware.ts`; no root `vercel.json` or `render.yaml` (only `legacy/vercel.json`); no deploy workflow or Dependabot config; `.commandcode/taste/taste.md` is local tooling residue.

---

#### 6. Decision Ledger (Preserved, Superseded, Open)

| # | Decision / origin | Current status | Notes |
|---|---|---|---|
| L1 | Locked stack (AGENTS §1.1): Neon PostgreSQL; Next.js App Router + strict TS; Tailwind; Vercel hosting; media never Git/Postgres (object storage + CDN); modular monolith; PostgreSQL search; GitHub Actions; Vitest/Playwright/axe/Lighthouse; invite-only staff accounts, no public signup | **Locked — still binding** | Deploy target plan/domain unresolved (§18). Legacy media under `legacy/Assets` contradicts the end-state "0 MB in active tree" but is retained by later decisions F/AD-9 until verified migration/cutover. |
| L2 | Defaults: embed Payload CMS (Postgres adapter, built-in auth, versions/drafts/access); object storage order Neon Object Storage → R2 → etc.; unlisted YouTube only; click-to-load video with poster | **Implemented & exercised; formal ADR acceptance not recorded** | Payload 3 spike clearly succeeded and runs all CMS/storage/workflow. S3-compatible adapter configured; runtime object store not verified in this audit. ADRs 0001/0002 still say "Proposed"/pre-implementation — owner should formally accept/record. |
| L3 | AD-1…AD-6 staff portal redesign: role-scoped `/staff` portal, review flow, revisions/return/archive/restore, conflict detection, unified manage screens, Release 1/2 acceptance and parity gate; `/admin` remains Payload built-in fallback | **Implemented locally; historical acceptance evidence** | Evidence in `ADMIN-REDESIGN-VERIFICATION.md`, staff-ad5 capability inventory, staff Playwright suite. Later AD-7/8/9/12/13/14 and current audit supersede readiness statements; no current E2E re-run. |
| L4 | AD-7 upload fixes, synthetic cleanup, Contact "Staff Login" → `/staff/login` | **Code retained; database cleanup no longer true** | Link/fixes exist. Previous cleanup was not durable: operational DB now holds synthetic published records and 30 active test accounts. Backup-before-cleanup principle preserved. |
| L5 | AD-8 remediation + Node floor `>=22.23.5`, Node 22.23.5 pinned (`.nvmrc`), LFS CI checkout | **Implemented locally; Node 22.23.5 now passes; CI never run** | Performance improved but mobile targets still fail. |
| L6 | AD-9 account cleanup: disable (not delete) six seed fixtures IDs 1,2,3,4,108,115; preserve 105 editor + 106 admin | **Partially valid; superseded by new finding** | 105/106 remain active; six older fixtures likely still disabled; but IDs 352–432 (30 active fixtures) were never cleaned. Do not reuse old SQL beyond its scope. |
| L7 | AD-9 legacy media decision / AD-11 F: keep legacy media in `legacy/Assets` (LFS) as build input, CI `lfs: true` | **Current working decision; deferred target conflict** | Needed for parity/optimizer build; target of 0 MB media in active Git tree remains unmet; cutover must resolve. |
| L8 | AD-11/AD-12 owner decisions: **A** image formatting strategy (AVIF/WebP); **B** carousel on-demand activation; **C** content-hashed variants + immutable caching; **D** 768w mobile hero rung; **E** gallery parity recapture or written exception; **F** retain legacy media / LFS CI | **A, B, C, D implemented locally (AD-12/14); E unresolved; F active** | AD-12 implemented A/C/D/B, parity still 44/45 (mobile gallery mean delta 0.78 vs 0.70 threshold); E must be recaptured at cutover or formally excepted in writing. F workflow line added. All uncommitted on top of `c4202f9`. |
| L9 | AD-13 measured readiness: 72-gate register, NO-GO; CI not verified; CMS switches off; real import BLOCKED; parity exception documented | **NO-GO stands; register partially stale** | C3 and C3a now FAIL (this audit). P1/P2 remain FAIL; P3/P4/P10 PASS. No newer full register produced. |
| L10 | AD-14 partial remediation: 240w rung, Font Awesome subset, eager active slides, modern AVIF/WebP variants across 5 widths, `<picture>` promotion | **Uncommitted, partially complete; not Lighthouse-verified** | 13/13 `ad14-gates` pass; 588 variants; AD-14 Lighthouse campaign/report/register NOT RUN; Playwright measurements still fail P1/P2. Needs review/commit decision. |
| L11 | README/architecture/ADR descriptions ("WP2 spike; decision awaiting approval"; old test counts/status; plan docs) | **Superseded / outdated** | Preserve for history; use this file for current truth; schedule doc rewrite (§16). |
| L12 | Cleanup immutability rules: no deletion without approval, no Git history rewrite/LFS purge, no paid services without approval, no fabricated facts | **Binding** | Carried into Agent Instructions (§20.10) and cleanup proposal (§17). |
| L13 | PR #1 CI repair (20 December 2026): gate the operational staff-accounts assertion on `EXPECTED_ACTIVE_USER_IDS`; add CI-only e2e fixture provisioning | **Applied locally; CI re-run NOT RUN; not pushed/merged** | Fixes the run `50524778993` failure (fresh disposable DB has one active seed admin and no editor). Provisioning script is localhost-only and `ALLOW_SEED`-gated. Vercel Preview failure is an owner-side Preview env issue (log not retrieved); no Vercel/Neon change made. |

---

#### 7. Feature-by-Feature Status

Percentages are **planning estimates** (implementation / verified-or-tested / production-ready), not test coverage or quality scores. "Verified" in this table means the evidence cited exists; scope (local/synthetic/prior artifact) is stated.

| Feature / area | Status | Impl % | Verified % | Prod-ready % | Verified evidence & main gap |
|---|---|---:|---:|---:|---|
| Foundation: Next.js/Payload/TS strict/build/route shell | COMPLETED AND VERIFIED (local) | 100 | 85 | 20 | Node guard, tsc, lint pass; earlier build 27/27 pages; runtime server 200. Build side effects and hosted deployment unverified. |
| Legacy route parity + hash map (15 views) | NEEDS IMPROVEMENT (1 visual gate) | 95 | 85 | 20 | All routes respond; AD-6 parity clean-baseline 44/45 visuals, 51/51 interactions; latest mobile gallery delta 0.78 fails 0.70 threshold; E unresolved/recapture. |
| Static statement/utility pages (`/objectives`, `/academics/calendar`, `/contact`, `/placement-guide`, labs/library/classrooms/seminar-hall) | COMPLETED AND VERIFIED (functional) / content unverified | 85 | 55 | 10 | 200 routes; contact Staff Login fixed; contrast fixes; axe prior. Content includes unverified claims/emails and duplicated external links. |
| Privacy & accessibility statements | PARTIALLY IMPLEMENTED | 40 | 20 | 0 | Routes render; both label themselves drafts pending department approval; policy content not signed off. |
| CMS-driven home/faculty/staff/resources (`usePublished*`) | PARTIALLY IMPLEMENTED | 60 | 25 | 0 | Switches and helpers exist; default false, static legacy still renders; C5 FAIL. |
| Faculty directory, profile, self-service | PARTIALLY IMPLEMENTED | 75 | 55 | 5 | Collection/profile workflow/self-edit implemented; index CMS switch off; synthetic published profile public; unverified data/emails; no real content. |
| Technical staff directory | PARTIALLY IMPLEMENTED | 65 | 35 | 0 | Collection/workflow exists; switch off, static view; no account link/self-service. |
| Announcements (public + expiry + workflow) | COMPLETED AND VERIFIED locally | 95 | 85 | 15 | Runtime: published synthetic visible, expired hidden 404, draft hidden; anonymous API published-only; workflow tests/prior evidence. Hosted not verified; operational data synthetic. |
| Events (public + workflow + academic year) | COMPLETED AND VERIFIED locally | 90 | 70 | 15 | Public list/detail, JSON-LD, workflow/media gates in code and prior tests; `/events` renders synthetic event publicly. |
| Gallery + memories archive | PARTIALLY IMPLEMENTED / NEEDS FIXING | 75 | 50 | 5 | Album wizard/detail/video poster gate exist; zero real albums; published synthetic album reachable at direct URL though `list_on_campus_gallery=false`; index appends to static Google Photos cards; P2 transfer fails; mobile parity exception. |
| Resources/notes | PARTIALLY IMPLEMENTED | 55 | 25 | 0 | Collection/workflow/verified-source gate; CMS switch off; static Blogspot links (baseline: 20 URLs, 12 dead; ownership unverified); search links to `#resource-*` anchors that are not emitted; no resource detail route. |
| Placements | NEEDS FIXING | 40 | 20 | 0 | Static page still shows unsourced 20 LPA / 45+ / 92% / 180+; doesn't consume verified placement reports; report collection/derivation exists; no verified official source. |
| Achievements, facilities, pages (CMS pages) | IMPLEMENTED BUT NOT VERIFIED | 80 | 55 | 5 | Routes/collections/verification/media gates and tests exist; only synthetic/probe records; direct public access exposes them. |
| Search | NEEDS FIXING | 60 | 30 | 5 | Route queries 8 collections, max 8 each (not demonstrated full-text); returns synthetic content; broken resource anchors; no manual eval. |
| SEO: metadata, JSON-LD, sitemap, robots, redirects | PARTIALLY IMPLEMENTED | 65 | 40 | 5 | Per-page metadata/JSON-LD, redirects, robots/sitemap generated; indexing off → sitemap empty and robots disallow `/`; canonical/localhost; sitemap includes redirect-only route; structured data only as accurate as unverified content. |
| Headers / CSP / baseline security | PARTIALLY IMPLEMENTED | 60 | 45 | 10 | CSP + headers verified in response; no HSTS on localhost; `'unsafe-inline'` script/style; no generic REST/GraphQL rate limit; prod checker passed preview/local only. |
| IGRIS Phase A protection | IMPLEMENTED BUT NOT VERIFIED at runtime | 85 | 55 | 0 | Shared handler, limits/leases in Postgres, budgets, origin/content-type/body/message caps, timeout, provider error mapping, HTML escaping/markdown, no transcript storage; unit/integration tests exist; disabled by env (`IGRIS_ENABLED` unset); GET 405 observed; live abuse test NOT run this audit. |
| IGRIS Phase B grounding/retrieval/memory/citations | NOT STARTED | 5 | 0 | 0 | Single-turn prompt only; `sources: []` always; no approved corpus/pgvector/memory/evaluation. |
| Staff portal workflows (dashboard, notices, events, albums, media, review, manage, settings) | IMPLEMENTED BUT NOT VERIFIED end-to-end | 85 | 60 | 10 | Static code audit shows complete flows with server-side re-checks; prior staff suite/axe evidence exists in docs; not re-run this audit; staff suite not CI-wired; upload ceiling, auth gaps and data incident block readiness. |
| Staff accounts, auth & authorization | NEEDS FIXING (Critical) | 65 | 35 | 0 | Roles, server predicates, lockout (5/10 min), disabled-user denial, `beforeLogin`, access rules exist; but 30 active fixture accounts incl. admin/publisher in operational DB; no MFA, email reset/recovery, session revoke UI/list, password change only via `/admin/account`; no recovery email adapter; logout replay gap previously recorded. |
| Payload workflows, validation, audit, revalidation | IMPLEMENTED BUT NOT VERIFIED in operational/hosted | 90 | 70 | 10 | Server-side workflow guard incl. Local API; media consent + verification gates; media reference checks; revalidation hooks; prior 151 Vitest evidence. Audit logging only workflow transitions (no account/media/settings writer); delete guard misses video/poster; faculty collection read quirk. |
| Legacy media optimization (variants, lazy, fonts, video preload) | COMPLETED AND VERIFIED locally (uncommitted) | 85 | 80 | 10 | `ad14-gates` 13/13; P3 hero pass, P4 0 video bytes before play, P10 immutable hashed variants; 588 variants; FA subset 18.4 KB/9.5 KB. P1/P2 still fail; AD-14 uncommitted/unmeasured Lighthouse. |
| CMS media upload, storage & delivery | PARTIALLY IMPLEMENTED / NEEDS FIXING | 55 | 35 | 5 | Magic bytes/EXIF strip/checksums/imageSizes/S3 adapter/approval/signed drafts exist; hosted upload route hard-caps ~4.5 MB (413) while video allowed 25 MB, no direct-to-storage upload; no malware scan; delete guard misses video/poster; `verify:storage` NOT run; local fallback allowed in prod with warning only. |
| Accessibility (WCAG 2.2 AA) | NEEDS IMPROVEMENT | 70 | 45 | 5 | Skip link/landmarks/lang, labels, contrast fixes, reduced-motion CSS, axe prior zero serious/critical. Gaps: hero pause hover-only; news rotation not reduced-motion gated; unconditional smooth scroll; no `<track>` captions/transcript; dropdowns lack arrow-key menu; `main:focus` outline removed; manual screen-reader/keyboard NOT RUN. |
| Performance | NEEDS FIXING | 70 | 40 | 0 | P3/P4/P10 pass; P1 mobile LCP fails latest full Lighthouse (4119 ms `/`, 4989 ms `/gallery`); P2 transfer fails (`/faculty` 1823 KB, `/gallery` 1352 KB; AD-14 `/gallery` 1164 KB still >1 MB); AD-14 partial Playwright LCP 3236/2788 ms; main-thread JS/CSS bottleneck measured (no JS −592 ms FCP; legacy.css −244 ms; FA CSS −160 ms). |
| Database schema, migrations, seeds, integrity | IMPLEMENTED BUT NOT VERIFIED fresh this audit | 80 | 55 | 10 | 10 registered migrations, `push:false`, required tables/columns; prior migration/restore checks. Last 5 migrations hand-written without snapshots; seed has no non-local guard; operational DB reached by fixtures/synthetic records; `verify:migration`/`verify:fresh` NOT rerun. |
| Real content migration (§14) | BLOCKED | 55 (tooling) | 20 | 0 | Importer dry-run manifest 173 rows / 54 MB media (99 pending apply, 50 pending approval, 21 skipped, 3 blocked) from docs; `--apply` guards exist (one hardcoded denylist) but no approved content/rights/consents/docs, so zero real records imported. |
| Backups & restore | PARTIALLY IMPLEMENTED | 35 | 20 | 0 | Manual runbook + `scripts/backup/rehearse.ps1` scratch loopback rehearsal exist (prior restore rehearsal evidence); no scheduled DB export, no media-byte backup schedule, no destination/retention/encryption/RPO approved; not re-run. |
| Monitoring, alerting, error tracking | NOT STARTED | 5 | 0 | 0 | Only console logs/IGRIS telemetry lines and content-unavailable logs; no Sentry/OTel/uptime/alert config. |
| Tests, QA & CI | PARTIALLY IMPLEMENTED | 75 | 45 | 0 | 99 unit + 52 conditional integration tests, 33 e2e + 38 staff Playwright tests in source; prior Vitest 151/151; no coverage config/threshold; staff suite non-portable and outside root config; CI never run; e2e not verified, recent run produced failures. |
| Deployment, hosting, domain, release config | BLOCKED | 30 | 10 | 0 | No root deploy config/workflow; domain/plan/budget/approvers open; no production-like rehearsal; branch unpushed; indexing intentionally off. |
| Optional extension modules (research, industry, alumni, accreditation, accreditation docs, clubs, etc.) | NOT STARTED | 0 | 0 | 0 | `/research`, `/industry`, `/alumni`, `/accreditation` return 404; only relevant where content/ownership is verified per AGENTS. |
| **Overall (estimate)** | **NO-GO** | **~70** | **~45** | **~10** | Weighted judgement across rows above; critical data defects and blocked owner inputs dominate production readiness. |

---

#### 8. Completed vs Partial vs Remaining Work

##### Completed and verified (scope-limited)

- Local engineering foundation: strict TS, lint, security check (preview/local), production build, runtime smoke 81/81, AD-14 gates 13/13.
- Legacy views/routes: all 15 legacy views mapped to real routes; redirects/hash map; Contact Staff Login link; prior AD-6 parity 44/45 visuals + 51/51 interactions (exception E pending).
- Core workflow implementation: 10 workflow collections with server-enforced states/transitions, return-with-reason, archive/restore, conflict guards, media approval gate, verification gates, revalidation hooks, role predicates; local test artifacts.
- Staff portal feature set: role-scoped dashboard, notice/event/album authoring, publisher review, media library/bulk approval, faculty self-profile, generic manage screens, settings, accounts admin.
- Legacy media optimization pipeline: 588 variants, hashed immutable caching, duty-aware eager/lazy images, video poster/preload-none click-to-play, Font Awesome subset, hero under 200 KB, zero video bytes before play.
- Static SEO/security plumbing: per-route metadata/JSON-LD, sitemap/robots generators, noindex/private cache headers, redirects, CSP/security headers, per-page canonical logic.
- IGRIS Phase A code protections and unit/integration coverage (runtime disabled, live abuse not verified).

##### Partially implemented / implemented but not verified

- CMS-driven public home/faculty/staff/resources switches (default off; legacy static views still primary).
- Real gallery memories archive (schema/wizard/detail exists; no real albums; index appends to hardcoded cards; synthetic album leak).
- Announcements/events/achievements/facilities/pages/search operational use (only synthetic/probe data; no approved production content).
- Staff portal full E2E acceptance, preview flows, mobile workflows and manual a11y not re-verified.
- Media storage path: S3 adapter and validation exist but uploaded >4.5 MB videos blocked; no direct-to-storage presigned path; no malware scanning; storage verifier not run.
- Placements/resources pages vs CMS models (pages remain static/unverified/rights-unclear).
- Auth basics exist, but recovery/MFA/session revocation/audit completeness/unlock UX missing; operational accounts compromised by fixtures.
- Backups: manual runbook + rehearsal script; no live schedule/test.
- Testing infrastructure: unit/integration strong, CI workflow defined but never executed; E2E/staff suites not reliably green/portable.
- Documentation: current architecture/ADRs/README/runbooks partially stale; this file is the new single status source.

##### Not started / blocked / remaining

- **Critical:** operational DB fixture-account removal + credential/session remediation; synthetic/probe record removal/unpublish; environment isolation & seed guard; fixing `verify-content` false negative; recovery of gates C3/C3a.
- **Owner-blocked:** official content/source documents, consent/permissions, approved email/contact facts, notes ownership, domain, Vercel plan, budget/payment methods, admin appointments, backup destination, monitoring/on-call, indexing/Search Console, CI push authorization, phone/manual-SR acceptance, E decision, formal ADR acceptance.
- **Engineering remaining:** performance P1/P2; real content import/application; placements CMS integration; resources anchors/rights; gallery archive real data/static cards; large-video direct upload; MFA/reset/session policy implementation; audit log completeness; media delete-reference gaps; malware-scan policy; scheduled backup + media backup; monitoring/alerts; CI/CD + portable tests; security hardening (CSP unsafe-inline, canonical/HSTS/indexing config, API rate limits); manual accessibility fixes; real-device/screen-reader tests; production-like rehearsal + cutover/rollback; optional IGRIS Phase B and extension modules.

---

#### 9. Bugs, Security & Reliability Findings

| ID | Sev | Finding | Evidence | Remediation / status |
|---|---|---|---|---|
| F-01 | **Critical** | 30 active `@example.test` fixture accounts (IDs 352–432) in operational Neon, incl. admin/publisher/editor/faculty with known test passwords; 41 total/32 active. Contradicts AD-9 two-account state. | `verify-content.mjs` failure + read-only SQL. | **Open.** Before any preview/production sharing: take verified backup, transactionally disable/contain fixtures (prefer disable not delete), rotate admin credentials, invalidate sessions, verify only IDs 105/106 active, add seed/test environment guard, fix check script. Owner approval required. |
| F-02 | **Critical** | Published synthetic/probe records reachable publicly via `/announcements`, `/events`, `/faculty/synthetic-faculty-a`, `/gallery/synthetic-campus-album`, `/search?q=synthetic`; contradicts AD-13 C3 PASS; `verify-content` synthetic check gave false negative. | HTTP probes + SQL counts (§3.3). | **Open.** Backup then owner-approved unpublish/archive/delete synthetic rows; audit root cause (seed run against operational DB?), enforce DB branch/env isolation, fix `verify-content`, update gate register (C3 FAIL). |
| F-03 | High | Performance targets still fail: latest full mobile Lighthouse LCP 4119 ms `/`, 4989 ms `/gallery` (≤2.5 s); initial transfer `/faculty` 1823 KB, `/gallery` 1352 KB (target ≤~1 MB); AD-14 partial measurements still over (3236 ms `/`, 2788 ms `/gallery`, 1164 KB transfer). | AD-13 report; AD-14 progress; `ad14-gates` only covers P3/P4/P10. | **Open.** Run AD-14 Lighthouse campaign after commit; reduce JS/CSS blocking cost (measured: no JS −592 ms FCP; legacy.css −244 ms; FA CSS −160 ms), split/trim hero page scripts, reduce gallery initial payload; or owner accepts written exception. |
| F-04 | High | Zero approved real content; static legacy pages still present unsourced claims as fact ("92%", "20 LPA", "720+", "Autonomous/NBA/NAAC A+", "50,000+ volumes", etc.), mixed email domains, Gmail contact, dead/duplicated external links. | Static view audit; baseline/content inventory; C4/C5/C6/C7/C8 FAIL in AD-13. | **Open/Blocked on owner.** Obtain official docs/consents/rights; neutralize/qualify unverified claims (also decide legacy hotfix); enable CMS switches only with approved data. |
| F-05 | High | Auth hardening gaps: no email/password recovery, MFA, explicit session revocation/list; password change only through `/admin/account`; login lockout exists; logout-replay limitation previously recorded. | Static code audit; ADMIN-PORTAL-AUDIT/AD-6 accepted limits; `/staff/login/help` text. | **Open.** Decide launch bar; implement email reset + session revocation; MFA for privileged users or documented contingency. |
| F-06 | High | Hosted upload route caps requests at ~4.5 MB and returns 413 saying direct-to-storage upload is not enabled, while Media allows 25 MB video; large videos cannot be uploaded by staff. | `src/app/(staff)/staff/upload/route.ts`; Media config. | **Open.** Implement presigned direct-to-storage upload with finalize checks, or lower/communicate limit + separate path. |
| F-07 | High | Backups and monitoring not operational: manual restore runbook/rehearsal only; no scheduled DB export, media-byte backup, destination/retention/encryption; no uptime/error alerts. | Runbooks/scripts; static repo audit. | **Open/Blocked on infra decisions.** Schedule encrypted DB + media manifest backups; test restore; add monitoring/alerting. |
| F-08 | High | CI never executed; E2E/staff suites not verified and not portable; staff suite hardcodes ports 55446/3494, Windows PG17 temp path, `S3_BUCKET`, outside root Playwright config; earlier Playwright run failed with 69 artifacts. | Workflow triggers; test configs; session artifacts. | **Open.** Push branch/PR (owner authorization), Linux-compatible staff test env, fix failing E2E, add coverage thresholds and extra verifiers. |
| F-09 | High | No deploy configuration/release gate at root; unpushed dirty branch; production security check only enforced when production env flags set. | Repo audit; `check-production-security.mjs` preview/local result. | **Open/Blocked.** Define hosting project/config, branch-to-env mapping, enforced production validation, preview→production gate. |
| F-10 | Medium | Media integrity gaps: delete-reference hook omits `gallery-albums.videos.video` and `media.poster`; DB FKs on `video_id` are `ON DELETE SET NULL`; no malware/AV scan for PDF/MP4; local-disk storage remains possible in production (only warning). | Static code audit; migrations; `check-production-security` behavior. | **Open.** Extend reference guard, require object storage in production check, add scanning policy, verify integrity. |
| F-11 | Medium | Audit log incomplete: only workflow transitions to published/archived/in_review/rejected written; `account_changed`/`media_deleted` enums unused; account/role/status changes, media deletions, settings edits not audited. | `auditWorkflowChange.ts`, `AuditLogs.ts`. | **Open.** Write hooks/actions for account/media/settings changes; test immutability. |
| F-12 | Medium | Accessibility defects: hero pause hover-only (no keyboard/touch pause), news rotation ignores reduced motion, unconditional smooth scroll, `AlbumVideo` no captions `<track>`, dropdown menus lack arrow-key handling, `main:focus` outline removed, no manual SR/keyboard pass. | Code audit; AD-6/13 notes. | **Open.** Fix controls/motion/captions/focus; schedule manual keyboard + screen-reader pass. |
| F-13 | Medium | Build mutates tracked source (`prepare-deploy.mjs` rewrites generated legacy views and `ContactView.tsx` in place; deletes/recreates generated dirs), making builds side-effectful and dirty tree. | `prepare-deploy.mjs`, git status. | **Open.** Move generated artifacts out of tracked source or make generation explicit/CI-checked; keep build idempotency test. |
| F-14 | Medium | Seed/migration guards weak: `db/seeds/seed.ts` has no non-local guard; replay/reset rely on env flags; `migrate-legacy/guard.ts` hardcodes temporary Neon identifiers; seed `overrideAccess:true`; `system` context bypasses workflow. | Code audit. | **Open.** Environment attestation/allow-list (only isolated branch), fail closed on production/main; document test DB policy. |
| F-15 | Medium | Resource search links point to `/resources#resource-<slug>` but no element emits that anchor; search is simple per-collection query not proven Postgres full-text; results include synthetic records. | `content.ts`/`PublishedContent.tsx`/`NotesView.tsx`/search route audit. | **Open.** Emit anchors or change link target; verify search method/performance; retest published-only after cleanup. |
| F-16 | Medium | Production SEO/origin config unset: `NEXT_PUBLIC_SITE_URL=http://localhost:3000`, indexing off, robots disallows all + localhost sitemap, sitemap empty; sitemap static list includes redirect-only `/faculty/publications`; JSON-LD depends on unverified data. | Env/probe/code. | **Open/Blocked** on domain. Configure production origin, robots/canonical/OG, indexing gate, Search Console; exclude redirect-only route. |
| F-17 | Medium | CSP uses `'unsafe-inline'` for script/style; no nonce/hash strictness; HSTS only when origin https; API/GraphQL lacks generic rate limit/WAF; generated GraphQL playground route exists. | Response headers; `next.config.ts`; route listing. | **Open.** Staged CSP hardening, verify production HSTS, decide whether playground should be disabled outside dev, add API rate limits if exposed. |
| F-18 | Low | `prettier --check .` fails on two untracked probe scripts; docs have stale counts/status; `PROJECT_STATUS.md` 2180 lines stops at AD-12; README describes WP2 spike. | This audit. | **Open.** Format/fold probes; execute cleanup §17; keep PROGRESS.md current. |
| F-19 | Low | Contact/emails/rights unresolved: mixed domains, Gmail department contact, Blogspot/Drive/Google Photos links with disputed ownership/dead URLs; no data-rights record for identifiable people; privacy/a11y statements drafts. | Baseline/content inventory; static views; privacy pages. | **Open/Blocked on owner.** Verify official contact, ownership, consent and retention; finalize policy pages. |
| F-20 | Low | Test/runtime coverage gaps: no Vitest coverage thresholds; integration skipped without DB; unit tests cover logic but not all workflows; IGRIS live/provider not integration-tested in live config; no real-device test. | Config/static audit. | **Open.** Add coverage thresholds, required DB CI, live provider canary/controlled test, device matrix. |

---

#### 10. Technical Debt & Refactoring Needs

1. **Documentation sprawl/conflicting status:** 47 Markdown files, multiple status/readiness registers and handoffs, stale README/architecture/ADR "proposed" language, old test counts (21+11, 138, 44) and stale Lighthouse numbers. **Resolution:** keep one living `PROGRESS.md`; treat audit/AD files as dated evidence; rewrite README/architecture/runbooks/ADR status once owner accepts decisions (§17).
2. **Duplicate public content sources:** static generated TSX views vs CMS collections with switches off. Hardcoded legacy claims and duplicate external album URLs remain while CMS is parallel. **Needs** single source-of-truth migration + removal/replacement of static duplicates; currently only 4 switch-gated routes partially mitigate.
3. **Build-time source mutation:** generated TSX files and ContactView patched in place; `prepare-deploy.mjs` runs on every build; generated 588 variants (45.93 MB) rebuilt untracked. **Needs** pure generation pipeline, deterministic outputs, no tracked-file mutation, clear ownership in git.
4. **Test-environment fragility:** hardcoded Windows paths/ports/S3 bucket in `tests/staff`; staff suite excluded from root Playwright and CI; fixture script can contaminate operational DB; absence of environment guard in seed. **Needs** Linux/Docker/Neon-branch-compatible isolated test harness and fail-closed target verification.
5. **Data-model/UX duplication:** `/pages/[slug]` vs static `/privacy`/`/accessibility`; `/faculty/publications` redirect-only but included in sitemap list; `getPublishedGalleryAlbums` only list flag but detail public; `/placements` ignores report model. **Needs** route/data mapping decisions and consistency tests.
6. **Workflow/access rough edges:** `workflowRead` lacks faculty branch at collection level; permission logic duplicated between Payload hooks and staff actions/tests; `preventReferencedMediaDelete` manual list incomplete; `enforceWorkflow` bypassable via `system` context (intentional for tests/seeds but needs strict trust boundary); audit writes only transitions. **Needs** consolidation and negative tests.
7. **Migrations/seed debt:** last 5 migrations hand-written without JSON schema snapshots; no fresh-schema replay in this audit; seed unguarded; hardcoded temporary branch identifiers in migration guard. **Needs** normalized migration generation/snapshots, environment-based guard, reproducible replay evidence.
8. **Media/storage simplification:** two media paths (legacy build pipeline vs Payload CMS media) with different transforms/caching; upload ceiling vs 25 MB video; no presigned direct upload; no malware scan; possible local-disk fallback in production. **Needs** one documented delivery/re-encoding path, direct upload, deletion/integrity rules.
9. **Observability gap:** no structured logger abstraction, metrics, error reporting, or alerting; only console logs. **Needs** minimal privacy-safe monitoring integrated before launch.
10. **Config/docs drift:** `.env.example` omits many referenced vars (`ALLOW_UNPOOLED_MIGRATION`, `ALLOW_DB_RESET`, `ALLOW_REPLAY_DATABASE`, `LEGACY_IMPORT_CONFIRM`, `LEGACY_IMPORT_ALLOW_REAL_DATA`, `MIGRATION_USER_EMAIL`, `IGRIS_LEASE_TTL_MS`, `IGRIS_MAX_MESSAGE_LENGTH`, `IGRIS_MAX_BODY_BYTES`, `IGRIS_MAX_OUTPUT_CHARS`, `IGRIS_TRUST_PROXY`, `DEPLOY_TARGET`, `AD8_ENFORCE_PRODUCTION`, `SEED_TEST_ACCOUNTS`, `SOURCE_COMMIT`, `LINK_CHECK_BASE_URL`); docs mention settings not in template. **Needs** synchronize env schema/template/docs.
11. **Branch hygiene:** 176 modified + ~45 untracked entries on unpushed `staff/portal-redesign`; AD-14 uncommitted; audit evidence/scripts mixed. **Needs** owner-approved work-package commit plan/review before more changes (not done in this read-only task).
12. **Large legacy surface:** auto-generated views carry inline styles, old markup, multiple H1s/icon-only controls and legacy scripts; parity constraints limit redesign. **Needs** deliberate choice between strict legacy parity and incremental modern component replacement (§18).
13. **Source-of-truth drift in checks:** `verify-content` missed synthetic public data; gate register stale after operational changes; `verify:prod` only "preview/local" unless flags set. **Needs** stronger verifier assertions and mandatory re-measurement on evidence changes.

---

#### 11. Database, Backend, Auth & APIs

##### 11.1 Database schema, migrations and seeds

- **Provider:** Neon PostgreSQL; runtime uses pooled `DATABASE_URL`, migrations use `DATABASE_URL_UNPOOLED || DATABASE_URL`; `postgresAdapter` has `push:false` and migration directory `db/migrations`.
- **Migrations (10):** `initial`, `storage_fields`, `wp3_core_content`, `wp3_faculty_resource_fields`, `wp5_review_note`, `wp6_igris` (counter/lease tables), `wp7_upload_limits`, `campus_gallery` (`list_on_campus_gallery`), `public_sources` (site-settings switches), `video_media` (`poster_id`, duration, captions note, gallery video join/version tables). First 5 include `.json` snapshots; latest 5 are hand-written SQL TypeScript with no snapshots.
- **Tables observed via read-only SQL (non-Payload-internal list):** core/version tables for achievements, announcements, events, facilities, faculty, gallery albums (items/videos), pages, placement reports, resources, staff plus `academic_years`, `audit_logs`, `companies`, `igris_leases`, `igris_usage`, `media`, `programs`, `regulations`, `site_settings`, `subjects`, `upload_limits`, `users`, `users_sessions`; numerous `_*_v` version tables. `verify-migration` expects 36 required tables incl. `payload_migrations`, plus storage columns. Prior test/restore evidence cited 51 public tables.
- **Integrity:** unique scoped slugs/codes, versioned content tables, FKs/indexes defined in migrations; workflow/media gates in hooks; deletion reference guard incomplete (omits gallery video and media.poster). `seed.ts` creates synthetic content with `overrideAccess:true`, uses sharp to generate sample PNGs; no environment guard; optional fixture users gated by `SEED_TEST_ACCOUNTS=1` + `SEED_PASSWORD` only.
- **Operational data state (17 Dec):** table counts and public synthetic records per §3.3; not production-valid data. `site_settings` switches exist and default off (observed static behaviour); contact/canonical/contact fields stored but production values not verified.
- **Migration tooling:** `verify-migration.ts` asserts tables/columns; `replay-migration.ts` requires `ALLOW_REPLAY_DATABASE=true`, rejects `/prod|production/i`, creates a timestamped Neon DB; `reset-db.ts` requires allow flags and DB name regex `^/wp2_(ci|replay_\d+)$`; `check-neon.ts` connectivity check; `scripts/backup/rehearse.ps1` loopback PG17 restore rehearsal. `migrate-legacy/guard.ts` hardcodes temporary Neon project/host identifiers as denylist. None of these were executed in this audit (except read-only SQL).

##### 11.2 Auth, roles and account security

- **Payload auth collection `Users`:** roles `admin | publisher | editor | faculty`, `status active/disabled`, 8 h token expiry, max 5 login attempts / 10 min lock, lock-aware login messaging, `beforeLogin` rejects disabled, create admin-only (or `provisionStaff` context), read/update admin-or-self, delete admin. Staff `session()` re-fetches active user; disabled accounts denied on next request.
- **Server-side authorization:** `src/access/index.ts` + role helpers + per-collection access + `enforceWorkflow` guard run server-side and on Local API; negative permission tests exist in prior evidence; anonymous `/api/users` 403; anonymous collection reads filtered; preview requires session.
- **Critical operational failure:** 30 active test accounts with known fixture passwords incl. privileged roles (F-01). Intended active accounts are only 105 (editor) and 106 (admin). Nothing was changed.
- **Capability gaps:** no email adapter/SMTP; no password-reset/recovery flow (login help says email recovery unavailable); no MFA/TOTP; no session list/revocation UI or token denylist (logout cookie clear only; prior replay probe recorded); password change only via built-in `/admin/account`; no forced first-login change; no unlock UI; no signup (good: anonymous create denied).

##### 11.3 Staff portal and generated admin/preview APIs

- **Staff portal (`/staff`):** fully implemented flow surface per feature table and static audit: dashboard/queues by role; notices/events list/create/edit; album wizard (details, media picker, captions/credits/order, submit, publish, return, archive, restore); faculty self-profile; publisher review; media library upload/edit/delete/bulk approval; generic manage records (14 catalogues filtered by role, hidden system fields, publisher-only fields removed before render); admin settings/accounts; audit-log viewer (scope-limited); server actions re-check session, access, object scope, version token and transitions with `overrideAccess:false`. Upload route checks session, same-origin (when Origin present), form-data size, alt text (≤300), idempotency key regex, duplicates, atomic 30/min/staff Postgres window, returns 401/403/413/429 appropriately. Hard `REQUEST_LIMIT` 4.5 MB blocks >4.5 MB videos.
- **Payload admin:** built-in `/admin` still available (generated routes); Payload REST `/api/[...slug]`, GraphQL `/api/graphql`, GraphQL playground `/api/graphql-playground` generated. REST/GraphQL reachable with collection access rules; no global API rate limit observed; `/preview/...` redirects unauthenticated to `/admin/login`.
- **Upload route edge:** direct serverless body limit means large video path not enabled; `verify:storage` script exists (private defaults, checksum, EXIF/dimensions, signed URL, approval, MP4 gate) but was NOT run in this audit and requires live local/origin S3-like setup.

##### 11.4 IGRIS backend

- Endpoints `/api/chat/stream` and `/api/study/chat` (POST-only; GET 405 observed), shared handler in `src/features/igris`.
- Phase A code: origin check, JSON-only, streamed body cap, Zod validation, disabled state unless `IGRIS_ENABLED=true` + `TOKENROUTER_API_KEY`, client/global daily/monthly counters and token budgets in PostgreSQL (`igris_usage` with advisory lock cleanup), concurrency leases (`igris_leases`), HMAC client fingerprint with trusted-proxy handling only on Vercel/explicit flag, deadlines/timeouts/abort, output caps, provider error sanitization + one retry without stream options, SSE framing, friendly error mapping, telemetry counts/latency/tokens (no content), no session storage, `sources: []` always.
- Phase B (retrieval/corpus/citations/memory/evaluation) not started. Current runtime disabled by env; live provider streaming and abuse limits are not re-verified in this audit; unit/integration tests exist (IGRIS suite in prior Vitest evidence).

##### 11.5 Public data API / server helpers

- `src/server/content.ts` uses Payload Local API with `overrideAccess:false`, catches errors and returns null/empty for graceful degradation; `searchContent` spans 8 collections up to 8 results each; public queries respect published/expiry/verification/consent where collection access enforces them.
- Known issues: search resource anchors broken; synthetic records returned; faculty email stripping relies on field-level access (not runtime-tested here); `getPublishedGalleryAlbums(50, true)` only lists listOnCampusGallery albums but detail route serves any published slug; placements page doesn't read placement reports.

---

#### 12. Frontend, UI/UX & Accessibility

**Public UI structure:** header with grouped desktop dropdowns + mobile menu (Escape/outside/route close, `aria-expanded/controls`), skip link, `<main id="main">`, footer, back-to-top, scroll reveals/counters, hero carousel (5 s rotation, hover pause only), news rotator (4.5 s, sessionStorage dismissal), gallery filters/video carousel/lazy media. Legacy CSS layers: `fontawesome-subset.css`, `globals.css`, `legacy.css`, `parity-overrides.css`; design tokens/legacy styling preserved from original site.

**Hybrid UX reality (what a visitor sees on the running build):**

- `/`, `/faculty`, `/faculty/technical-staff`, `/resources` show legacy hardcoded content because CMS switches off. `/gallery` shows static top content and appends DB albums; static Google Photos album cards remain with duplicate URLs. `/placements` is legacy static with unverified metrics. `/contact` and other statement pages static; privacy/accessibility marked drafts.
- CMS-backed `/announcements`, `/events`, `/achievements`, `/faculty/[slug]`, `/gallery/[slug]`, `/infrastructure/[slug]`, `/pages/[slug]`, `/search` serve whatever published rows exist — currently synthetic/probe content (F-02). Search results for resources link to non-existent anchors.
- `/igris` renders chat UI with `configured=false` (env disabled) → graceful disabled state; no grounding/citations.
- `/staff` portal has separate CSS/layout, role-scoped navigation and mobile-friendly forms per prior design docs; full mobile workflow not re-run this audit. Staff UX friction: password changes jump to Payload `/admin/account`; recovery unavailable; video upload 413 >4.5 MB; generic manage screens only as good as schema metadata; no notifications/unread/review queue alerts beyond dashboard.

**Accessibility state (code-verified unless noted):**

- Present: `lang="en-IN"`, skip link, landmarks, focusable main, labels on newer components, `aria-current`, focus-visible outline in legacy CSS, contrast corrections from WP7, `@media (scripting: none)` reveal fallback, reduced-motion block hiding transitions for many selectors, prior axe runs (14 public routes + 41 signed-in states) reported zero serious/critical.
- Gaps: hero pause is hover-only (no keyboard/touch pause control); news rotator not gated by `prefers-reduced-motion`; `html { scroll-behavior: smooth }` not overridden for reduced motion; `main:focus { outline: none }`; dropdown triggers are `href="#"` click-only with no arrow-key menu semantics; `AlbumVideo` uses text captions note, no `<track>`/transcript file; some icon-only legacy controls; multiple legacy H1s. Manual keyboard and screen-reader testing **NOT RUN** (human required). Axe/Lighthouse do not prove WCAG conformance.

**Responsive:** parity was evaluated at 1440×900, 834×1112, 390×844 (prior) and mobile 412×823/412×915 DPR 1.75 for performance; AD-6 visual parity 44/45 (gallery mobile exception E); AD-14 changed eager/lazy slide loading and image formats but full visual recapture after AD-14 has not been re-verified. No real-device testing.

---

#### 13. Testing & QA

| Suite / check | Source inventory | Latest trusted evidence | Gaps / action |
|---|---|---|---|
| TypeScript + ESLint | `tsc --noEmit`, `eslint .` | **PASSED this audit** | none. |
| Prettier | `format:check` | **FAILED this audit** on 2 untracked probes | format/fold probes or exclude. |
| Unit (Vitest) | 12 files, 99 tests (roles, workflow policy/engine, announcement, slug, IGRIS validation/limits/provider/markdown/handler, migrate-legacy, published legacy views) | Prior artifact `ad14-vitest.json`: 151/151 total (with integration), not re-run | Re-run on clean DB; add coverage thresholds. |
| Integration (Vitest + real Postgres) | 9 files, 52 cases (content, workflow, wp5, media approval, staff accounts, upload limits/concurrency, video media, IGRIS store/counters) | Same prior artifact (all suites green when DB configured); skipped entirely without `DATABASE_URL` | Must run in CI/isolated branch; avoid operational DB; add missing edge cases (fixtures guard, session revocation, delete refs). |
| E2E public Playwright | 6 files, 33 tests (public routes, a11y scan, CMS, wp5, wp7, campus gallery, conditional skips) | NOT re-run; earlier session run produced 69 failure artifacts; AD-6 era evidence existed | Diagnose/fix failing E2E; include a11y scan targets; verify against production build + migrated/seed DB in CI. |
| Staff Playwright | 10 files, 38 tests (acceptance, ad1–ad6, conflict, ad9 upload approval) | Prior local PASS documented in AD reports; NOT re-run this audit | Runs only on hardcoded Windows env ports 55446/3494, DB host/S3 bucket assertions; root Playwright excludes it; not in CI. Refactor for portable Linux CI + Neon branch/scratch DB. |
| AD-14 gates | `scripts/ad8/ad14-gates.mjs` | **PASSED 13/13 this audit** | Covers P3/P4/P10 only; no full perf gates. |
| Runtime smoke | `verify-runtime.mjs` | **PASSED 81/81 this audit** | Good baseline; extend to detect synthetic public records and active fixture accounts? (content check separate). |
| Content/account audit | `verify-content.mjs` | **FAILED this audit** (fixtures) | Synthetic detector false negative; fix and add assertions for all public dynamic routes + `listOnCampusGallery` bypass + verification/visibility states. |
| Production security | `check-production-security.mjs` | **PASSED preview/local** | Not production-attested; only warns on missing object storage; run in enforced production mode in CI/preview. |
| Performance | Lighthouse configs (`lhci:wp4`, `lhci:ad8`, AD-13/14 scripts), Playwright throttle scripts | AD-13 full mobile Lighthouse FAIL P1/P2; AD-14 partial measurements still fail; AD-14 campaign NOT RUN | Run repeated mobile/desktop Lighthouse on representative routes against committed production build; store reports; set budgets; gate P1/P2 or approved exception. |
| Accessibility | axe checks in E2E (prior runs zero serious/critical), contrast fixes | Historical; manual SR/keyboard NOT RUN | Fix code gaps (§12); run axe + manual keyboard/screen-reader checklist on all public + staff routes. |
| Storage | `verify-storage.mjs` | NOT RUN | Needs live object storage test env + destructive cleanup isolation; verify presigned/signed URLs, private denial, approval. |
| DB/migration | `verify-migration`, `verify:fresh`, `replay-migration`, `backup/rehearse.ps1` | Prior restore/migration evidence in docs; NOT re-run | Re-run fresh migration and restore; make snapshots consistent; test seed guard. |
| Link check | `link-check.mjs` | NOT RUN | External links mostly excluded; run internal link check + manual external link/rights audit. |
| CI | `.github/workflows/wp2.yml`: Node check, `npm ci`, `npm audit --omit=dev --audit-level=high`, migrate twice + verify, seed, lint + format + typecheck + test, build, Playwright Chromium install + `start-server-and-test` e2e, link-check, `lhci:wp4` | **NEVER RUN** (triggers PR/push `upgrade/v2`; current branch unpushed) | Push/PR with owner approval; add staff suite, verifiers, Lighthouse gates, Dependabot; fix any failures. |

**No coverage provider or thresholds configured.** Test counts are static/prior, not a guarantee of runtime correctness; the critical data findings demonstrate checks did not prevent test fixtures from reaching operational data.

---

#### 14. Deployment, Infrastructure & Operations

- **Hosting intent:** Vercel (locked continuity decision) + Neon PostgreSQL + object storage/CDN. **Actual state:** only local `next start` on port 3000 serving current build; no root Vercel/Render config (legacy `legacy/vercel.json` only), no deployment workflow, no production environment variables verified; branch `staff/portal-redesign` unpushed with no upstream; CI workflow has never run.
- **Build/deploy pipeline:** `npm run build` = `check-production-security.mjs && prepare-deploy.mjs && next build`. Build requires `legacy/Assets`, generated legacy views and manifest inputs; mutates tracked files; generates `public/Assets` and `public/media-optimized` (gitignored). Final production build completed locally earlier (27/27 pages, 588 variants) with Node 22.23.5.
- **Environment/secrets:** `.env`/`.env.local` present locally with real Neon credentials; `.env.example` placeholders only; `PAYLOAD_SECRET` min 32; `NEXT_PUBLIC_SITE_URL` currently `http://localhost:3000`; `ALLOW_INDEXING` unset (off); `IGRIS_ENABLED` unset (off); `S3_BUCKET` set while complete storage endpoint/keys and provider target not verified; runtime CSP includes the env-configured storage host. Secrets were not printed or committed in this audit.
- **Caching/headers:** public SWR cache header, immutable hashed `/media-optimized/*`, private `no-store` + noindex for `/staff`, `/admin`, `/preview`, `/api`; CSP and security headers configured; HSTS conditional on https origin; localhost responses naturally lack production HSTS/canonical.
- **Backup & DR:** manual runbook `docs/runbooks/backup-restore.md` (pg_dump + object-storage bytes + manifest, restore into new DB/prefix + repoint keys transactionally) and scratch `scripts/backup/rehearse.ps1`; no scheduled job, no media-byte backup, no destination/retention/encryption/RPO/RTO, no tested restore of actual operational data. Neon free-plan PITR window/quota snapshots were not verified.
- **Monitoring/incident:** no monitoring/alerting/log aggregation/error tracking. Only console logs (`igris_request`, `igris_unexpected_error`, content unavailable). No documented paging/on-call/incident owner.
- **Runbooks existing:** backup-restore, campus-gallery, handover, igris, staff-publishing + migration runbook and ADMIN-USER-GUIDE. They need review/update after decisions (branch/domain/storage/backup/auth state; staff guide references old limits).
- **Operational risks:** local disk ephemeral if S3 missing on serverless; seed/tests can target main Neon; unpushed dirty branch means no reviewed history; no rollback rehearsal; no CI gate; real content still entirely blocked.

---

#### 15. Constraints, Dependencies & Risks

##### 15.1 Binding constraints

- Locked stack/provider decisions (Neon, Next.js App Router, Payload default, Tailwind, Vercel, media off Git/DB, monolith, invite-only, no public signup) stay unless owner records a new ADR.
- No deploy/billing/domain change/secret rotation/DNS/history rewrite/media deletion without explicit owner approval; no paid services without approval; secrets never printed/committed; no fabricated institutional facts; no uploads of identifiable people without consent; honor original-media retention rules.
- Keep legacy site live and untouched while new app is not approved; preview must remain non-indexable; current branch work stays uncommitted unless owner authorises commits.
- Human/manual checks (screen reader, keyboard, real devices) cannot be replaced by automated scores.

##### 15.2 Dependency chains

1. **Owner-approved backup + cleanup** → operational DB free of fixtures/synthetic public records → gates C3/C3a can be re-evaluated → any preview sharing is safe.
2. **Environment isolation + seed/test guards** → trustworthy testing/CI → prevents recurrence of F-01/F-02.
3. **Owner content/consent/rights inputs** → legacy import + CMS switches → replaces unsourced claims → content gates C4–C8.
4. **Domain/hosting plan + auth policy + budget** → production env config, email reset/MFA, backup destination, monitoring → preview rehearsal → cutover.
5. **AD-14 commit/disposition + Lighthouse campaign** → P1/P2 evidence → performance acceptance or owner exception; E parity recapture/exception.
6. **Push authorization + portable test harness** → first real CI run → merge/release trust.
7. **Core stabilisation** precedes IGRIS Phase B / optional extension modules (per AGENTS).

##### 15.3 Top risks

| Risk | Impact | Current mitigation / next step |
|---|---|---|
| Active test admin accounts + known passwords in operational DB | Account takeover, unauthorized edits/media, data breach if deployed/shared | Urgent owner-approved containment (F-01); backup; credential/session rotation; environment guard. |
| Synthetic public data served/shown | Reputational harm, false claims, search/sitemap exposure | Owner-approved unpublish/removal; fix detector; isolate tests. |
| Unsourced stats/accreditation/contact/notes rights | Legal/reputational/consent exposure | Keep unverified out of published CMS data; decide legacy hotfix; obtain official docs/consents. |
| Performance misses targets | Poor mobile experience, gate failures | Measure AD-14, reduce JS/CSS/transfer; written exception only if owner accepts. |
| Data loss (no backups/tested restore) | Unrecoverable content/media | Scheduled encrypted DB + media backup + restore rehearsal before launch. |
| Operational burnout/bus factor | Single maintainer/agent dependency | Two institutional admins, documented runbooks/handover, CI/standard stack, owner decisions. |
| Large video upload blocked | Staff cannot publish >4.5 MB video | Presigned upload path or explicit scope cut. |

---

#### 16. Project History (Preserved)

- **WP0 Baseline & safety (3 Dec 2026, `d5898de`/`upgrade/v2`):** read-only legacy audit; baseline evidence `baseline.md`, `content-inventory.md`, `evidence/README.md`: 15 legacy views/16 hash routes, 70 LFS media files 53,916,994 B, monolithic `index.html`, mobile Lighthouse ~71/LCP 17.19 s/transfer 7.58 MB, no CSP, unsafe AI endpoints, unsourced claims, dead links. Gate awaited approval.
- **WP2 foundation + Payload/Neon spike (5 Dec):** Next.js/TS/Tailwind/Payload scaffold, CI workflow, ADRs; `README.md` still frozen at this stage.
- **WP3–WP7 (5–6 Dec):** schema/migrations/workflow, public routes/legacy parity recovery R1–R6, data/media importer, staff workflow roles, IGRIS Phase A protections, upload limits/media/video gates, parity re-verification (45 comparisons, contrast fixes, Aixploria self-host, WP7 upload tests).
- **7 Dec audit bundle (`17d5dba`):** FEATURE-INVENTORY, FINAL-COMPREHENSIVE-AUDIT (AUD-01..52), ADMIN-PORTAL-AUDIT, ADMIN-USER-GUIDE, PRODUCTION-READINESS, final-evidence; verdict not production-ready; 15 negative permission probes; 138 Vitest/44 Playwright then.
- **AD-1–AD-6 (8–10 Dec, `staff/portal-redesign`):** `/staff` role-scoped redesign, review queue/bulk media approval, revision/return/archive/restore/conflict, unified manage records, acceptance and parity clean-baseline (51/51 interactions, 45/45 visuals max delta 0.24); screen-reader pass NOT RUN; accepted limits (no email recovery/MFA/session revocation, per-file approval, 4.5 MB hosted body limit).
- **AD-7 (10 Dec):** upload UX fixes, old synthetic-record cleanup with verified backup/restore, Contact Staff Login link.
- **AD-8 (11 Dec):** performance/security remediation waves; Node floor 22.23.5; Lighthouse still failing mobile targets; NO-GO; findings incl. seed fixtures.
- **AD-9 (12–13 Dec):** disabled six fixture accounts via transactional SQL (105/106 retained); legacy media/Git LFS decision. **Current audit shows cleanup is not durable.**
- **AD-10:** remediation status/audit bridge.
- **AD-11:** owner decisions A–F recorded; unresolved/conditional items (E, F, build mutation finding).
- **AD-12:** implemented A formatting, C hashed variants + immutable caching, D 768w hero rung, B lazy carousel, F `lfs:true`; parity 44/45 mobile gallery delta 0.78 vs 0.70; E exception/recapture pending; NO-GO maintained.
- **AD-13 (16 Dec):** 72-gate measured register: 26 PASS / 19 FAIL / 16 BLOCKED / 11 PARTIAL; full Lighthouse `/` LCP 4119 ms, `/gallery` 4989 ms; transfer fails; P3/P4/P10 pass; CI NOT VERIFIED; Release 1 human acceptance NOT VERIFIED; NO-GO.
- **AD-14 (partial, uncommitted):** added 240w rung, five widths AVIF/WebP/JPG (588 variants), Font Awesome subset (85 icons, CSS 100.2→18.4 KB, font 152.8→9.5 KB), eager active slides, `<picture>` delivery; `ad14-gates` 13/13; Playwright LCP still 3236/2788 ms and `/gallery` transfer 1164 KB; Lighthouse campaign/report/register not produced.
- **Independent audit, 17 Dec 2026 (this document):** documentation/application verification; critical operational DB findings F-01/F-02; verified headers/routes/build artifacts; cleanup proposal; provisional roadmap; NO-GO.

---

#### 17. Documentation Cleanup Proposal (No deletions performed)

**Status:** proposal only. Nothing below has been deleted, moved, rewritten or staged. `PROGRESS.md` is the single living source for current status/roadmap; historical documents retain evidence value and should carry a short "Historical — see PROGRESS.md" banner if edited later. "Migrated?" says whether the document's durable information is captured here.

| File path | Purpose / issue | Recommendation | Useful info migrated? |
|---|---|---|---|
| `PROGRESS.md` (new) | Authoritative current status/audit/roadmap | **Keep — living** | — |
| `AGENTS.md` | Owner requirements/locked rules/§16 questions | **Keep** as authority; later update §6 route proposals note that research/industry/alumni/accreditation are unbuilt extensions | Yes (constraints/questions) |
| `README.md` | Still describes WP2 spike/awaiting approval | **Rewrite** after roadmap approval; keep as entry pointer to PROGRESS.md meanwhile | Yes |
| `PROJECT_STATUS.md` | 2,180-line append log ending at AD-12; pre-existing modified | **Archive/historical**; superseded by PROGRESS.md; stop appending; move to archive after approval | Yes (history) |
| `NEXT_AGENT_HANDOFF.md` | 9 Dec handoff, predates AD-8–14 | **Remove/archive candidate** after approval; superseded by PROGRESS.md + runbooks/handover | Partial (history) |
| `.commandcode/taste/taste.md` | Local tooling/taste residue (untracked) | **Exclude from repo or remove if unwanted**; not product documentation | No |
| `legacy/README.md` | Explains archived legacy tree/assets | **Keep** while `legacy/` retained | Yes |
| `docs/adr/0001-wp2-cms.md` | CMS spike decision record but status says proposed | **Keep + update status to Accepted** once owner confirms ADR acceptance | Partial |
| `docs/adr/0002-wp5-workflow-and-neon-storage.md` | Workflow/Neon storage ADR; status stale | **Keep + update acceptance/status** | Partial |
| `docs/architecture/overview.md` | Stale pre-AD architecture/status | **Rewrite as living architecture** after approval; archive old text | Partial |
| `docs/architecture/ADMIN-FRONTEND.md` | Staff portal frontend architecture | **Keep** (design reference); update if routes change | Partial |
| `docs/plans/ADMIN-PORTAL-MASTER-PLAN.md` | Planning doc superseded by implemented AD-1–6 | **Archive candidate**; any open acceptance ideas extract first | Partial |
| `docs/plans/ADMIN-PORTAL-REDESIGN.md` | Planning/doc superseded by ADMIN-FRONTEND/implementation | **Archive candidate** after extracting open design decisions | Partial |
| `docs/plans/AD-8-PRODUCTION-READINESS.md` | Untracked plan created before AD-8 | **Remove/archive candidate**; superseded by AD-8/13 reports + this file | Partial |
| `docs/audit/baseline.md` & `content-inventory.md` | Immutable WP0 legacy baseline/content evidence | **Keep as historical evidence**, do not edit numbers; add banner | Yes |
| `docs/audit/evidence/README.md` & `docs/audit/final-evidence/README.md` | WP0 / 7 Dec evidence methodology/indexes | **Keep as historical evidence** | Yes (method) |
| `docs/audit/legacy-parity-comparison.md` | 6 Dec parity/recovery plan snapshot | **Keep historical**; superseded by AD-6/13 | Yes |
| `docs/audit/wp7-parity-verification.md` | WP7 parity sign-off history | **Keep historical**; superseded by AD-6 parity gate | Yes |
| `docs/audit/FEATURE-INVENTORY.md` | 7 Dec feature snapshot at `17d5dba` | **Keep historical checklist**; not current status | Yes |
| `docs/audit/FINAL-COMPREHENSIVE-AUDIT.md` | Home of AUD-01..52 register | **Keep historical**; do not renumber | Yes |
| `docs/audit/ADMIN-PORTAL-AUDIT.md` | Native `/admin` audit/residual limits | **Keep historical** | Yes |
| `docs/audit/ADMIN-REDESIGN-VERIFICATION.md` | AD-1–6 acceptance evidence | **Keep historical** | Yes |
| `docs/audit/ADMIN-USER-GUIDE.md` | Staff operating guide (AD-6 vintage) | **Keep as living guide candidate**; update limits/auth state; merge with `docs/runbooks/staff-publishing.md` | Yes |
| `docs/audit/staff-ad5/capability-inventory.md` | AD-5 capability detail | **Merge candidate** into ADMIN-REDESIGN-VERIFICATION evidence; keep screenshots/evidence | Yes |
| `docs/audit/staff-ad7/AD7-REPORT.md` | AD-7 cleanup backup/restore evidence | **Keep historical** | Yes |
| `docs/audit/PRODUCTION-READINESS.md` | 13 Dec 72-gate register | **Keep historical**; superseded by AD-13/this file; add banner | Yes |
| `docs/audit/PRODUCTION-READINESS-AD13.md` | 16 Dec gate register (now stale C3/C3a) | **Keep evidence**; annotate correction pointing here | Yes |
| `docs/audit/AD-8-TRACK-A-REPORT.md` | AD-8 performance evidence | **Keep historical**; consider AD-8 evidence index instead of separate files | Yes |
| `docs/audit/AD-8-PERFORMANCE-REPORT.md` | AD-8 perf evidence | **Keep historical** | Yes |
| `docs/audit/AD-8-PARITY-WAIVER-RECORD.md` | E waiver/parity record | **Keep** decision evidence | Yes |
| `docs/audit/AD-8-NODE-CI-EVIDENCE.md` | Node floor/CI evidence | **Keep historical** | Yes |
| `docs/audit/AD-8-FINAL-STATUS-AND-HANDOFF-PROMPT.md` | Stale handoff prompt | **Remove/archive candidate** after approval; superseded | Partial |
| `docs/audit/AD-9-LEGACY-MEDIA-DECISION.md` | F decision rationale | **Keep** | Yes |
| `docs/audit/AD-10-REMEDIATION-REPORT.md` | Bridge remediation report | **Keep historical** | Yes |
| `docs/audit/AD-11-OWNER-DECISIONS.md` | Owner A–F options/decisions | **Keep** decision record; E/F follow-ups tracked in PROGRESS | Yes |
| `docs/audit/AD-12-REMEDIATION-REPORT.md` | AD-12 implementation/measurements/NO-GO | **Keep historical evidence** | Yes |
| `docs/audit/AD-13-REPORT.md` | AD-13 measured NO-GO/Lighthouse/CI gaps | **Keep historical evidence**; cited here | Yes |
| `docs/audit/AD-14-PROGRESS.md` | Partial stale progress; work items uncommitted | **Keep until AD-14 resolved**, then archive/supersede by this file | Yes |
| `docs/audit/AD-14-BOTTLENECKS.md` | Measured attribution/bottlenecks | **Keep technical evidence** | Yes |
| `docs/audit/AD-9-ACCOUNT-CLEANUP.sql` (not md) | Historical cleanup SQL limited to old fixture IDs | **Retain audit record; do not reuse for IDs 352–432**; new reviewed cleanup under approval | Referenced |
| `docs/migration/summary.md` | Generated dry-run importer summary (173 rows etc.) | **Keep**; update only when migration rerun | Yes |
| `docs/migration/runbook.md` | Live migration runbook | **Keep + update** with environment guard/current branch | Partial |
| `docs/runbooks/backup-restore.md` | Manual backup/restore procedure | **Keep + update** once destination/schedule/RPO decided | Partial |
| `docs/runbooks/campus-gallery.md` | Staff gallery runbook | **Keep**; verify against current album wizard | No (distinct operational detail) |
| `docs/runbooks/handover.md` | Ops handover | **Keep + update** branch/deploy/backup/monitoring state | Partial |
| `docs/runbooks/igris.md` | IGRIS operations/limits runbook | **Keep + update** status (disabled, Phase A only) | Partial |
| `docs/runbooks/staff-publishing.md` | Staff publishing guide | **Merge candidate** with ADMIN-USER-GUIDE into one living staff handbook; keep one canonical guide | Yes |

**Non-Markdown cleanup notes (no action taken):**

- Untracked evidence dirs (`docs/audit/evidence/*`, `docs/audit/parity-ad8/`, `parity-r1?` if untracked, test screenshots), `lighthouserc.ad8/ad13/ad14*.json`, `scripts/ad8/*` include current useful evidence/probes and untracked unformatted scripts. Decide tracking/retention before cleanup; do not delete evidence.
- `playwright-report/` is pre-existing (11–12 Dec) and gitignored — retain until owner says otherwise. (`test-results/` created by this session's failed Playwright run was removed as this session's own artifact; no pre-existing file touched.)
- `public/media-optimized/` (588 files, 45.93 MB), `public/Assets/`, `.next/` are gitignored build outputs; keep local for running server or regenerate.
- Pre-existing dirty tree must not be reset/stashed by future agents without owner approval.

---

#### 18. Open Questions for Owner (Roadmap Is Provisional Until Answered)

**Already clear from docs/code and NOT re-asked:** Neon/Next.js/Payload/Tailwind/Vercel stack, invite-only staff accounts, no public signup, media out of Git/Postgres as end state, five §9 publishing workflows, necessary owner inputs listed in AGENTS §16 (domain, plan, budget, admins, notes ownership, official documents, consents, retention, department email, legacy hotfix/rotation, E/F).

##### Group A — Urgent operational data (decision needed before anything is shared/deployed)

1. **Approve containment of the operational Neon DB?** Recommended sequence: take a verified backup + media manifest → in a reviewed transaction disable (not delete) the 30 fixture accounts IDs 352–432 → rotate admin credentials/invalidate sessions → unpublish/archive synthetic/probe records from announcements, events, faculty, gallery, resources, achievements, facilities, pages, staff, companies, placement reports → verify only IDs 105 and 106 active and no synthetic public routes/search hits. Do you approve this, and do you want it executed by me under a new authorised work package or prepared only as SQL/runbook for your DBA? Also: is this Neon project (`main`) allowed to remain the operational database, or should a clean branch/project be created?

##### Group B — Vision, launch scope and feature set

2. **What is the minimum first production release?** AGENTS baseline (real content + CMS-driven home/faculty/staff/resources + gallery memories archive + notices/events + verified placements) or a narrower launch (e.g. static legacy pages + notices/events + gallery only)? Which modules are must-have vs deferrable?
3. **Any features to remove or add?** Specifically: should IGRIS remain part of launch (Phase A only vs wait for grounded Phase B), should `/placement-guide` and `/search` stay, and are the unbuilt extension modules (`/research`, `/industry`, `/alumni`, `/accreditation`, clubs) post-launch optional or required before launch?
4. **Who are the priority users and usage contexts?** (Existing docs assume students on mobile first, prospective students/parents, faculty/coordinators, HOD/publisher, technical admins; confirm whether mobile student self-service, desktop staff publishing, or public prospect experience dominates trade-offs where performance/design conflict.)

##### Group C — Content, claims and consent

5. **Who supplies approved real content and by when?** Named owner(s) for: accreditation/affiliation documents, placement statistics (cohort/eligible/placed/source), faculty names/designations/qualifications/approved emails, student/staff counts, official contact email/address, notes/resources rights (Blogspot/Drive ownership), gallery photos and identifiable-person consent. Which items are available before first launch vs later?
6. **What should happen to existing unsourced claims before content arrives?** Hide/neutralise them now in the public views (requires a legacy/public hotfix decision and approval), label them unverified, or leave them until cutover? This covers 92%, 20 LPA, 45+, 180+, 720+, 12+, 14+ papers, NAAC/NBA/AICTE/Autonomous, 50,000+ volumes, 300+ workstations and mixed/Gmail emails.

##### Group D — UI/UX, design and accessibility

7. **Is pixel-level legacy parity still the design goal?** Current build preserves the old visual look via generated legacy views and parity gates; keep that for launch (and solve E: recapture mobile gallery reference or grant written exception), or start a deliberate visual refresh/branding pass where legacy markup/claims can be redesigned?
8. **Any must-have UI/UX changes or removals?** e.g. staff guide into one handbook, accessibility fixes (hero keyboard/touch pause, reduced motion, captions), mobile header/menu changes, search result presentation, or removal of duplicate static gallery/placement cards?

##### Group E — Production expectations and release bar

9. **Is "every gate PASS, no exceptions" still the launch rule (AD-13 NO-GO stance)?** Or may initial launch proceed with written exceptions for specific gates (e.g. mobile LCP/transfer if targets cannot be met under legacy parity)? If hard targets remain: P1 LCP ≤2.5 s, P2 initial transfer ≤~1 MB, Lighthouse mobile ≥90, P3/P4/P10 — confirm they are release blockers and performance work should continue.
10. **What are the required auth/account capabilities at launch?** Is admin-assisted account creation + password change via `/admin` acceptable initially, or are self-service email password reset, MFA for admin/publisher, session revocation and unlock UI mandatory before launch? Also confirm two institutional admins and the named publisher/approver(s), and who can approve content.

##### Group F — Budget, infrastructure and operations

11. **What hosting/budget is approved?** Vercel plan/eligibility (Hobby vs Pro/org), Neon paid tier if limits require, object storage choice (Neon Object Storage vs Cloudflare R2 vs other; card/payment method availability), domain + DNS ownership, and LLM/IGRIS spend cap/budget. Stay strictly free-tier or approve paid services up to what amount?
12. **Backup/DR and monitoring expectations:** Where should encrypted backups + media manifest live, what schedule, retention and RPO/RTO (AGENTS starting point RPO 24 h/RTO one working day — approve or change)? Who receives alerts / owns uptime and incident response? Which monitoring/error-tracking tool is acceptable (privacy-safe, free-tier)?
13. **Domain/origin and indexing:** What exact final domain/base path should canonical/OG/sitemap/robots/CORS/HSTS use? Who authorises Search Console verification and `ALLOW_INDEXING=true` at go-live?

##### Group G — Process, decisions and cleanup approval

14. **Approve formal decisions and workflow:** Do you formally accept Payload CMS embedded + custom `/staff` portal as primary staff UI (with Payload `/admin` as fallback) and the existing ADRs? Do you authorise pushing `staff/portal-redesign` / opening a PR so CI can run, and committing the current uncommitted AD-14/audit changes in reviewed slices? What is the required commit/merge/deploy approval chain?
15. **Approve documentation cleanup and status authority:** Do you approve `PROGRESS.md` as the only current status/roadmap source, and which cleanup actions from §17 are approved (archive vs remove candidates, merging staff guides, banners on historical docs, handling untracked evidence/probe scripts)? No changes will be made until you say so.
16. **E decision and F end-state:** For E, should we recapture the mobile gallery reference at cutover or record a written exception now? For F, confirm legacy media remains under `legacy/Assets` (LFS) until after verified real migration/cutover, and approve the plan to remove bulk media from the active app tree after cutover (with verified backup).

---

#### 19. Acceptance Criteria & Verification Standards

##### 19.1 Release-blocking acceptance criteria

| Area | Criterion | Verification evidence required |
|---|---|---|
| Operational data safety | Only intended active staff accounts exist (currently IDs 105/106, or owner-approved replacements); no fixture accounts with known passwords; MFA/reset/session policy implemented as decided; seed/tests cannot target operational DB. | Count/role/status SQL output (masked); failed login + disabled denial; session invalidation test; environment guard test; `verify-content` PASS. |
| Content cleanliness | Zero synthetic/probe/draft/unverified records reachable publicly or via search/API/sitemap; `verify-content` covers all dynamic routes; owner-approved real content loaded and verified. | Route/API/search negative probes; fixed content verifier PASS; migration manifest reconciled 100% approved inventory (imported/skipped/pending/failed accounted); source/consent records. |
| Claims/contact/rights | Unverified stats/accreditation/contact removed, replaced with verified data or clearly unpublished; official source docs for placements/accreditation/faculty/contact; consents and retention signed off; privacy/accessibility pages approved. | Owner sign-off + evidence links; page audit; no unsourced claims in shipped markup; link check. |
| Functional workflows | Five §9 acceptance workflows pass on preview with real roles: faculty profile draft→approve; event + 10 photos album→publish; timetable PDF gate; unauthorized publish/draft/private-media denial; archive/restore + referenced media delete denial. | Executed Playwright/API test evidence on preview, negative authorization tests, audit log entries, revalidation observed without deploy. |
| CMS single source | `/`, `/faculty`, `/faculty/technical-staff`, `/resources`, `/placements`, gallery archive driven by approved published data where switches enabled; static duplicates/legacy hardcoded cards removed or reconciled; gallery album list/detail semantics fixed. | Page probes after toggling; DB-to-page consistency checks; visual review. |
| Performance | Mobile LCP ≤2.5 s, initial transfer ≤~1 MB, Lighthouse mobile Perf ≥90/A11y ≥95/SEO ≥90 on representative routes (repeated controlled runs, prod build); hero ≤200 KB; 0 video bytes before click; immutable hashed caching. **Or** a written owner-approved exception with evidence per gate. | Saved Lighthouse JSON + commands/conditions; `verify-runtime`, `ad14-gates`, P3/P4/P10 checks; before/after comparison. |
| Accessibility | axe zero serious/critical on public + staff routes; manual keyboard and screen-reader pass completed; hero/news motion controls accessible; captions/transcript plan; focus visible; reduced motion honored. | axe report + completed manual checklist with tester/date; keyboard-only walkthrough. |
| Security/privacy | Production headers verified (CSP, HSTS on HTTPS, XCTO, Referrer-Policy, Permissions-Policy, frame restrictions); no `unsafe-inline` or documented accepted residual; API/IGRIS rate limits & abuse tests pass; upload validation/storage/direct-upload policy; audit logs for account/media/settings/workflow; no secrets in git/CI logs; dependency audit clean/high addressed. | Deployed header capture; abuse/negative tests; audit-log queries; `check-production-security` enforced production mode PASS; `npm audit`; storage verifier PASS. |
| Testing/QA | CI workflow green on PR: Node check, npm ci, migrate twice + verify-migration, seed, lint/format/typecheck, Vitest (unit + integration on isolated DB), build, Playwright public + portable staff suite, link check, Lighthouse gates; coverage thresholds set. | CI run URL/logs on pushed branch/PR; local reproduction; test counts; artifact links. |
| Backups/DR | Scheduled encrypted DB export + media bytes backup + manifest; restore tested into isolated environment with checksum/reference verification; owner-approved destination/retention/RPO/RTO. | Backup job evidence, restore log, manifest checksum, runbook updated. |
| Monitoring/ops | Uptime/error tracking/alerts active with named recipients; incident/rollback/pause-uploads/pause-AI runbook; staff trained; two admins able to operate/recover. | Monitoring screenshots/config, alert test, staff training sign-off, runbook drill. |
| Deployment/cutover | Production domain/origin/canonical/robots/sitemap/indexing approved; preview→production release workflow with rollback; legacy archived not deleted; bulk media outside active tree after verified migration (or approved F exception); post-launch watch. | Deploy logs, canonical/robots/sitemap checks, Search Console verification, rollback rehearsal, owner go-live sign-off. |

##### 19.2 Evidence standard

- Every PASS must cite command, output summary, route/query, environment, date, commit and conditions; a plan/schema/code review is not a PASS.
- Lab numbers are not field data; record viewport/device/network/CPU throttling/tool version/cold-warm cache/run count and commit.
- Never mark COMPLETED/VERIFIED from inheritance or stale docs; re-run after data/config/build changes, especially after any AD-14 commit or cleanup.
- Manual human checks cannot be self-certified by automation; record tester and scope.

---

#### 20. Provisional Roadmap, Dependencies & Agent Instructions

**This roadmap is provisional and NOT finalised** — it must be confirmed/amended against the answers to §18. Priorities: P0 = stop-the-bleed/precondition; P1 = required for safe production launch; P2 = needed for sustainable operation/quality; P3 = optional/later. Status values use §1 vocabulary. Every task lists priority, status, action, dependencies, outcome and verification.

##### 20.1 Sequencing & dependencies

```
P0 (now): owner approval + backup → contain operational DB (CF-1, CF-2) → fix verifier & env guards (CF-3/DB-1)
          │
          ├─► Commit/review current work + first CI run (QA-1) and Lighthouse campaign (SP-1)
          ├─► Owner answers vision/scope/content/budget/domain/auth (§18)
          ▼
P1 foundations: isolated DB/test harness → real content migration + claims/consent → CMS switches/placements/gallery/resources
                → auth/session/upload/audit gaps → accessibility fixes → production config/security → backups/monitoring
                → CI green → preview acceptance (5 workflows, E2E, manual a11y, real device) → owner GO
          ▼
Cutover (owner-gated): production deploy, DNS/indexing, post-launch watch, legacy archive, remove bulk media from active tree
          ▼
P3 extensions: IGRIS Phase B, research/industry/alumni/accreditation/clubs, advanced search etc.
```

**Do not start any P1 implementation beyond urgent containment until owner answers §18 and approves the final roadmap.** Some P1 items (content, domain, plan, auth policy, backup destination) are owner-blocked and can only proceed after those answers.

##### 20.2 Critical Fixes (P0)

| ID | Priority | Status | Action | Dependencies | Outcome | Verification |
|---|---|---|---|---|---|---|
| CF-1 | P0 | NEEDS FIXING (Critical) | Contain operational DB: verified backup + media manifest first; reviewed transaction disables fixture accounts IDs 352–432 (preserve rows), rotates admin credentials, invalidates sessions; verify only intended active accounts; add seed/test environment guard; rewrite/retire old cleanup SQL note. | Owner approval + backup destination; DBA/owner confirms DB `main` handling; no deploy. | No active known-password fixture accounts; operational admin access controlled; recurrence prevented. | Masked user/role/status SQL shows exactly two intended active non-fixture accounts; fixture login fails; seed refuses non-isolated DB; backup artifact verified. |
| CF-2 | P0 | NEEDS FIXING (Critical) | Backup then unpublish/archive (or delete if owner directs) all synthetic/probe records in operational DB; verify public routes/APIs/search/sitemap expose none; capture root cause and audit trail; stop tests/seeds targeting main. | CF-1 backup; owner approval; content-state inventory. | Clean operational DB with no publicly reachable synthetic/probe data. | Probes on all dynamic routes/APIs/search return 404/empty; SQL confirms only intended drafts/real data; fixed verifier PASS. |
| CF-3 | P0 | NEEDS FIXING | Fix `scripts/ad8/verify-content.mjs` false negative and add assertions for all public dynamic route types, gallery list flags, verification/visibility/expiry, fixture accounts; update readiness tally C3/C3a = FAIL until CF-1/2 verified. | CF-1/CF-2 or can be done before; no owner content needed. | Trustworthy content/account gate and accurate status record. | Negative test with seeded fixture/synthetic data fails as expected; clean DB passes; output archived. |
| CF-4 | P0 | PARTIALLY IMPLEMENTED | Resolve unverified public claims/contacts per owner decision: neutralise/hide unsourced stats, accreditation, mixed emails, dead/duplicated links; publish privacy/accessibility drafts only after approval; confirm official content sources. | Owner answers Q5/Q6; content owners; consent documentation. | No unsourced institutional claims or unverified personal data publicly displayed. | Page-by-page content audit; source docs/consents filed; link health check; owner sign-off. |
| CF-5 | P0/P1 | PARTIALLY IMPLEMENTED | Decide E: recapture mobile gallery parity reference at cutover or record written exception; review AD-14 changes and commit in reviewed slices after approval; run full AD-14 Lighthouse campaign + update register. | Owner Q7/Q14/Q16; clean baseline/capture environment; build. | Clear disposition of AD-14/E and current performance evidence. | Parity 45/45 or written exception; Lighthouse JSON per route/profile; gate register updated in PROGRESS. |

##### 20.3 Core Functionality (P1)

| ID | Priority | Status | Action | Dependencies | Outcome | Verification |
|---|---|---|---|---|---|---|
| CORE-1 | P1 | PARTIALLY IMPLEMENTED | Complete real-content import for owner-approved subset: run importer dry-run → owner review → apply only after guards/destination approved; import as drafts/unverified; link media; produce manifest and reconcile counts. | CF-2 clean DB, CF-4 sources/rights/consents, DB-1 env guard, backup. | Approved legacy content available as drafts for editorial review; manifest accounts for 100% approved inventory. | Manifest counts imported/skipped/pending/failed with reasons; sampled pages/media open; importer `--check` PASS. |
| CORE-2 | P1 | PARTIALLY IMPLEMENTED | Enable CMS-driven public pages with approved published data: home notices, faculty directory/profiles, technical staff, resources; reconcile static legacy claims/cards and remove duplicates. | CORE-1, owner approval to flip `usePublished*`, editorial review. | Public home/faculty/staff/resources show approved CMS content without static/unverified duplicates. | Toggle test in isolated env; page probes match DB published-only; draft/unverified hidden; visual/functional review. |
| CORE-3 | P1 | PARTIALLY IMPLEMENTED | Gallery memories archive: populate real albums, ensure campus listing flag/detail visibility semantics, replace/reconcile static Google Photos cards, verify cover/ordering/captions/consent and video poster/captions gate. | CORE-1 gallery media/consent; CF-2; UI decision. | Browsable, searchable, paginated academic-year gallery archive on real content. | Real album list/detail tests; hidden/private album negative probes; media consent/approval checks; parity/perf review. |
| CORE-4 | P1 | NEEDS FIXING | Placements: replace unsourced static metrics with verified `placement_reports` data (or clear neutral state until official data); keep source document/percent derivation; remove old claim cards. | Owner official placement data; template/data mapping. | Placements page shows only verified cohort/denominator/source-backed outcomes. | Cross-check rendered values against DB/source doc; unverified report hidden; empty state renders. |
| CORE-5 | P1 | NEEDS FIXING | Resources/notes: verify ownership/rights for Blogspot/Drive/PYQ links; migrate approved material or link out; fix search anchors; provide appropriate resource detail/access; add verified-source/expiry checks. | Owner note rights; CORE-1; template fix. | Legally clear resources with working links/anchors and verified source metadata. | Link/ownership evidence; search anchor tests; only verified resources listed; sampled downloads work. |
| CORE-6 | P1 | PARTIALLY IMPLEMENTED | Search & content integrity: ensure full-text/index strategy meets measured need, published-only filters across all types, fix anchor links, no synthetic/draft leaks, test empty/error states. | CF-2, CORE-2/3/5. | Reliable search over approved published content only. | Query matrix incl. drafts/expired/unverified/private terms returns nothing; link targets resolve; response time recorded. |

##### 20.4 UI/UX & Accessibility (P1/P2)

| ID | Priority | Status | Action | Dependencies | Outcome | Verification |
|---|---|---|---|---|---|---|
| UX-1 | P1 | NEEDS IMPROVEMENT | Fix accessibility code gaps: keyboard/touch-accessible hero pause; pause news rotation or honor reduced motion; reduced-motion scroll behavior; focus-visible main; accessible dropdown menu keys; video captions/transcript plan; audit generated legacy controls. | UI policy decision (keep legacy markup); owner priority; browser tests. | WCAG 2.2 AA-targeted public experience without hover-only/motion traps. | axe zero serious/critical; keyboard-only pass; screen-reader manual pass recorded; reduced-motion emulation test. |
| UX-2 | P2 | PARTIALLY IMPLEMENTED | Staff UX cleanup: consolidate ADMIN-USER-GUIDE + staff-publishing runbook; add unlock/password-reset guidance when available; improve upload >4.5 MB messaging; verify mobile staff forms/review queue; clarify manage screens. | Auth decision (AUTH-1), upload path decision (BE-2), staff training. | One accurate staff handbook and usable staff workflows on mobile/desktop. | Staff acceptance test with real roles on preview; guide walkthrough; task timing (<5 min notice publish). |
| UX-3 | P2 | PARTIALLY IMPLEMENTED | Design/parity review after content/AD-14 changes: recapture parity if required, verify responsive layouts and gallery exception, document intentional deviations (staff login link, privacy drafts, content quarantine). | CF-5, CORE-2/3. | Approved visual state with no undocumented regressions. | Parity captures desktop/tablet/mobile; owner sign-off; no unresolved visual diffs. |

##### 20.5 Backend, Database & Auth (P1/P2)

| ID | Priority | Status | Action | Dependencies | Outcome | Verification |
|---|---|---|---|---|---|---|
| BE-1 | P1 | PARTIALLY IMPLEMENTED | Backend/DB hardening: add non-local env guards to seed/scripts; normalize migration snapshots/fresh replay; fix media delete-reference guard (videos + poster); add audit hooks for account/role/status, media deletion, settings changes; fix faculty workflow read; tighten system-context trust boundary. | Owner approval to modify code/DB; isolated test DB. | Reproducible DB/seed, complete integrity and audit trail. | `verify:migration` + fresh replay + seed refusal tests; delete reference tests incl. video/poster; audit queries for account/media/settings events; workflow negative tests. |
| BE-2 | P1 | PARTIALLY IMPLEMENTED | Media storage/upload completion: implement direct-to-storage presigned upload + finalize checks for large video, or formally narrow video support; verify object storage (S3/Neon-compatible) in production-like env; add malware/AV policy for documents; enforce object storage required in production. | Owner storage/budget decision; bucket/branch; upload UX coordination. | Staff can upload approved media sizes securely; production media durable. | `verify-storage` + large-video upload test + oversize/unsafe type/private download denial; production security check fails if storage absent. |
| BE-3 | P1 | PARTIALLY IMPLEMENTED | Auth hardening per owner decision: implement email password reset/invite and session revocation/list; MFA for privileged roles (or documented accepted contingency); unlock UI; confirm logout token invalidation; keep lockout and admin account management. | Owner launch-bar decision; email provider/budget; two admins. | Secure staff account lifecycle without developer intervention. | End-to-end reset/invite/revoke/MFA tests; replay/old-session denial; lockout/unlock test; staff acceptance run. |

##### 20.6 Security & Performance (P1)

| ID | Priority | Status | Action | Dependencies | Outcome | Verification |
|---|---|---|---|---|---|---|
| SP-1 | P1 | NEEDS FIXING | Performance: run repeated mobile/desktop Lighthouse on final committed build after AD-14; attack measured bottlenecks (client JS ~−592 ms FCP, legacy.css −244 ms, FA CSS −160 ms), trim gallery initial transfer, code-split/route-level assets, keep P3/P4/P10; document results; either meet P1/P2 or obtain written owner exception. | CF-5 commit/campaign; owner bar decision; content/layout stability. | Mobile LCP ≤2.5 s and transfer ≤~1 MB targets met or formally excepted; no regression to P3/P4/P10. | Lighthouse reports per route/profile repeated; before/after table; `verify-runtime` + `ad14-gates` PASS. |
| SP-2 | P1 | PARTIALLY IMPLEMENTED | Production security config: enforce production security checker in CI/preview; production origin/HTTPS/HSTS; staged CSP hardening (nonce/hash for scripts/styles where feasible or documented residual); restrict/disable GraphQL playground if unnecessary; API/IGRIS rate limit review + abuse tests; dependency audit/Dependabot policy. | Domain/hosting/auth decisions; CI push; owner risk acceptance. | Verified production headers/policies and bounded abuse surface. | Captured live headers; CSP evaluator; abuse tests (size/rate/concurrency/budget); npm audit; security checklist signed. |
| SP-3 | P1 | NOT STARTED / PARTIAL (backups) | Operations: implement scheduled encrypted DB export + object-storage media-byte backup + manifest; configure privacy-safe monitoring/uptime/error alerts with named recipients; update backup/DR/incident runbooks; rehearse restore and rollback. | Owner backup destination/RPO/RTO/monitoring/tool decisions; budget; production env. | Recoverable data and observable operations with tested restore. | Backup job logs + checksum manifest; isolated restore PASS; alert test receipt; rollback rehearsal; runbooks updated. |

##### 20.7 Testing & QA (P1/P2)

| ID | Priority | Status | Action | Dependencies | Outcome | Verification |
|---|---|---|---|---|---|---|
| QA-1 | P1 | PARTIALLY IMPLEMENTED | Make CI real: owner authorises push/PR; adapt staff Playwright suite to portable Linux/isolated DB (no hardcoded Windows path/ports/S3 string); ensure `format:check` passes (format/fold two probes); run workflow end-to-end and fix failures; include verifiers/storage where feasible, Lighthouse budget job, coverage thresholds, Dependabot. | Repo push authorization; CF-3; BE-1 test harness; running env in CI. | Green hosted CI gate on PR for lint/types/tests/build/E2E/verification/perf. | CI run URL/logs green; artifacts (test/coverage/Lighthouse) retained; local reproduction documented. |
| QA-2 | P1 | IMPLEMENTED BUT NOT VERIFIED | Full verification campaign on clean isolated DB + production-like preview: Vitest (unit+integration), Playwright public+staff, axe, five §9 workflows with negative authorization tests, content verifier, runtime/invalidation/storage checks, manual keyboard/screen-reader pass, real-device Release 1 phone/desktop acceptance. | QA-1 harness, CORE content, BE/UX fixes, human testers/devices. | All acceptance criteria §19 evidenced before GO. | Archived test reports, manual checklist/results with tester/date/device, negative probes, signed acceptance record. |

##### 20.8 Deployment & Production Readiness (P1, Owner-Gated)

| ID | Priority | Status | Action | Dependencies | Outcome | Verification |
|---|---|---|---|---|---|---|
| DEP-1 | P1 | BLOCKED | Close owner decisions: domain/base path, Vercel plan/project eligibility, budget/payment methods, named publisher/approvers + two institutional admins, content/consent/contact inputs, auth launch bar, backup/monitoring destination, ADR formal acceptance, E/F dispositions. | Owner responses §18. | Approved architecture/content/ops baseline and owners. | Recorded owner decisions/ADRs in repo; decision log updated. |
| DEP-2 | P1 | NOT STARTED | Production-like preview setup: configure preview project/env (separate secrets/DB/object store), deploy branch preview (non-indexed), run §19 acceptance + smoke + p1 performance, fix gaps, update README/architecture/runbooks/staff guide. | DEP-1, QA-1, CF/CORE/BE/SP/UX fixes; push/deploy approval. | Verified preview satisfying all gates with documentation current. | Preview URL + gate evidence; noindex verification; runbooks/README match reality. |
| DEP-3 | P1 | NOT STARTED | Owner-gated cutover: choose go-live date, DNS/domain, Search Console verification, indexing enablement, deploy + post-launch watch, rollback plan, legacy archive (not delete), media removal from active app tree only after verified backup/migration + owner approval. | DEP-2 PASS, backups/restore tested, owner written GO, Search Console authorization. | Live production site on approved domain with clean rollback and archived legacy. | Live headers/canonical/robots/sitemap/status checks; Search Console; rollback evidence; owner sign-off; post-launch monitoring review. |

##### 20.9 Optional Enhancements (P3 — after core stable/launch)

| ID | Priority | Status | Action | Dependencies | Outcome | Verification |
|---|---|---|---|---|---|---|
| OPT-1 | P3 | NOT STARTED | IGRIS Phase B: approved corpus ingestion with provenance/versioning, simple retrieval with citations (pgvector only if evaluation justifies), bounded short-lived chat memory + clear history, real source chips, honesty note, evaluation suite (known questions/conflicting dates/out-of-scope/prompt injection/timeouts/quota), model comparison/cost caps. | Core CMS/content stable + launch; owner content corpus/budget; Phase A runtime verification. | Useful, grounded, budget-bounded study assistant with honest "evidence missing" behaviour. | Evaluation report + abuse tests + cost/usage dashboard; graceful fallback when provider fails. |
| OPT-2 | P3 | NOT STARTED | Extension modules: research/publications, industry/MoUs/internships, alumni, accreditation documents, clubs/student projects — only with verified data/ownership. | Verified owner content; stable core; per-module approval. | Verified additional department sections. | Per-module content/consent evidence, routes, tests, owner approval. |
| OPT-3 | P3 | NOT STARTED | Advanced enhancements: Postgres full-text search tuning, moderated contribution requests (no anonymous uploads), alumni engagement, richer analytics (privacy-safe), PWA/offline notes if measured need. | Launch, measured user need, ADR/owner approval (no Redis/external service without proof). | Measured improvements without scope creep. | Before/after metrics tied to explicit goal; privacy review. |
| OPT-4 | P3 | PARTIAL | Staff experience polish: notifications/review queue alerts, audit export/dashboard, bulk media workflow improvements, richer preview/diff, staff training materials. | Core stable; budget if email/notification service. | More efficient <5-minute publishing and safer review. | Usability timing test, staff feedback, audit coverage. |

##### 20.10 Agent Instructions (Binding Until Owner Revises)

1. **Source of truth:** `PROGRESS.md` is the only current status/roadmap entry point. Historical audit/AD files are dated evidence, not current status. Do not create additional planning/handover Markdown files without owner approval.
2. **Read-only unless authorised:** this pass was read-only + create PROGRESS.md. Future edits require an owner-approved work package; do not continue AD-14, commit, push, open PRs, deploy, change billing, rotate secrets, alter DNS or delete files without explicit approval.
3. **Protect the working tree:** branch `staff/portal-redesign` has 176 modified + ~45 untracked entries incl. uncommitted AD-14. Never reset/stash/overwrite/discard them; inspect before editing; commit only owner-approved coherent slices.
4. **Never touch operational data:** do not run seeds, migrations, integration/e2e tests or scripts with write side effects against operational Neon (`main`) or shared object storage unless a work package explicitly authorises a backed-up, transactional operation. Always verify target env first; use isolated Neon branch/scratch DB and separate bucket.
5. **Secrets:** never print, log, commit, screenshot or paste secrets/env values; `.env.example` stays placeholders; report masked identifiers only.
6. **Evidence discipline:** follow §1/§19.2: claim PASS only with command/output/route/date/commit and scope; distinguish implementation, verification and deployment; do not cite stale docs or plan text as proof; rerun affected checks after changes.
7. **Institutional integrity:** never invent faculty, stats, accreditation, placements, emails, documents, consent or testimonials. Unverified data stays draft/unpublished; escalate content questions to owner. Do not auto-correct email domains.
8. **Preserve architecture and approved decisions:** Neon, Next.js App Router + TS strict, Payload, Tailwind, modular monolith, no Express/Redis/Docker/microservices, invite-only, media out of Git/Postgres end-state. Any change to locked/default decisions needs recorded owner approval + ADR; no new paid service or dependency without stated need/owner approval.
9. **Legacy media:** never delete `legacy/Assets` or LFS objects, never rewrite history/force-push/filter-repo; keep originals until verified backup + approved migration/cutover. `prepare-deploy.mjs` mutates tracked generated views — be aware and do not revert generated changes blindly.
10. **Security/incident priority:** any work must first ensure operational fixtures/synthetic records are not exposed when sharing previews; do not repeat the root cause (tests/seeds on `main`). Treat upload/reference/audit gaps as release-blocking until owner decides scope.
11. **Expected command discipline (when authorised, with pinned Node 22.23.5):** `npm run check:node` → `lint` → `format:check` → `typecheck` → `test` (isolated DB) → `build` → `verify:prod` in enforced preview/production mode → `verify:runtime` / `verify:invalidation` / `verify:content` → E2E/staff/Lighthouse → backup/restore rehearsal. Never run destructive steps without explicit approval.
12. **Status updates:** after each approved work package, update only the relevant sections of this file (status/evidence/roadmap) and preserve superseded decisions in §6/§16; do not create parallel status logs. Report in the AGENTS §15.5 format (work package/branch/commits, implemented paths, checks with PASSED/FAILED/NOT RUN/BLOCKED, measured numbers vs baseline, decisions/assumptions, risks, approval needed next).

---

<a id="assignment-18dec"></a>

#### 21. Final Execution Audit & Safe Fixes (18 December 2026, IST)

> **Scope and limits.** This pass completed the remaining safe, owner-independent engineering work: full application audit (Phase E), minimal production-quality fixes for confirmed defects (Phase F), documentation updates (Phase G), and verification on pinned Node **22.23.5** (Phase H). No operational-DB write was performed; `verify-content.mjs` ran SELECT-only. No commit, push, reset, stash, deploy, billing change, secret rotation or Git-history change was made. Existing uncommitted work is preserved. `.commandcode/taste/taste.md` is byte-identical (SHA-256 `7F2906D5AF6D77B789105B99849931154D2644332DFE17EC9BAB7D8495693846`, 965 bytes).

**Code change in this pass (1 defect fixed, 1 test file added):**

| File | Change | Reason |
|---|---|---|
| `src/payload/hooks/preventReferencedMediaDelete.ts` | Added `gallery-albums:videos.video` and `media:poster` to `RELATIONSHIP_CHECKS` | BE-1 "media delete-reference guard (videos + poster)": the guard omitted the album-video relationship and the self-referencing video→poster relationship, so a referenced video or poster could be deleted while still in use. |
| `tests/unit/media-delete-reference.test.ts` | New unit test (4 cases) | Verifies every media relationship is checked, poster and album-video references block deletion, and unreferenced media may be deleted. |

**Confirmed audit outcomes (all items the prompt named):**

- `prepare-deploy.mjs` was snapshotted (SHA-256 pre/post) and executed: **idempotent** — no tracked view file changed. Only untracked generated artifacts changed: `src/styles/fontawesome-subset.css` and `public/fonts/fa-solid-subset.woff2` (both re-generated deterministically, verified identical across two runs) and git-ignored `public/media-optimized/` variants.
- `workflowReadVersions()` present and wired for all versioned collections; version-access tests pass.
- Site URL: `site-url.ts` validation/normalization complete; the only remaining direct env read is the `SiteSettings` global's `canonicalBaseUrl`, now `readOnly` and unused by the app. `NEXT_PUBLIC_SITE_URL` in `.env` is `http://localhost:3000` (unchanged — local dev config, not a production value).
- `next.config.ts` security headers, redirects, image config, caching and indexing flag verified.
- Media URL resolution is same-origin paths; revalidation module covers media; Media collection access rules solid.
- IGRIS handler: origin check, client/global rate limits, concurrency lease, deadlines; `loadIgrisConfig` fail-closed (`IGRIS_ENABLED=true` and a provider key both required per `src/features/igris/config.ts`; disabled in this environment).
- Sitemap published-only and gated; robots `Disallow: /` while `ALLOW_INDEXING=false`; `/faculty/publications` redirects to `/` and is absent from sitemap.
- Accessibility: hero pause/play implemented; header dropdown keyboard navigation; focus-visible, reduced-motion, skip-link present. News rotator auto-advance is paired with a keyboard-accessible dismiss (session-persistent hide) and rotation is disabled under `prefers-reduced-motion` (WCAG 2.2.2 met via hide + reduced-motion). **Known limitation:** video captions are a text `captionsNote` shown beside the player; there is no `<track>`/WebVTT field in the media schema (schema change requires owner direction).
- Legacy/gallery media already have AVIF/WebP variants.
- GraphQL playground: Payload default `disablePlaygroundInProduction: true` (not exposed in production).

**Verified in this pass (Node 22.23.5):**

| Check | Result | Evidence |
|---|---|---|
| `node scripts/ad8/check-node-version.mjs` | **PASSED** | Node 22.23.5 ≥ required. |
| `tsc --noEmit` | **PASSED** | Exit 0 (after edit). |
| `eslint .` | **PASSED** | Exit 0 (after edit). |
| `prettier --check` (touched files + prior full check) | **PASSED** | Exit 0. |
| `vitest run tests/unit` | **PASSED 118/118** (16 files, incl. new 4-test file) | Exit 0. |
| `next build` | **PASSED** (exit 0, all routes compiled) | Production build log. Warnings only: Node SSL-mode advisory from pg. |
| `next start -p 3495` + `scripts/ad8/verify-runtime.mjs` | **PASSED 81/81** | `VERIFY PASSED`; hero variant 171 KB, srcset 6/9, dimensions 7/9, CSP/headers, robots/sitemap/noindex, private routes no-store. |
| Playwright `tests/e2e/a11y.spec.ts` (axe, 14 routes) | **PASSED 14/14** | No serious/critical WCAG 2.2 AA violations. |
| Playwright `tests/e2e/public.spec.ts` (22 tests) | **PASSED 22/22** | Public routes, draft isolation, API filtering, redirects, SSR without JS, IGRIS-disabled behaviour. |
| `scripts/ad8/check-production-security.mjs` | **PASSED (preview/local only)** | Not production-attested (env indicators unset). |
| `scripts/ad8/verify-content.mjs` (SELECT-only) | **FAILED — 23 failures** | Operational DB contamination: 12 published synthetic records, 6 public synthetic media rows, 4 synthetic taxonomy rows, 30 active fixture accounts. Owner-gated (CF-1/CF-2): **not modified**. |
| Vitest integration suites (`tests/integration`) | **NOT RUN (by design)** | They target the operational Neon `main` database (`DATABASE_URL`); running them would be an unauthorised DB write. Requires an isolated Neon branch/scratch DB. |
| Staff Playwright suites (`tests/staff/*`) | **NOT RUN (by design)** | They write fixtures and target the operational DB; require an isolated branch + separate bucket. |
| `verify:storage`, `verify:migration`, `link-check`, Lighthouse campaign | **NOT RUN / BLOCKED** | Need isolated env / prior authorisation as recorded in §3. |

**Backup / restore evidence recovered (local only, not uploaded):** a local backup directory `<local-backup-root>/neon-main-20261218T053347Z/` contains a verified `pg_dump` (378,717 B, SHA-256 `630821d20029bc571809a7083447234c242d3bf30bd2e89ac97d992f119f321a`), `restore-verification.json` (51 tables compared, all row counts and content hashes match, `pass: true`), media backup (98 local files, 6 S3 objects) and `EVIDENCE-MANIFEST.json` (85 of 86 DB media rows have backup bytes; **one missing: media id 1546**, `e75208fc-46e9-4484-bb7a-378500f34feb.jpg`, provider `local`). Proposed, **not executed**, owner-gated SQL artifacts exist for containment (Part A UPDATE-only; Part B academic delete; rollback scripts).

**Verdict — unchanged: `NO-GO`.** No safe engineering work remains that could clear the blocking defects: the two Critical findings are operational-DB contamination and account control, which require owner approval and a verified backup destination before any write. All other items in the audit are either verified PASS or blocked on owner decisions (domain/origin, plan/budget, backup destination, real content, auth policy).

**Remaining owner actions (in order):**

1. Approve running the reviewed containment transaction against Neon `main` after confirming the verified backup destination — disable/rotate the 30 fixture accounts, invalidate sessions, unpublish/archive the 11 synthetic records and 7 public synthetic media items + 3 synthetic taxonomy rows (Part A; Part B academic delete optional per owner).

2. Answer the open questions in §18 (domain/origin — note `NEXT_PUBLIC_SITE_URL` must change from `http://localhost:3000` for production; Vercel plan; budget; named publisher/approvers + two admins; content sources/consents; auth launch bar; backup/monitoring destination).

3. Recover the one missing media byte (id 1546) if retention requires it.

4. Authorise isolated Neon branch + separate test bucket so integration/staff suites and `verify:storage`/`verify:migration` can run.

5. Authorise a commit of the reviewed working-tree changes and the first CI run.

**Release evidence caveat (`docs/audit/staff-ad6/acceptance-media-review.png`, recaptured 11 December 2026):** the six pending-review fixture thumbnails render as broken-image icons. This is a capture/fixture artifact, not a code regression: the image rows belong to stale synthetic fixtures in the isolated test database whose stored files were removed, while the media-review components (`src/app/(staff)/staff/media/review/page.tsx`, `src/components/staff/media/BulkReview.tsx`, `MediaThumb.tsx`, `format.ts`) are identical to HEAD and the 60-second signed-download setting (`signedDownloads: { expiresIn: 60, shouldUseSignedURL: … }`) was already present at HEAD. The 25 files the acceptance test approves render and the page reports "25 files approved and made public". Cosmetic evidence issue only; optional re-capture.

---

*End of authoritative status. Next action: owner answers §18 (starting with urgent DB containment); roadmap will then be finalised and only approved work packages started.*

<a id="project-history"></a>
## Part II — Historical project status log (pre-consolidation `PROJECT_STATUS.md`)

> **Historical record — not current status.** The log below ends at AD-12 and predates the 17 December 2026 audit in Part I (including the AD-13/AD-14 inventories and the two Critical operational DB defects). It is retained in full because it records WP0–AD-12 implementation evidence, gate reports, commits, decisions and history that are not reproduced in full elsewhere. Where it conflicts with Part I, Part I governs; original historical wording/numbers are unchanged.

<a id="src-project-status-md"></a>
### Part II source — `PROJECT_STATUS.md` (pre-consolidation) — original heading: PROJECT STATUS — SRINDU-CSIT

> **Historical project status log (superseded for current status by Part I).** Original path: `PROJECT_STATUS.md`; 198801 bytes; 2180 lines; SHA-256 `40addf5f428c493e3e2366e4cffd8af93edd524d9eae91184a8975d340fa20ec`. This is the working-tree version as captured on 17 December 2026, including uncommitted AD-10–AD-12 appends; it stops at AD-12 and is not the current entry point. Preserved for history in original wording; formatting: headings re-leveled, line endings normalized to LF; wording unchanged.

**Last updated:** 11 December 2026 (AD-8 re-measured with production-build Lighthouse; **NO-GO**, now with measured numbers instead of assumed ones)
**Document role:** living implementation/handover record. The master instruction document remains authoritative; this file records what has actually been done and verified.

> The owner confirmed WP0 through WP5 complete. The latest WP7 checkpoint and remaining owner gates are at the end of this file. Earlier gate reports are historical.
>
> **11 December AD-8 re-measurement — headline.** Performance is now **measured, not assumed**, and it **fails** the plan targets: mobile Lighthouse Performance 42–82 (target ≥90), mobile LCP 5.3 s on `/` and 14.2 s on `/gallery` (target ≤2.5 s), initial transfer 1499–2756 KB on `/`, `/faculty`, `/gallery` (target ≤~1 MB). Accessibility passes (98–100). Two new **FAIL** findings: six seed/test fixture accounts including a live `admin` and `publisher` (`C3a`, `S16`), and the Node floor is declared `>=22.23.5` but was run on `22.23.2` (`V8`). Visual parity remains **1 of 45** failing (`mobile gallery` Δ 0.780) — gate 11 is unresolved, not waived. See `docs/audit/AD-8-PERFORMANCE-REPORT.md`, `AD-8-PARITY-WAIVER-RECORD.md` and `AD-8-NODE-CI-EVIDENCE.md`.

---

#### 1. Status (WP2–WP5 gate reports at end; following WP0 evidence is historical)

| Item                               | Value                                                                                                                   |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Project                            | Sri Indu CSIT department website upgrade                                                                                |
| Master instruction document        | Tracked repository AGENTS.md                                                                                            |
| Active work package                | Final audit complete (7 December 2026); remediation not started                                                         |
| WP0 status                         | **COMPLETE and accepted**                                                                                               |
| WP1 status                         | **SKIPPED by owner for this pass**                                                                                      |
| WP2 status                         | **COMPLETE and owner-accepted**                                                                                         |
| WP3 status                         | **COMPLETE as engineering; gate review pending**                                                                        |
| WP4 status                         | **COMPLETE as engineering; awaiting owner gate approval**                                                               |
| WP5 status                         | **COMPLETE as engineering; awaiting owner gate approval**                                                               |
| Database                           | Neon project `sriindu-csit-wp2` claimed and durable; 10 migrations applied; PostgreSQL 17.12; 51 tables; 17.84 MiB      |
| Object storage                     | Neon Object Storage, private bucket `csit-media`; Payload S3 adapter verified                                           |
| Application code                   | WP2–WP5 app in `src/`; original site and media preserved in `legacy/`                                                   |
| Production deployment by this work | **None**                                                                                                                |
| Branch                             | `upgrade/v2`                                                                                                            |
| Base HEAD                          | `d5898de0e219ed2b556a442c3e9ee8384cfb6c31` (`Update README.md`)                                                         |
| Local `main`                       | `759c167`                                                                                                               |
| `origin/main`                      | `d5898de`                                                                                                               |
| Working tree                       | Use `git status -sb` for the current checkout.                                                                          |
| WP0 audit commit                   | `12be11b5f46f8bf5a7a0a0f6a1b5b3252dcb5e5e` (`docs(audit): record WP0 baseline, inventories and evidence`)               |
| Status/handover commits            | `b8dc02e8e6397042b8f77c5a27989b27540a1251` (adds this file), `c88f033e0d239b39fb495ad791c40cbc5dc221ef` (commit record) |
| Latest WP0 content commit          | `4c3322129e3cb29e44ce75c34d4dd40dda1217c1` (`docs: correct WP0 LFS counts and record master-doc location`)              |
| Current HEAD                       | The commit containing this status update; run `git rev-parse HEAD`                                                      |
| Push status                        | **Not pushed**                                                                                                          |

The WP0 measurements describe the legacy deployment. WP2–WP5 browser, migration and storage results are recorded below.

---

#### 2. Work-package board

| Package                       | State                     | Notes                                                                                                                                                                                                                                 |
| ----------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| WP0 — Baseline & Safety Audit | **COMPLETE**              | Read-only audit, inventories, evidence and baseline report accepted by the owner.                                                                                                                                                     |
| WP1 — Approved hotfixes       | **SKIPPED**               | Owner directed this pass to WP2; no legacy hotfix was applied.                                                                                                                                                                        |
| WP2 foundation and spike      | **COMPLETE, ACCEPTED**    | CMS, roles, workflow, media and public pages pass locally. Neon Object Storage is now verified; hosted CI and owner architecture approval remain open.                                                                                |
| WP3 data, media and migration | **COMPLETE, GATE REVIEW** | Content model, media hardening, synthetic seed, fresh replay and dry-run legacy importer with manifest pass locally. Real import remains owner-gated.                                                                                 |
| WP4 public frontend           | **COMPLETE, GATE REVIEW** | All legacy views have a real route or an approved placeholder; 14 axe routes, 38 Playwright tests and warm Lighthouse runs pass locally.                                                                                              |
| WP5 admin workflows           | **COMPLETE, GATE REVIEW** | Workflow state machine, server guard, reviewer notes, audit scoping, staff preview, targeted revalidation and the acceptance workflows pass locally. Neon Object Storage is configured and verified; real import remains owner-gated. |
| WP6 IGRIS                     | PHASE A PASSED LOCALLY    | Shared limits and both API routes implemented. Phase B requires approval.                                                                                                                                                             |

Sections 3-17 preserve the original WP0 handoff. The dated WP2–WP5 entries supersede its approval and implementation status.

---

#### 3. Completed work

##### 3.1 Repository safety

- Created `upgrade/v2` from `main` at `759c167`.
- Fetched `origin`; fast-forwarded `upgrade/v2` to `origin/main` `d5898de` before writing audit docs.
- Confirmed `d5898de` differs from `759c167` only in `README.md`.
- Confirmed the working tree had no uncommitted application changes before audit docs were created.
- Made no production deploy, domain, billing, DNS, plan, history, LFS, or media changes.
- Confirmed no stash or local modifications would be overwritten.

##### 3.2 Live and deployment identity

- Verified live target `https://sriindu-csit.vercel.app/` returns `200`.
- Verified live `index.html`, `style.css`, and `script.js` match HEAD after CRLF→LF normalization.
- Verified the live HTML ETag `4ce283984ff16c75e44aec6c87f89049` stays constant while `Last-Modified` changes on CDN revalidation, so `Last-Modified` is not a build identifier.
- Captured live response headers, HTTP→HTTPS redirect, cache policy, and Vercel behavior.
- Confirmed all 70 tracked media files return `200` with `Content-Length` equal to local bytes.

##### 3.3 Media inventory

- Inventoried all **70** tracked media files from real working-tree bytes.
- Total: **53,916,994 B = 53.92 MB / 51.42 MiB**.
- Recorded SHA-256, Git LFS OID, MIME, dimensions/duration, and EXIF/GPS notes per file.
- `git lfs fsck` → `Git LFS fsck OK`; 70/70 local SHA-256 values match LFS OIDs.
- Confirmed no LFS pointer files are served or present in the working tree.

##### 3.4 Content inventory

- Inventoried all 15 views with markup: headings, cards, faculty, links, stats, images, videos, and buttons.
- Verified all 15 routes render their expected `.page-view` via hash navigation.
- Documented the 16th registered route `#/faculty-publications`, which has no markup and falls back to Home with a console warning.

##### 3.5 Live measurements and checks

- Lighthouse: 3 mobile + 3 desktop cold-browser runs, Lighthouse 12.8.2 / Chrome 158.
- HAR: compact mobile (4 Mbps) and desktop (unthrottled) captures with bodies omitted.
- axe-core 4.14.1: all 15 views plus the fallback route at 390×844.
- HTTP probes: routes, missing paths, headers, redirects, and AI endpoint method/validation behavior.
- External links: 33 unique URLs checked with a desktop user-agent.
- Video prefetch: measured with CDP `Network.dataReceived` in a throttled run.
- Secret scan: all 4 commits and the working tree, common key/token/password patterns.
- Local reference check: every local `src`/`href` resolved; orphan media identified.

##### 3.6 Documentation

- `docs/audit/baseline.md` — WP0 report, statuses, findings, before-score, gate.
- `docs/audit/media-inventory.csv` — 70-row media inventory.
- `docs/audit/content-inventory.md` — all 15 views.
- `docs/audit/evidence/` — compressed reports and machine-readable evidence.
- `PROJECT_STATUS.md` — this handover document.

---

#### 4. In progress

- WP5 is implemented, verified and committed on `upgrade/v2`; the gate report is at the
  end of this file.
- The Neon project is claimed and durable, and `csit-media` is a private Neon Object
  Storage bucket. The Payload S3 adapter has been exercised against it with a private
  upload, anonymous denial, a 60-second signed redirect, checksum verification and public
  delivery after approval.
- No application, API, asset or deployment work is in progress while the WP5 gate is
  reviewed.

---

#### 5. Pending work

> The WP0 table below is historical. Current pending work is owner review of the WP3–WP5
> gates, real content/media import approval, production domain/plan decisions, and WP6
> IGRIS.

| Task                                                     | Status      | Gate                                |
| -------------------------------------------------------- | ----------- | ----------------------------------- |
| Owner review of WP3, WP4 and WP5 gates                   | Pending     | Owner                               |
| Real legacy content and media import                     | Pending     | Owner approval + consent + manifest |
| Production domain, plan, billing and deployment          | Pending     | Owner                               |
| WP6 IGRIS protection and approved corpus                 | Not started | After WP5 approval                  |
| MFA, staff recovery and two institutional admins         | Pending     | Owner account decisions             |
| Least-privilege database roles and tested backup restore | Pending     | Owner / WP7                         |
| CSP/HSTS, upload rate limits and malware scanning        | Pending     | WP7                                 |
| Push `upgrade/v2` and hosted CI                          | Pending     | Owner push authorization            |

---

#### 6. Blocked items

| Item                                          | Why blocked                                             | What is needed                                                        |
| --------------------------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------- |
| Real legacy content/media import              | Owner approval, consent records and source verification | Written approval, migration user and approved source documents        |
| Production deployment, domain and Vercel plan | Owner decision and billing approval                     | Written owner approval                                                |
| Hosted GitHub Actions                         | `upgrade/v2` is local and unpushed                      | Push authorization                                                    |
| CrUX/field performance and INP                | No field data or CrUX API key                           | API key/quota or owner-provided field data                            |
| Manual keyboard pass                          | Requires a human                                        | Scheduled manual test                                                 |
| Screen-reader pass                            | Requires NVDA/JAWS/VoiceOver                            | Scheduled manual test                                                 |
| Valid IGRIS completion call                   | Deliberately not run to avoid spend/abuse               | Owner authorization and a spend cap                                   |
| Load/abuse testing                            | Not authorized                                          | Owner authorization and safe environment                              |
| MFA, staff recovery and transactional email   | Account/provider decisions                              | Owner approval and a monitored sender identity                        |
| Malware scanning and upload rate limits       | Policy and tool choice                                  | WP7 hardening decision                                                |
| Full secret scanner (gitleaks/trufflehog)     | Not installed                                           | Tool installation/approval                                            |
| Content/source verification                   | No source documents in repo                             | Owner-supplied accreditation, placement, faculty, and contact sources |

---

#### 7. Git state

| Item                    | Value                                                                  |
| ----------------------- | ---------------------------------------------------------------------- |
| Branch                  | `upgrade/v2`                                                           |
| Base commit             | `d5898de0e219ed2b556a442c3e9ee8384cfb6c31`                             |
| Base commit subject     | `Update README.md`                                                     |
| `main` (local)          | `759c167`                                                              |
| `origin/main`           | `d5898de`                                                              |
| Remote                  | `https://github.com/PalliGopi-GIT/Sriindu-csit.git` (public)           |
| Tracking/push           | `upgrade/v2` is local and **not pushed**                               |
| WP4 commit              | `636a7fe` (`feat(wp4): public route parity, SEO and accessible shell`) |
| WP5 commit              | The commit containing this status update; run `git rev-parse HEAD`     |
| Worktree at last update | Clean after the WP5 commit                                             |
| App-file diff vs base   | WP2–WP5 application under `src/`, `db/`, `tests/` and docs             |
| Deletions               | No legacy media deleted; the original site is preserved in `legacy/`   |

**Important:** do not run `git reset --hard`, `git clean -fdx`, `git push --force`, LFS purge, or media deletion. Confirm `git status` and `git log` before any operation.

---

#### 8. Files created, modified, deleted

##### 8.1 Created — audit report and inventories

| Path                              | Reason                                                             |
| --------------------------------- | ------------------------------------------------------------------ |
| `docs/audit/baseline.md`          | WP0 report: statuses, findings, before-score, gate                 |
| `docs/audit/media-inventory.csv`  | 70-file media inventory with bytes/SHA-256/LFS OID/MIME/dimensions |
| `docs/audit/content-inventory.md` | All 15 views, content blocks, links, faculty, stats, media         |
| `PROJECT_STATUS.md`               | Persistent cross-session status/handover record                    |

##### 8.2 Created — evidence

| Path                                                                     | Reason                                                  |
| ------------------------------------------------------------------------ | ------------------------------------------------------- |
| `docs/audit/evidence/README.md`                                          | Methods, environment, reproduction, limitations         |
| `docs/audit/evidence/lighthouse-summary.json`                            | Six-run scores, metrics, LCP elements, failing audits   |
| `docs/audit/evidence/lighthouse/mobile-1.json.gz` … `mobile-3.json.gz`   | Full mobile Lighthouse reports                          |
| `docs/audit/evidence/lighthouse/desktop-1.json.gz` … `desktop-3.json.gz` | Full desktop Lighthouse reports                         |
| `docs/audit/evidence/har/home-mobile-4mbps.har.gz`                       | Compact mobile HAR (no bodies)                          |
| `docs/audit/evidence/har/home-mobile-4mbps-headers.json`                 | Per-request status/MIME/header/timing snapshot          |
| `docs/audit/evidence/har/home-desktop-unthrottled.har.gz`                | Compact desktop HAR (no bodies)                         |
| `docs/audit/evidence/har/home-desktop-unthrottled-headers.json`          | Per-request status/MIME/header/timing snapshot          |
| `docs/audit/evidence/axe-results.json`                                   | axe WCAG results for all views/routes                   |
| `docs/audit/evidence/http-checks.json`                                   | 19 live route/header/API probes                         |
| `docs/audit/evidence/live-assets-head.json`                              | 70 HEAD checks with live byte lengths                   |
| `docs/audit/evidence/live-identity.json`                                 | Local/live hashes for HTML/CSS/JS                       |
| `docs/audit/evidence/local-reference-check.json`                         | Local refs, orphans, missing files                      |
| `docs/audit/evidence/route-checks.json`                                  | 16 route renders, active page, titles, warnings         |
| `docs/audit/evidence/external-links.json`                                | 33 external URLs and statuses                           |
| `docs/audit/evidence/video-prefetch.json`                                | CDP-measured pre-click video bytes                      |
| `docs/audit/evidence/secret-scan.json`                                   | History/worktree regex scan result (no values recorded) |
| `docs/audit/evidence/git-lfs-fsck.txt`                                   | LFS fsck and object-size output                         |
| `docs/audit/evidence/screenshots/home-mobile-4mbps.jpg`                  | Mobile viewport evidence                                |
| `docs/audit/evidence/screenshots/home-desktop-1440.jpg`                  | Desktop viewport evidence                               |

##### 8.3 Modified

- **None.** No tracked application, asset, config, or documentation file was modified before WP0 docs.
- `README.md` changes in `ef1c0a7`/`d5898de` were authored remotely/outside this WP0 work; WP0 only fast-forwarded to them.

##### 8.4 Deleted

- **None.**

---

#### 9. Decisions

##### 9.1 Recorded/approved for WP0

- Baseline is `d5898de`; live target is `https://sriindu-csit.vercel.app/`.
- WP0 is read-only: no app changes, no deploy, no domain/billing/LFS changes.
- Media findings use real working-tree bytes, not README/audit claims.
- Account settings that cannot be read are `BLOCKED`, not guessed.
- Large evidence is stored compressed; raw HAR bodies and 10 MB captures stay outside the repo.
- `Last-Modified` is not treated as a deployment identifier because it changes during revalidation while ETag/content stay constant.
- The 15 routes with markup are treated as the real views; `#/faculty-publications` is a known missing route, not a working page.
- All unverified content claims are marked draft/unverified in the baseline.

##### 9.2 Approved architecture/content choices

- None beyond WP0 audit methodology. No WP1/WP2 architecture or content change has been approved.

##### 9.3 Unresolved owner decisions

1. Is `https://sriindu-csit.vercel.app/` the intended public canonical site, a preview, or a replacement for `https://sriindu.ac.in/csit/`?
2. Which department email domain is correct: `@sriindu.ac.in`, `@srindu.edu.in`, or Gmail?
3. Should “Research & Publications” be built or removed?
4. Which accreditation/placement/student/faculty claims are approved, and what are the source documents?
5. Is media consent on file for staff photos, student group photos, and event videos?
6. Should the TokenRouter key be rotated?
7. What are the WP1 hotfix scope and deploy authorization?
8. What AI usage/spend limits are acceptable?
9. Should Git LFS remain the media store, or should media migrate to object storage/CDN?
10. Should the 5 orphan assets be deleted, archived, or kept?

---

#### 10. Verified audit findings

##### 10.1 Identity and media

- Live app files match HEAD after line-ending normalization: `index.html` normalized SHA-256 `2d5989e7a0de69de7cda6a19b39aa9f5d95041d08c8fcf5e0291a7c9eccf249c`; `style.css` `4ebe168c…`; `script.js` `a188c745…`.
- **70/70** application media files: live `200`, exact `Content-Length` match, no pointer files.
- Application media total **53,916,994 B / 51.42 MiB**. The WP0 docs add 2 LFS-tracked screenshots (245,766 B), so the index has **72** LFS entries; `git lfs fsck` is still OK.
- Git object DB was **84.46 KiB before the docs commit**; the docs add roughly 2.5 MiB of ordinary loose objects (evidence files).
- MIME: 41 JPEG (22.57 MB), 8 PNG (3.81 MB), 17 SVG (191 KB), 1 GIF (56.6 KB), 3 MP4 (27.28 MB).
- 7 images >1 MB; 2 images >2 MB; 3 videos total; largest is 21,709,872 B (`Traditional day Video-1.mp4`, 109.834 s).
- 25 images contain EXIF; 1 contains GPS (`Assets/Laboratories/Class Room3.jpg`).
- `Assets/Faculty/Chairman.jpg` is GIF content served with a `.jpg` extension.
- 5 orphan assets are unreferenced: `Boys Group Photo.jpeg`, `Venkat sir Invitation.jpeg`, `Bridgestone-Logo.svg`, `Hetero-Logo.svg`, `Virtusa_Logo.svg`.

##### 10.2 Performance (lab, Home only)

- Mobile median: Performance **71**, Accessibility **93**, Best Practices **100**, SEO **100**; FCP **2.32 s**, LCP **17.19 s**, TBT **0 ms**, CLS **0**, Speed Index **3.82 s**, transfer **7.58 MB**, **40** requests.
- Desktop median: Performance **77**, Accessibility **94**, Best Practices **100**, SEO **100**; FCP **1.08 s**, LCP **3.17 s**, TBT **0 ms**, CLS **0.111** (2/3 runs high), transfer **7.68 MB**, **41** requests.
- LCP element: hero `<img class="hero-slide">` loading the 2,704,789 B `Assets/Campus/Main Block.png`.
- Lighthouse estimates **5,991 KiB** image savings and **1,460 ms** render-blocking savings on mobile.
- Mobile HAR: 26 image requests = **6.63 MB**; plus **623,957 B** of pre-click video prefetch measured separately (CDP), because Resource Timing reports only 300 B per video request.
- 5 hero images total ≈ **6.52 MB** and all load despite four being `lazy`, because they are stacked in the viewport.
- Videos: 3 `<video>` elements; **0** `preload`, **0** `poster`, **0** `controls`, **0** `<track>`; they issue 206 requests and buffer 0.68–1.16 s before any click.
- Cache: `public, max-age=0, must-revalidate` on HTML/CSS/JS/media; no fingerprinted immutable assets.

##### 10.3 Accessibility

- Lighthouse accessibility **93 mobile / 94 desktop** vs ≥95 target.
- `.section-subtitle` contrast **4.34:1** (`#64748b` on `#f1f5f9`).
- axe: **20** WCAG nodes across the 15 real views — 19 color-contrast + 1 `scrollable-region-focusable` (`.scroll-big` on Objectives); 21 including the Home fallback for `#/faculty-publications`.
- Notes page alone: 11 contrast failures.
- No `<main>` landmark; no skip link; 16 H1s total (2 per rendered page); 0 `<label>` elements for 3 inputs/textareas.
- Hero autoplay every 5 s; pause only on `mouseenter`; no focus/touch/keyboard pause; 0 `prefers-reduced-motion` rules.
- Mobile menu `aria-expanded` is present in markup but never updated by JS; 4 dropdown triggers are `href="#"` links.
- Touch targets under 44 px: menu 33.8×42, news dismiss 28×28, gallery chips 40 px high, IGRIS actions 39 px high.
- No video captions/transcripts; 66 inline `onclick` / 69 inline `on*` handlers.
- Manual keyboard and screen-reader passes were **NOT RUN**.

##### 10.4 Security

- Headers present: HSTS only (`max-age=63072000; includeSubDomains; preload`).
- Missing: CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`/`frame-ancestors`, COOP.
- Static responses send `Access-Control-Allow-Origin: *`, including HTML.
- `http://` → `https://` redirects with **308**.
- AI endpoints: `GET`/`OPTIONS` → 405; invalid/empty/oversize bodies → 400 JSON; server-side key only; type/length validation present.
- AI protection gaps: no rate limit, origin/referer check, concurrency cap, spend/quota cap, explicit upstream timeout, retry policy, usage telemetry, or grounding/citations.
- No valid paid AI completion was requested; only method/validation probes.
- Secret scan: 0 matches in 4 commits + working tree for common key/token/password shapes; `.env.example` key is a placeholder. Full entropy scanner was **NOT RUN**.
- `/admin` and `/admin/` return 404; no auth/CMS surface; no student records found; SVGs contain no active script/handlers.

##### 10.5 SEO

- Canonical: `https://sriindu.ac.in/csit/` — a different, self-canonical WordPress site; this deployment is a non-canonical duplicate.
- `og:image` and JSON-LD `logo`/`image` point to `https://sriindu.ac.in/csit/Assets/...` paths that return **404**.
- `robots.txt`, `sitemap.xml`, `/favicon.ico`, and real routes (`/faculty`, `/notes`, `/placements`, etc.) return **404**; only hash routes work.
- One static `<title>`/description/canonical for every view; per-view titles update client-side only.
- Unknown paths return Vercel plain-text 404; no branded 404 page.
- 33 unique external URLs: **19 × 200, 13 × 404, 1 × 403** (LeetCode bot block).
- 20 unique Blogspot resource URLs: **8 live, 12 dead**; Notes page has 62 link occurrences.
- Academic calendar: 3 cards, 2 share one Drive URL. Gallery: 4 cards, 3 share one Google Photos URL.

##### 10.6 Content and routes

- 15 views with markup; 16 registered routes; 16 H1s; 73 images; 3 videos; 62 notes links.
- Teaching faculty: 10 cards (7 photos, 3 placeholders); technical staff: 1 card.
- **Email mismatch:** Mrs. P. Manasa’s card links to `Priyanka@srindu.edu.in` (technical staff address); Priyanka’s card uses `sriinduoffice@gmail.com`.
- 17 `mailto:` occurrences: 7 `@srindu.edu.in`, 5 `@sriindu.ac.in`, 5 Gmail.
- Stats are unsourced and duplicated: Home (720+, 92%, 20 LPA, 12+); Placements (20 LPA, 45+, 92%, 180+).
- Accreditation claims (“NBA & NAAC ‘A+’”, “UGC Autonomous”, “AICTE approved”) have no scope/validity/source documents.
- With JavaScript disabled, only Home is visible; other content is unavailable and nav is hidden.
- `.env.example` `SITE_URL` points to `https://csit-igris.vercel.app`, while the audited live site is `https://sriindu-csit.vercel.app`; treat as an unverified stale-hostname risk.

---

#### 11. Test results

| Check                                        | Result                 | Evidence / note                                                                           |
| -------------------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------- |
| Repository clean at start                    | **PASSED**             | Clean on `main` at `759c167`; no user work overwritten                                    |
| Non-`main` branch used                       | **PASSED**             | `upgrade/v2` at `d5898de`                                                                 |
| No application changes                       | **PASSED**             | Only `docs/` + this file added                                                            |
| No deploy/domain/billing/history/LFS changes | **PASSED**             | No destructive or production action                                                       |
| Live HTML/CSS/JS identity                    | **PASSED**             | `live-identity.json`; normalized hashes equal                                             |
| LFS integrity                                | **PASSED**             | `git-lfs-fsck.txt`; 70/70 application OIDs match; 72 LFS entries incl. 2 docs screenshots |
| Live media delivery                          | **PASSED**             | `live-assets-head.json`; 70/70 200 + exact length                                         |
| Route rendering                              | **PASSED**             | `route-checks.json`; 15/15 expected, 1 documented fallback                                |
| Media inventory                              | **PASSED**             | `media-inventory.csv`; 70 rows                                                            |
| Content inventory                            | **PASSED**             | `content-inventory.md`; 15 views                                                          |
| Local reference integrity                    | **PASSED**             | 67 refs resolved; 5 orphans listed                                                        |
| Lighthouse mobile performance                | **FAILED**             | 71 vs ≥90 target                                                                          |
| Lighthouse desktop performance               | **FAILED (reference)** | 77; master sets a mobile ≥90 target only, desktop measured for comparison                 |
| Lighthouse accessibility                     | **FAILED**             | 93/94 vs ≥95 target                                                                       |
| Lighthouse SEO score (mobile target ≥90)     | **PASSED**             | Median 100; the audit is shallow and does not prove structural SEO                        |
| Structural SEO requirements                  | **FAILED**             | Canonical/routes/robots/sitemap/OG targets fail despite the score                         |
| axe WCAG scan                                | **FAILED**             | 20 nodes across real views                                                                |
| Security headers                             | **FAILED**             | HSTS only                                                                                 |
| AI endpoint protection                       | **FAILED**             | No rate/origin/cap/timeout                                                                |
| Canonical/OG/JSON-LD/robots/sitemap          | **FAILED**             | Wrong origin, 404 image targets, missing files                                            |
| External link health                         | **FAILED**             | 13/33 404                                                                                 |
| Video pre-click prefetch                     | **FAILED**             | 3 × 206, 623,957 B before click                                                           |
| Key exposure in repo                         | **PASSED (limited)**   | 0 regex matches; not a full scanner                                                       |
| Media EXIF/privacy                           | **FAILED**             | 25 EXIF; 1 GPS                                                                            |
| GIF-as-JPG MIME mismatch                     | **FAILED**             | `Assets/Faculty/Chairman.jpg`                                                             |
| Content/source verification                  | **FAILED**             | No source documents; claims unverified                                                    |
| Manual keyboard pass                         | **NOT RUN**            | Human required                                                                            |
| Screen-reader pass                           | **NOT RUN**            | Human required                                                                            |
| CrUX/field data + INP                        | **NOT RUN**            | PSI 429; no key                                                                           |
| Valid IGRIS completion                       | **NOT RUN**            | Avoided spend/abuse                                                                       |
| Load/abuse testing                           | **NOT RUN**            | Not authorized                                                                            |
| Full secret scanner                          | **NOT RUN**            | gitleaks/trufflehog unavailable                                                           |
| Dependency vulnerability audit               | **NOT RUN**            | No dependency tree                                                                        |
| Vercel project settings                      | **BLOCKED**            | No CLI/token/project link                                                                 |
| GitHub LFS usage/bandwidth                   | **BLOCKED**            | No `gh`/token                                                                             |
| TokenRouter rotation status                  | **BLOCKED**            | No Vercel/provider access                                                                 |

##### 11.1 WP4 verification (5 December 2026)

| Check                              | Result      | Evidence / note                                                                                               |
| ---------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------- |
| TypeScript                         | **PASSED**  | `npm run typecheck`                                                                                           |
| ESLint                             | **PASSED**  | `npm run lint`                                                                                                |
| Prettier                           | **PASSED**  | `npm run format:check`                                                                                        |
| Vitest                             | **PASSED**  | 51/51 across 7 files                                                                                          |
| Playwright                         | **PASSED**  | 38/38: 14 axe routes, 2 CMS workflows, 22 public-route tests                                                  |
| Production build                   | **PASSED**  | All WP4 routes compile; `/icon.png` and `/apple-icon.png` are emitted                                         |
| JS-disabled content                | **PASSED**  | Home notice and faculty directory remain visible with JavaScript off                                          |
| Legacy hash map                    | **PASSED**  | All 15 legacy views mapped; faculty and notes redirects covered by E2E                                        |
| Lighthouse warm (8 routes)         | **PASSED**  | Performance 0.90–1.00, accessibility 1.00, best practices 1.00; SEO 0.69 is the intentional preview noindex   |
| Lighthouse cold (8 routes)         | **PARTIAL** | Home 0.85 and academics 0.84 from first-request cold-start TBT; all other routes 0.92–1.00. Warm rerun passes |
| Favicon / console errors           | **PASSED**  | Approved legacy emblem served at `/icon.png`; warm Lighthouse run has no console errors                       |
| Real content import                | **BLOCKED** | Expiring Claimable database and owner approval                                                                |
| Legacy media upload                | **BLOCKED** | No provider/consent approval; videos exceed the 5 MB cap                                                      |
| Hosted GitHub Actions              | **NOT RUN** | `upgrade/v2` is local and unpushed                                                                            |
| Isolated serverless preview        | **NOT RUN** | No Vercel target identified; production untouched                                                             |
| Manual keyboard/screen-reader pass | **NOT RUN** | Human required                                                                                                |

---

#### 12. Commit record and next steps

##### 12.1 WP0 commit

- Base: `d5898de0e219ed2b556a442c3e9ee8384cfb6c31`.
- **WP0 audit docs commit:** `12be11b5f46f8bf5a7a0a0f6a1b5b3252dcb5e5e` (`docs(audit): record WP0 baseline, inventories and evidence`) — 27 docs/evidence files, no application files.
- **Status/handover commits:** `b8dc02e8e6397042b8f77c5a27989b27540a1251` (adds this file), `c88f033e0d239b39fb495ad791c40cbc5dc221ef` (commit record), `4c3322129e3cb29e44ce75c34d4dd40dda1217c1` (LFS counts/master-doc corrections), plus the final status refresh commit that contains this line. List them with `git log --oneline d5898de..HEAD`.
- Final state: `upgrade/v2`, clean tree, no push, no deploy.

> After the commits, verify with `git status --short --branch` and `git log --oneline -3`. If either shows application files or an unexpected branch, stop and report.

##### 12.2 Exact next steps for the next agent

1. **Read** the master instruction document first (external `AGENTS (1).md` — “AGENTS.md — Sri Indu CSIT Department Platform (v2 upgrade)”, prepared 2026-12-03). It is **not tracked in this repository** at `d5898de`; do not treat this file as a substitute. If the owner has moved it, ask for the canonical location. Then read this file and `docs/audit/baseline.md`.
2. **Verify state:** `git status --short --branch`, `git rev-parse --abbrev-ref HEAD`, `git log --oneline -3`, `git rev-parse HEAD`. Expect `upgrade/v2`, clean tree, base `d5898de` plus docs commits.
3. **Do not start WP1 or WP2** until the owner explicitly approves the scope. Do not deploy.
4. If WP1 is approved, follow the master document’s WP1 scope. A proposed order (not approved) is: AI endpoint protection → security headers → canonical/robots/sitemap/404 → image/video loading → accessibility fixes. Treat each as a separate verified change.
5. Before changing anything, re-read `docs/audit/baseline.md` and the relevant evidence file. Preserve all audit artifacts; do not delete `Assets/`, rewrite history, force-push, purge LFS, or rotate keys without approval.
6. Make changes on `upgrade/v2` (or a new branch from it), never directly on `main`. Keep the app runnable and re-measure against the WP0 baseline.
7. After every significant milestone (and before context compaction/termination), update this file: status, branch/commit, files, tests, blockers, next step, timestamp.
8. At each gate, report in the master document’s §15.5 format and wait for owner approval.

##### 12.3 Suggested verification commands

```powershell
git status --short --branch
git log --oneline -3
git rev-parse HEAD
git lfs fsck
git lfs ls-files | Measure-Object -Line
```

Do not run commands that modify remotes, history, LFS, or production.

##### 12.4 §15.5 report template (from the master document)

```text
Work package / branch / commit(s)
Implemented (with file paths)
Checks run: PASSED / FAILED / NOT RUN / BLOCKED + evidence
Measured numbers (tool, conditions) vs baseline
Decisions made (link ADR) and assumptions
Unfinished / risks / known limits
Needs owner approval before continuing
```

Use this exact structure at every gate. Do not claim a plan or schema as implemented.

---

#### 13. Evidence index

| Evidence                 | Path                                                                    |
| ------------------------ | ----------------------------------------------------------------------- |
| WP0 report               | `docs/audit/baseline.md`                                                |
| Media inventory          | `docs/audit/media-inventory.csv`                                        |
| Content inventory        | `docs/audit/content-inventory.md`                                       |
| Methods/limitations      | `docs/audit/evidence/README.md`                                         |
| Lighthouse summary       | `docs/audit/evidence/lighthouse-summary.json`                           |
| Full Lighthouse reports  | `docs/audit/evidence/lighthouse/*.json.gz`                              |
| HAR + headers            | `docs/audit/evidence/har/`                                              |
| axe results              | `docs/audit/evidence/axe-results.json`                                  |
| HTTP probes              | `docs/audit/evidence/http-checks.json`                                  |
| Live media HEAD checks   | `docs/audit/evidence/live-assets-head.json`                             |
| Live/local identity      | `docs/audit/evidence/live-identity.json`                                |
| Local reference check    | `docs/audit/evidence/local-reference-check.json`                        |
| Route checks             | `docs/audit/evidence/route-checks.json`                                 |
| External link statuses   | `docs/audit/evidence/external-links.json`                               |
| Video prefetch bytes     | `docs/audit/evidence/video-prefetch.json`                               |
| Secret scan              | `docs/audit/evidence/secret-scan.json`                                  |
| LFS fsck                 | `docs/audit/evidence/git-lfs-fsck.txt`                                  |
| WP4 Lighthouse cold run  | `docs/audit/evidence/lighthouse-wp4-cold/` (local only; ignored by Git) |
| WP4 Lighthouse warm run  | `docs/audit/evidence/lighthouse-wp4-warm/` (local only; ignored by Git) |
| WP4 Lighthouse configs   | `lighthouserc.wp4.json`, `lighthouserc.wp4-warm.json`                   |
| WP2 CMS/storage ADR      | `docs/adr/0001-wp2-cms.md`                                              |
| WP5 workflow/storage ADR | `docs/adr/0002-wp5-workflow-and-neon-storage.md`                        |
| WP5 gate report          | The end of this file                                                    |
| Screenshots              | `docs/audit/evidence/screenshots/`                                      |

---

#### 14. Before-score (WP0 baseline)

The master instructions use qualitative grades, not an invented composite. Baseline dimension grades:

| Dimension          | Grade    | Basis                                                                                       |
| ------------------ | -------- | ------------------------------------------------------------------------------------------- |
| Design             | **Good** | Coherent tokens, spacing, typography, responsive cards                                      |
| Content coverage   | **Good** | 15 views, 11 staff, 70 media files, 62 notes links                                          |
| Chat code quality  | **Good** | Server-side key, escaping, friendly errors, length limit; duplicated handlers, no grounding |
| Performance        | **Poor** | Mobile 71; LCP 17.19 s; 7.58 MB initial; 2.70 MB hero                                       |
| Architecture       | **Poor** | 108 KB single HTML; hash router; no build/routes/database/CMS                               |
| Content management | **Poor** | Hardcoded content; deploy-only publishing; duplicated stats/links                           |
| SEO                | **Weak** | Canonical other origin; routes/robots/sitemap 404; broken OG/JSON-LD images                 |
| Backend protection | **Weak** | No rate limit/origin/cap/timeout                                                            |
| Maintainability    | **Poor** | No package.json/lint/types/tests/CI; 66 inline onclick                                      |
| Accessibility      | **Weak** | 93/94; 20 axe nodes; no main/skip; 2 H1s; no reduced motion; no captions                    |
| Security headers   | **Weak** | HSTS only; wildcard CORS on static HTML                                                     |
| Media/repo hygiene | **Poor** | 51.42 MiB LFS; 27.28 MB video; 5 orphans; GPS EXIF; GIF-as-JPG                              |

**One-line baseline:** a complete, visually credible legacy site with good content coverage and chat code, held back by multi-megabyte media, a monolithic hash-routed architecture, weak SEO/security headers, unprotected AI endpoints, and accessibility gaps.

---

#### 15. Known bugs, technical debt, risks

##### 15.1 Known bugs / content defects

- Manasa card email points to Priyanka’s address; Priyanka card uses a Gmail address.
- `#/faculty-publications` nav item has no page and falls back to Home.
- 12 of 20 Blogspot resource URLs are 404; Notes page repeats them 62 times.
- Academic calendar III/IV Year cards share one Drive file; 3 gallery cards share one Photos URL.
- `Chairman.jpg` is GIF bytes served as JPEG; adding `nosniff` without conversion could break it.
- `Class Room3.jpg` contains GPS EXIF.
- 5 orphan media files.
- 4 dead `href="#"` dropdown triggers.
- Mobile menu never updates `aria-expanded`.
- No `prefers-reduced-motion`; hero pause is hover-only.
- 3 inputs/textareas have no labels.
- No `<main>`, no skip link, 2 H1s per rendered page.
- Videos have no captions, poster, controls, or preload policy.
- Unknown paths get a plain-text 404.

##### 15.2 Technical debt

- Monolithic 108 KB `index.html`; 71 KB `style.css`; 52 KB `script.js`; no build/minify/tests/CI.
- Hash router; no server-rendered routes or per-view HTML.
- 66 inline `onclick` / 69 inline `on*` handlers.
- Duplicated AI handler logic (`api/chat/stream.js`, `api/study/chat.js`).
- No image pipeline (`srcset`/`picture`/WebP/AVIF), no width/height, no poster generation.
- No CMS/content workflow; content is hardcoded.
- No structured usage metrics or AI grounding.
- Global `Access-Control-Allow-Origin: *` on static assets.

##### 15.3 Risks / dependencies

- **LFS quota/bandwidth unknown** (51.42 MiB active tree); future builds or clones may hit GitHub LFS limits.
- **TokenRouter spend is uncapped** at the app layer; public endpoints can be abused.
- Live deployment can change; all measurements are timestamped lab snapshots.
- Media consent/privacy is unverified; GPS EXIF is a privacy risk.
- Content claims are unverified; publishing corrections without sources risks misinformation.
- Owner account access is required for Vercel/GitHub settings.
- No project `AGENTS.md` is tracked in the repo; the master instruction document lives outside it as `AGENTS (1).md`. Confirm/copy it into the repo for durable handoff.
- Branch is unpushed; work exists only locally and in this workspace.

---

#### 16. Pending owner approvals

|   # | Approval needed                                                            | Why                                                                         |
| --: | -------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
|   1 | Accept WP0 and authorize WP1/WP2                                           | Gate before any implementation                                              |
|   2 | Canonical/public domain decision                                           | Determines canonical, OG, robots, indexing                                  |
|   3 | Deploy authorization for any fix                                           | WP0 did not deploy and must not imply deploy approval                       |
|   4 | TokenRouter key rotation (or confirmation no rotation needed)              | Exposure status cannot be verified                                          |
|   5 | Vercel LFS setting + GitHub LFS quota check                                | Delivery works, but quota/future builds unverified                          |
|   6 | Source documents for accreditation/placements/faculty/contact              | All numeric and status claims are unverified                                |
|   7 | Media consent/privacy decision (incl. GPS EXIF)                            | Staff/student photos and event videos are public                            |
|   8 | Research & Publications page: build or remove                              | Current nav lands on Home                                                   |
|   9 | Blogspot/Drive/Photos ownership and permission                             | 12 Blogspot links dead; destinations duplicated                             |
|  10 | AI usage/spend limits and abuse policy                                     | No server-side spend cap                                                    |
|  11 | Place the master `AGENTS.md` in the repo or confirm its canonical location | Current copy is an external `AGENTS (1).md` |

---

#### 17. Handover checklist

- [ ] Read the master instruction document (`AGENTS (1).md`, external, authoritative).
- [ ] Read `PROJECT_STATUS.md` and `docs/audit/baseline.md`.
- [ ] Run `git status`, `git log -3`, `git rev-parse HEAD`; confirm `upgrade/v2`.
- [ ] Confirm no app files changed by WP0.
- [ ] Confirm no push/deploy occurred.
- [ ] Confirm WP1/WP2 approval before starting.
- [ ] Preserve `docs/audit/evidence/`; do not delete media or rewrite history.
- [ ] Update this file after every milestone and before handover.
- [ ] Report at gates in §15.5 format.

---

**End of WP0 status.** Stop here until the owner approves WP1/WP2.

#### WP2 continuation - 3 December 2026

Owner authorized continuation through the WP2 gate. Branch upgrade/v2 at 0d11829 has the prior uncommitted Next/Payload foundation and lockfile. Build and browser outcomes await verification. Next: inspect test isolation, check temporary Neon, then run the acceptance suite.

PASSED npm run db:check and verify:migration. Both Neon endpoints connected to Postgres 17.12 with 19 public tables and the initial migration in batch 1. Fixture counts: 3 notices, 2 faculty, 1 event, 3 media, 4 users. Runtime currently uses the owner DB role. All declared direct dependencies installed. Node 22.23.2 is below package engine 22.23.5. Existing .next/BUILD_ID found. Next: test runtime and browser.

PASSED lint, typecheck and 21 unit tests. Confirmed project sriindu-csit-wp2 (Singapore). Prior production artifact serves the public routes. Playwright exposed contact contrast and a faculty image 500. Next: fix upload naming and contact contrast, verify the browser, storage and CMS workflows.

PASSED all 10 Vitest integration tests (31.48 s). Initial browser suite: 9 passed, contact contrast failed. Neon bucket listing BLOCKED: storage requires a claimed project. Owner notified. Next: repair media, verify fresh migration and repeat browser checks.

Implemented early upload naming, restricted approval fields, removed the inaccessible contact-page footer note, and made Payload migration commands select the direct URL. Existing synthetic media bytes restored locally after validating SHA-256. Added CI with a disposable Postgres service and browser checks for image bytes, login, publication and archive. Validation in progress.

PASSED fresh npm run build (8 static pages). Created a separate wp2_replay_1796316953897 database in the synthetic project, applied the initial migration twice, verified its schema and seeded it. All four commands exited 0. All 31 Vitest checks passed on this replay. Added scope checks for private uploads, trusted staff provisioning and faculty verification. Recheck after these changes.

Browser rerun confirmed contact contrast, faculty portrait and both event images pass. The new staff test logged in but its API request lacked a same-origin header and returned 403. Retesting with the request origin used by browsers and the preview server origin configured.

Proposed architecture and outstanding hosted checks recorded in docs/adr/0001-wp2-cms.md. The free temporary project requires an owner claim for storage. WP3 remains gated.

PASSED production build after the access changes, all 32 Vitest tests on the replay database, and npm ci --dry-run against the registry. This includes private media defaults and refusing to publish unverified faculty.

PASSED Chromium 12/12 (24.6 s) against the rebuilt local production server and replay database. Staff signed in, published a draft through the authenticated REST API, viewed its public URL and archived it back to a 404. Four axe scans passed, both album originals returned images, and the faculty portrait decoded. Linkinator: 28 checked, 0 broken.

Lighthouse CI completed (one local Chromium run per route). / performance 0.89, accessibility 1; /announcements performance 0.92, accessibility 1. Home missed the 0.90 performance warning threshold. Synthetic local measurements are not comparable to the WP0 live media baseline.

Runtime dependency audit reported eight findings (3 high, 5 moderate). The high findings share the happy-dom dependency through the rich-text editor. Testing a scoped override to patched 21.0.4 with the pinned Payload version.

PASSED runtime dependency re-audit after the scoped happy-dom override: 0 critical, 0 high, 5 moderate. The remaining entries trace to the Postgres adapter migration tooling and npm reports no fix. A Lexical withDOM parse using the patched package passed. Final suite will use Node 22.23.5 from the npm cache.

Committed the WP2 implementation and prior foundation as a6ad0f0 on upgrade/v2. Verified that 74 candidate files contained no exact local credential values. Git excludes local env files, generated media and browser artifacts. Supported-runtime final verification is in progress. No remote push or deployment.

4 December continuation. Recovered the final Node 22.23.5 build marker and passed Playwright last-run report dated 22:58 IST on 3 December. Found S3 enabling extra Payload metadata fields absent from the initial schema. Made the schema independent of credentials. Next: generate and replay the additive migration and exercise S3 locally.

Owner reaffirmed standing permission for routine WP2 commands. PASSED storage migration generation, type generation and import map. Reviewed UP SQL: adds media.prefix and media._objectkey only. Neon again denied bucket access until the project is claimed. Next: apply migration to verified WP2 fixtures and run loopback S3 integration.

PASSED additive migration on both the existing synthetic dev database and its replay database. TypeScript passes. The live Neon bucket check on 4 December still returned 'storage requires a claimed project'.

Read-only Vercel project search in the connected team found only the legacy sriindu-csit project matching sriindu. No isolated WP2 preview target was identified; the serverless runtime check remains NOT RUN. The branch is local, so a hosted Actions result is also NOT RUN.

S3-enabled build PASSED. Emulator test uploaded bytes and denied anonymous access. Authenticated download returned HTTP 200 instead of a signed redirect. The installed adapter resolves signedDownloads at collection level for object-form collection config. Moved signing to media and configured private/no-store API headers. Retest pending.

PASSED on Node 22.23.5: storage-enabled Next production build, schema verifier including both media columns, and scripts/verify-storage.mjs using the actual Payload adapter against a loopback S3rver bucket. Anonymous read denied; authorized download got a 60-second signed redirect with private/no-store; exported and published bytes matched the upload SHA-256. Live Neon bucket enforcement, CDN, actual expiry and provider quotas remain BLOCKED on project claim. The emulator check did not wait for expiry.

Fresh-chain verification PASSED on Node 22.23.5 in wp2_replay_1796406306637: applied both migrations from empty, reran with no pending work, verified the schema, seeded synthetic data, ran all five Vitest files (32/32 passed). Existing database upgrade was verified separately. No reset or deletion of preexisting data.

#### WP2 gate report (5 December 2026)

##### Work package / branch / commit(s)

- **Work package:** WP2 foundation, CMS/auth/storage spike.
- **Branch:** `upgrade/v2`; WP2 implementation HEAD `b642d5b` (`Keep media storage schema consistent and verify signed S3 delivery`). Gate preparation is `deda354` (formatting, audit overrides and CI guards); this report follows it.
- **Environment:** Node 22.23.5, npm 10.9.8, Next.js 16.5.0, Payload 3.94.2, PostgreSQL 17.12 (temporary Claimable Neon project), Windows local production build.
- **Production changes:** none. No push, deployment, domain, billing or LFS/history operation was performed.
- **Secrets:** no credential value was printed, committed or included in evidence. Local `.env`/`.env.local` remain ignored.

##### Implemented (with paths)

- Next.js App Router, strict TypeScript, Tailwind CSS 4, ESLint, Prettier, Vitest, Playwright and Lighthouse CI: `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `lighthouserc.json`.
- Embedded Payload CMS with Neon PostgreSQL, versioned migrations and an S3-compatible adapter: `src/payload.config.ts`, `db/migrations/`, `src/collections/`.
- Roles and server-side access: `admin`, `publisher`, `editor`, `faculty`; invite-only accounts; disabled-account denial; scoped editor/faculty access: `src/access/index.ts`, `src/lib/roles.ts`, `src/collections/Users.ts`.
- Draft/review/publish/archive/rejected workflow, published-revision retention, faculty verification gate and append-only audit log: `src/payload/hooks/enforceWorkflow.ts`, `src/payload/hooks/auditWorkflowChange.ts`, `src/collections/Announcements.ts`, `src/collections/Faculty.ts`, `src/collections/Events.ts`, `src/collections/AuditLogs.ts`.
- Media contract: 5 MB limit, MIME allowlist, UUID object names, SHA-256, alt text, consent/visibility approval, variants, signed staff downloads and referenced-media delete guard: `src/collections/Media.ts`, `src/payload/hooks/preventReferencedMediaDelete.ts`.
- Public server-rendered pages with published-only projections: `src/app/(public)/`, `src/server/content.ts`.
- Preview indexing control and security headers: `src/app/robots.ts`, `src/app/sitemap.ts`, `next.config.ts`, `.env.example`.
- Synthetic seed and operational scripts: `db/seeds/seed.ts`, `scripts/`.
- Verification suites and CI: `tests/`, `.github/workflows/wp2.yml`.
- Decision and architecture records: `docs/adr/0001-wp2-cms.md`, `docs/architecture/overview.md`.

##### Checks run

| Check                          | Result                         | Evidence                                                                                                                     |
| ------------------------------ | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Supported runtime              | PASSED                         | Node 22.23.5 used for the final suite                                                                                        |
| ESLint                         | PASSED                         | `npm run lint`                                                                                                               |
| Prettier                       | PASSED                         | `npm run format:check`; `AGENTS.md` and `docs/audit/` excluded to preserve byte-for-byte master/evidence files               |
| TypeScript                     | PASSED                         | `npm run typecheck`                                                                                                          |
| Unit tests                     | PASSED                         | 21/21                                                                                                                        |
| Integration tests              | PASSED                         | 11/11; roles, drafts, approval, archive/restore, private media, delete guard, audit, disabled accounts                       |
| Production build               | PASSED                         | `npm run build`; 8 pages generated, content routes dynamic                                                                   |
| Browser suite                  | PASSED                         | Playwright 12/12 in 27.7 s                                                                                                   |
| Accessibility scans            | PASSED                         | axe: home, announcements, faculty, contact; no serious/critical violations                                                   |
| Link check                     | PASSED                         | 28 links checked, 0 broken                                                                                                   |
| Lighthouse CI                  | PASSED WITH WARNING            | Accessibility 1.00; home performance 0.89 warning, announcements 0.95                                                        |
| Database connectivity          | PASSED                         | Pooled and direct Neon connections; PostgreSQL 17.12; 19 public tables                                                       |
| Schema verification            | PASSED                         | Both migrations applied; media storage fields present; 11 required tables                                                    |
| Fresh migration replay         | PASSED                         | Both migrations from empty, rerun with no pending work, seeded and 32/32 Vitest at `b642d5b`                                 |
| S3 adapter (loopback emulator) | PASSED                         | Private upload, anonymous denial, 60-second signed redirect, SHA-256 match, public download after approval; run at `b642d5b` |
| Live Neon object storage       | BLOCKED                        | `storage requires a claimed project`; owner claim required                                                                   |
| Serverless preview runtime     | NOT RUN                        | No isolated WP2 Vercel target identified; production project untouched                                                       |
| Hosted GitHub Actions          | NOT RUN                        | `upgrade/v2` is local and unpushed; every workflow step was reproduced locally                                               |
| Dependency audit               | PASSED WITH ACCEPTED MODERATES | 0 critical/high; 5 moderate runtime, 7 moderate full; no compatible fix for the remaining chains                             |

##### Measured numbers (local synthetic build, not like-for-like with WP0)

| Route            | Performance | Accessibility |     LCP | CLS |  Transfer | Requests |
| ---------------- | ----------: | ------------: | ------: | --: | --------: | -------: |
| `/`              |        0.89 |          1.00 | 0.799 s |   0 | 170,211 B |       19 |
| `/announcements` |        0.95 |          1.00 | 2.213 s |   0 | 183,301 B |       27 |

Lighthouse CI 0.16.1 / Lighthouse 13.6.0, one local Chromium run per route, production build, synthetic data, no extra network/CPU throttling. SEO is 0.63 on both routes because preview indexing is deliberately disabled. These numbers are **not** comparable to the WP0 live mobile baseline (Lighthouse 71, LCP 17.19 s, 7.58 MB, 40 requests); different content, routes, network and tooling conditions apply.

##### WP2 spike criteria

| Criterion                                         | Status  | Evidence                                                       |
| ------------------------------------------------- | ------- | -------------------------------------------------------------- |
| Faculty record with photo                         | PASSED  | Seed fixture; E2E portrait loads                               |
| Announcement draft and publisher approval         | PASSED  | Integration and E2E                                            |
| Event album with multiple media items             | PASSED  | Seeded event; E2E verifies both images                         |
| Editor cannot publish                             | PASSED  | Integration test                                               |
| Publisher can approve and publish                 | PASSED  | Integration and E2E                                            |
| Public page updates after publish without a build | PASSED  | E2E publish/archive flow                                       |
| Draft inaccessible publicly                       | PASSED  | Page 404 and REST draft denial                                 |
| Archive and restore                               | PASSED  | Integration test                                               |
| Reproducible migration                            | PASSED  | Fresh-chain replay and final schema verification               |
| Pooled Neon connection in serverless runtime      | PARTIAL | Pooled connectivity PASSED; actual serverless preview NOT RUN  |
| Storage adapter works                             | PARTIAL | Emulator PASSED; live provider, CDN, expiry and quotas BLOCKED |
| Architecture decision record                      | PASSED  | ADR written; owner approval pending                            |
| Green CI on branch                                | NOT RUN | Workflow committed; hosted run requires branch push            |

##### §9 acceptance workflows

1. **Faculty self-edit to publisher approval:** PASSED in integration tests; public output remains unchanged until approval.
2. **Coordinator event album:** PARTIAL. Event, cover and ordered gallery fields exist and multiple images load; the full ten-photo upload/caption/preview workflow belongs to WP4/WP5 and is not yet an E2E test.
3. **Timetable PDF with regulation/semester/year/expiry:** NOT IMPLEMENTED. The media contract accepts PDFs, but the academic-documents collection and public resources route are WP3/WP4.
4. **Unauthorized publish/draft/media attempts:** PASSED. Editor publication is rejected, anonymous drafts are denied, and private media is not publicly readable.
5. **Archive/restore and referenced-media delete:** PASSED for the data layer. Cache, search and sitemap invalidation do not apply yet because those features are not implemented.

##### Decisions and assumptions

- Payload 3.94.2 embedded in Next.js 16.5.0, with Neon PostgreSQL and versioned migrations. See `docs/adr/0001-wp2-cms.md`.
- Private S3-compatible storage contract; local disk for development. Neon Object Storage is the first production candidate, R2 the owner-billing fallback. No provider is approved yet.
- Media objects use opaque UUID names; original filenames remain metadata.
- Preview indexing is off by default and requires `ALLOW_INDEXING=true` to enable.
- Narrow overrides pin `dompurify` 3.5.1 and `happy-dom` 21.0.4 to clear high-severity advisories; the remaining moderate findings are recorded above.
- The temporary Claimable Neon project expires `2026-12-06T16:16:36Z`. Development data is disposable; production Neon remains owner-gated.

##### Unfinished, risks and known limits

- Hosted CI, an isolated serverless preview and live object-storage/CDN/expiry/quota checks are not done.
- Staff recovery, MFA, transactional email, two institutional admins and least-privilege database roles are not configured.
- CSP/HSTS, upload rate limiting, malware scanning and verified EXIF/GPS stripping remain open.
- No caching or `revalidatePath`; public pages are dynamic. The home performance score is a 0.89 warning.
- Public route parity, real content/media migration, search, gallery/events pages, placements and IGRIS are later work packages.
- The remaining dependency moderates trace to the Payload PostgreSQL migration tooling and the dev-only link checker; npm reports no compatible fix.

##### Needs owner approval before continuing

1. **Approve the CMS/auth/storage direction** in `docs/adr/0001-wp2-cms.md`.
2. **Claim the Neon project or provide account access** for live object storage, signed-URL expiry, CDN and quota checks; alternatively approve R2 and its billing requirements.
3. **Authorize pushing `upgrade/v2`** so the committed GitHub Actions workflow can produce the required green hosted run.
4. **Approve production account operations:** at least two institutional admins, recovery, MFA where supported, a monitored sender identity and least-privilege database roles.
5. **Confirm the canonical domain and indexing** before `ALLOW_INDEXING=true` or any deployment.

**Gate status:** The WP2 engineering scope is complete and verified locally. The WP2 gate remains **closed** pending owner approval, a hosted CI result and live provider storage checks. The full §9 staff workflows and public route parity remain WP4/WP5 work. **WP3 has not started.**

---

#### WP3 gate report (5 December 2026)

##### Work package / branch / commit(s)

- **Work package:** WP3 data model, media pipeline and migration.
- **Branch:** `upgrade/v2`. The WP3 implementation commit contains this report; run
  `git rev-parse HEAD` for the exact hash. WP2 was accepted at `fcbeeac`.
- **Environment:** Node 22.23.5, npm 10.9.8, Next.js 16.5.0, Payload 3.94.2,
  PostgreSQL 17.12 (temporary Claimable Neon project), Windows local production build.
- **Production changes:** none. No push, deployment, domain, billing or history
  operation was performed.
- **Secrets:** no credential value was printed, committed or included in evidence.

##### Implemented (with paths)

- Twelve new collections: academic years, programs, regulations, subjects, companies,
  resources, gallery albums, facilities, placement reports, achievements, pages and
  staff: `src/collections/`.
- Shared workflow/access/media/verification helpers, slug validation and the
  approved-media publication guard: `src/payload/collections/workflow.ts`,
  `src/fields/slugField.ts`.
- Legacy provenance field (`legacySourceId`) on importable collections and every media
  relationship added to the referenced-media delete guard:
  `src/payload/hooks/preventReferencedMediaDelete.ts`.
- Hardened media contract: magic-byte MIME detection, sharp re-encode with EXIF/GPS
  stripping and orientation, 50 MP / 12,000 px budget, 5 MB cap, UUID names,
  checksum/dimensions, approval timestamps and private-by-default visibility:
  `src/collections/Media.ts`.
- Verification gates: resources require a verified source before publication;
  placement reports derive the percentage from unique placed / eligible students and
  require verification; achievements, staff and faculty require verification:
  `src/collections/Resources.ts`, `src/collections/PlacementReports.ts`,
  `src/collections/Achievements.ts`, `src/collections/Staff.ts`.
- Public projections for the new content, still server-only and published-only:
  `src/server/content.ts`.
- Schema migrations: `db/migrations/20261204_190336_wp3_core_content.ts` and
  `db/migrations/20261204_192312_wp3_faculty_resource_fields.ts` (four applied
  migrations in total).
- Synthetic WP3 seed covering the new collections: `db/seeds/seed.ts`.
- From-empty replay harness: `scripts/replay-migration.ts` (`npm run verify:fresh`).
- Dry-run legacy importer with parser, manifest, guard and CLI:
  `scripts/migrate-legacy/`; generated `docs/migration/manifest.csv` and
  `docs/migration/summary.md`; operating instructions in
  `docs/migration/runbook.md`.
- Tests: `tests/integration/content.test.ts` (6 tests) and
  `tests/unit/migrate-legacy.test.ts` (parser, manifest and guard).
- Architecture/data-model update: `docs/architecture/overview.md`.

##### Checks run

| Check                         | Result             | Evidence                                                                                                                                            |
| ----------------------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| ESLint                        | PASSED             | `npm run lint`, 0 errors/warnings                                                                                                                   |
| Prettier                      | PASSED             | `npm run format:check`; generated manifest/summary excluded                                                                                         |
| TypeScript                    | PASSED             | `npm run typecheck`                                                                                                                                 |
| Unit tests                    | PASSED             | 34/34 across 5 files, including parser/manifest/guard                                                                                               |
| Integration tests             | PASSED             | 17/17; WP3 content acceptance adds 6                                                                                                                |
| Full Vitest suite             | PASSED             | 51/51 across 7 files                                                                                                                                |
| Production build              | PASSED             | `npm run build`; all routes compiled                                                                                                                |
| Fresh migration replay        | PASSED             | `npm run verify:fresh`: 4 migrations from empty, seed, schema verifier, 17/17 integration tests; throwaway DB dropped                               |
| Existing dev database upgrade | PASSED             | Both WP3 migrations applied; `npm run verify:migration` passes all required tables and 6 media storage fields                                       |
| Parser self-check             | PASSED             | 10 faculty, 1 staff, 4 albums (2 duplicates detected), 62 resources, 4 facilities, 12 companies, 4 stats, 6 pages                                   |
| Manifest dry run              | PASSED             | 173 rows, 53,916,994 media bytes, statuses 99 pending-apply / 50 pending-approval / 21 skipped / 3 blocked                                          |
| Browser suite                 | PASSED after rerun | First full run 11/12; the CMS workflow test timed out at 60 s in dev mode and passed on isolated rerun (52.7 s). Marked `test.slow()` for headroom. |
| Real legacy import            | BLOCKED            | Guard refuses the expiring Claimable project; owner approval and a durable Neon project are required                                                |
| Media upload of legacy assets | NOT RUN            | No provider/consent approval; importer records metadata only                                                                                        |
| Hosted GitHub Actions         | NOT RUN            | `upgrade/v2` remains local and unpushed                                                                                                             |
| Isolated serverless preview   | NOT RUN            | No WP2/WP3 Vercel target identified; production untouched                                                                                           |

##### Measured numbers

- Legacy media inventory: **53,916,994 bytes** across 70 tracked files (unchanged from
  WP0).
- Manifest coverage: **173 rows** — every parsed content record and every tracked asset
  has a row with SHA-256, byte count, media type, approval and migration status.
- Test totals: **51/51** Vitest, **12/12** Playwright after the rerun.
- No public performance measurement is claimed for WP3; WP4 owns route work.

##### Decisions and assumptions

- Reference data (academic years, programs, regulations, subjects) uses direct
  publisher/admin access; publishable content uses the draft/review/publish workflow.
- Media stays private until a publisher approves it; publication requires approved
  public media. Uploads are sanitised in `beforeOperation` because Payload captures the
  original file buffer before `beforeValidate`.
- Placement percentages are computed from verified counts, never typed. Legacy
  aggregate claims are skipped until a cohort, denominator and official source exist.
- Faculty emails are preserved but not approved; verification remains `unverified`.
- Duplicate legacy album URLs are flagged, not merged.
- The temporary Claimable Neon project is for synthetic development only and expires
  `2026-12-06T16:16:36Z`. Its loss is expected and must not affect the repository.

##### Unfinished, risks and known limits

- Real content and media have not been imported. The importer is dry-run only until a
  durable Neon project, object storage, consent records and owner approval exist.
- Public routes for events, gallery, resources, placements, achievements and pages are
  WP4. The new collections currently have admin/API access but no public pages.
- Videos exceed the 5 MB upload cap and need an approved video pipeline; SVG logos stay
  app assets.
- The temporary database expires the day after this report. All schema and seed evidence
  is reproducible from committed migrations and seed code.
- Hosted CI, serverless preview, live object storage, MFA/recovery, least-privilege DB
  roles, CSP/HSTS, malware scanning and IGRIS integration remain open.

##### Needs owner approval before continuing

1. **Accept the WP3 gate** and authorize WP4 public routes/admin workflows.
2. **Create or claim a durable Neon project** before the temporary one expires, and
   approve the real-content import when ready.
3. **Approve the object-storage provider and consent/retention policy** for legacy media.
4. **Confirm ownership/permission** for `stucsit.blogspot.com` resources and the
   duplicate Google Photos albums.
5. **Provide official source documents** for placements, accreditation, student counts
   and faculty email domains.
6. **Authorize pushing `upgrade/v2`** for hosted CI.

**Gate status:** WP3 engineering is complete and verified locally. Real data import and
media upload remain deliberately blocked. WP4 has not started.

---

#### WP4 gate report (5 December 2026)

##### Work package / branch / commit(s)

- **Work package:** WP4 public frontend and route parity.
- **Branch:** `upgrade/v2`. The WP4 implementation commit contains this report; run
  `git rev-parse HEAD` for the exact hash. WP2 was accepted at `fcbeeac`; WP3 is at
  `27fed5e` and remains in gate review.
- **Environment:** Node 22.23.5, npm 10.9.8, Next.js 16.5.0, Payload 3.94.2,
  PostgreSQL 17.12 (temporary Claimable Neon project), Windows local production build.
- **Production changes:** none. No push, deployment, domain, billing or history
  operation was performed.
- **Secrets:** no credential value was printed, committed or included in evidence.

##### Implemented (with paths)

- Public shell, grouped navigation, footer, skip link, preview banner and approved
  emblem: `src/app/(public)/layout.tsx`, `public/logos/srindu-emblem.png`,
  `src/app/icon.png`, `src/app/apple-icon.png`.
- Home page with verified notices, upcoming events, the latest placement report and
  featured facilities: `src/app/(public)/page.tsx`.
- About index and generic published pages: `src/app/(public)/about/page.tsx`,
  `src/app/(public)/pages/[slug]/page.tsx`.
- Faculty directory and profile with Person JSON-LD:
  `src/app/(public)/faculty/page.tsx`, `src/app/(public)/faculty/[slug]/page.tsx`.
- Academics, infrastructure list/detail, placements, resources with filters:
  `src/app/(public)/academics/page.tsx`, `src/app/(public)/infrastructure/page.tsx`,
  `src/app/(public)/infrastructure/[slug]/page.tsx`,
  `src/app/(public)/placements/page.tsx`, `src/app/(public)/resources/page.tsx`.
- Events list/detail and gallery list/detail with ordered approved media:
  `src/app/(public)/events/page.tsx`, `src/app/(public)/events/[slug]/page.tsx`,
  `src/app/(public)/gallery/page.tsx`, `src/app/(public)/gallery/[slug]/page.tsx`.
- Announcements list/detail, achievements, search, contact, privacy, accessibility and
  the honest IGRIS placeholder:
  `src/app/(public)/announcements/page.tsx`,
  `src/app/(public)/announcements/[slug]/page.tsx`,
  `src/app/(public)/achievements/page.tsx`, `src/app/(public)/search/page.tsx`,
  `src/app/(public)/contact/page.tsx`, `src/app/(public)/privacy/page.tsx`,
  `src/app/(public)/accessibility/page.tsx`, `src/app/(public)/igris/page.tsx`.
- Shared presentation components: `src/components/public/` (`Breadcrumbs`,
  `PageHeader`, `EmptyState`, `MediaImage`, `RichTextBlock`, `JsonLd`,
  `LegacyHashRedirect`).
- Media and formatting helpers: `src/lib/media.ts`, `src/lib/format.ts`.
- Published-only projections, search and event helpers: `src/server/content.ts`.
- Legacy hash allowlist covering every legacy view:
  `src/components/public/LegacyHashRedirect.tsx`.
- Published-only sitemap, still gated by `ALLOW_INDEXING`: `src/app/sitemap.ts`.
- Per-route canonical URLs and accurate JSON-LD (Organization/WebSite, Person, Event,
  BreadcrumbList) on the routes that have verified data.
- Tests: `tests/e2e/public.spec.ts` (22 tests, including JS-disabled rendering and hash
  redirects) and `tests/e2e/a11y.spec.ts` (14 routes).
- Lighthouse configurations: `lighthouserc.wp4.json` (cold run) and
  `lighthouserc.wp4-warm.json` (warm run against a server already listening on 3000).
- Architecture update: `docs/architecture/overview.md`.

##### Route parity

| Legacy view          | New route                      | Status                                                      |
| -------------------- | ------------------------------ | ----------------------------------------------------------- |
| Home                 | `/`                            | Implemented                                                 |
| Objectives           | `/about`                       | Implemented                                                 |
| Academic calendar    | `/academics#calendar`          | Implemented                                                 |
| Laboratories         | `/infrastructure#laboratories` | Implemented                                                 |
| Classrooms           | `/infrastructure#classrooms`   | Implemented                                                 |
| Library              | `/infrastructure#library`      | Implemented                                                 |
| Seminar hall         | `/infrastructure#seminar-hall` | Implemented                                                 |
| Faculty              | `/faculty`                     | Implemented                                                 |
| Technical staff      | `/faculty#technical-staff`     | Implemented                                                 |
| Faculty publications | `/faculty#publications`        | Placeholder section; no verified publications are published |
| Gallery              | `/gallery`                     | Implemented                                                 |
| Placements           | `/placements`                  | Implemented                                                 |
| Placement guide      | `/placements#guide`            | Implemented                                                 |
| Notes                | `/resources`                   | Implemented                                                 |
| IGRIS                | `/igris`                       | Honest placeholder until WP6 protection and corpus work     |
| Contact              | `/contact`                     | Implemented                                                 |

##### Checks run

| Check                              | Result  | Evidence                                                                                               |
| ---------------------------------- | ------- | ------------------------------------------------------------------------------------------------------ |
| TypeScript                         | PASSED  | `npm run typecheck`                                                                                    |
| ESLint                             | PASSED  | `npm run lint`, 0 errors/warnings                                                                      |
| Prettier                           | PASSED  | `npm run format:check`                                                                                 |
| Full Vitest suite                  | PASSED  | 51/51 across 7 files                                                                                   |
| Full Playwright suite              | PASSED  | 38/38; 14 axe routes, 2 CMS workflows and 22 public-route tests                                        |
| Production build                   | PASSED  | All public, admin and API routes compile; `/icon.png` and `/apple-icon.png` emitted                    |
| JS-disabled content                | PASSED  | Home notice and faculty directory visible with JavaScript disabled                                     |
| Legacy hash redirects              | PASSED  | `#/faculty` → `/faculty`; `#/notes` → `/resources`                                                     |
| Lighthouse warm, 8 routes          | PASSED  | Performance 0.90–1.00, accessibility 1.00, best practices 1.00; SEO 0.69 from the intentional noindex  |
| Lighthouse cold, 8 routes          | PARTIAL | Home 0.85, academics 0.84 from first-request cold-start TBT; other routes 0.92–1.00. Warm rerun passes |
| Favicon / console errors           | PASSED  | Approved emblem at `/icon.png`; no console errors in the warm Lighthouse run                           |
| Real legacy import                 | BLOCKED | Guard refuses the expiring Claimable project; owner approval and a durable Neon project required       |
| Legacy media upload                | BLOCKED | No provider/consent approval; videos exceed the 5 MB cap                                               |
| Hosted GitHub Actions              | NOT RUN | `upgrade/v2` remains local and unpushed                                                                |
| Isolated serverless preview        | NOT RUN | No WP2/WP3/WP4 Vercel target identified; production untouched                                          |
| Manual keyboard/screen-reader pass | NOT RUN | Human required                                                                                         |
| CrUX field data / INP              | NOT RUN | No field data or API key                                                                               |

##### Measured numbers

- Warm Lighthouse home: performance **1.00**, LCP **0.9 s**, TBT **40 ms**, CLS **0**,
  total transfer **207 KiB** across 35 requests. The synthetic media fixture is much
  smaller than the legacy archive, so this is **not** a like-for-like replacement for
  the WP0 ~7 MB homepage measurement.
- Warm Lighthouse route range: performance **0.90–1.00**, accessibility **1.00**,
  best practices **1.00**; placements was exactly 0.90 with TBT 400 ms.
- Cold Lighthouse home: performance **0.85**, LCP 1.1 s, TBT 360 ms. The first request
  after `next start` also took about 4.3 s in a separate curl check before the server
  was warm. This is a server/Neon warm-up cost, not a content-layout problem; WP7 owns
  caching and cold-start tuning.
- The warm run still shows one same-URL **307** on the first navigation per origin.
  Payload's `withPayload` adds `Accept-CH`/`Critical-CH: Sec-CH-Prefers-Color-Scheme`
  for the admin theme, so Chrome retries once with the hint. Measured warm cost was
  about 0.5 s; repeat navigation does not redirect.
- WP0 baseline for comparison: mobile performance **71**, accessibility **93/94**,
  homepage ~7 MB, first photo ~16 s on simulated 4 Mbps. Those conditions and the
  synthetic WP4 content differ, so compare directionally, not as a controlled A/B.

##### Decisions and assumptions

- Public pages use `overrideAccess: false` and explicit published projections; a failed
  query degrades to an empty section rather than a 500 page.
- Events visibility includes future published events; upcoming/past split happens in
  the presentation layer so a published future event is not hidden.
- Search uses simple Payload `like` queries across published collections. No external
  search service is introduced.
- IGRIS remains disabled in the public preview; `/igris` is an honest placeholder until
  WP6 implements rate limits, spend caps, approved corpus and citations.
- Indexing stays disabled (`ALLOW_INDEXING !== 'true'`): sitemap is empty and robots
  disallows all crawling. The Lighthouse SEO score is therefore intentionally low.
- The approved legacy emblem is copied to `public/logos/` and used for the header and
  app icons; no new logo was invented.
- Next.js 16 uses `preload` rather than the deprecated `priority` prop for the first
  above-the-fold image. Other images stay lazy with explicit dimensions.
- No ISR, cache tags or `revalidatePath` yet; WP5 adds targeted revalidation after
  publish/archive.

##### Unfinished, risks and known limits

- Real content and media are still not imported. The importer remains dry-run only
  until a durable Neon project, object storage, consent records and owner approval
  exist.
- The temporary Claimable Neon project expires `2026-12-06T16:16:36Z`. Losing it is
  expected; migrations and seed data are reproducible from the repository.
- No production object storage, CDN, signed-URL expiry test, malware scanning or
  least-privilege database roles.
- No MFA, staff recovery, transactional email or two named institutional admins.
- No CSP/HSTS; security headers are the four configured in `next.config.ts`.
- No manual keyboard or screen-reader pass; axe results are not proof of WCAG 2.2 AA.
- No CrUX field data, INP measurement or authorized load/abuse testing.
- Hosted CI and a non-indexable serverless preview remain unverified because the branch
  is local and unpushed.
- Cold-start and first-visit client-hint costs remain; WP7 owns caching, keep-warm and
  edge tuning.

##### Needs owner approval before continuing

1. **Accept the WP4 gate** and authorize WP5 admin workflows.
2. **Review the WP3 gate** if it has not already been accepted; WP4 builds on it.
3. **Create or claim a durable Neon project** before the temporary one expires.
4. **Approve the object-storage provider and consent/retention policy** for legacy
   media, and confirm video handling.
5. **Provide official source documents** for placements, accreditation, student counts
   and faculty email domains.
6. **Authorize pushing `upgrade/v2`** for hosted CI and a non-indexable preview.
7. **Confirm the final domain/origin** so canonical URLs and JSON-LD can move off the
   configurable preview origin.

**Gate status:** WP4 engineering is complete and verified locally. Real data import,
media upload and production deployment remain deliberately blocked. WP5 has not started.

---

#### WP5 gate report (5 December 2026)

##### Work package / branch / commit(s)

- **Work package:** WP5 admin workflows, durable Neon project and Neon Object Storage.
- **Branch:** `upgrade/v2`. The WP5 implementation commit contains this report; run
  `git rev-parse HEAD` for the exact hash. WP4 is at `636a7fe`.
- **Environment:** Node 22.23.5 (cached supported runtime), npm 10.9.8, Next.js 16.5.0,
  Payload 3.94.2, PostgreSQL 17.12 on Neon (`aws-ap-southeast-1`), Windows local build.
- **Production changes:** none. No push, deployment, domain, billing or history operation
  was performed.
- **Secrets:** no credential value was printed, committed or included in evidence. `.env`
  remains ignored; `.env.local` now holds only Neon branch metadata.

##### Infrastructure continuation

- The Neon project `sriindu-csit-wp2` is claimed and durable. `npm run db:check` passed on
  the pooled and direct URLs: PostgreSQL 17.12, database `neondb`, 46 public tables.
- Five migrations are applied: the four WP2/WP3 migrations plus
  `20261204_211909_wp5_review_note`. `npm run verify:migration` passes every required
  table and the media storage fields.
- `neon.ts` declares one private bucket, `csit-media`, and seven-day expiry for new
  non-default branches. `neon config plan` reports **no changes** for `main` and lists
  Postgres plus Object Storage; `neon bucket list` shows `csit-media` as **private**.
- `.env` is the single source of truth for `DATABASE_URL`, `DATABASE_URL_UNPOOLED`,
  `PAYLOAD_SECRET`, `SEED_PASSWORD`, `S3_BUCKET`, `S3_FORCE_PATH_STYLE` and the Neon
  `AWS_*` values. `.env.local` was reduced to `NEON_BRANCH` and `NEON_BRANCH_ID`; stale
  database/AWS copies were removed.
- `neon env pull -s object-storage` populated `AWS_ACCESS_KEY_ID`,
  `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3` and `AWS_REGION`. The Payload adapter
  prefers `S3_*` when present, falls back to `AWS_*`, and uses path-style addressing when
  a custom endpoint is configured.
- `npm run verify:storage` passed against the real bucket: private upload, anonymous
  denial, a 302 to a 60-second signed URL, no-store on the redirect, checksum equality
  between the downloaded object and the stored record, and public delivery after
  publisher approval. The check asserts `X-Amz-Expires=60`; it does not wait for expiry.
- All seven Neon skills are up to date. The OpenCode config already lists the remote Neon
  MCP server (`https://mcp.neon.tech/mcp`) as enabled; it was not exercised in this
  session and no credential value was read.

##### Implemented (with paths)

- Shared workflow state machine and labels: `src/lib/workflow.ts`.
- Server-side transition and publication guard, including publisher/admin checks,
  draft-revision behavior and the internal system context: `src/payload/hooks/enforceWorkflow.ts`.
- Workflow fields, reviewer note, media-reference and verification gates, admin panel
  wiring: `src/payload/collections/workflow.ts`, `src/collections/`.
- Admin workflow buttons, confirmation prompts and reviewer-note form:
  `src/components/admin/WorkflowActions.tsx`.
- Session-gated staff preview of the latest draft:
  `src/app/(preview)/preview/[collection]/[id]/page.tsx`.
- Audit scoping (admin/publisher all, editor/faculty own):
  `src/collections/AuditLogs.ts`.
- Targeted revalidation after content, media and site-settings changes:
  `src/lib/revalidate-paths.ts`, `src/payload/hooks/revalidateContent.ts`.
- Reviewer-note migration: `db/migrations/20261204_211909_wp5_review_note.ts` and
  `db/migrations/index.ts`.
- Neon bucket/branch config: `neon.ts`; storage environment schema:
  `src/lib/env.ts`; adapter fallback and path-style logic: `src/payload.config.ts`.
- Storage verification: `scripts/verify-storage.mjs`; test isolation keeps Vitest on
  local disk: `tests/setup.ts`.
- Tests: `tests/integration/wp5.test.ts` (9), `tests/unit/workflow-policy.test.ts`,
  `tests/e2e/wp5.spec.ts` (2) and updates to `tests/unit/workflow.test.ts`.

##### Checks run

| Check                              | Result   | Evidence                                                                                                |
| ---------------------------------- | -------- | ------------------------------------------------------------------------------------------------------- |
| TypeScript                         | PASSED   | `npm run typecheck`                                                                                     |
| ESLint                             | PASSED   | `npm run lint`, 0 errors/warnings                                                                       |
| Prettier                           | PASSED   | `npm run format:check`                                                                                  |
| Unit tests                         | PASSED   | 52/52 across 6 files                                                                                    |
| Integration tests                  | PASSED   | 26/26 across 3 files (167.09 s); WP5 adds 9                                                             |
| Full Vitest                        | PASSED   | 78/78 combined (52 unit + 26 integration)                                                               |
| Playwright                         | PASSED   | 40/40 (5.8 m): 14 axe routes, 2 CMS, 22 public-route and 2 WP5 workflow/preview tests                   |
| Production build                   | PASSED   | `npm run build`; all routes compile                                                                     |
| Database connectivity              | PASSED   | `npm run db:check`; pooled and direct, PostgreSQL 17.12, 46 tables                                      |
| Schema verification                | PASSED   | `npm run verify:migration`; 5 migrations applied, media storage fields present                          |
| Neon config                        | PASSED   | `neon config plan`: no changes; Postgres + Object Storage                                               |
| Bucket privacy                     | PASSED   | `neon bucket list`: `csit-media` private                                                                |
| Storage adapter (real Neon)        | PASSED   | `npm run verify:storage`: private upload, anonymous denial, signed 60 s redirect, checksum, public read |
| Neon skills                        | PASSED   | 7/7 up to date                                                                                          |
| Dependency audit (production)      | ACCEPTED | 0 critical/high, 5 moderate via `drizzle-kit`/`esbuild`; no compatible fix                              |
| Dependency audit (full tree)       | ACCEPTED | 0 critical/high, 10 moderate; adds dev-only `@lhci/cli`/`glob`/`minimatch`; force fix would downgrade   |
| Real legacy import                 | BLOCKED  | Owner approval, consent records and source verification required                                        |
| Hosted GitHub Actions              | NOT RUN  | `upgrade/v2` is local and unpushed                                                                      |
| Isolated serverless preview        | NOT RUN  | No Vercel target identified; production untouched                                                       |
| Manual keyboard/screen-reader pass | NOT RUN  | Human required                                                                                          |
| CrUX field data / INP              | NOT RUN  | No field data or API key                                                                                |

`npm run test:integration`, `npm run verify:migration` and `npm run db:check` exit with
code 1 under PowerShell because the `pg` SSL-mode warning is written to stderr even when
the operation succeeds. Vitest reports 26/26 passed and the schema/connectivity checks
print PASSED for both URLs.

##### WP5 acceptance workflows

1. **Faculty edits own profile → publisher approves:** PASSED in integration tests; the
   public record stays on the approved revision until approval.
2. **Coordinator event album with ten photos:** PASSED at the data/API level (ten approved
   images, cover, captions and order, publisher approval, public event read). Browser
   upload of a ten-photo album is not automated; the WP5 browser test covers the notice
   workflow and staff preview. Marked **PARTIAL** for full UI coverage.
3. **Timetable PDF with regulation/semester/year/expiry:** PASSED in integration tests.
   The file starts private, a publisher approves it, publication is refused until
   `verifiedSource` is true, then the resource becomes public.
4. **Unauthorized publish/draft/media attempts:** PASSED. Editor publication returns 403;
   anonymous and other-staff draft previews are denied; private media is not publicly
   readable.
5. **Archive/restore and referenced-media delete:** PASSED. Archive removes the public
   URL and sitemap entry; restore returns a draft; referenced media deletion is refused
   until references are resolved.

##### Measured numbers

- Playwright: **40/40** in **5.8 minutes**, one worker, local Chromium.
- Vitest: **26/26** integration in **167.09 s**; **52/52** unit; **78/78** combined.
- Database: **46** public tables, **5** applied migrations, PostgreSQL **17.12**.
- Storage verification: private upload, anonymous denial, signed redirect, checksum
  equality and approved public download all passed against the real Neon bucket.
- No public performance measurement is claimed for WP5. WP4 Lighthouse numbers remain
  the latest local lab evidence and are not field data.

##### Decisions and assumptions

- Workflow transitions are shared by the admin UI and the server hook; the server hook is
  authoritative and runs for Local API calls too. See
  `docs/adr/0002-wp5-workflow-and-neon-storage.md`.
- Neon Object Storage is the configured private provider. Public delivery goes through
  Payload's media route, not a public bucket URL.
- `S3_*` variables override Neon's `AWS_*` values; path-style addressing defaults to true
  when a custom endpoint is set.
- Vitest uses local disk so integration fixtures do not write into the shared bucket; the
  browser and `verify:storage` checks use Neon.
- `.env` is the source of truth; `.env.local` holds only branch metadata.
- The remaining moderate advisories are documented rather than fixed with a forced
  dependency downgrade.
- Real legacy content/media import remains deliberately deferred until the owner approves
  it and consent/source records exist.

##### Unfinished, risks and known limits

- Real content and media are still not imported. The dev database contains synthetic
  fixtures, including media records left by storage verification; they are not
  institutional data.
- Public media is served through the Next.js route, not a CDN. Provider quota/backup
  limits, actual signed-URL expiry and malware scanning remain unverified.
- No MFA, staff recovery, transactional email, two named institutional admins or
  least-privilege database roles.
- No CSP/HSTS, upload rate limiting, manual keyboard/screen-reader pass, CrUX/INP data,
  hosted CI or isolated serverless preview.
- The system Node is 22.23.2, below the project's `>=22.23.5` engine; all final checks used
  the cached 22.23.5 runtime.
- The browser suite prints `The destination stream errored while writing data` during
  image-heavy routes; it does not fail the tests. This should be investigated during WP7
  hardening.

##### Needs owner approval before continuing

1. **Accept the WP5 gate** and authorize WP6 IGRIS protection.
2. **Approve the real content/media import** with consent records, a migration user and
   source verification; the durable database and private bucket are ready.
3. **Decide the production domain, Vercel plan/billing and deployment window.**
4. **Authorize pushing `upgrade/v2`** so the hosted GitHub Actions workflow can run.
5. **Approve production account operations:** two institutional admins, recovery, MFA
   where supported, a monitored sender identity and least-privilege database roles.
6. **Approve backup/restore, CDN/edge caching and malware-scanning policy** before public
   launch.

**Gate status:** WP5 engineering is complete and verified locally. Real content import,
media publication, hosted CI and production deployment remain deliberately blocked. WP6
has not started.

#### WP6 continuation - 5 December 2026

Owner authorized WP6 at 528be7c. Existing uncommitted API, UI, migration and tests recovered. Checking quota lifecycle and running synthetic-provider tests. No resource provisioning.

Fixed non-atomic token admission and proxy-header trust. Day and month allowances now reserve together before upstream calls, including streams without usage. Origin matches configured SITE_ORIGIN. Unit, integration and build verification pending.

PASSED additive WP6 migration on the configured development database. All 99 tests across 12 unit and IGRIS Postgres integration files passed, including concurrent token reservations. Next: lint, production build, disabled-site browser and endpoint checks.

Added the IGRIS operations guide and staff notice training exercise under docs/runbooks. Added a baseline content security policy and browser assertions for both disabled API routes. The production build and browser suite are in progress.
PASSED local optimized production build including TypeScript and both IGRIS routes. Final Vitest run passed 99/99 across 12 files, including the Neon store tests. Chromium is running 41 browser checks against the local production build. Added the technical handover guide.

##### WP6 Phase A gate report

Branch `upgrade/v2` builds on WP5 commit `528be7c`. PASSED the local production build and TypeScript checks with Node 22.23.5. PASSED 99 Vitest cases across 12 unit and IGRIS development-database integration files. Coverage includes input size, request count, concurrent leases and atomic day/month token reservations.

PASSED all 41 Chromium tests on the local production build in 2.5 minutes, including 14 axe route scans, staff publishing, draft isolation and both disabled IGRIS endpoints returning 503 while resources returned 200. PASSED a separate enabled mobile Chromium check at 375 x 812: keyboard submission displayed the streamed answer, the JSON endpoint returned its answer, and exactly two requests reached a loopback provider stub. No live AI service was used.

**Gate decision needed.** Accept WP6 Phase A to proceed through WP7. The owner must approve Phase B and a verified corpus separately. No provider billing ceiling, live provider behavior or hosted preview was verified. The existing production site still runs its prior release.

**WP7 handover.** Baseline CSP, staff publishing guide and one-page technical handover are in this commit. Remaining checks include a manual assistive-technology review, cold-load performance tuning, a timed staff exercise and a database plus media restore rehearsal. For recovery, obtain an approved restricted destination and retention policy before exporting data, then restore into an isolated target and compare records and media checksums. Content migration, push and production cutover require separate owner authorization.

#### WP7 production hardening

Owner accepted WP6 Phase A at 99093d2 and authorized WP7. Starting a synthetic-only recovery rehearsal and targeted security, accessibility and mobile performance checks. Real content and production changes remain gated.

Reviewed the npm production lockfile. Five moderate advisories, zero high or critical. Added a staff upload limiter before image processing, canonical extensions from detected media type, same-origin form submission policy, private admin cache headers, a focusable skip target and smaller home queries. Migration and browser verification pending.

PASSED additive upload-limit migration on the verified development database. The first build found incompatible pg pool type declarations; narrowed the helper interface to its single query operation. Isolated PostgreSQL 17.12 recovery rehearsal running.
PASSED production build with the new migration, account concurrency check, 320px keyboard skip/search and admin/API/preview header assertions. Starting three fresh-browser Lighthouse runs per route. Windows pg_ctl inherited an output pipe during the first restore rehearsal; rerunning with an isolated process.

#### 6 December - restored public site and CMS integration

Resumed the OpenCode working tree on upgrade/v2 at 99093d2. Existing parity evidence contains 45 route/viewport comparisons and 51 passing interaction assertions. The gallery detail route and CMS already support ordered photos and covers. Connecting publisher-selected albums to the existing index grid, preserving legacy markup when none are selected. The earlier PostgreSQL 17.12 rehearsal passed draft state, published relationship and media SHA-256 in 2.007 seconds.

Applied the campus gallery migration and generated Payload types. The first production build passed. A synthetic upload succeeded through the native staff form. The subsequent multipart test lacked the same-origin header required for staff sessions and correctly received 403; corrected the test client. Added separate admin switches for approved notices, faculty, technical staff and semester resources using the restored layout. Existing switch defaults preserve the parity baseline.
PASSED Chromium campus-gallery workflow (1.4 min) on the development database and private object store: editor native form upload, nine additional multipart uploads, private draft, refused premature publication, publisher approval, category filter, ten-photo detail view, archive and anonymous 404. Temporary records from the passing test were removed. The second additive migration also passed on development. Next: final build, section binding tests and fresh parity captures.
PASSED the final local production build and TypeScript with CMS bindings. Both additive migrations are applied on development. Staff instructions are in docs/runbooks/campus-gallery.md. Fresh parity comparisons write to a separate temporary folder; the original OpenCode evidence is preserved.

PASSED 107/107 Vitest checks across 14 files and 51/51 fresh interaction parity comparisons. Visual collection timed out on a navigation while the concurrent verification jobs were busy. Reusing the original 45 legacy reference screenshots and capturing the final upgraded routes separately.

#### WP7 upload limiter, video media and memories (6 December)

**Fixed the upload-limiter pool deadlock.** The staff limiter called `admitUpload` on `payload.db.pool` from a `beforeOperation` hook. Payload opens the upload transaction before that hook runs, so the counter query waited for a second connection while the surrounding transaction held the first. Twelve concurrent uploads against the default pool of ten blocked until the 60 s test timeout. The counter now uses its own bounded pool (`max: 4`, `connectionTimeoutMillis: 5000`, `idleTimeoutMillis: 10000`, `allowExitOnIdle`), which keeps the atomic upsert on separate connections from the upload transaction. That separation is also what lets a rejected file still consume an attempt. Still one atomic `INSERT ... ON CONFLICT` per attempt, so neither the pool size nor concurrency can over-admit. Authorization is unchanged and still enforced by `create: isStaff`; the redundant anonymous check inside the hook was removed because access control already covers it.

PASSED `tests/integration/upload-concurrency.test.ts` (5 cases): 12 simultaneous uploads complete in 2.1 s, per-minute allowance rejects the 31st attempt, a rejected file still increments the counter, the window resets, and anonymous uploads are refused. PASSED `tests/integration/upload-limit.test.ts`. The previously failing `wp5`, `content` and `workflow` suites now pass; their earlier failures were the deadlock plus one non-idempotent faculty fixture left by the interrupted run.

**Fixed a wrong media extension.** Detected `image/jpeg` was stored as `.jpeg` by slicing the MIME type, which broke the `.jpg` contract. Extensions now come from an explicit detected-type map.

**Fixed an admin hydration race.** The workflow buttons are server-rendered, so a click before React attached its handler did nothing at all: no request, no error, badge stayed "In review". Reproduced deterministically (immediate click sends no PATCH; a 3 s wait sends it). Buttons now stay disabled until hydration via `useSyncExternalStore`, which avoids the cascading-render lint error a `useEffect` setter produced. Added a browser regression test that asserts the panel hydrates and its actions enable.

**Added video media and academic-year memories.** Media accepts MP4 detected from the `ftyp` brand (accepted brands only; other containers refused) with a separate 25 MB ceiling, no sharp re-encode, and new `poster`, `durationSeconds` and `captionsNote` fields. A video cannot become public without an approved poster and a captions note, because a missing poster forces the browser to fetch video bytes to paint a frame. Gallery albums gained an ordered `videos` array included in the `requireApprovedMedia` publication gate. The album page renders poster-first videos through `AlbumVideo`: the `<video>` element is not created until play, so a page view costs one poster and zero video bytes. Album cards expose `data-academic-year`, and `academicYear` is preserved through publication for the memories archive. Two additive migrations applied on development; the version-table id needed `serial` to match Payload's insert shape.

PASSED local production build (19 routes), TypeScript and ESLint. PASSED 138/138 Vitest checks across 47 files, including the new video suite (MP4 accepted, spoofed brand refused, publication refused without poster, publication allowed with poster and captions, album stays private until its video is approved). PASSED the previously verified ten-photo campus-gallery browser workflow (1.4 min) after the hydration fix, and both WP5 browser flows. The 45 legacy reference screenshots and the 51 interaction parity assertions are unchanged; no public markup or copy changed in this pass.

**Still open:** the real content and media import, a manual assistive-technology review, hosted Lighthouse/CI, and the deployment cutover all remain gated on the owner.

#### WP7 accessibility, staff entry point and parity re-verification (6 December)

##### Accessibility: all 14 public routes clean

An axe probe across all 14 routes (`scripts/audit/axe-probe.mjs`, WCAG 2.0/2.1/2.2 A and AA tags) found three root causes, all fixed:

1. **Brand link accessible-name mismatch (14 routes).** `nav-brand` carried `aria-label="Department of CSIT — home"`, which replaced the visible text and broke WCAG 2.5.3. The label was removed so the visible text is the accessible name. Markup otherwise unchanged.
2. **Scrollable region not keyboard reachable (`/about`, `/academics`).** `.objective-content.scroll-big` scrolls inside a 450 px box with no focusable child. It is now `tabIndex={0}` with `role="region"` and a descriptive label. Height unchanged (delta 0 at every viewport).
3. **Contrast below threshold (4 routes).** Five body-size rules were 3.35–4.21:1 and one large-text rule 2.53:1. Each colour was darkened only enough to pass, keeping the hue; size, weight, spacing and layout untouched. Full table in `docs/audit/wp7-parity-verification.md`.

PASSED: 14/14 routes report zero serious or critical violations. Recorded in `tests/e2e/a11y.spec.ts`, which now passes 14/14.

##### Approved addition: Staff Login link

The only visible addition to the restored design. A lock icon and "Staff Login" sit at the foot of the Contact view inside the existing contact section, linking to `/admin`. Not in the global navigation and not in the shared footer, so no other page changes. It reuses the existing muted text colour, body font, weight and radius tokens. Verified: exactly one instance, renders inside `.contact-section`, reachable by keyboard with a visible focus ring, icon hidden from screen readers, zero axe violations.

The plus 63 px height delta on Contact at all three viewports is this one line and its margin. Every other view is unchanged.

##### Parity re-verification

Reproduced from the preserved legacy reference screenshots and the live legacy server:

- **Visual: 45/45.** 42 comparisons byte-identical (`heightDelta: 0`, `meanPixelDelta < 0.7`). The only differences are `contact` at desktop/tablet/mobile, accounted for by the Staff Login line above.
- **Interaction: 51/51 matched, 0 differed.** News rotator (dismiss, storage, reload), hero carousel, navigation menus, gallery filters, faculty and notes search, IGRIS composer, video controls and back-to-top produce the same observable outcomes.

Evidence: `docs/audit/wp7-parity-verification.md`, `test-results/parity-wp7/summary.json`, `test-results/parity-wp7/interactions.json`.

##### Reported asset issues resolved

Both were investigated against the legacy reference and were **not** regressions; both also occurred there.

- **Gallery MP4s.** The three videos are real and playable: HTTP `206` with `accept-ranges`, `content-type: video/mp4`, and in Chromium `readyState 4`, durations 109.8 / 7.4 / 12.1 s, frames 848x480 and 1280x720, `play()` resolves, no media error. The `net::ERR_ABORTED` entries are the browser cancelling an in-flight range request when the carousel advances; the legacy site emits the same. The parity harness now records these as `upgradedAbortedMedia` rather than as failures, so a genuinely broken video still fails.
- **Aixploria logo.** The vendor host now blocks cross-origin embedding, and the image already had `naturalWidth: 0` on the legacy reference. It is served from the new self-hosted `/Assets/Logos/Aixploria.svg`, matching every other logo on that page. All eight logos load, no failed requests, same 40x40 box, position and alt text.

Both fixes live in the view generator (`scripts/parity/build-legacy-views.mjs`), so a regeneration cannot silently drop them; the generator throws if a target is missing.

The parity summary now reports **zero `upgradedProblems` across all 45 comparisons**.

##### Verification summary for this pass

| Check                                                      | Result                                                   |
| ---------------------------------------------------------- | -------------------------------------------------------- |
| axe, 14 public routes                                      | PASSED, 0 violations                                     |
| Authentication and roles (`scripts/audit/verify-auth.mjs`) | PASSED 35/35                                             |
| Video delivery (`scripts/audit/verify-video.mjs`)          | PASSED 25/25                                             |
| Storage round-trip incl. video (`npm run verify:storage`)  | PASSED                                                   |
| Visual parity                                              | PASSED 45/45 (3 approved deltas)                         |
| Interaction parity                                         | PASSED 51/51                                             |
| Full browser suite                                         | PASSED 44/44 (7.1 min), final run `status: passed`       |
| Vitest                                                     | PASSED 138/138 across 47 files                           |
| Production build, TypeScript, ESLint                       | PASSED (19 routes)                                       |
| Migration verification on development                      | PASSED, all tables and both new columns                  |
| Isolated restore rehearsal                                 | PASSED, 2 523 ms, draft state and media SHA-256 verified |
| Fixes survive regeneration                                 | PASSED 5/5, byte-identical                               |
| Legacy gallery video playback                              | PASSED 3/3, real durations and frames                    |

Authentication coverage: login for all four roles, role claim in session, `httpOnly` and `SameSite=Lax` session cookie, logout clearing the session, wrong password and unknown account rejected, anonymous `/admin` and collection routes rendering only the login form with zero rows and no record leakage, editors unable to publish, archive or create accounts, publishers able to publish and archive, faculty unable to create profiles, and audit logs scoped to the actor unless the user can publish.

**Still open:** the real content and media import, a manual assistive-technology review, hosted Lighthouse/CI, and the deployment cutover all remain gated on the owner.

#### Final comprehensive audit (7 December 2026)

##### Work package / branch / commit(s)

- **Work package:** final product, admin, feature and production-readiness audit (documentation only; no application feature changes).
- **Branch:** `upgrade/v2`.
- **Audit commit:** the commit containing this section; previous HEAD `17d5dba`.
- **Scope:** public site (all routes, all 15 legacy views), Payload admin, roles and workflow, database/schema, object storage, IGRIS, security, performance, accessibility, SEO, tests/CI, operations and readiness.
- **Constraints observed:** no push, deploy, billing, domain change, history rewrite, real content import, or deletion of existing media. Synthetic records created for probes were removed.

##### Deliverables (all under `docs/audit/`)

| Document                       | Purpose                                                                                                                                                                                                |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `FINAL-COMPREHENSIVE-AUDIT.md` | Executive summary, scope/method, architecture, route/parity, CMS wiring, DB, storage, IGRIS, security, performance, a11y/SEO, 52-item findings register, owner acceptance checklist, remediation order |
| `ADMIN-PORTAL-AUDIT.md`        | Annotated admin walkthrough, four role dashboards, permission matrix, every collection/global, gallery and media deep dives, auth/recovery, mobile, UX/security findings                               |
| `ADMIN-USER-GUIDE.md`          | Staff-facing role-based guide: login, notices, approvals, gallery albums, media, faculty profiles, archive/restore, troubleshooting                                                                    |
| `FEATURE-INVENTORY.md`         | VERIFIED / IMPLEMENTED / PARTIAL / MISSING / BLOCKED classification for every route, legacy view, collection, global, API and protection                                                               |
| `PRODUCTION-READINESS.md`      | Go/no-go gates, environment checklist, deployment/rollback plan, risk register, owner decisions, DoD mapping                                                                                           |
| `final-evidence/`              | New JSON evidence, 53 screenshots, rerun test outputs, parity copies and `README.md` index                                                                                                             |

##### Checks run

| Check                               | Result                                                                                                                                       | Evidence                                                             |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Vitest                              | **PASSED** 138/138 across 19 files, 229.60 s                                                                                                 | `final-evidence/vitest-final.txt`                                    |
| TypeScript                          | **PASSED** `tsc --noEmit`, exit 0                                                                                                            | `final-evidence/typecheck-final.txt`                                 |
| ESLint                              | **PASSED** `eslint .`, exit 0                                                                                                                | `final-evidence/eslint-final.txt`                                    |
| Playwright                          | **PASSED** 44/44 (recovered final run)                                                                                                       | `test-results/.last-run.json`, `playwright-report/`                  |
| axe                                 | **PASSED** 14 routes, 0 serious/critical                                                                                                     | `tests/e2e/a11y.spec.ts`, `docs/audit/wp7-parity-verification.md`    |
| Visual parity                       | **PASSED** 45/45 (42 byte-identical, 3 approved contact deltas)                                                                              | `final-evidence/parity-wp7/summary.json`                             |
| Interaction parity                  | **PASSED** 51/51                                                                                                                             | `docs/audit/parity-r1/interactions.json`                             |
| Auth boundary                       | **PASSED** 35/35 + fresh negative probes                                                                                                     | `scripts/audit/verify-auth.mjs`, `final-evidence/auth-boundary.json` |
| Video                               | **PASSED** 25/25                                                                                                                             | `scripts/audit/verify-video.mjs`                                     |
| Database                            | **PASSED** 51 tables, 10 migrations, 17.84 MiB, 691 columns, 163 constraints, 427 indexes                                                    | `final-evidence/database-inventory.json`                             |
| Storage                             | **PASSED** `csit-media` reachable, 18 objects, 13,455 bytes                                                                                  | `final-evidence/storage-inventory.json`                              |
| Restore rehearsal                   | **PASSED** 2,523 ms (recovered)                                                                                                              | WP7 report above                                                     |
| HTTP/SEO probe                      | **FAILED** findings: 2 H1s per page, no JSON-LD on home/lists, localhost canonicals, all public pages `noindex` + `no-store`, sitemap 0 URLs | `final-evidence/http-probe.json`                                     |
| Page weight                         | **FAILED** against targets: home 6,487 KiB images with 2,641 KiB eager hero; gallery 7,451 KiB images                                        | `final-evidence/page-weight.json`                                    |
| IGRIS boundaries                    | **PASSED** 503/403/415/413/400/405                                                                                                           | `final-evidence/http-probe.json`                                     |
| `npm audit`                         | **FAILED (moderate only)** 10 moderate, 5 production, 0 high/critical                                                                        | run 7 December 2026; HTML preserved locally                          |
| Hosted CI / Lighthouse / link check | **NOT RUN**                                                                                                                                  | branch not pushed                                                    |
| Current production-build Lighthouse | **NOT RUN**                                                                                                                                  | no deployment after 6 December restoration                           |
| Manual screen-reader pass           | **NOT RUN**                                                                                                                                  | requires real users                                                  |
| Real content/media import           | **BLOCKED**                                                                                                                                  | owner authorization required                                         |

##### Measured numbers (current state)

- Public pages: **2 H1 elements each**; **0 JSON-LD** on home and list routes; canonicals `http://localhost:3000`; every public page `Cache-Control: no-store`.
- Home: 9 `<img>`, 6 lazy, 1 eager, **0 `width`/`height`/`srcset`**; 6,487 KiB images; hero `/Assets/Campus/Main Block.png` = 2,641 KiB.
- Gallery: 16 `<img>`, 3 `<video>`; 7,451 KiB images; largest 2,023 KiB; legacy MP4s up to 21.7 MB, no poster/preload.
- Database: synthetic only — 32 announcements (4 public), 1 event, 1 achievement, 1 faculty, 1 facility, 1 gallery album, 1 page, 1 placement report, 8 media, 547 audit entries.
- Public API: 15 collections anonymous-readable; `users`/`audit-logs` 403.
- Media delivery: public rows return `private, no-store` + `X-Robots-Tag: noindex, nofollow`.
- Admin: four roles; editor publish/archive/delete 403; faculty album create 403; disabled token loses protected access; logout does not revoke the JWT.

##### Decisions and assumptions

- The audit is documentation-only. Existing passing evidence was preserved and cited rather than regenerated wholesale; current HEAD was re-verified for tests, types, lint, HTTP/SEO, boundaries, DB/storage and page weight.
- WP4 Lighthouse scores (home 0.85, others 0.98–1.00) are recorded as **historical** because the 6 December restoration replaced the React home/gallery with legacy markup and raw `/Assets` images. They are not current results.
- Legacy visual parity is accepted as continuity evidence with the approved Staff Login line; it is not accepted as a performance or UX outcome.
- Synthetic fixtures were used for all probes; temporary accounts and albums were deleted.
- Performance is judged from current page weight because no current production-build Lighthouse run exists.

##### Unfinished / risks / known limits

- **Production verdict: NO-GO.** Launch blockers are content truth (synthetic public records, unverified claims, no real import), media performance, public caching, SEO/origin/indexing, transactional email/MFA/revocation, backups/monitoring and deploy-time asset generation.
- Public home news, faculty, technical staff, resources and placements are not CMS-driven; four Site Settings switches are off and `/placements` ignores `placement-reports`.
- Public pages are `force-dynamic` with `no-store`; revalidation hooks have no cached entry to act on.
- Password recovery is non-functional without an email adapter; `/admin/forgot` shows a generic confirmation.
- Admin sidebar exposes every collection/global to every role; read-only album forms are unexplained.
- Faculty self-service workflow is not verified end-to-end due to no linked synthetic profile.
- No approved backup destination/schedule, monitoring/alerts/RUM, CDN, malware scanning, MFA, or named institutional admins.
- Hosted CI/Lighthouse, manual AT review and real content migration remain blocked on push/owner authorization.

##### Needs owner approval before continuing

1. Accept this audit and the **NO-GO** production verdict.
2. Authorize a P0 remediation sprint covering content, media performance, caching, SEO/origin, identity/email, backups/monitoring and deploy integrity.
3. Answer the 16 decisions in `docs/audit/PRODUCTION-READINESS.md` §6 (domain, plan/budget, approver, admins, email, backup, CDN, scanning, import, consent, MFA, IGRIS, indexing, cutover, design, training).
4. Authorize a push to a private remote so hosted CI/Lighthouse/link check can run.
5. Do not enable indexing or import real content until the gates in `docs/audit/PRODUCTION-READINESS.md` pass.

#### 8 December - staff portal AD-0 and AD-1

Branched staff/portal-redesign from ce503d8. Moved the owner plan to docs/plans/ADMIN-PORTAL-MASTER-PLAN.md and verified its SHA-256. AD-1 screenshots require owner review before AD-2. Preparing isolated test infrastructure and the staff-only routes.
Created the private staff-portal-ad-dev bucket on the verified free development project and migrated a fresh loopback PostgreSQL 17 cluster. The first fixture run returned 403. A deliberate change from published to draft is a restricted unpublish action. The revision spike now edits only album content with draft=true. Rechecking isolation before claiming a pass.
AD-0 PASSED the isolated private image upload, publisher consent/public visibility update and editor revision of an already-published album. Anonymous reads kept the published title; authenticated draft reads returned the revised title. No collection or access rule was changed.

**AD-1 PASSED and approved (8 December).** The final isolated run passed 6/6 browser tests in 4.6 minutes, including disabled and locked accounts, editor and faculty scope, keyboard and breakpoint checks, and public leakage. Public parity remains 45/45 visuals (0 height deltas, maximum mean pixel delta 0.24) and 51/51 interaction assertions. TypeScript, ESLint and 138 unit/integration tests passed. Screenshots for login, wrong password, disabled and locked accounts at desktop and mobile were reviewed. Full evidence and limitations are in `docs/audit/ADMIN-REDESIGN-VERIFICATION.md`. The normal shared-database test run left 21 audit rows and 3 upload-limit counters; no content, media, S3 objects or local media were added. Nothing was deleted.

**AD-2 PASSED verification (8 December).** The combined isolated run passed 11/11 browser tests (6 AD-1 + 5 AD-2) in 5.6 minutes with a fresh database and the dedicated bucket. It covered a lost upload response without a duplicate, a real rate-limit pause and resume, publisher bulk approval with an individually failed video, editor denial on the review screen and API, and admin deletion blocked by an album reference. TypeScript, ESLint, axe and the 390 px overflow checks passed; all 10 AD-2 screenshots were inspected. The first full `npm test` run reported 138/138 assertions but exited 1 because Neon terminated a pooled connection during `wp5` teardown; the immediate retry exited 0 with 138/138, and standalone `wp5` passed 9/9. The failure, retry and leftover rows are recorded in the verification document. No application data or media were deleted.

#### 8 December - staff portal AD-4 (announcements, events, faculty self-service)

**Commits:** AD-3 is `470bce4`. The subsequent AD-4 checkpoint is `28ccf82` on `staff/portal-redesign`.

**Delivered and passing.** Five AD-4 browser tests pass on isolated resources (21 s, exit 0):
notices list, create, submit, publish and public rich-text rendering; notice revision isolation
and post-approval visibility; event create, submit, publish and public listing; faculty
self-service edit, submit and publisher approval; and faculty refusal of the review queue,
notices and publish. Screenshots and findings are in `docs/audit/staff-ad4/`.

**A real server/client boundary defect was found and fixed.** `toLocalInput()` and
`toDateInput()` were exported from `'use client'` modules but called by Server Components, so
the pages crashed at runtime. Both now live in the plain module
`src/components/staff/content/date-input.ts`, and every importer was repointed. A scan of all
21 staff Server Components now reports zero boundary violations. No test was changed to hide
the crash.

**Other defects fixed in AD-4:** a published faculty profile could not have its draft revision
submitted, because the submit action only appeared for draft/rejected; the profile form now
offers it while a revision is pending. Two AD-1/AD-2-era test fixtures attempted publisher-only
writes as an editor, and the event fixture owned by a publisher was invisible to the editor.

**Known limit recorded, not hidden:** the raw Payload bulk update is last-write-wins; the portal
guards with its own version token, and that asymmetry is asserted in the stale-save test.

##### 9 December — AD-4 verification in progress

Verified the checkpoint before editing. Only the untracked `.commandcode/` directory was present.
The checkpoint records 5/5 browser tests in 21 seconds, five findings and nine committed PNGs.
The dashboard now opens the portal notice form and role-appropriate activity links. Notice saves
preserve an existing attachment, unchanged rich text and unchanged timestamps. Notice and event
editors use the returned workflow status and only offer publication controls to publishers/admins.
TypeScript and ESLint passed on the working tree. The first isolated harness was interrupted before
producing build evidence. The next gate is the production build and the new notice preservation
browser regression using `tests/staff/verify-release.ps1 -Specs ad4-preservation.spec.ts`, then
screenshot review, documentation and the AD-4 local commit. AD-5 and AD-6 remain pending.

**AD-4 release verification passed.** The isolated production build completed on Node
22.23.5 after ten migrations. The new Playwright regression passed 1/1 in 4.4 seconds,
exit 0. All nine original AD-4 screenshots were personally inspected. The owner accepted
the historical `.gitignore` and handoff-file scope exceptions. Next is AD-5, beginning with
the schema-backed management screens, account administration and scoped audit reader.

#### 9 December - staff portal AD-5 (Release 2 management screens, WIP)

**Commit:** this section is part of the AD-5 WIP checkpoint on `staff/portal-redesign`.
Its parent is the verified AD-4 commit `898e9c4`.

**Status: implemented, NOT verified.** No AD-5 typecheck, lint, production build, browser
test, screenshot review or capability inventory has been run on this code. AD-5 is not
complete and must not be reported as passing.

**Implemented in this checkpoint**

- `/staff/manage/[collection]/[[...record]]` provides list, text search, 25-row pagination,
  create and edit for 14 collections: faculty, staff, achievements, pages, facilities,
  resources, academic-years, programs, regulations, subjects, companies, placement-reports,
  users and audit-logs. Non-publishers see only their own records where the collection is
  versioned.
- Fields are derived from the Payload collection definitions. System fields are hidden, and
  publisher-only fields (`verificationStatus`, `verifiedSource`, `emailApproved`, the faculty
  `user` link and `verified`) are never offered to editors.
- Staff accounts are limited to name, email, role, status and password. The role defaults to
  `faculty`, a one-line explanation of every role is shown, and only administrators can open
  or change accounts.
- Saves carry an `updatedAt` version token and refuse a stale overwrite. Workflow actions use
  the existing role rules and offer submit, archive and restore only when permitted.
- Permanent deletion is administrator-only, blocks self-deletion, and checks every collection
  and draft version for an outstanding relationship before deleting.
- Arrays add and remove rows. Relationships use a searchable remote picker. Rich text exposes
  paragraphs and bold/italic and preserves other Lexical nodes.
- `/staff/settings` edits the identity and contact fields plus the four published-content
  switches. It uses a version token, warns with a required confirmation before enabling a
  switch whose collection is empty, and does not offer the unused canonical URL field.
- The shell has a "Manage records" disclosure built from the same catalog and access rules,
  with a Site settings link for administrators. Dashboard activity links now open the portal
  management screen instead of the native CMS.
- The manage route has loading and error boundaries.

**Changed files**

- Modified: `src/app/(staff)/portal.css`, `src/app/(staff)/staff/page.tsx`,
  `src/components/staff/Frame.tsx`.
- New routes: `src/app/(staff)/staff/manage/[collection]/[[...record]]/page.tsx`,
  `src/app/(staff)/staff/manage/loading.tsx`, `src/app/(staff)/staff/manage/error.tsx`,
  `src/app/(staff)/staff/settings/page.tsx`.
- New components: `src/components/staff/manage/{catalog.ts,fields.ts,actions.ts,RecordForm.tsx,
RelationField.tsx,RichTextField.tsx,settings.ts,SettingsForm.tsx}`.

**Unfinished AD-5 requirements**

1. No AD-5 verification has run: typecheck, lint, production build, browser tests, screenshot
   review and 390 px checks are all NOT RUN.
2. The written capability inventory required by the plan's AD-5 exit does not exist.
3. The audit log is a read-only list with search and pagination only. There is no detail view
   and there are no actor, action or date filters.
4. The generic list has text search and fixed newest-first sorting, not the per-collection
   filters and sort named in the plan.
5. The relationship picker calls the public REST API. Private/draft media and the scoped users
   list have not been confirmed in a real staff session.
6. The rich-text editor must be verified against every rich-text record in use; links, lists and
   other nodes are preserved as read-only placeholders.
7. The settings save, stale-version conflict and empty-collection warning have not been exercised
   in a browser.
8. Settings has no route-level loading/error boundary; state coverage must be reviewed screen by
   screen in AD-6.
9. The faculty directory and technical-staff capability is served by the generic management list.
   Confirm that it satisfies the capability map or add dedicated screens.

**Verification status:** NOT RUN for AD-5. The last verified state is AD-4 `898e9c4`. No test
suite was run for this checkpoint. `NEXT_AGENT_HANDOFF.md` records the exact continuation work.

#### 9 December - AD-5 verification passed

**Status: PASSED.** The AD-5 checkpoint work is now verified on the isolated harness and ready
for local commit. The public application, access rules, hooks, migrations and dependencies were
not modified.

**Checks, in order**

| Check                                       | Result                                                                   |
| ------------------------------------------- | ------------------------------------------------------------------------ |
| `npm run typecheck`                         | **PASSED**, exit 0                                                       |
| `npm run lint`                              | **PASSED**, exit 0                                                       |
| Production build in `tests/staff/focus.ps1` | **PASSED**, Next.js 16.5.0                                               |
| Authenticated route smoke                   | **PASSED**, all staff routes including manage, users, audit and settings |
| AD-5 browser suite                          | **PASSED**, 8/8 tests in 1.0 minute, exit 0                              |
| Screenshot review                           | **PASSED**, 16 images at 1440/390 px inspected                           |
| axe (serious/critical)                      | **PASSED**, no blocking violations on captured screens                   |
| Capability inventory                        | **Written**, `docs/audit/staff-ad5/capability-inventory.md`              |

**What the suite proves:** role-scoped menus and direct URLs plus direct API denial; faculty
create/edit/submit/publisher approve/public render; technical-staff publisher-only access and
private-media isolation in the relationship picker; least-privilege account creation and sign-in;
reference-checked deletion; collection search/filter/sort/empty states; audit detail plus
action/collection/actor/date filters and scope; rich-text preservation of heading, formatting,
link, list and appended paragraph; settings validation, stale-version conflict, empty-collection
confirmation and clearing an optional value.

**Source fixes during verification:** direct publish is refused outside `/staff/review`; slug
derivation runs only on create; placement reports are publisher/admin only; link-styled buttons
have explicit readable foreground colours; optional settings clear with `null`; nested editor
fieldsets can shrink on narrow screens. Test corrections were limited to real causes and did not
weaken assertions.

**Known limits:** personal screen-reader testing, the lockout unlock UI, adding new rich-text
links/embeds and true concurrent-write atomicity remain outstanding or accepted; the canonical
URL stays intentionally absent from settings.

**Next:** AD-6 security, accessibility, regression, documentation and final scope inventory.
`NEXT_AGENT_HANDOFF.md` records the exact continuation work.

#### 10 December - staff portal AD-6 (security, accessibility, regression, documentation)

**Status: PASSED — ready for owner acceptance.** The AD-6 commit is on
`staff/portal-redesign`; its parent is the verified AD-5 commit `7d7733d`. Nothing was pushed,
merged, deployed or deleted. The public application, collections, access rules, hooks,
migrations, Payload config, `next.config.ts` and dependencies are unchanged. The protected
`scripts/parity/*.mjs` files are byte-identical to the starting commit `ce503d8`, and
`NEXT_AGENT_HANDOFF.md` (outside the authorized locations) was not modified.

**Checks, in order**

| Check                                                   | Result                                                                                                                    |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck`                                     | **PASSED**, exit 0                                                                                                        |
| `npm run lint`                                          | **PASSED**, exit 0                                                                                                        |
| Section 10 acceptance on the final source               | **PASSED**, 1/1 in 2.9 minutes; 25 photos, return note, publication, edit isolation, archive/restore and faculty revision |
| Staff regression, fresh database and production build   | **PASSED**, 34/34 in 8.3 minutes                                                                                          |
| Vitest on an isolated database and local media          | **PASSED**, 19 files / 138 tests, exit 0 in 58.6 seconds                                                                  |
| Public baseline parity, original harness and thresholds | **PASSED**, 51/51 interactions, 45/45 visuals, every height delta 0, largest pixel delta 0.24                             |
| Role and API permission matrix                          | **PASSED**, anonymous, editor, faculty, publisher, administrator, disabled and locked accounts                            |
| Public staff-code leakage                               | **PASSED**, no staff stylesheet, image or portal class on five public views                                               |
| axe and keyboard traversal                              | **PASSED**, 41 signed-in and 2 anonymous screens; focus trace recorded                                                    |
| Acceptance screenshots                                  | **PASSED**, five images inspected at desktop and mobile                                                                   |
| Scope inventory                                         | **PASSED**, every changed path inside the authorized locations; `.gitignore` is the approved `e0bf8ff` exception          |
| Manual screen-reader testing                            | **NOT RUN / BLOCKED**, no assigned performer                                                                              |

**What the suite proves:** editors, faculty, publishers and administrators can use every
capability their role allows; direct URLs and direct API calls outside that role are denied;
editors cannot publish from any screen; disabled accounts lose access and locked accounts are
refused; anonymous staff and native CMS routes require sign-in. The complete 25-photo album
workflow and the linked faculty profile passed end to end on isolated resources. Public pages
render identically to the approved WP7 baseline at desktop, tablet and mobile, and load no
staff code.

**Corrections during AD-6:** the skip link is a native anchor so focus reaches the workspace;
date/time controls keep a visible focus ring with `:focus-within`; the bulk-review thumbnail
wait allows 30 seconds for up to 60 full-size previews with the same all-loaded assertion; the
keyboard traversal separates signed-in and anonymous stop floors without weakening the outline
assertion. A temporary edit to the protected parity harness was reverted unshipped; the
committed harness passed the clean-baseline gate.

**Known limits (accepted, unchanged):** no email recovery, MFA or session revocation; no lockout
unlock UI; per-file rather than per-album media approval and no media audit entry; no album-level
event date; no new rich-text links/embeds; uploads bounded by the hosting request limit; editor
submissions cannot set consent or visibility; non-administrators see only themselves in the
users API.

**Evidence:** `docs/audit/ADMIN-REDESIGN-VERIFICATION.md` (AD-6 result and Section 11 table),
`docs/audit/staff-ad6/` (acceptance report, five screenshots, keyboard trace, findings, scope),
`docs/audit/staff-ad1/public-parity.json` (45 visuals and 51 interactions),
`docs/audit/staff-ad5/capability-inventory.md` (capability map).

**Next:** owner acceptance of AD-6. Production cutover, deployment, domain, billing and real
content migration remain separate owner decisions.

#### 10 December - AD-7 synthetic-data cleanup, accounts and upload usability

**Status: PASSED locally — ready for owner acceptance.** Work is on `staff/portal-redesign`;
the AD-6 parent is `bb75027`. Nothing was pushed, merged, deployed or billed. The public design,
collections, access rules, hooks, migrations, Payload config and dependencies were not changed.

**What changed**

- Deleted 73 positively identified synthetic/test content rows through the Payload Local API in
  dependency order; deleted the remaining 13 inspected test-only bucket objects. Storage is now
  empty: 0 objects / 0 bytes.
- Cleared test sessions, upload limits, IGRIS counters, preferences and stale locks. Preserved
  668 audit rows, 10 migrations, site settings and all 9 user rows.
- Reduced to exactly two active accounts: `<owner-admin-email>` (admin) and
  `faculty@csit.web` (editor). The seven `@example.test` accounts are disabled, not deleted.
- Fixed the confirmed upload defects: media-library auto-refresh, working Include checkbox,
  alt-text gate with inline guidance, per-file status labels, simplified copy, retry, album
  count that updates immediately, and the public Staff Login link now opens `/staff/login`.
- Disclosed the uploader's actual editor permissions: create/edit draft albums, announcements
  and events; upload and edit own private media; submit for review; cannot publish, approve,
  delete, manage users or change settings.

**Checks**

| Check                                     | Result                                                  |
| ----------------------------------------- | ------------------------------------------------------- |
| `npm run typecheck`                       | **PASSED**, exit 0                                      |
| `npm run lint`                            | **PASSED**, exit 0                                      |
| Production build                          | **PASSED**                                              |
| Vitest unit                               | **PASSED**, 96/96                                       |
| Vitest integration on restored scratch DB | **PASSED**, 42/42                                       |
| Full upload → review → publish workflow   | **PASSED**; public page 200 with 4 images               |
| Faculty publish/consent API attempts      | **PASSED** denials, 403                                 |
| Final focused upload check                | **PASSED**, count and status correct, no console errors |
| Clean-database public routes              | **PASSED**, all key routes 200 without errors           |
| Final DB/storage                          | Only audit/migrations/settings/users; storage 0 objects |

**Evidence:** `docs/audit/staff-ad7/AD7-REPORT.md`, `tests/docs/audit/ad7-*` (inventories,
outputs and screenshots). Backups remain at `%TEMP%\csit-ad7-backup` and
`%TEMP%\csit-ad7-backup-current`; both dumps were restore-verified.

**Known limits:** the operational database is intentionally empty and needs owner-approved real
content; the uploader uses the editor role and can also draft announcements/events; per-file
media approval remains; no MFA, email recovery or session revocation; AD-7 passwords entered in
the session transcript must be rotated before production.

---

#### 11 December - AD-8 production readiness (local, uncommitted)

**Status: engineering work complete locally; production NO-GO pending owner gates.**
Branch `staff/portal-redesign`, base HEAD `c4202f9`. Nothing committed, pushed, merged,
deployed or billed. The public design, the four-role model, the content workflow and the
approved parity artefacts were not changed.

**What changed (working tree)**

- `next.config.ts`: full CSP with `default-src`/`script-src`/`style-src`/`img-src`/
  `connect-src`, HSTS only when the configured origin is HTTPS, a short shared-cache
  window for anonymous public routes and `no-store` for `/staff`. The inline `style-src`
  is required: several legacy views set `style="max-height:…"`, and omitting it collapsed
  the Semester accordion and dropped the notes page from 3330 px to 2570 px.
- Public routes moved from `force-dynamic` to `revalidate = 60`; publish hooks already
  call `revalidatePath`, so a publish refreshes the affected pages instead of each request
  re-rendering them.
- `src/lib/site-url.ts` is now the single source of truth for the canonical origin;
  sitemap lists only real 200-rendering routes (redirect sources removed).
- `scripts/ad8/*`: production security gate that runs independently of the indexing flag,
  build-time media preparation, and runtime/invalidation verifiers.
- Responsive image pipeline: 106 variants from the archive, referenced through `srcset`
  with explicit dimensions.
- Accessibility without new controls: the brand line became a styled `p` (one H1 per
  page), and the hero auto-advance honours `prefers-reduced-motion`. No visible control
  was added.

**Checks run against the final source**

| Check                        | Result                                                 |
| ---------------------------- | ------------------------------------------------------ |
| `tsc --noEmit`               | **PASSED**                                             |
| `eslint .`                   | **PASSED**, 0 errors / 0 warnings                      |
| `npm run build`              | **PASSED**, exit 0                                     |
| Vitest                       | **PASSED**, 138/138 (19 files)                         |
| Public interactions          | **PASSED**, 51/51                                      |
| Page heights                 | **PASSED**, 45/45 `heightDelta = 0`                    |
| Public visual parity         | **FAILED** 1 of 45 — `mobile gallery` Δ 0.786 vs 0.700 |
| Media reference integrity    | **PASSED**, 90 referenced, 0 missing                   |
| `prepare-deploy` idempotency | **PASSED**, two runs byte-identical                    |

**The single parity failure, honestly decomposed.** Excluding the image boxes takes the
gallery delta to 0.175; excluding the dev-tools badge takes it to 0.659; excluding both
takes it to **0.005**. So none of it is a layout regression. It is (a) re-encoded photo
bytes from the responsive pipeline — the mechanism that produces the byte reduction —
and (b) the Next.js dev-tools badge, which is baked into **14 of the 15** approved mobile
reference images. Thresholds, references and assertions were left untouched and no pass
was manufactured.

**Remaining blockers (owner or external)**

- The operational credentials appear in session transcripts and must be rotated before
  production.
- The dev-tools badge in the approved mobile references should be recaptured by the owner;
  AD-8 is not permitted to regenerate approved references.
- Real institutional content, consent records, final domain, hosting plan and the
  decision on indexing all remain owner decisions.

**NO-GO** for production until the above are cleared; all local engineering work is done
and verified.

---

#### 12 December - AD-9 account regression, upload publishing and fixture tests

**Status: code complete and verified locally. The database cleanup is NOT done — it is
waiting on explicit owner authorisation of the exact `UPDATE`.** Branch `staff/portal-redesign`.
Nothing was committed, pushed, merged, deployed, billed or deleted. The media schema, gallery
design, Neon database, object storage and the four-role model were not changed. No migration
was added.

##### Correction to the AD-7 claim

The AD-7 entry above states the database holds exactly two active accounts. **That is no longer
true, and the cause was a defect, not a content change.** Re-running `npm run seed` silently
re-enabled all seven `@example.test` fixtures and reset their passwords. So the current live
inventory is 11 rows, 8 active:

| id         | Account                   | Role      | State                             |
| ---------- | ------------------------- | --------- | --------------------------------- |
| 106        | `<owner-admin-email>`     | admin     | active — **keep**                 |
| 105        | `faculty@csit.web`        | editor    | active — **keep**                 |
| 1          | WP2 Test Admin            | admin     | active — disable pending approval |
| 2          | WP2 Test Publisher        | publisher | active — disable pending approval |
| 3          | WP2 Test Editor           | editor    | active — disable pending approval |
| 4          | WP2 Test Faculty          | faculty   | active — disable pending approval |
| 108, 115   | WP7 Upload Fixture        | editor    | active — disable pending approval |
| 23, 39, 43 | WP5 Second Editor         | editor    | already disabled — leave          |

##### Root cause and fix

`db/seeds/seed.ts` reconciled every fixture with `status: 'active'` and the seed password on each
run. Now:

- An existing fixture row is updated for `name` and `role` **only**. Its `status` and `password`
  are never touched, so a disabled account cannot come back.
- A newly created fixture row starts `disabled`.
- Fixture creation is gated behind `SEED_TEST_ACCOUNTS=1`; ordinary seeding does not create them.
- Seeding synthetic content requires a real **active administrator** as its publishing actor, and
  fails with a clear message rather than reactivating a fixture to provide one.

Verified by running `npm run seed` and re-reading the inventory: the six active fixtures were
left exactly as they were, and the disabled rows stayed disabled.

##### Upload publishing

The upload route hardcoded `pending`/`private` for every user, so even an administrator had to
approve their own upload. The rule now lives in `src/lib/roles.ts` as `publishesOnUpload(user,
isVideo)`:

- **admin/publisher image** → `approved` / `public` on creation.
- **editor/faculty image** → `pending` / `private`, unchanged.
- **video** → `pending` / `private` for everyone. The media rules refuse a public video without a
  poster and captions note, and generating a poster would need ffmpeg, which was explicitly ruled
  out. The upload succeeds; it just is not public until an administrator sets those fields.

The route stays server-authoritative: `publishesOnUpload` is pure and the value it returns is
applied server-side, so a browser cannot ask to be published.

##### Tests no longer borrow privileged fixtures

`tests/integration/content`, `workflow`, `video-media` and `wp5` authenticated as the seeded
`wp2.*` accounts, so they only passed while those privileged fixtures existed and were active —
the same reason the fixtures could not simply be disabled. Each suite now creates its own
accounts through `tests/integration/test-users.ts` and deletes them in `afterAll`. The suites are
independent of the fixture accounts, so the cleanup can go ahead without breaking them.

##### Checks actually run (12 December)

| Check                                   | Result                                                                                                       |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `npx tsc --noEmit`                      | **PASSED**, exit 0                                                                                           |
| `npm run lint`                          | **PASSED**, exit 0                                                                                           |
| `npm run build`                         | **PASSED**                                                                                                   |
| `npx vitest run`                        | **PASSED**, 21 files, 151/151                                                                                |
| `npm run seed` regression probe         | **PASSED** — no fixture re-enabled                                                                           |
| Isolated staff Playwright suite         | **16/17 passed**; the one failure is the pre-existing `mobile gallery` parity waiver, unrelated to this work |
| Upload route, isolated production build | **PASSED**, 3/3 — admin image 200/public, editor image 404/private, admin video 404/private                  |

Two tests were added: `tests/integration/media-approval.test.ts` (6 cases over the approval
model, editor self-approval and delete denial, media visibility to anonymous visitors, and the
video poster/captions gate) and `tests/integration/staff-accounts.test.ts`. The latter currently
**reports** the six enabled fixtures as cleanup items and prints their ids; it does not fail the
build while the mutation is unauthorised. `tests/staff/ad9-upload-approval.spec.ts` covers the
route behaviour.

##### Final verified state (end of session)

| Check                         | Result                                                   |
| ----------------------------- | -------------------------------------------------------- |
| `npx tsc --noEmit`            | **PASSED**, exit 0                                       |
| `npm run lint`                | **PASSED**, exit 0                                       |
| `npm run build`               | **PASSED**, compiled successfully, 27/27 static pages    |
| `npx vitest run`              | **PASSED**, 21 files, 151/151                            |
| Staff Playwright (isolated)   | **16/17**; 1 pre-existing `mobile gallery` parity waiver |
| Upload route (isolated build) | **PASSED**, 3/3                                          |
| Cleanup SQL dry run           | **PASSED**, `UPDATE 6`, rolled back, DB unchanged        |

`docs/audit/AD-9-ACCOUNT-CLEANUP.sql` holds the exact statement. It was exercised inside a
transaction and rolled back: it affects exactly 6 rows, leaves active fixtures at 0, leaves
exactly accounts 105 and 106 active, keeps total users at 11, and leaves ids 23/39/43 disabled.
The live database was re-read afterwards and is unchanged at 11 users / 8 active.

**Verification scoping (corrected).** An earlier draft asserted that _all_ active accounts must be
exactly 105 and 106, which contradicts a database that legitimately reports 8 active today. The
checks are now scoped by id, so they state only what this cleanup is authorised to do:

| Query                 | Scope               | Expected                                                                               |
| --------------------- | ------------------- | -------------------------------------------------------------------------------------- |
| Six fixtures disabled | ids 1,2,3,4,108,115 | 6 rows, all `disabled`; `still_active_among_the_six = 0`; `six_rows_still_present = 6` |
| Keepers intact        | ids 105,106         | 2 rows active with expected roles; `keepers_unchanged = 2`                             |
| Other active accounts | everything else     | **reported, not a failure** — 0 rows today                                             |
| Totals                | all users           | `active 8 → 2`, `disabled 3 → 9`, `total_users = 11` before and after                  |

Credentials are never touched: Payload stores them as `hash` + `salt` (there is no `password`
column), and neither appears in the `SET` clause or in any `SELECT`, so the stored hash is
unchanged by construction and no credential material is printed. Validated read-only with
`EXPLAIN` (plans the `UPDATE`, does not run it) and projected counts computed in memory. The same
global "exactly two" assumption was removed from the `active accounts` label in
`scripts/ad8/verify-content.mjs`; that gate still fails on active fixtures, which is the actual
outstanding work.

##### Exact behaviour of the seed fix

- **Existing fixture row:** updates `name` and `role` only. Never writes `status`, never writes
  `password`. A disabled fixture therefore stays disabled across any number of seed runs.
- **New fixture row:** created with `status: 'disabled'`.
- **Both only happen when `SEED_TEST_ACCOUNTS=1`**; a plain `npm run seed` never touches fixtures.
- **Synthetic content** needs a real active administrator as its publishing actor and throws a
  clear error if none exists, instead of reactivating a fixture to supply one.

##### STOP — production database approval gate

**CLEARED 12 December 2026.** The owner authorised the exact six-account `UPDATE`, and it was
applied under the stated conditions. Executed inside one transaction with 7 preconditions and 10
postconditions checked before `COMMIT`; any failure would have rolled back automatically.

| Postcondition                        | Result                                             |
| ------------------------------------ | -------------------------------------------------- |
| `UPDATE` row count                   | **6**                                              |
| Six fixtures now disabled            | **6/6 disabled**                                   |
| `still_active_among_the_six`         | **0**                                              |
| Six rows still present (not deleted) | **6**                                              |
| Keepers 105/106 roles and status     | **unchanged**, 105 editor active, 106 admin active |
| Keepers `hash`+`salt` digest         | **bit-identical** across the UPDATE                |
| Keepers recovery fields              | **bit-identical**                                  |
| Ids 23/39/43                         | **remain disabled**                                |
| Total users                          | **11 before and after**                            |
| Tally                                | `active 8 → 2`, `disabled 3 → 9`                   |
| Other active accounts                | **0**                                              |

Independent verification afterwards: `node scripts/ad8/verify-content.mjs` now reports
**CONTENT VERIFY PASSED** (`no seed/test fixture account is active`), and
`tests/integration/staff-accounts.test.ts` passes 4/4. Both keepers still hold their 81-character
credential hash and salt, and their `updated_at` values are unchanged from 10 December — direct
evidence the two rows were never written.

The cleanup script also proved its own abort path: a second run, applied to a throwaway rehearsal
database, failed the `all six currently active` precondition and rolled back, leaving state at
`active 2 / disabled 9`. The rehearsal ran against a mirrored 11-row inventory before production.

**Authorization scope honoured:** only ids 1, 2, 3, 4, 108 and 115 were disabled; email and
active-status conditions remained in the `WHERE`; no `DELETE` or other mutation ran; no commit,
push, deploy or infrastructure change.

##### Not done, deliberately

- No `DELETE` of any account or media.
- No commit, push, merge, deployment, infrastructure or production change.

---

#### AD-9 follow-through — final production-readiness verification (13 December 2026)

Branch `staff/portal-redesign`, base HEAD `c4202f9`, working tree uncommitted.
**Verdict: NO-GO for public production.** See `docs/audit/PRODUCTION-READINESS.md` for the 72-gate
register and the final report for the per-gate evidence.

##### Gates closed this pass

| Gate                                    | Was  | Now      | Evidence                                                             |
| --------------------------------------- | ---- | -------- | -------------------------------------------------------------------- |
| `C3a` exactly two active staff accounts | FAIL | **PASS** | AD-9 cleanup applied; `verify-content` reports CONTENT VERIFY PASSED |
| `S16` no privileged fixture accounts    | FAIL | **PASS** | All six fixtures `disabled`; keepers' `hash`+`salt` unchanged        |
| `V8` Node engine match                  | FAIL | **PASS** | Verified **on 22.23.5** itself: tsc 0, build 0, Vitest 151/151       |

Gate counts moved from 22 PASS / 24 FAIL / 16 BLOCKED / 10 PARTIAL to
**25 PASS / 21 FAIL / 16 BLOCKED / 10 PARTIAL** over the same 72 rows — counted programmatically
from the register, not asserted by hand.

##### Lighthouse evidence recovered and independently reproduced

The AD-8 corpus is real and complete: **18 reports per profile** (3 runs × 6 routes) in
`docs/audit/evidence/lighthouse-ad8-mobile/` (21.1 MB) and `-desktop/` (23.3 MB). Re-running the
summariser reproduces the published medians exactly.

| Route         | Mobile Perf | Mobile LCP   | Mobile transfer | Desktop Perf |
| ------------- | ----------- | ------------ | --------------- | ------------ |
| `/`           | 52          | 5325 ms      | 1499 KB         | 62           |
| `/faculty`    | 69          | 1640 ms      | 1878 KB         | 83           |
| `/gallery`    | 42          | **14179 ms** | **2756 KB**     | 41           |
| `/placements` | 82          | 1415 ms      | 695 KB          | 89           |
| `/resources`  | 75          | 1345 ms      | 663 KB          | 89           |
| `/events`     | 78          | 1520 ms      | 662 KB          | 94           |

Every route: a11y 98–100. SEO 69 on every route **by design** (`ALLOW_INDEXING=false` →
deliberate `noindex`), not a defect.

**Hero, re-derived from the raw network panels** (all three runs identical): largest single frame
**229 KB** — FAIL vs the 200 KB target; the eager LCP frame is **172 KB** and passes; the whole
five-slide carousel is **994 KB**, because `.hero-slide` is `position:absolute; inset:0` so
`loading="lazy"` is inert and every slide downloads.

##### Parity: re-investigated, both causes confirmed, one prior figure withdrawn

`mobile gallery` Δ **0.78** vs the 0.700 threshold (gate output in
`docs/audit/staff-ad1/public-parity.json`; 51/51 interactions; 0/45 height deltas).

Confirmed by direct visual comparison of the bottom-left corner:

- The **approved reference contains the Next.js dev-tools badge**; the fresh production capture
  does not. 13 of 15 mobile references separate cleanly by pixel test; the other 2 sit on dark
  photos that mask the disc.
- The remainder is **re-encoded photo bytes**.

Using the harness's own diff maths (validated by reproducing 0.91, 0.77 and 0.70 exactly): gate
pair = 1.04, badge masked = 0.91, badge's own contribution = **0.13**, non-photo rows = **0.13**.

**Correction:** the previously recorded "excluding both → 0.005 residual" does **not** reproduce;
the measured non-photo residual is 0.13. The conclusion is unchanged (delta concentrated in photo
pixels, layout identical, threshold-relevant only because of the reference artefact), but the
0.005 figure was wrong and is withdrawn rather than quietly repeated.

Thresholds, references, assertions and `scripts/parity/*` were **not** touched.

##### Deployment and operations

| Check                        | Result                                                                                                                 |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `prepare-deploy` idempotency | **PASSED** — two runs produced a byte-identical tree (`idempotent=True`), 70 files / 51.42 MB, 106 variants            |
| Production security gate     | **PASSED** — `[security] passed (preview/local)`                                                                       |
| Clean-checkout deploy        | **PASSED** — build regenerates `public/Assets` + variants from tracked `legacy/Assets`; nothing 404s                   |
| `legacy/Assets` in Git       | **80 files, 51.66 MB** — decision documented in `docs/audit/AD-9-LEGACY-MEDIA-DECISION.md`, deferred to owner          |
| Media cache headers          | **FAIL** — variants return the page policy `s-maxage=60`, not immutable                                                |
| Video before play            | **FAIL** (legacy) — 3 `<video>` tags with no `preload` and no `poster`                                                 |
| Runbooks                     | Corrected — `handover.md` referenced the obsolete `upgrade/v2` branch; now names this branch and the `.nvmrc` Node pin |

##### Live runtime re-verified

| Gate                  | Evidence                                                                                                                                                      |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S7 full CSP           | `default-src 'self'; script-src 'self'; object-src 'none'; frame-ancestors 'none'` + nosniff + `X-Frame-Options: DENY` + Referrer-Policy + Permissions-Policy |
| P6 caching            | public routes `public, max-age=0, s-maxage=60, stale-while-revalidate=300`                                                                                    |
| S14 private isolation | `/staff/login` and `/admin` → `private, no-store` + `X-Robots-Tag: noindex, nofollow`                                                                         |
| A2 one H1             | `/`, `/faculty`, `/gallery` each return exactly one `<h1>`                                                                                                    |
| C3 synthetic content  | 0 synthetic markers in served HTML                                                                                                                            |

##### Not done, deliberately

- No production deployment, no commit, push, merge or history rewrite.
- No database mutation beyond the already-authorised AD-9 cleanup; everything since has been
  read-only.
- No parity threshold, reference baseline or protected script was modified.
- No performance fix was implemented; P1–P3 are measured failures with known causes, deferred
  because the remedies are presentation-adjacent and need owner review.

##### New CI blocker found (13 December)

`npm run format:check` — a real gate at `.github/workflows/wp2.yml` line 40 — **fails on 95
tracked files**, including 10 protected `scripts/parity/*` + `tests/staff/parity.mjs` files that
were not touched in this work. Verified pre-existing: the `HEAD` version of each sampled file
fails the same check. Prettier is consistently pinned (3.10.2, plugin 0.8.1) and line endings are
LF, so this is genuine formatting drift, not a tooling artefact.

Not fixed here on purpose. Reformatting 95 files would rewrite protected parity scripts and
produce an unreviewable diff while every change is still uncommitted. It needs a dedicated,
reviewable commit or an ignore-policy decision — recorded as owner decision 15.

Also noted: the workflow triggers on `push: branches: [upgrade/v2]` only, so on this branch it
runs for pull requests only.

##### Full verification after the documentation pass (13 December)

| Check                    | Result                                                                                             |
| ------------------------ | -------------------------------------------------------------------------------------------------- |
| `npm run typecheck`      | **PASSED**, exit 0                                                                                 |
| `npm run lint`           | **PASSED**, 0 errors                                                                               |
| `npm run build`          | **PASSED**, exit 0, 27/27 static pages                                                             |
| `npx vitest run`         | **PASSED**, 51/51 suites, **151/151 tests**, 0 failed, 0 pending                                   |
| `npm run verify:content` | **PASSED**, CONTENT VERIFY PASSED                                                                  |
| `npm run verify:prod`    | **PASSED**, `[security] passed (preview/local)`                                                    |
| `prepare-deploy` ×2      | **PASSED**, byte-identical, `idempotent=True`                                                      |
| Lighthouse corpus        | **18 reports + 18 HTML per profile**, all six routes, medians reproduced from raw JSON             |
| Mobile hero              | **229 KB** widest frame (FAIL vs 200 KB); LCP frame 172 KB (PASS); carousel 994 KB                 |
| Parity re-measurement    | gate 0.78; badge contribution 0.13; non-photo residual **0.13**, not the previously recorded 0.005 |

#### AD-10 production readiness remediation (14 December 2026)

Continuation of AD-8/AD-9. Branch `staff/portal-redesign`, HEAD `c4202f9`. **0 commits, 0 pushes, 0 deploys, 0 infrastructure changes.** Full detail in `docs/audit/AD-10-REMEDIATION-REPORT.md`; the AD-8 report is untouched.

**State re-verified, not trusted:** 99 modified + 23 untracked. Protected artifacts unmodified: `scripts/parity/*` (10 files), `tests/staff/parity.mjs`, `docs/audit/final-evidence/parity-wp7/` (45 reference PNGs). The gate assertion at `tests/staff/parity.mjs:33` is unchanged.

##### Blocker A — `format:check` (NEEDS OWNER APPROVAL)

`npx prettier --list-different .` → **107 files = 95 tracked + 12 untracked**, of which **10 are protected parity scripts**. Reproduced; the CI gate is confirmed at `.github/workflows/wp2.yml:40`.

Ruled out by test, one hypothesis at a time: CRLF from `core.autocrlf=true` (`--end-of-line auto` still fails 105), the Tailwind plugin (disable it → 114 vs 115), a Prettier version mismatch (3.10.2 everywhere), and a config change (`.prettierrc.json` created once in `a6ad0f0`, never edited).

**Root cause:** the repository was fully formatted at `deda354` (_chore: enforce formatting_) and Prettier was never re-run for the 18 commits after it. Proved with `--stdin-filepath`: `src/server/content.ts` is ALREADY FORMATTED at `deda354` and differs at HEAD. Attribution: **94** files last touched after `deda354`, **1** untouched but failing (`src/lib/roles.ts`), **12** untracked. The rule is narrow — Prettier collapses multi-line signatures that fit in 100 columns — but large in volume (`content.ts` differs on 366/596 lines).

No fix applied: `--write` would rewrite the protected parity scripts, and changing the ignore list, print width or CI step would hide a real failure. Both are forbidden by the brief. **Genuine drift, not an artifact; there is no safe minimal fix.**

##### Blocker B — performance (NEEDS OWNER APPROVAL; measured)

Rebuilt and served (`npm run build` exit 0, `next start -p 3495`), then fetched every `src` and summed real bytes: `/` **1113 KB / 8 images**, `/gallery` **2124 KB / 15 images**. Both exceed the 1 MB gate on images alone, so **P2 is confirmed failed**.

Cause 1: `.hero-slide` and `.gal-slide` are `position:absolute` in the same box (`src/styles/legacy.css:519`, `:1370`), so every slide sits in the initial viewport and `loading="lazy"` is inert — all 11 gallery slides load, and the 5 hero frames total ~988 KB. Cause 3: `/media-optimized/**` returns the **page** policy `public, max-age=0, s-maxage=60` instead of an immutable one (**P10 still FAIL**). Immutable caching is unsafe until variants are content-hashed, because `prepare-deploy` rebuilds them under deterministic names.

Nothing implemented. No image, hero, CSS or threshold was changed.

##### Blocker C — parity (NEEDS OWNER APPROVAL)

Re-computed from the gate's own output (`docs/audit/staff-ad1/public-parity.json`): **45 comparisons, 0 height deltas, 1 over threshold — `gallery`/mobile = 0.78**, next highest `library`/tablet 0.67, interactions **51/51**. Matches the prior record exactly. Causes remain the dev-tools badge present only in the `next dev` reference (13/15 separate cleanly) and re-encoded photo bytes. Needs a recapture or a written exception. No protected file was touched and no pass was manufactured.

##### Blocker D — legacy media (recommended: keep; deletion BLOCKED)

`legacy/` is **80 tracked files / 51.66 MB**. It is the **build input**, not a served path: `prepare-deploy.mjs:33` copies `legacy/Assets` → `public/Assets` (gitignored) and `:222` builds the 106 variants (18.17 MB). Deleting it breaks every legacy image. Moving it to object storage is an owner decision carrying a credential, a bill and a migration manifest, with no user-facing benefit before launch. Nothing was deleted, moved or externalised; no service was activated.

##### Blocker E — caching and security (PASS; P10 the only defect)

Verified against the running production build, `verify-runtime.mjs` → **VERIFY PASSED**. Nine public routes return `public, max-age=0, s-maxage=60, stale-while-revalidate=300`. `/staff*`, `/admin`, `/preview/*` and `/api/*` all return `private, no-store` + `noindex`; public pages set no session cookie. CSP, `nosniff`, `DENY`, `Referrer-Policy` and `Permissions-Policy` are all present and unweakened. `robots.txt` disallows all and the sitemap emits 0 URLs while indexing is off, correctly omitting the three redirect sources. Media caching (P10) is the one real failure.

##### Validation executed this session

| Check                                      | Result                                                           |
| ------------------------------------------ | ---------------------------------------------------------------- |
| `npx tsc --noEmit`                         | **PASSED**, exit 0                                               |
| `npx eslint .`                             | **PASSED**, exit 0, no output                                    |
| `npm run build`                            | **PASSED**, exit 0, all routes                                   |
| `npx vitest run`                           | **PASSED — 151/151 in 21 files**, 592.83 s                       |
| `npm run check:node` on 22.23.2            | **FAILED (correct)** — refuses below floor                       |
| `check-node-version.mjs` on 22.23.5        | **PASSED**, exit 0                                               |
| `npm run verify:content`                   | **PASSED**, no active fixture account                            |
| `npm run verify:prod`                      | **PASSED**, `[security] passed (preview/local)`                  |
| `prepare-deploy` ×2                        | **PASSED**, idempotent, view hashes byte-identical               |
| `verify-runtime.mjs`                       | **PASSED**                                                       |
| `npx prettier --check .`                   | **FAILED** — 107 files (95 tracked + 12 untracked), 10 protected |
| Lighthouse, Playwright, parity gate re-run | **NOT RUN** this session                                         |
| Manual keyboard / screen-reader, CrUX      | **NOT RUN** / **BLOCKED**                                        |

##### Verdict

**Still NO-GO.** No blocker moved from red to green, because every green-able item needs an owner decision or a change the brief forbids. What moved is precision: A is root-caused to a missed reformat after `deda354` (not CRLF, not the plugin, not the config, not this tree), B is reduced to three verifiable causes with byte measurements, C is independently confirmed at 1/45, D is shown to be a build input rather than dead weight, and E is confirmed correct and unweakened.

Working tree restored to its exact starting shape: **99 modified / 23 untracked**. Temporary scripts and one zero-byte shell artifact were removed; the port-3495 server was stopped and the port verified free.

#### AD-11 owner decisions (14 December 2026)

Decision document created: `docs/audit/AD-11-OWNER-DECISIONS.md`. Read-only investigation only — **no application, test, config, workflow or evidence file was modified, and none of the six decisions was implemented.** State reconfirmed: `staff/portal-redesign`, HEAD `c4202f9`, **99 modified / 24 untracked**, protected artifacts (`scripts/parity/*`, `tests/staff/parity.mjs`, 45 reference PNGs) **unmodified**.

##### Reconfirmation of AD-10 figures (all re-measured today)

| Measure                           | Value                                                                                          |
| --------------------------------- | ---------------------------------------------------------------------------------------------- |
| `prettier --list-different .`     | **107** flagged = 95 tracked + 12 untracked, exit 1                                            |
| Attribution                       | **94** touched after `deda354`, **1** untouched (`src/lib/roles.ts`), **12** untracked         |
| Commits since `deda354`           | **18**                                                                                         |
| Parity, recomputed from gate JSON | **45 comparisons, 0 height deltas, 1 ≥ 0.700 (`gallery`/mobile **0.78**), interactions 51/51** |
| Reference PNGs                    | **45**; `mobile-gallery-upgraded.png` opened — Next dev badge **visibly present** bottom-left  |

##### New findings this session

1. **CI does not fetch Git LFS.** `git lfs ls-files` reports **268** LFS files (70 under `legacy/`, 117 under `docs/`, 29 `tests/`, 2 `src/`, 2 `public/`). The index stores a **134-byte pointer** for each; the local worktree is fully materialized (51.42 MB, 0 pointers). `.github/workflows/wp2.yml:25` is plain `actions/checkout@v4` with **no `lfs: true`** and there is no `.lfsconfig`. Simulated locally: a pointer buffer passed to `sharp` throws `Input buffer contains unsupported image format`, which `build-image-variants.mjs:70-74` catches and `continue`s — so the CI build would **succeed while emitting no variants**, leaving every `<img>` on a pointer file. _Verified locally by simulation, not on a GitHub runner._

2. **AD-10's "480w hero" framing was wrong.** A 480w rung already exists for every hero image; it is never selected, because Lighthouse mobile (412 px × DPR 1.75 = **721 device px**) picks 960w. Measured candidates at the pipeline's own encode settings: **768w** is the smallest rung that satisfies 721 px (`campus-campus4` **153.2 KB** vs 227.5 KB at 960w, −33%). 720w measures 137.3 KB but is fractionally below 721 px, so the browser rejects it.

3. **The build rewrites tracked source.** `prepare-deploy.mjs` modifies **7** tracked `src/components/public/legacy/views/*.tsx` files in place (60 insertions / 60 deletions, purely `srcSet`/`sizes`/`width`/`height`). The tree is therefore never clean after a build by design, and any `srcset` change (decisions B/C/D) appears as a diff in tracked files.

4. **`format:check` is at workflow line 38 at HEAD** (line 40 only in the working tree, which carries a +2-line Node-guard addition). AD-10 cited 40; 38 is the committed position.

5. **CI triggers** are `pull_request` (all PRs) and `push: branches: [upgrade/v2]`. Nothing runs automatically on `staff/portal-redesign` today — the gate first bites when a PR is opened.

##### The six decisions awaiting owner approval

| #     | Decision                                    | Recommendation                                                                                                        | Risk if deferred                                                 |
| ----- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| **A** | Formatting strategy                         | **A2** — format the 97 ordinary files, add the 10 protected parity scripts to `.prettierignore` with a written reason | CI stays red; drift compounds (94 of 107 already post-`deda354`) |
| **B** | Carousel on-demand activation               | **Yes**, with next-slide prefetch                                                                                     | P1/P2 stay failed; `/gallery` LCP ~14 s                          |
| **C** | Content-hashed variants + immutable caching | **Yes** — hash the filenames first, then add the header                                                               | P10 stays failed; every image revalidates each navigation        |
| **D** | Extra **768w** hero rung                    | **Yes** — widest frame 227.5 → 153.2 KB, under the 200 KB target                                                      | P3 stays failed (27.5 KB overshoot)                              |
| **E** | Gallery parity 1/45                         | **E2 written exception now, E1 recapture at cutover**                                                                 | Gate 11 stays red with no decision record                        |
| **F** | Legacy media                                | **F1 keep as build input + add `lfs: true` to CI checkout**                                                           | P9 stays failed; CI can pass while shipping broken images        |

Formatting delta measured on the ten protected scripts confirms a mass reformat is not a trivial change: `interactions-parity.mjs` **337/329** lines, `build-legacy-views.mjs` **331/292**, `capture-parity.mjs` 185/183.

##### Verdict

**Still NO-GO.** All six decisions remain open, so no gate moved. This session produced the evidence needed to decide, not the implementation.

---

#### AD-12 — Approved remediation implementation (all six decisions)

**Branch:** `staff/portal-redesign` · **Base:** `c4202f9` · **Full report:** `docs/audit/AD-12-REMEDIATION-REPORT.md`

All six AD-11 recommendations are implemented in the mandated order (A → F → C → B → D → E). No commits, pushes or deploys. Protected artifacts remain byte-identical: **0 of 10** parity scripts and **0 of 45** reference PNGs modified.

##### What was implemented

| Decision                          | Outcome                                                                                                                                                                |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A** Formatting                  | 76 ordinary files reformatted; the 10 protected parity scripts added to `.prettierignore` with a written rationale. `prettier --check .` **exit 0** (was 107 flagged). |
| **F** LFS in CI                   | `actions/checkout@v4` now has `with: lfs: true`; triggers, permissions and all 14 job steps preserved.                                                                 |
| **C** Hashed variants + immutable | 10-hex content hash in every variant filename; `immutable` header scoped to `/media-optimized/:path*` only.                                                            |
| **D** 768w hero rung              | `VARIANT_WIDTHS = [480, 768, 960, 1600]`.                                                                                                                              |
| **B** On-demand carousel          | Inactive slides ship `data-src`/`data-srcset` with no `src`; current slide + next promoted at runtime; videos `preload="none"`.                                        |
| **E** Parity exception            | Documented in the AD-12 report; gate left **FAILED**, references and assertions untouched.                                                                             |

##### Measured results

| Measure                                | Before                          | After                                                 |
| -------------------------------------- | ------------------------------- | ----------------------------------------------------- |
| `prettier --list-different .`          | 107                             | **0**                                                 |
| Hero rung delivered (`campus-campus4`) | 960w = 227.5 KB                 | **768w = 153.2 KB (−32.7%)**                          |
| Home first-paint hero requests         | 5 slides (all in preload scan)  | **2** (active + next), 271.3 KB                       |
| Gallery first-paint requests           | 10 slides                       | **2 slides**, 8 still deferred; +3 per 3 steps walked |
| Video requests before play             | buffering (largest clip ~20 MB) | **0**                                                 |
| Variant filenames                      | deterministic                   | **147/147 hashed**, 0 unhashed                        |
| Cold rebuild determinism               | —                               | **14/14 view files byte-identical**                   |

##### Verification

| Check                                      | Result                                                                                   |
| ------------------------------------------ | ---------------------------------------------------------------------------------------- |
| TypeScript · ESLint · Prettier             | **PASSED**                                                                               |
| Production build (27 pages)                | **PASSED**                                                                               |
| `verify:prod` · `verify:runtime`           | **PASSED** (hero variant 171 KB, CSP intact)                                             |
| Vitest                                     | **PASSED 151/151**                                                                       |
| Variant generation + deterministic rebuild | **PASSED**                                                                               |
| LFS content check                          | **PASSED** (local simulation)                                                            |
| Carousel network evidence                  | **PASSED** (real Chromium)                                                               |
| Immutable header                           | **PASSED** (live `next start`)                                                           |
| `verify:content`                           | **FAILED** — 30 leftover test-fixture accounts in dev DB (pre-existing, AD-9 scope)      |
| Gallery parity                             | **FAILED** — `gallery`/mobile **0.78** ≥ 0.70 (approved exception, recapture at cutover) |
| CI on a GitHub runner                      | **NOT RUN** — nothing triggers on this branch until a PR opens                           |

##### Verdict

**Still NO-GO.** The parity gate is a genuine failure, not a waiver, and no CI run has executed the `lfs: true` fix. Local verification passing is not production readiness.

<a id="other-status-snapshots"></a>
## Where other status, readiness and handoff snapshots live

These dated snapshots are archived in `PROJECT_REFERENCE.md`; they are historical evidence, not current status:

| Former file | Archived location in `PROJECT_REFERENCE.md` |
|---|---|
| `docs/plans/AD-8-PRODUCTION-READINESS.md` | [#src-docs-plans-ad-8-production-readiness-md](PROJECT_REFERENCE.md#src-docs-plans-ad-8-production-readiness-md) (Part B) |
| `docs/audit/AD-8-FINAL-STATUS-AND-HANDOFF-PROMPT.md` | [#src-docs-audit-ad-8-final-status-and-handoff-prompt-md](PROJECT_REFERENCE.md#src-docs-audit-ad-8-final-status-and-handoff-prompt-md) (Part B) |
| `docs/audit/AD-14-PROGRESS.md` | [#src-docs-audit-ad-14-progress-md](PROJECT_REFERENCE.md#src-docs-audit-ad-14-progress-md) (Part B) |
| `NEXT_AGENT_HANDOFF.md` | [#src-next-agent-handoff-md](PROJECT_REFERENCE.md#src-next-agent-handoff-md) (Part B) |
| `docs/audit/PRODUCTION-READINESS.md` | [#src-docs-audit-production-readiness-md](PROJECT_REFERENCE.md#src-docs-audit-production-readiness-md) (Part C) |
| `docs/audit/PRODUCTION-READINESS-AD13.md` | [#src-docs-audit-production-readiness-ad13-md](PROJECT_REFERENCE.md#src-docs-audit-production-readiness-ad13-md) (Part C) |
| `docs/audit/AD-13-REPORT.md` | [#src-docs-audit-ad-13-report-md](PROJECT_REFERENCE.md#src-docs-audit-ad-13-report-md) (Part C) |
| `docs/audit/AD-10-REMEDIATION-REPORT.md` | [#src-docs-audit-ad-10-remediation-report-md](PROJECT_REFERENCE.md#src-docs-audit-ad-10-remediation-report-md) (Part C) |
| `docs/audit/AD-12-REMEDIATION-REPORT.md` | [#src-docs-audit-ad-12-remediation-report-md](PROJECT_REFERENCE.md#src-docs-audit-ad-12-remediation-report-md) (Part C) |

See also `PROJECT_REFERENCE.md` "Conflicts, duplicates and supersession notes" for how historical contradictions are reconciled without altering evidence.
