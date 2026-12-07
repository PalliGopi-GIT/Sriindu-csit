# Final comprehensive audit — Sri Indu CSIT department platform

**Audit date:** 7 December 2026  
**Repository:** `PalliGopi-GIT/Sriindu-csit`  
**Branch / commit:** `upgrade/v2` / `17d5dba`  
**Audit type:** read-only product, architecture, security and readiness audit  
**Environment:** local development and local production builds; PostgreSQL 17.12; Next.js 16.5.0; Payload 3.94.2; React 19.3.1; Chromium through Playwright  
**Companion reports:** [`ADMIN-PORTAL-AUDIT.md`](ADMIN-PORTAL-AUDIT.md), [`ADMIN-USER-GUIDE.md`](ADMIN-USER-GUIDE.md), [`FEATURE-INVENTORY.md`](FEATURE-INVENTORY.md), [`PRODUCTION-READINESS.md`](PRODUCTION-READINESS.md)  
**Evidence:** [`final-evidence/README.md`](final-evidence/README.md)

---

## 1. Executive summary

### 1.1 Verdict

**The engineering foundation is real, tested and substantially better than the legacy site. The product is not ready for public production.**

The upgrade has replaced a single 2,117-line HTML document, a hash router and a Git-only publishing path with a working modular monolith: Next.js App Router, Payload CMS, Neon PostgreSQL, server-enforced roles, a draft/review/publish/archive workflow, object storage, a staff preview, an append-only audit trail and a protected IGRIS boundary. Those parts are not slideware. They were exercised in a browser, against a real PostgreSQL database, with 138 unit/integration tests, 44 Playwright tests, 14 axe route scans, 35 authentication checks and 25 video checks.

The launch blockers are elsewhere:

1. **The public site still carries the legacy payload.** The restored home page eagerly downloads a 2,641 KiB hero PNG and 6,487 KiB of images in total, with no `srcset`, no `width`/`height` and no modern image variants. The gallery loads 7,451 KiB of images. That is not a measured improvement over the legacy baseline; it is the legacy baseline with a new server behind it.
2. **The CMS is not yet the source of truth for the pages that matter most.** The home news rotator, faculty directory, technical-staff directory, resources and placements still render legacy markup. All four “use published …” switches in Site Settings are off, and `/placements` does not read `placement-reports` at all. An editor can publish a notice and see it on `/announcements`, but not on the home page.
3. **The public database contains synthetic and probe records.** Visitors can currently see “Probe 3 initial draft”, “Synthetic published notice (test data)”, a synthetic event, a synthetic achievement, a synthetic faculty profile, a synthetic facility and a synthetic gallery album. These must be removed before any public launch.
4. **Public pages are not cached.** The important routes are `force-dynamic` and return `Cache-Control: no-store`. The revalidation hooks exist but have no cached page to revalidate. Every visitor costs a server render and, on many routes, database work; Neon scale-to-zero can add wake-up latency.
5. **Production operations are incomplete.** There is no approved backup destination or schedule, no monitoring/alerting/RUM, no transactional email (so password recovery only writes to the server console), no MFA, no CDN for public media, and no indexing/canonical configuration for the final domain.
6. **The current performance evidence is stale.** The WP4 Lighthouse scores (home 0.85, most other routes 1.00) were measured before the 6 December restoration replaced the React home/gallery with legacy markup and raw `/Assets` images. They must not be presented as current results. The current production-build Lighthouse run has not been done.

**Recommendation:** keep the site on preview/staging, do not enable indexing, do not migrate real content into the public database yet, and run a focused remediation sprint before a go/no-go decision. The detailed gates are in [`PRODUCTION-READINESS.md`](PRODUCTION-READINESS.md).

### 1.2 What is genuinely strong

| Area | Verified state |
| --- | --- |
| Architecture | One full-stack modular monolith; no Express service, Redis, queue, Docker or microservice. Public reads go through server-only helpers and Payload access rules. |
| Roles | Four roles (`admin`, `publisher`, `editor`, `faculty`) with server-side checks, not only hidden buttons. Editors cannot publish or archive; faculty cannot create albums; anonymous signup is refused. |
| Publishing workflow | Draft → in review → published → archived, with rejected/returned-for-changes, reviewer notes, staff preview, version history and a publication gate for approved media. |
| Draft isolation | Anonymous and faculty sessions see only published records; admin sees drafts and published versions. A disabled account loses protected access immediately. |
| Media pipeline | MIME/signature detection, 5 MB image and 25 MB video limits, 50 MP cap, sharp re-encode, EXIF stripping, private-by-default uploads, consent/visibility approval, poster + captions gate for video, 30 uploads/minute/staff. |
| IGRIS boundary | Origin check, HMAC client fingerprint, atomic PostgreSQL counters, day/month token budgets, concurrency leases, timeouts, output caps, 413/415/400/405/503 behaviour verified. The public site works with IGRIS disabled. |
| Testing | 138/138 Vitest, 44/44 Playwright, 14/14 axe route scans with zero serious/critical violations, 35/35 auth checks, 25/25 video checks, 51/51 interaction parity, 45/45 visual parity (42 byte-identical, 3 approved contact deltas). |
| Database | 51 tables, 17.84 MB, 691 columns, 163 constraints, 427 indexes, 10 applied Payload migrations, from-empty replay and an isolated restore rehearsal that passed in 2,523 ms. |
| Security basics | `HttpOnly` + `SameSite=Lax` session cookie, 8-hour expiry, 5-attempt/10-minute lockout, `noindex` on admin/preview/API, `no-store` on private responses, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, baseline CSP. No secrets found in tracked files. |
| Legacy continuity | All 15 captured legacy views have a real route; 45 visual comparisons and 51 interaction assertions pass; the old hash URLs are mapped through an allowlist; the only public visual change is the approved Staff Login line on Contact. |

### 1.3 What the owner is actually receiving

This is **not** a finished replacement website. It is a verified platform and a faithful shell:

- The public design is intentionally identical to the legacy site, apart from the Staff Login line. That preserves continuity, but it also preserves the old information architecture, the old copy and the old media weight. The owner’s “better UI/UX” requirement is therefore **deferred**, not delivered.
- The admin is a real CMS with real permissions and a real workflow. It is usable by a trained editor/publisher pair for notices and albums today, subject to the caveats in the admin report.
- The public content migration has not happened. The database contains synthetic fixtures and probe records. The migration tooling exists and has a dry-run manifest, but no approved legacy content or media has been imported.
- The production domain, Vercel plan, budget, named institutional admins, email service, backup destination, CDN and MFA are still owner decisions. None of them can be guessed safely.

---

## 2. Scope, method and evidence

### 2.1 Scope

**In scope**

- Every public route in `src/app/(public)` and every legacy view mapped by `LegacyHashRedirect`.
- The Payload admin at `/admin`, every collection and the Site Settings global.
- The staff preview at `/preview/[collection]/[id]`.
- Publishing workflow, roles, permissions, audit log, media upload/approval, gallery albums and video handling.
- Neon PostgreSQL schema, migrations, access rules and data inventory.
- Object storage configuration, delivery headers and media metadata.
- IGRIS config, endpoints and abuse boundaries.
- Security headers, session behaviour, dependency audit, SEO, accessibility and performance evidence.
- Testing, CI, backup/restore, documentation and production readiness.

**Out of scope**

- Redesign or application feature changes.
- Real content/media import, real staff accounts, production deployment, push, billing, domain changes, history rewrites or deletion of existing media.
- A manual screen-reader session with real users.
- Live IGRIS answers (no provider key; IGRIS disabled).
- Field performance data (no RUM) and hosted CI/Lighthouse (branch not pushed).

### 2.2 Method

1. **Recover existing evidence first.** The audit reused the WP0 baseline, WP4 Lighthouse runs, R1/WP7 parity captures, 138 Vitest results, 44 Playwright results, 35 auth checks, 25 video checks, storage round-trip and restore rehearsal instead of repeating passing tests.
2. **Re-run the verification that matters for the current HEAD.** `npm test` (138/138), `npm run typecheck` (exit 0), `npm run lint` (exit 0), `npm audit` (10 moderate, 0 high/critical), and a fresh HTTP/SEO probe.
3. **Inspect the running product.** A local dev server on port 3001 was driven with Chromium at desktop and 390 px mobile widths. 53 screenshots were captured for the admin walkthrough and detail pass.
4. **Probe the boundaries.** Origin checks, content type, body size, empty message, method, stream route, anonymous signup, lockout, disabled-account token, draft reads, editor publish/archive/delete, faculty create.
5. **Classify, don’t estimate.** Every feature is VERIFIED, IMPLEMENTED, PARTIAL, MISSING or BLOCKED, with a file, command, URL or screenshot as evidence. No arbitrary completion percentages are used.
6. **Protect the owner’s data.** Synthetic accounts and albums were deleted after use. No real record was edited. No secret value was printed. Nothing was pushed or deployed.

### 2.3 Evidence integrity

| Evidence | Result | Location |
| --- | --- | --- |
| Vitest | 138 passed / 138, 19 files, 229.60 s | `final-evidence/vitest-final.txt` |
| TypeScript | `tsc --noEmit` exit 0 | `final-evidence/typecheck-final.txt` |
| ESLint | `eslint .` exit 0 | `final-evidence/eslint-final.txt` |
| Playwright | 44/44, final run `status: passed` | `test-results/.last-run.json`, `playwright-report/` |
| axe | 14 route scans, zero serious/critical | `tests/e2e/a11y.spec.ts`, `docs/audit/wp7-parity-verification.md` |
| Visual parity | 45 comparisons; 42 byte-identical; 3 contact deltas (+63 px) | `final-evidence/parity-wp7/summary.json` |
| Interaction parity | 51/51 matched, 0 differed | `docs/audit/parity-r1/interactions.json` |
| Auth boundary | 35/35 | `scripts/audit/verify-auth.mjs` |
| Video | 25/25 | `scripts/audit/verify-video.mjs` |
| Database | 51 tables, 10 migrations, 17.84 MB | `final-evidence/database-inventory.json` |
| Storage | `csit-media` reachable, 18 objects, 13,455 bytes | `final-evidence/storage-inventory.json` |
| Restore rehearsal | Passed, 2,523 ms | `PROJECT_STATUS.md`, WP7 gate report |
| npm audit | 10 moderate, 5 production, 0 high/critical | `npm audit --json`, 7 Dec 2026 |

**Evidence limits**

- Page-weight figures were measured on the development server. Development JavaScript inflates the total; the **image byte counts** are the meaningful comparison with the legacy payload.
- The current production build has not been Lighthouse-tested after the 6 December restoration.
- No real content, real media or real staff accounts were used.
- Screenshots contain synthetic names, test email addresses and UUID filenames only.
- No manual assistive-technology session was performed.

---

## 3. System overview

### 3.1 Runtime topology

```text
Visitor ──► Next.js public routes ──► server-only content helpers ──► Neon PostgreSQL
             (server-rendered)          (overrideAccess: false)       (pooled URL)

Staff ────► /admin (Payload) ──► access rules + workflow hooks ──► Neon PostgreSQL
             │
             ├── /api (REST/GraphQL)
             ├── /preview/... (session-gated draft preview)
             └── media upload ──► S3-compatible object storage (`csit-media`)

IGRIS ────► /api/chat/stream, /api/study/chat ──► origin/HMAC/counter/lease ──► provider
```

One deployment serves the public site, admin, API and media routes. There is no separate Express service, Redis, queue, Docker or microservice. Migrations use the direct Neon connection; runtime uses the pooled connection.

### 3.2 Main components

| Path | Responsibility |
| --- | --- |
| `src/app/(public)/` | Public routes, including legacy-parity views and DB-backed lists/details |
| `src/app/(payload)/` | Payload admin, REST and GraphQL handlers |
| `src/app/(preview)/` | Session-gated staff preview of the latest draft revision |
| `src/components/public/legacy/` | Restored legacy shell, header, footer, runtime and view components |
| `src/components/admin/` | Workflow actions, reviewer note, preview link |
| `src/server/content.ts` | Server-only published-content queries |
| `src/collections/` | 18 collections: users, media, academic years, programs, regulations, subjects, faculty, staff, announcements, events, resources, gallery albums, facilities, companies, placement reports, achievements, pages, audit logs |
| `src/globals/SiteSettings.ts` | Department/college display settings, content switches, contact fields |
| `src/access/index.ts` | Collection and field access rules |
| `src/lib/roles.ts` | Role and active-account predicates |
| `src/lib/workflow.ts` | Client-safe state machine and labels |
| `src/payload/collections/workflow.ts` | Shared workflow fields, access, publish guards, media-reference checks |
| `src/payload/hooks/` | Workflow guard, audit trail, ownership, referenced-media delete guard, revalidation |
| `src/features/igris/` | IGRIS config, limits, handler, validation, PostgreSQL counters |
| `db/migrations/` | Versioned schema migrations (10 applied) |
| `db/seeds/seed.ts` | Synthetic users, media and content fixtures |
| `scripts/migrate-legacy/` | Dry-run legacy parser, manifest and guarded importer |
| `legacy/` | Original static site, API handlers and 70 LFS media files (51.42 MB) |

### 3.3 Technology versions and environment

| Item | Value |
| --- | --- |
| Next.js | 16.5.0 |
| Payload CMS | 3.94.2 |
| React | 19.3.1 |
| Node (shell) | 22.23.2; project engine requires `>=22.23.5` |
| PostgreSQL | 17.12 (Neon) |
| Database size | 18,710,528 bytes (17.84 MiB) |
| Tables | 51 |
| Applied migrations | 10 |
| Object storage | S3-compatible `csit-media`, 18 objects, 13,455 bytes |
| Public audit server | `http://localhost:3001` (`SITE_ORIGIN`) |
| Configured public origin | `http://localhost:3000` (`NEXT_PUBLIC_SITE_URL`) |
| Indexing | `ALLOW_INDEXING=false` |
| IGRIS | `IGRIS_ENABLED=false`, no provider key |

---

## 4. Public route and parity audit

### 4.1 The 15 legacy views

The legacy site had 15 captured views plus a `faculty-publications` placeholder. The allowlisted hash map is:

| Legacy hash | New route | Parity status |
| --- | --- | --- |
| `#/` | `/` | Captured, byte-identical |
| `#/objectives` | `/objectives` | Captured, byte-identical |
| `#/academic-calendar` | `/academics/calendar` | Captured, byte-identical |
| `#/faculty` | `/faculty` | Captured, byte-identical |
| `#/technical-staff` | `/faculty/technical-staff` | Captured, byte-identical |
| `#/laboratories` | `/infrastructure/laboratories` | Captured, byte-identical |
| `#/classrooms` | `/infrastructure/classrooms` | Captured, byte-identical |
| `#/library` | `/infrastructure/library` | Captured, byte-identical |
| `#/seminar-hall` | `/infrastructure/seminar-hall` | Captured, byte-identical |
| `#/placements` | `/placements` | Captured, byte-identical |
| `#/placement-guide` | `/placement-guide` | Captured, byte-identical |
| `#/notes` | `/resources` | Captured, byte-identical |
| `#/gallery` | `/gallery` | Captured, byte-identical |
| `#/igris` | `/igris` | Captured, byte-identical |
| `#/contact` | `/contact` | +63 px at all viewports from the approved Staff Login line |
| `#/faculty-publications` | `/faculty/publications` → 307 `/` | Placeholder removed; no publications module |

**Visual parity result:** 45/45 comparisons passed; 42 byte-identical; 3 contact comparisons differ only by the approved Staff Login line; maximum mean pixel delta 25.01; zero `upgradedProblems`. The three `upgradedAbortedMedia` entries are the known legacy video range-request cancels, not broken playback.

**Interpretation:** parity is a continuity achievement, not a performance or UX achievement. The reference itself is heavy and old. A byte-identical page can still fail the owner’s performance and accessibility goals.

### 4.2 Current public route matrix

| Route | Status | Source now | Notes |
| --- | --- | --- | --- |
| `/` | PARTIAL | Legacy `HomeView` | Renders, but not CMS-driven; heavy images; two H1s |
| `/objectives` | VERIFIED | Legacy `ObjectivesView` | Real route, parity |
| `/about` | VERIFIED | 307 → `/objectives` | Redirect works |
| `/academics` | PARTIAL | 307 → `/objectives` | Semantically wrong destination |
| `/academics/calendar` | VERIFIED | Legacy `CalendarView` | External Drive/college links |
| `/faculty` | PARTIAL | Legacy `TeachingView` | `usePublishedFaculty=false`; DB faculty not shown |
| `/faculty/[slug]` | IMPLEMENTED | Published `faculty` | Synthetic profile only |
| `/faculty/technical-staff` | PARTIAL | Legacy staff markup | `usePublishedStaff=false` |
| `/faculty/publications` | MISSING | 307 → `/` | Legacy placeholder; no module |
| `/infrastructure` | VERIFIED | 307 → `/infrastructure/laboratories` | Redirect works |
| `/infrastructure/laboratories` | VERIFIED | Legacy `LaboratoriesView` | Parity |
| `/infrastructure/classrooms` | VERIFIED | Legacy `ClassroomsView` | Parity |
| `/infrastructure/library` | VERIFIED | Legacy `LibraryView` | Parity |
| `/infrastructure/seminar-hall` | VERIFIED | Legacy `SeminarView` | Parity |
| `/infrastructure/[slug]` | IMPLEMENTED | Published `facilities` | Synthetic facility only |
| `/placements` | PARTIAL | Legacy `PlacementsView` | Does not read `placement-reports`; unverified stats |
| `/placement-guide` | VERIFIED | Legacy placement guide | Parity |
| `/resources` | PARTIAL | Legacy `NotesView` | `usePublishedResources=false`; no detail route |
| `/events` | IMPLEMENTED | Published `events` | DB-only list; synthetic event |
| `/events/[slug]` | IMPLEMENTED | Published `events` | Event + Breadcrumb JSON-LD |
| `/gallery` | PARTIAL | Legacy grid + conditional DB albums | Synthetic album not listed; legacy 4 cards |
| `/gallery/[slug]` | IMPLEMENTED | Published `gallery-albums` | Synthetic album with 2 images, 0 videos |
| `/achievements` | IMPLEMENTED | Published `achievements` | Synthetic achievement |
| `/announcements` | IMPLEMENTED | Published `announcements` | 4 public records, including probe/synthetic |
| `/announcements/[slug]` | IMPLEMENTED | Published `announcements` | Detail works |
| `/contact` | VERIFIED | Legacy contact + Staff Login | Approved +63 px delta |
| `/igris` | BLOCKED | Legacy chat UI + disabled notice | No provider key; disabled |
| `/search` | IMPLEMENTED | Published collections via LIKE | Works; synthetic corpus |
| `/privacy` | VERIFIED | Static policy | Renders |
| `/accessibility` | VERIFIED | Static policy | Renders |
| `/pages/[slug]` | IMPLEMENTED | Published `pages` | Synthetic, not linked from nav |
| `/sitemap.xml` | PARTIAL | Generated | 0 URLs while indexing is off |
| `/robots.txt` | VERIFIED | Generated | `Disallow: /` while indexing is off |
| `/admin` | VERIFIED | Payload | Login redirect works |
| `/preview/[collection]/[id]` | VERIFIED | Payload + staff session | Anonymous 307 to login; staff sees draft |
| `/api/media/file/...` | PARTIAL | S3 + Payload route | Works; `private, no-store` |
| `/api/chat/stream` | BLOCKED | IGRIS | 503 disabled; protections verified |
| `/api/study/chat` | BLOCKED | IGRIS | 503 disabled; protections verified |

### 4.3 Crawl and metadata observations

The HTTP probe covered 31 route/redirect/API probes. Every public page returned the expected status; unknown routes returned a meaningful 404. The following are current facts, not opinions:

- **Two H1 elements on every public page.** `SiteHeader` renders `<h1>Department of CSIT</h1>` and each page/view adds its own H1. The 404 has one H1.
- **No JSON-LD on home or list routes.** JSON-LD exists only on detail routes: Person + BreadcrumbList (faculty), Event + BreadcrumbList (events), WebPage/WebSite (pages), ImageGallery (gallery album), Place (infrastructure).
- **Canonicals use `http://localhost:3000`.** The audit server was `http://localhost:3001`; `NEXT_PUBLIC_SITE_URL` is still the default. `SiteSettings.canonicalBaseUrl` exists but is not read by metadata, sitemap or robots.
- **Every public page sends `noindex, nofollow`.** `robots.txt` sends `Disallow: /`. `sitemap.xml` has zero URLs. This is correct for preview and a hard gate for production.
- **Sitemap coverage is wrong when enabled.** It includes `/about`, `/academics` and `/infrastructure`, which redirect, and omits `/objectives`, `/academics/calendar`, `/faculty/technical-staff`, `/placement-guide` and `/pages/[slug]`.
- **Open Graph metadata is limited.** Only faculty detail and event detail define `openGraph`. There are no per-page OG images or Twitter cards.
- **The `faculty-publications` placeholder is gone.** The legacy hash maps to `/faculty/publications`, which 307s to `/`. That is honest, but it is not parity and not a publications feature.

---

## 5. Content and CMS wiring

### 5.1 What the database actually contains

The development database is a synthetic fixture set, not departmental content:

| Table | Rows | Interpretation |
| --- | --- | --- |
| `users` | 7 | Four seeded roles plus historical synthetic test accounts |
| `media` | 8 | Synthetic images, one MP4, one PDF; 13,455 bytes in storage |
| `announcements` | 32 | 4 publicly visible (probe/synthetic), 27 drafts, 5 published versions |
| `faculty` | 2 | 1 public synthetic profile |
| `events` | 1 | 1 public synthetic event |
| `gallery_albums` | 1 | 1 published synthetic album; `listOnCampusGallery=false` |
| `achievements` | 1 | 1 public synthetic achievement |
| `facilities` | 1 | 1 public synthetic facility |
| `resources` | 1 | 1 public synthetic resource |
| `placement_reports` | 1 | Not read by `/placements` |
| `pages` | 1 | 1 synthetic page, not in navigation |
| `audit_logs` | 547 | Workflow transitions only |
| `payload_migrations` | 10 | Applied migrations |

There is no real faculty roster, no real notice, no real event album, no real placement report, no real syllabus/timetable and no real gallery archive in the database. The public site is a mix of legacy hard-coded copy and synthetic DB rows.

### 5.2 The CMS wiring gap

`SiteSettings` has four switches, all currently `false`:

| Switch | Controls | Current effect |
| --- | --- | --- |
| `usePublishedNews` | Home news rotator | Legacy hard-coded notices |
| `usePublishedFaculty` | `/faculty` directory | Legacy hard-coded teaching list |
| `usePublishedStaff` | `/faculty/technical-staff` | Legacy hard-coded staff list |
| `usePublishedResources` | `/resources` | Legacy hard-coded notes/resources |

In addition:

- `/placements` imports `PlacementsView` and does not call `getPublishedPlacementReports`. The `placement-reports` collection is effectively write-only from the public site’s perspective.
- `/faculty/[slug]`, `/events`, `/gallery/[slug]`, `/achievements`, `/announcements`, `/search`, `/infrastructure/[slug]` and `/pages/[slug]` are DB-backed.
- `/gallery` combines the legacy four album cards with DB albums only when `listOnCampusGallery=true`. The current synthetic album is public by direct URL but absent from the grid.
- A publisher can approve a notice and see it on `/announcements`, but the home page will not change until an admin enables `usePublishedNews` and the legacy layout can render the DB records.

**Consequence:** the “publish without a developer” requirement is **PARTIAL**. Notices, events, achievements, gallery albums and some detail pages work. The main home page, faculty directory, technical-staff directory, resources and placements do not yet reflect CMS edits. An owner who tests “change a notice on the home page” will conclude the CMS is broken even though the notice published correctly.

### 5.3 Synthetic records currently visible

The following are public at the audit commit:

- `/announcements`: “Probe 3 initial draft” and “Synthetic published notice (test data)”, plus two other probe records. One admin-published notice is expired and correctly hidden.
- `/events`: “Synthetic event album (test data)”.
- `/achievements`: “Synthetic achievement (test data)”.
- `/faculty/[slug]`: one synthetic faculty profile.
- `/infrastructure/[slug]`: one synthetic facility.
- `/gallery/[slug]`: “Synthetic campus album (test data)” with two images.
- `/pages/[slug]`: one synthetic page, not linked from navigation.

These are **not** acceptable production content. They must be removed or replaced during the real content import, and the import must be verified with a manifest before indexing is enabled.

### 5.4 Unverified institutional copy

The restored legacy copy still contains claims that AGENTS.md explicitly says must not be published without verification:

- Placement figures: “92%”, “20 LPA” and “720+” appear on the home page and `/placements` with no cohort, denominator, year or source. The 92% figure also has a known animation artifact in the legacy counter.
- Accreditation: “NAAC” and “NBA” appear on the home page; “Autonomous” appears repeatedly. No scope, program-level vs institution-level distinction, validity dates or source documents are shown.
- Contact and faculty emails mix `srindu.edu.in` and `sriindu.ac.in`; the department contact is a Gmail address. The audit did not guess which is correct.
- Faculty names, qualifications and designations are legacy copy, not verified records.

These are content-governance findings, not code defects. They block a credible public launch because the site presents them as fact.

---

## 6. Database and data model

### 6.1 Schema shape

The database is Payload-managed PostgreSQL with 51 tables in the public schema:

- **Core content tables:** `users`, `media`, `announcements`, `events`, `faculty`, `staff`, `gallery_albums`, `facilities`, `achievements`, `pages`, `resources`, `placement_reports`, `companies`, `academic_years`, `programs`, `regulations`, `subjects`.
- **Relationship/array tables:** `events_gallery`, `gallery_albums_items`, `gallery_albums_videos`, `facilities_features`, `facilities_photos`, `achievements_recipients`.
- **Workflow/version tables:** `_announcements_v`, `_events_v`, `_faculty_v`, `_gallery_albums_v`, `_pages_v`, `_resources_v`, `_staff_v`, `_achievements_v`, `_facilities_v`, `_placement_reports_v` plus child version tables.
- **Platform tables:** `payload_migrations`, `payload_preferences`, `payload_locked_documents`, `payload_kv`, `users_sessions`.
- **Application tables:** `audit_logs`, `igris_usage`, `igris_leases`, `upload_limits`, `site_settings`.

### 6.2 Integrity features

- 691 columns, 163 constraints, 427 indexes.
- Unique scoped slugs for public content; `legacySourceId` unique and read-only for idempotent imports.
- Foreign keys with explicit delete rules; `preventReferencedMediaDelete` returns 409 when a referenced media asset is deleted.
- Publishable collections carry `workflowStatus`, `publishedAt`, `createdBy`, `reviewNote` and Payload versions/drafts (max 20 per document).
- Audit logs are append-only through access rules; create/update/delete are denied to normal staff.
- UTC timestamps; institutional dates rendered in `Asia/Kolkata`.
- `placement_reports` stores eligible/placed/offers and derived percentage; the public page does not consume it yet.
- `igris_usage` and `igris_leases` provide atomic counters and concurrency leases; `upload_limits` provides an atomic per-staff upload counter.

### 6.3 Migrations and recovery

Ten migrations are applied, from `20261203_163225_initial` through `20261206_120000_video_media`. The migration chain has been replayed from empty and verified. The isolated restore rehearsal:

- created a throwaway PostgreSQL 17.12 cluster,
- migrated from empty,
- inserted a synthetic published faculty record with an image and one draft,
- dumped in custom format,
- restored into a second database,
- asserted the draft stayed draft, the published record still joined its approved public media, and the restored file matched the manifest SHA-256,
- passed in **2,523 ms**.

That is a genuine recovery test for the database and one media object. It is not a full object-store backup/restore, and no production backup destination or schedule exists.

### 6.4 Data risks

- **Synthetic content is public** (see §5.3).
- **No real content has been imported.** The dry-run manifest exists; the apply path has not been authorized.
- **Workflow concurrency is not proven.** Payload versions and document locks exist, but the audit did not find an explicit stale-version/conflict UI or test. Concurrent editors may overwrite each other’s saved changes; this needs a dedicated test before staff use.
- **Audit coverage is narrow.** Only workflow transitions are recorded; login, user/role changes, media approval, settings changes and deletions are not in the audit log.
- **Deleted records and media** are protected by reference checks, but a permanent-delete policy and dual-control procedure are not documented.

---

## 7. Media and storage

### 7.1 What works

- Uploads are staff-only, private by default and unapproved by default.
- The media collection accepts JPEG, PNG, WebP, AVIF, PDF and MP4; MIME is detected from bytes, not trusted from the client.
- Images are re-encoded with sharp; EXIF/GPS metadata is stripped; dimensions and checksum are stored.
- Image sizes are generated: thumbnail 400×400, card 800 wide, hero 1600 wide.
- Limits: 5 MB image/PDF, 25 MB video, 50 MP image, 30 uploads/minute/staff.
- Consent (`approved`/`pending`/`denied`) and visibility (`public`/`private`) are separate publisher-controlled fields.
- A publishable record cannot reference unapproved/private media; the publication gate checks every referenced media ID.
- Video cannot become public without an approved poster and a captions note; the album page renders a poster and creates the `<video>` only on play.
- The S3 adapter supports path-style addressing for Neon Object Storage; staff downloads use 60-second signed URLs.

### 7.2 What is not ready

- **Public delivery is not CDN-cached.** Public media is served through `/api/media/file/...` with `Cache-Control: private, no-store` and `X-Robots-Tag: noindex, nofollow`. That prevents edge/browser caching of public photos, videos and PDFs. It is safe for drafts but wrong for public assets.
- **Only 18 synthetic objects exist** (13,455 bytes). There is no real photo/video archive in storage, no media migration, no object-store backup and no full restore test.
- **Malware scanning is undefined.** MIME/signature checks and image re-encoding are not antivirus scanning. PDF and MP4 are accepted without a scanning policy.
- **The legacy media payload is still in the active tree.** `legacy/Assets` contains 70 tracked LFS files (51.42 MB); `public/Assets` is an untracked 51.42 MB copy served at runtime. The home page and gallery still point at raw `/Assets` files.
- **Legacy videos are raw MP4s** with no poster and no preload; the new CMS video path solves this only for newly uploaded media.

### 7.3 Storage layout and delivery

The logical key is `media/<uuid>.<ext>` in the `csit-media` bucket. The database stores provider, bucket, object key, MIME, bytes, checksum, dimensions, alt text, caption, credit, copyright, consent, visibility, processing status, uploader and approval metadata. This is the right shape. The gap is delivery and operationalization, not the model.

---

## 8. Admin portal summary

The detailed walkthrough is in [`ADMIN-PORTAL-AUDIT.md`](ADMIN-PORTAL-AUDIT.md). This section records the audit-level conclusions.

### 8.1 Verified

- Login, logout, invalid credentials, anonymous redirect and mobile login all work.
- Four role dashboards render; every role sees the same sidebar because `Users.access.admin = isActive`.
- Server-side authorization is real: editors cannot publish/archive/delete; faculty cannot create albums; anonymous signup is 403; faculty and anonymous see only published announcements; admin sees 27 drafts + 5 published versions.
- Gallery album create/edit/review/publish/archive/preview works for admin/publisher; editor can create a draft but cannot publish, archive or delete; faculty create is 403.
- Media list, single upload, bulk upload, consent/visibility fields, poster/captions fields and video publication gate are present.
- User create, role/status fields, disable account, lockout, audit log and Site Settings are present.
- Staff preview shows the draft with a clear “Staff preview — not public” banner and noindex.
- Disabled account login is rejected with a clear message; an existing disabled token loses `/api/users/me`, protected create and `/admin`, while published reads remain public.
- Lockout: 5 failed attempts return 401; the 6th and even the correct password while locked return 401 with the lockout message.

### 8.2 Problems

- **Every role sees every collection/global in the sidebar.** Server-side data is scoped, but the UI tells a faculty member they can open Users, Audit Logs and Site Settings. That is confusing and weakens the permission model’s clarity.
- **Password recovery is not functional.** `/admin/forgot` shows a generic “Email Sent” confirmation, but no email adapter is configured; the reset link is only written to the server console. Staff cannot self-recover.
- **Logout does not revoke the JWT.** The cookie is cleared, but the old token still returns 200 on `/api/users/me` when replayed via `Authorization` until the 8-hour expiry.
- **Read-only album form is unexplained.** Editors/faculty opening a published admin-created album see all fields populated and disabled, no Save, and only “Open staff preview”. There is no message saying “you do not own this record” or “ask a publisher”.
- **Faculty self-service is not verified end-to-end.** The `user` link on a faculty profile is publisher-only; no synthetic faculty profile is linked to the faculty account. The workflow exists in code but the full “faculty edits own profile → submits → publisher approves → public updates” path is not proven.
- **No review notification or queue.** A publisher must inspect each collection to find `in_review` items; there is no email, badge or dashboard queue.
- **Audit coverage is narrow.** Workflow transitions only; no login, role, media approval, settings or deletion events.
- **No bulk media approval.** A 10-photo album requires editing/approving each media row individually.
- **No MFA.** Privileged accounts have passwords only.
- **Unlock procedure is undocumented.** The lockout works; how an admin unlocks a locked account is not described or verified.

### 8.3 Admin verdict

**Usable for a trained editor/publisher pair on notices and gallery albums. Not yet a self-service staff portal.** The core workflow is solid; the surrounding usability, recovery and notification layers are incomplete.

---

## 9. IGRIS study assistant

### 9.1 What is verified

- Both routes (`/api/chat/stream`, `/api/study/chat`) are disabled when no provider key is configured and return **503** with a friendly JSON message.
- Wrong origin → **403**; wrong content type → **415**; oversized body → **413**; empty message → **400**; GET → **405**.
- The handler uses HMAC client fingerprints, Postgres atomic counters (`igris_usage`), concurrency leases (`igris_leases`), token budgets, timeouts, output caps and origin checks.
- The public site remains fully usable with IGRIS disabled; the `/igris` page explains the protected release is disabled.
- No chat transcripts are stored; usage is aggregate.

### 9.2 What is blocked or missing

- **Live answer quality, latency, cost and provider fallback are BLOCKED.** No `TOKENROUTER_API_KEY`; no live provider call; no spend cap verified against a real provider.
- **No approved corpus, retrieval or citations.** Phase B has not started. The UI’s sources area is not populated with real sources.
- **No grounding evaluation.** The 8B default model can state wrong facts; there is no “evidence missing” behaviour or official-policy separation.
- **Abuse tests are boundary tests, not load tests.** Rate/size/concurrency/spend-cap behaviour is verified against the local implementation and a loopback stub, not a live provider.

**Verdict:** Phase A protection is **VERIFIED**; the study assistant itself is **BLOCKED** and must not be marketed as available.

---

## 10. Security

### 10.1 Verified controls

| Control | Evidence |
| --- | --- |
| Session cookie | `payload-token`, `HttpOnly`, `SameSite=Lax`, 8-hour expiry |
| Lockout | 5 attempts, 10-minute lock; 6th and correct-while-locked rejected |
| Disabled accounts | Login 403; existing token loses `/api/users/me` 403, protected create 403, `/admin` 307; published reads stay 200 |
| Anonymous signup | 403 |
| Draft isolation | Faculty/anonymous see 4 published announcements; admin sees 27 drafts + 5 published versions |
| Role enforcement | Editor publish/archive/delete 403; faculty create album 403 |
| Security headers | CSP baseline, `nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy` |
| Private caching | Admin/preview/API `private, no-store` + `X-Robots-Tag` |
| Secrets | `.env` ignored; no tracked secret values found; TokenRouter key absent |
| Dependencies | 0 high/critical; 10 moderate (5 production) |

### 10.2 Open security findings

- **CSP is baseline only.** It sets `object-src`, `base-uri`, `form-action` and `frame-ancestors`, but no `default-src` or `script-src`. A staged nonce/hash-based CSP compatible with Next.js is still required.
- **No HSTS.** Correct until the final domain/HTTPS is confirmed; a production blocker after that.
- **Logout does not revoke the JWT.** Replayed token stays valid until expiry.
- **No MFA** for admin/publisher.
- **No edge/IP rate limiting or bot challenge** on login beyond the per-account lockout; distributed attempts are possible.
- **Moderate dependency advisories** remain, including the Payload PostgreSQL adapter’s migration tooling (`drizzle-kit`/`esbuild` chain). No compatible fix is currently applied.
- **No WAF/CDN layer** is configured in the application; Vercel may provide platform protections, but they are not documented or tested.

### 10.3 Security verdict

**No high or critical vulnerability was found in the tested paths.** The authorization model is a genuine improvement over the legacy site. The remaining items are production-hardening gaps, not evidence of a breach. The highest-risk items are password recovery, token revocation, MFA and the incomplete CSP.

---

## 11. Performance

### 11.1 Current measured payload

Measured on the local development server with Chromium; totals include development JavaScript, so compare **image bytes** with the legacy baseline.

| Route | Total | Images | Requests | Largest image |
| --- | --- | --- | --- | --- |
| `/` | 10,565 KiB | 6,487 KiB | 30 | `/Assets/Campus/Main Block.png` 2,641 KiB (eager) |
| `/gallery` | 11,654 KiB | 7,451 KiB | 38 | `/Assets/Gallery/2nd Csit Group Photo(M).jpeg` 2,023 KiB |
| `/faculty` | 5,462 KiB | 1,258 KiB | 31 | `/Assets/Faculty/Soujanya ma'am.png` 301 KiB |
| `/announcements` | 4,112 KiB | 49 KiB | 23 | — |

The home HTML has 9 `<img>` elements: 6 lazy, 1 eager, **0 with `width`, 0 with `height`, 0 with `srcset`**. The eager hero is 2,641 KiB. At a 4 Mbps link, that hero alone is roughly 5.3 seconds of transfer before protocol overhead, so the ≤2.5 s LCP target cannot be met.

The gallery has 16 `<img>` and 3 `<video>` elements in the current HTML; the largest images are 2,023 KiB and 1,187 KiB. The three legacy MP4s are 21.7 MB, 1.46 MB and 1.46 MB, served raw with no poster and no preload.

### 11.2 Caching and rendering

All public content routes that matter are `force-dynamic` (home, faculty, gallery, events, announcements, achievements, search, detail routes). The HTTP probe recorded `Cache-Control: no-store` on every public page. There is no ISR, no CDN cache and no static generation. The `revalidateContent` hooks call `revalidatePath`, but a `force-dynamic` route has no cached entry to revalidate.

This is a material architecture gap against AGENTS.md §6 (“server-rendered, cached”, “one visitor ≠ one DB connection”) and against the performance targets.

### 11.3 What the numbers mean

- The WP4 Lighthouse scores (home 0.85, faculty/gallery/placements/resources 1.00, events 0.98, search 0.92) were measured on a **different public implementation** before the 6 December restoration. They are historical evidence, not a current score.
- The current page weight is consistent with the legacy baseline, not with an optimized replacement. The upgrade has not yet delivered the performance outcome the owner asked for.
- A production build would reduce JavaScript weight, but it would not shrink the 2.64 MiB hero, the 6.49 MiB home image set or the 7.45 MiB gallery image set. Those are content-pipeline problems, not bundler problems.

**Performance verdict: FAILED for production readiness; current production-build measurement NOT RUN.** The fix is a media and caching work package, not a tuning exercise.

---

## 12. Accessibility and SEO

### 12.1 Accessibility

**Verified:** 14/14 axe route scans (WCAG 2.0/2.1/2.2 A and AA tags) report **zero serious or critical violations**. The fixes include the brand-link accessible name, the scrollable objectives region and six contrast corrections. Keyboard skip link, focusable main target and visible focus styles are present. The Staff Login line is keyboard reachable and axe-clean.

**Open:**

- **Two H1s per public page** (site header + page). This is an outline/AT issue, not an axe failure.
- **No manual screen-reader or assistive-technology session.** Axe is not proof of WCAG conformance.
- **Hero autoplay lacks a pause control.** The legacy hero advances every 5 seconds. CSS disables transitions under `prefers-reduced-motion`, but the JavaScript timer still advances the slides. There is no keyboard/touch pause button. This is a WCAG 2.2.2 risk.
- **Legacy videos lack captions/transcripts.** The new CMS video rule requires a captions note, but the three legacy videos are raw `/Assets` MP4s.
- **Two H1s and empty/duplicated landmarks** should be reviewed in the manual pass.

### 12.2 SEO

**Current state:** intentionally non-indexable. `robots.txt` is `Disallow: /`, every public page sends `noindex, nofollow`, and `sitemap.xml` is empty. Canonicals point at `http://localhost:3000`.

**When indexing is enabled:**

- The sitemap includes redirecting `/about`, `/academics`, `/infrastructure`.
- It omits `/objectives`, `/academics/calendar`, `/faculty/technical-staff`, `/placement-guide` and `/pages/[slug]`.
- It does include `/gallery`, `/events` and `/announcements` in the static list.
- The canonical origin comes from `NEXT_PUBLIC_SITE_URL`, not `SiteSettings.canonicalBaseUrl`.
- JSON-LD is absent on home/list pages; Organization/WebSite schema is not present site-wide.
- Open Graph images are absent except faculty/event details.

**SEO verdict: BLOCKED until the owner approves the domain, indexing is enabled deliberately, canonical/OG metadata is corrected and the sitemap route list is fixed.**

---

## 13. Testing, CI and operations

### 13.1 Test coverage recovered

| Suite | Result | Notes |
| --- | --- | --- |
| Vitest | 138/138, 19 files | Unit, integration, workflow, auth, media, IGRIS Postgres |
| Playwright | 44/44 | 31 static tests + generated axe cases; final run passed |
| axe | 14 route scans | Zero serious/critical |
| Auth checks | 35/35 | Four roles, cookie, logout, lockout, disabled account, draft isolation |
| Video checks | 25/25 | MP4 detection, poster/captions gate, range requests, playback |
| Storage round-trip | Passed | Private upload, signed download, SHA-256, publish |
| Visual parity | 45/45 | 42 byte-identical; 3 approved contact deltas |
| Interaction parity | 51/51 | News, hero, nav, filters, search, IGRIS composer, video, back-to-top |
| Migration replay | Passed | From empty |
| Restore rehearsal | Passed | 2,523 ms, draft state + media SHA-256 |
| Build/type/lint | Passed | Local production build, `tsc`, ESLint |

### 13.2 CI

`.github/workflows/wp2.yml` runs on pull requests and pushes to `upgrade/v2`. It provisions PostgreSQL 17, generates disposable secrets, runs `npm ci`, `npm audit --omit=dev --audit-level=high`, migrations twice, seed, lint, format check, typecheck, Vitest, build, Playwright, link check and Lighthouse. That is a good workflow.

**It has not run on GitHub because the branch has not been pushed.** Hosted CI, hosted Lighthouse and the link check are **NOT RUN** in this audit. The local equivalent passed, but the hosted environment (Neon vs local PostgreSQL, secrets, browser install, timing) is unverified.

### 13.3 Operations

- **Backups:** procedure and manifest format exist; an isolated rehearsal passed; no approved destination, schedule, encryption key or retention policy. A database dump alone is not a media backup.
- **Monitoring:** no uptime, error tracking, RUM, publish-failure alert, storage growth alert or Neon quota alert.
- **Incident response:** runbooks exist for IGRIS, publishing, gallery, backup/restore and handover; no on-call/owner escalation or incident log.
- **Staffing:** no named institutional admins, no two-admin recovery, no MFA, no documented handover acceptance.

---

## 14. Findings register

Severity: **Critical** = launch/security/data-loss blocker; **High** = material requirement gap, fix before launch; **Medium** = should fix before launch or explicitly accept; **Low** = improvement or documentation issue.

| ID | Severity | Area | Finding | Evidence | Disposition |
| --- | --- | --- | --- | --- | --- |
| AUD-01 | High | Content | Home news, faculty directory, technical staff, resources and placements are not CMS-driven; Site Settings switches are off and `/placements` ignores `placement-reports`. | `content-wiring.json`; `SiteSettings` row; `placements/page.tsx`; screenshots | Decide: wire now or formally defer with owner sign-off |
| AUD-02 | High | Content | Synthetic/probe records are publicly visible on announcements, events, achievements, faculty, facilities, gallery detail and pages. | Public API counts; `admin-detail.json`; screenshots | Purge/replace before launch; add a production-content gate |
| AUD-03 | Medium | Content | Gallery index lists legacy cards plus DB albums only when `listOnCampusGallery=true`; the synthetic album is public by direct URL but absent from the grid. | `/gallery` HTML; album detail; `gallery/page.tsx` | Define one gallery source of truth and a migration rule |
| AUD-04 | Medium | Content | “92%”, “20 LPA” and “720+” placement claims are hardcoded, duplicated and unverified; no cohort/denominator/source. | Home/placements HTML; WP0 audit | Verify or withhold; compute home stats from `placement_reports` |
| AUD-05 | Medium | Content | Contact and faculty emails mix `srindu.edu.in` and `sriindu.ac.in`; department contact is Gmail; no confirmed domain. | `/faculty`, `/contact` HTML | Department confirmation; do not auto-correct |
| AUD-06 | Medium | Content | NAAC/NBA/Autonomous claims appear without scope, validity dates or source documents. | Home HTML; AGENTS.md §12 | Verify or mark unverified/draft |
| AUD-07 | Low | Content | `faculty-publications` placeholder is a 307 to `/`; no publications module. | `LegacyHashRedirect`; HTTP probe | Document as deferred; remove from nav expectations |
| AUD-08 | Low | Routing | `/academics` redirects to `/objectives`, not an academics hub or calendar. | `next.config.ts`; HTTP probe | Point to `/academics/calendar` or a real hub |
| AUD-09 | Low | Routing | Legacy hash redirect is client-side and only runs on `/`; no server redirect possible for hashes. | `LegacyHashRedirect.tsx` | Monitor old links; keep allowlist |
| AUD-10 | High | Architecture | Public routes are `force-dynamic` and return `Cache-Control: no-store`; no ISR/CDN caching; revalidation hooks have no cache to act on. | Page sources; `http-probe.json` | Introduce ISR/static generation and a CDN cache policy |
| AUD-11 | High | Performance | Legacy media remains in the active tree and is served raw: 51.42 MB in `legacy/Assets`, 51.42 MB in `public/Assets`; home 6.49 MiB images, 2.64 MiB eager hero; gallery 7.45 MiB; no `srcset`/dimensions. | `page-weight.json`; `git ls-files`; home/gallery HTML | Migrate to storage, generate responsive variants, remove from active tree |
| AUD-12 | Medium | Deployment | `public/Assets` is gitignored and generated by `parity:sync`, but `build` is only `next build`; a clean deploy without the sync will 404 legacy images. | `package.json`; `.gitignore`; sync script header | Add a prebuild step or commit optimized assets |
| AUD-13 | Medium | Performance | WP4 Lighthouse scores predate the 6 December restoration; no current production-build Lighthouse run exists. | WP4 evidence; restoration entry in `PROJECT_STATUS.md` | Re-measure current build; do not cite stale scores |
| AUD-14 | Medium | Performance | Next image optimizer allowlist excludes `/Assets/**`; legacy images bypass optimization. | `next.config.ts` `localPatterns` | Route legacy images through the optimizer or pre-generate variants |
| AUD-15 | Medium | SEO | Sitemap includes redirecting routes and omits real routes when indexing is enabled. | `src/app/sitemap.ts` | Correct the static route list; add a test |
| AUD-16 | Medium | SEO | Canonical origin comes only from `NEXT_PUBLIC_SITE_URL`; `SiteSettings.canonicalBaseUrl` is unused; current canonicals are localhost. | `layout.tsx`, `sitemap.ts`, `SiteSettings.ts` | Single origin source; fail build if unset in production |
| AUD-17 | Medium | SEO | Indexing is intentionally disabled: robots `Disallow: /`, all pages `noindex`, empty sitemap. | `robots.txt`; HTTP probe | Production gate: domain + `ALLOW_INDEXING=true` + verification |
| AUD-18 | Medium | Accessibility/SEO | Every public page has two H1s; list/home routes have no JSON-LD. | HTTP probe; `SiteHeader`; `PageHeader` | One H1 per page; add WebSite/Organization schema |
| AUD-19 | Low | SEO | Open Graph metadata limited to faculty/event detail; no per-page OG images or Twitter cards. | Source scan | Add approved OG image strategy |
| AUD-20 | High | Admin | Every active staff role sees every collection/global in the sidebar because `Users.access.admin = isActive`. | Four role screenshots; `Users.ts` | Scope admin nav by role; keep server checks |
| AUD-21 | High | Admin | Password recovery is non-functional: generic “Email Sent” with no email adapter; reset link only in server console. | `media-bulk-probe.json`; `payload.config.ts`; no email adapter | Configure transactional email or document manual reset |
| AUD-22 | Medium | Security | Logout clears the cookie but does not revoke the JWT; replayed token still returns 200 on `/api/users/me` until 8-hour expiry. | `http-probe.json` auth.logout | Add server-side revocation/session table; shorten expiry |
| AUD-23 | Medium | Security | No MFA for admin/publisher; no documented contingency. | `Users.ts`; role screens | Enable MFA or document compensating controls |
| AUD-24 | Medium | Admin UX | Editor/faculty opening a published admin-created album see a fully populated, all-disabled form with no Save and no explanation. | `42-editor-album-edit.png`; `42-faculty-album-edit.png`; `admin-detail.json` | Add read-only explanation and next-step guidance |
| AUD-25 | Medium | Admin | Faculty self-service profile path is not verified end-to-end; `user` link is publisher-only; no linked synthetic profile. | `Faculty.ts`; `auth-boundary.json` | Create a linked fixture and run the full workflow |
| AUD-26 | Medium | Admin | No review notification or pending-review queue; publishers must poll collections. | Dashboard screenshots; no email adapter | Add dashboard queue and email/in-app notification |
| AUD-27 | Medium | Admin | Audit log records workflow transitions only; no login, role, media approval, settings or deletion events. | `auditWorkflowChange.ts`; audit list | Expand audit coverage for security-relevant actions |
| AUD-28 | Low | Admin | No bulk media approval; each asset must be edited/approved individually. | Media list; workflow | Add bulk approve for publishers |
| AUD-29 | Low | Admin | Lockout works but the unlock procedure/admin UI is not documented or verified. | `Users.ts`; auth probe | Document and test unlock |
| AUD-30 | Low | Admin | User create form role/status fields lack permission explanations; over-granting risk. | `36-admin-user-create.png`; `Users.ts` | Add role descriptions and least-privilege defaults |
| AUD-31 | Low | Admin | Dashboard has no quick actions, pending counts or onboarding. | Dashboard screenshots | Add a staff landing panel |
| AUD-32 | High | Media | Public media is delivered with `Cache-Control: private, no-store`; no CDN/immutable caching for public photos, videos or PDFs. | `media-inventory.json` | Separate public delivery from private drafts; add CDN |
| AUD-33 | Medium | Media | Only synthetic objects exist; no real media migration, object-store backup or full restore test. | `storage-inventory.json`; backup runbook | Plan media migration and full restore |
| AUD-34 | Medium | Media | Malware scanning policy undefined; MIME/signature checks and sharp re-encode only. | `Media.ts` | Define AV/document scanning policy |
| AUD-35 | Low | Media | Legacy gallery videos are raw MP4s with no poster/preload; new CMS videos require poster/captions. | `/gallery` HTML; video probe | Replace with CMS video pipeline |
| AUD-36 | Medium | IGRIS | IGRIS is disabled and has no provider key; live quality, latency, cost and fallback are unverified. | `http-probe.json` igris; `.env` | Owner: enable after key + evaluation |
| AUD-37 | Medium | IGRIS | No approved corpus, retrieval, citations or Phase B; sources UI not populated. | IGRIS source; runbook | Phase B when core CMS is stable |
| AUD-38 | High | Security | CSP lacks `default-src`/`script-src`; no HSTS yet. | Response headers; `next.config.ts` | Staged nonce/hash CSP; HSTS after domain |
| AUD-39 | Medium | Security | 10 moderate advisories (5 production), 0 high/critical; Payload/drizzle-kit/esbuild chain. | `npm audit` 7 Dec 2026 | Review/update or record accepted risk |
| AUD-40 | Medium | Security | No edge/IP login rate limiting or bot challenge beyond per-account lockout. | `Users.ts`; no middleware/WAF | Add edge limits/bot challenge |
| AUD-41 | Low | Security | No documented WAF/CDN platform protection; Vercel defaults unverified. | Deployment config | Document platform controls |
| AUD-42 | Low | Security | Secrets hygiene is good: `.env` ignored, no tracked values, TokenRouter key absent. | Secret scan; git status | Rotate if the key was ever shared |
| AUD-43 | High | Operations | No approved backup destination, schedule, encryption key or retention; only a rehearsal. | Backup runbook; PROJECT_STATUS | Owner approves destination; schedule and test |
| AUD-44 | High | Operations | No monitoring/alerting/RUM/uptime or publish-failure alerts. | Repository/config scan | Add privacy-safe monitoring and alerts |
| AUD-45 | Medium | CI | Hosted CI/Lighthouse/link check not run because the branch is not pushed. | Workflow; no hosted run | Push to a private remote or run approved CI |
| AUD-46 | Medium | Migration | Real content/media import not executed; dry-run manifest only; public DB is synthetic. | `docs/migration`; DB inventory | Authorize import; verify manifest/dry-run |
| AUD-47 | Medium | Accessibility | No manual screen-reader/AT session; axe is not proof of WCAG conformance. | Evidence README | Schedule manual AT review |
| AUD-48 | Low | Accessibility | Hero autoplay advances every 5 s; no pause button; reduced-motion only disables CSS transitions. | `LegacyRuntime.tsx`; CSS | Add keyboard/touch pause; stop timer under reduced motion |
| AUD-49 | Low | Accessibility | Legacy videos lack captions/transcripts. | `/gallery` HTML | Add captions or replace with CMS media |
| AUD-50 | Low | Documentation | README/architecture doc are stale: test counts, WP status, migration count and 0.89 Lighthouse. | `README.md`; `docs/architecture/overview.md` | Refresh after audit |
| AUD-51 | Low | Environment | Local Node 22.23.2 is below the project engine `>=22.23.5`; builds passed but the mismatch is a reproducibility risk. | `package.json`; `node -v` | Use the pinned engine locally and in CI |
| AUD-52 | Low | Documentation | Audit evidence contains internal operational details in a repo that may be public. | `docs/audit/` | Owner decides private location/redaction |

### 14.1 Findings by severity

| Severity | Count | IDs |
| --- | --- | --- |
| Critical | 0 | — |
| High | 10 | AUD-01, AUD-02, AUD-10, AUD-11, AUD-20, AUD-21, AUD-32, AUD-38, AUD-43, AUD-44 |
| Medium | 26 | AUD-03–06, AUD-12–18, AUD-22–27, AUD-33, AUD-34, AUD-36, AUD-37, AUD-39, AUD-40, AUD-45–47 |
| Low | 16 | AUD-07–09, AUD-19, AUD-28–31, AUD-35, AUD-41, AUD-42, AUD-48–52 |

The register is intentionally conservative: no “critical” label is used for a documentation gap or a stale score. The public performance and content gaps are “High” because they block the owner’s stated outcomes, not because the site is insecure.

---

## 15. Owner acceptance checklist

Use this as the sign-off sheet. Each item needs a named owner and a recorded decision. “Accepted” means the owner understands the limitation and accepts it for the stated phase; it does not mean the finding is fixed.

### 15.1 Launch-blocking decisions

- [ ] **Final public domain** — college domain or Vercel domain; canonical/OG origin and redirects.
- [ ] **Vercel plan/eligibility** — Hobby vs Pro/org; departmental site eligibility and budget.
- [ ] **Monthly budget** — Neon, storage, AI, email, monitoring; card/billing availability.
- [ ] **Content approver** — who signs off published notices, faculty records, placements and accreditation claims.
- [ ] **Two institutional admins** — named primary and recovery admin; handover and two-admin recovery tested.
- [ ] **Transactional email** — provider, sender identity, monitored mailbox; password recovery and review notifications.
- [ ] **MFA** — enable for admin/publisher, or approve a documented compensating control.
- [ ] **Backup destination and retention** — encrypted location, schedule, restore test cadence and owner.
- [ ] **CDN/media delivery** — public media caching, signed drafts, transformation path and quota.
- [ ] **Malware scanning policy** — documents/video scanning or explicit acceptance.
- [ ] **Real content import authorization** — who approves the manifest, which records/media, and the rollback plan.
- [ ] **Media consent/rights** — staff photos, student/event photos, external videos, alumni content.
- [ ] **IGRIS Phase B** — whether to enable, corpus ownership, provider budget and evaluation.
- [ ] **Indexing** — `ALLOW_INDEXING=true` only after domain/content/SEO verification.
- [ ] **Cutover window and rollback** — maintenance window, old-site archive, DNS/TLS, monitoring.
- [ ] **Staff acceptance** — editor/publisher complete the notice and gallery exercises unaided.
- [ ] **Public design decision** — accept legacy parity or commission a redesign; do not leave this implicit.

### 15.2 Engineering acceptance

- [ ] **Performance gate** — current production-build Lighthouse on representative routes; hero ≤200 KB mobile; initial transfer ≤1 MB; LCP ≤2.5 s p75 where field data exists.
- [ ] **Caching gate** — public routes cached; admin/preview/API private; revalidation verified.
- [ ] **Media gate** — real media in object storage, responsive variants, dimensions/srcset, EXIF stripped, CDN headers, no media in active Git tree.
- [ ] **Content gate** — no synthetic/probe records public; approved inventory imported; unverified claims withheld.
- [ ] **SEO gate** — canonical origin, sitemap coverage, robots, JSON-LD, one H1, OG images, 404.
- [ ] **Security gate** — full CSP, HSTS, MFA, token revocation, dependency review, rate limits, headers verified on the deployed origin.
- [ ] **Accessibility gate** — axe plus manual keyboard/screen-reader pass; hero pause; captions; reduced motion.
- [ ] **Operations gate** — backups scheduled and restored; monitoring/alerts; runbooks; incident contact.
- [ ] **Workflow gate** — five AGENTS.md §9 acceptance workflows PASSED on preview, including negative/authorization tests.
- [ ] **Documentation gate** — README, architecture, ADRs, runbooks and handover match the deployed system.

### 15.3 Sign-off

| Role | Name | Decision | Date |
| --- | --- | --- | --- |
| Department owner / HOD | | | |
| Technical admin | | | |
| Publisher | | | |
| Editor/coordinator | | | |
| College IT/security (if applicable) | | | |

---

## 16. Recommended remediation order

### P0 — before any public launch

1. **Remove synthetic public records** and complete an approved content import with a manifest; verify no drafts or probe records leak.
2. **Fix the public media payload**: move legacy images to storage, generate responsive WebP/AVIF variants, set dimensions/srcset, make the hero ≤200 KB on mobile, remove `public/Assets` from the deployment path, and re-measure a production build.
3. **Add caching**: replace blanket `force-dynamic` with static/ISR where possible, keep admin/preview/API private, and verify revalidation and CDN headers.
4. **Set the production origin and indexing**: `NEXT_PUBLIC_SITE_URL`, canonical/OG, sitemap route list, `ALLOW_INDEXING=true`, robots, Search Console verification.
5. **Operationalize email, MFA and recovery**: transactional email, password reset, review notifications, MFA for privileged accounts, token revocation.
6. **Backups and monitoring**: approved destination/schedule, full media restore test, uptime/error/RUM/publish-failure alerts.
7. **Security hardening**: full CSP, HSTS, dependency review, login rate limits/bot challenge.

### P1 — before staff self-service

8. Wire or formally defer home/faculty/staff/resources/placements CMS content.
9. Scope the admin sidebar by role; explain read-only album states; add a pending-review queue and bulk media approval.
10. Verify the full faculty self-service workflow with a linked fixture.
11. Fix two H1s, add list/home JSON-LD, hero pause/reduced motion, legacy video captions.
12. Refresh README/architecture and run a manual AT review.

### P2 — after launch

13. IGRIS Phase B with an approved corpus, citations and evaluation.
14. Redesign/UX modernization if the owner does not accept legacy parity.
15. Advanced search, publications, research/MoU/alumni/accreditation modules with verified content.

---

## 17. Limitations and open questions

- No real staff, student or departmental data was used.
- No manual assistive-technology session was performed.
- No hosted CI, hosted Lighthouse, DNS/TLS or production deployment was tested.
- No live IGRIS provider call was made.
- No real content migration was executed.
- The current production-build performance is unknown; the dev-mode image weights are the reliable signal.
- The owner has not approved the domain, Vercel plan, budget, named admins, email service, backup destination, CDN, MFA or cutover window.

**Bottom line:** the platform is worth keeping and finishing. It is not ready to be the public department site. The gap is concentrated in media/performance, content migration, caching and production operations — all fixable, none of them a reason to restart the architecture.
