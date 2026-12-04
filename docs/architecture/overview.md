# Architecture overview (WP2–WP4)

**Status:** WP2 spike, WP3 content model and WP4 public routes, 5 December 2026. This
document describes what exists on `upgrade/v2`; it is not a production readiness
statement. The CMS/auth/storage decision is recorded in `docs/adr/0001-wp2-cms.md`.

## 1. Scope

WP2 proves the foundation: one Next.js application with an embedded Payload CMS, Neon
PostgreSQL, server-enforced staff roles, draft/review/publish/archive, media handling and
a small public site that reads only published content. WP3 adds the content data model,
the hardened media pipeline, synthetic seed data, a from-empty migration replay and a
dry-run legacy importer with a manifest. WP4 adds the public route set, published-only
projections, real URLs for the legacy hash views, SEO metadata, JSON-LD and an
accessibility-tested shell. The legacy site remains untouched in `legacy/`. Real content
migration, admin workflow UI, caching and IGRIS are later work.

## 2. Runtime topology

```text
Visitor ──► Next.js public routes ──► server-only content helpers ──► Neon PostgreSQL
                                          (published projections)         (pooled URL)

Staff ────► /admin (Payload) ────────► access rules + workflow hooks ──► Neon PostgreSQL
                │                              │
                └──► /api (REST/GraphQL)       └──► audit log (append-only)

Staff ────► media upload ──► 5 MB / MIME checks ──► private S3-compatible bucket
                                                       │
                                          authenticated: 60 s signed URL
                                          public: only approved + public assets
```

One deployment serves the public site, admin UI, API and media routes. There is no
separate Express service, queue, Redis or microservice. Migrations use the direct Neon
connection; runtime uses the pooled connection.

## 3. Main components

| Path                                    | Responsibility                                                                                                                                                                                                                  |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/(public)/`                     | Server-rendered public routes: home, about, faculty, academics, infrastructure, placements, resources, events, gallery, achievements, announcements, search, contact, policies, IGRIS placeholder and generic pages             |
| `src/components/public/`                | Shared public presentation: breadcrumbs, page headers, empty states, media image, rich text, JSON-LD and the legacy hash redirect                                                                                               |
| `src/lib/media.ts`, `src/lib/format.ts` | Media URL/alt/dimension helpers and date/number formatting                                                                                                                                                                      |
| `src/app/(payload)/`                    | Payload admin, REST and GraphQL route handlers                                                                                                                                                                                  |
| `src/server/content.ts`                 | Server-only public queries with `overrideAccess: false`                                                                                                                                                                         |
| `src/collections/`                      | Content collections: users, media, faculty, staff, announcements, events, pages, achievements, resources, gallery albums, facilities, placement reports, academic years, programs, regulations, subjects, companies, audit logs |
| `src/globals/SiteSettings.ts`           | Department/college display settings                                                                                                                                                                                             |
| `src/access/index.ts`                   | Collection and field access rules                                                                                                                                                                                               |
| `src/lib/roles.ts`                      | Role and active-account predicates                                                                                                                                                                                              |
| `src/payload/collections/workflow.ts`   | Shared workflow fields, access, validation and publish guards                                                                                                                                                                   |
| `src/payload/hooks/`                    | Workflow guard, audit trail, ownership, referenced-media delete guard                                                                                                                                                           |
| `src/payload.config.ts`                 | Payload, Neon adapter, S3 adapter, CORS/CSRF and admin config                                                                                                                                                                   |
| `db/migrations/`                        | Versioned schema migrations (the schema source of truth)                                                                                                                                                                        |
| `db/seeds/seed.ts`                      | Synthetic users, media and WP2/WP3 content fixtures                                                                                                                                                                             |
| `scripts/migrate-legacy/`               | Dry-run legacy parser, manifest generator and guarded importer                                                                                                                                                                  |
| `scripts/replay-migration.ts`           | Throwaway-database replay: migrate, seed, verify, integration tests                                                                                                                                                             |
| `tests/`                                | Unit, integration and Playwright/axe suites                                                                                                                                                                                     |
| `legacy/`                               | Original static site, API handlers and media, preserved unchanged                                                                                                                                                               |

## 4. Data and access boundaries

Public pages never query the database directly. They call `src/server/content.ts`, which
imports `server-only`, uses the Payload Local API with `overrideAccess: false`, and
returns empty sections on failure rather than exposing an error page. Payload's
collection access rules are therefore the single public projection.

| Collection                                     | Public read                                                          | Staff write                                                                        |
| ---------------------------------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Announcements                                  | Published, workflow-published, publish time reached, not expired     | Editor owns drafts; publisher/admin approves                                       |
| Faculty                                        | Published profiles; public email only when approved                  | Faculty owns linked profile; editor owns created records; publisher/admin approves |
| Staff                                          | Published, workflow-published, verified; email only when approved    | Publisher/admin manages; verification is publisher-only                            |
| Events                                         | Published, including future events; drafts stay private              | Editor owns drafts; publisher/admin approves                                       |
| Media                                          | `visibility = public` **and** `consentStatus = approved`             | Staff upload; publisher controls consent/visibility; admin deletes                 |
| Resources                                      | Published, workflow-published, verified source, publish time reached | Editor drafts; publisher verifies the source and approves                          |
| GalleryAlbums                                  | Published and workflow-published                                     | Editor drafts; publisher approves                                                  |
| Facilities                                     | Published and workflow-published                                     | Editor drafts; publisher approves                                                  |
| PlacementReports                               | Published, workflow-published and verified                           | Publisher/admin only; percentage is derived from unique placed / eligible          |
| Achievements                                   | Published, workflow-published and verified                           | Editor drafts; publisher verifies evidence and approves                            |
| Pages                                          | Published and workflow-published                                     | Editor drafts; publisher approves                                                  |
| AcademicYears, Programs, Regulations, Subjects | Public reference data                                                | Publisher creates/updates; admin deletes                                           |
| Companies                                      | Verified recruiter relationships only                                | Publisher creates/updates; admin deletes                                           |
| Users                                          | None                                                                 | Admin creates/updates; self-read; disabled accounts denied                         |
| AuditLogs                                      | None                                                                 | Admin read only; API create/update/delete denied                                   |
| SiteSettings                                   | Global read                                                          | Admin/publisher update                                                             |

Faculty publication requires a verified record. Announcement and event reads apply
publish/expiry/start-date predicates in SQL, not in the browser. The public REST API uses
the same access rules; the E2E suite verifies that drafts are absent.

## 5. Roles and workflow

```text
DRAFT ──► IN_REVIEW ──► PUBLISHED ──► ARCHIVED
  ▲            │             │            │
  └─ REJECTED ◄┘             └─ edit creates a draft revision;
                                the published version stays live
```

- `admin`: accounts, roles, deletion, audit read, publish/archive.
- `publisher` (HOD): publish/archive, consent/visibility, faculty verification.
- `editor` (coordinator): create/edit own drafts, submit for review.
- `faculty`: edit only the profile linked to their account; cannot publish.

`enforceWorkflow` runs before every change, including Local API calls. It rejects
publishing or archiving by a non-publisher and keeps non-publisher edits as drafts.
`auditWorkflowChange` appends publish/archive/submit/reject transitions to `audit_logs`.
Payload versions retain up to 20 revisions per document.

Authentication is Payload's email/password session with an eight-hour token, five login
attempts and a ten-minute lock. Accounts are invite-only. Disabled accounts are denied at
login and on every request because access checks evaluate the current user status.

## 6. Media

- Upload limit: 5 MB; allowed types: JPEG, PNG, WebP, AVIF, PDF; SVG/HTML refused.
- Type is detected from magic bytes, not the client MIME/extension. Images are
  re-encoded with sharp, which strips EXIF/GPS metadata, applies camera orientation and
  enforces a 50 MP / 12,000 px budget. PDFs bypass image processing.
- Filename: random UUID; original filename, checksum, dimensions and uploader stored as
  metadata.
- Variants: 400x400 thumbnail, 800 px card, 1600 px hero; alt text required.
- Default state: private and consent-pending. Publisher approval is required before
  public delivery.
- Storage: local `media/` when `S3_BUCKET` is empty; otherwise the S3 adapter with the
  `media` prefix and `signedDownloads` for authenticated staff.
- Deletion is refused while another record references the asset.

The loopback S3 test verified private upload, anonymous denial, a 60-second signed
redirect, SHA-256 equality and public delivery after approval. Integration tests verify
magic-byte rejection of a spoofed file and that EXIF metadata is absent after upload. A
real provider, CDN, signed-URL expiry enforcement and malware scanning are still
unverified.

## 7. Rendering, caching and indexing

- Public content routes are server components and dynamic; the home route is
  `force-dynamic`, and the build marks the database-backed routes dynamic. Static
  informational pages (privacy, accessibility, IGRIS placeholder, robots and sitemap)
  are prerendered. Publishing is visible on the next request without a build.
- WP4 adds per-route canonical URLs, a published-only sitemap, accurate JSON-LD where
  verified data exists (Organization/WebSite, Person, Event, BreadcrumbList) and an
  allowlisted client map for every legacy hash view.
- Meaningful content is server-rendered: the home notice and faculty directory remain
  visible with JavaScript disabled. The only public client component is the legacy hash
  redirect.
- Images use `next/image` with explicit dimensions, responsive `sizes`, lazy loading by
  default and `preload` on the first above-the-fold image. Next.js 16 deprecated the
  `priority` prop; use `preload`.
- No ISR, cache tags or `revalidatePath` yet. WP5 adds targeted revalidation after
  publish/archive and measures cache behavior.
- `/admin` and `/api` send `Cache-Control: private, no-store` and `X-Robots-Tag`.
- `ALLOW_INDEXING` defaults to false. Until it is `true`, `robots.txt` disallows all
  crawling and `sitemap.xml` is empty. Preview deployments must keep it false.
- Security headers currently include `X-Content-Type-Options`, `Referrer-Policy`,
  `X-Frame-Options` and `Permissions-Policy`. CSP and HSTS are later work.
- Payload CORS and CSRF allow only `SITE_ORIGIN`/`NEXT_PUBLIC_SITE_URL`.
- Payload's `withPayload` wrapper adds `Accept-CH`/`Critical-CH:
Sec-CH-Prefers-Color-Scheme` for the admin theme. Chrome therefore retries the first
  navigation per origin once (a same-URL 307). Measured warm cost is about 0.5 s; repeat
  navigation does not redirect. The first request after `next start` was about 4.3 s
  before the server and Neon connection were warm. WP7 owns cold-start and edge tuning.

## 8. Environment and operations

Required runtime variables: `DATABASE_URL` (pooled), `PAYLOAD_SECRET` and
`NEXT_PUBLIC_SITE_URL`. Migrations also need `DATABASE_URL_UNPOOLED`. Storage variables
are optional and must be set together. `SEED_PASSWORD` is only for synthetic local/CI
fixtures. See `.env.example`.

Commands:

```bash
npm run db:check          # pooled and direct connectivity
npm run migrate           # apply committed migrations on the direct URL
npm run verify:migration  # tables, storage columns and migration batches
npm run verify:fresh      # throwaway DB: migrate, seed, verify, integration tests
npm run seed              # synthetic fixture data only
npm run migrate:legacy:check  # parser self-check against the legacy HTML
npm run migrate:legacy    # dry-run manifest; no database writes
npm run lint && npm run typecheck && npm test
npm run build
npm run test:e2e          # needs a running server and seeded database
npm run link-check
npm run lhci
npm run verify:storage    # needs a seeded DB and an S3-compatible test bucket
```

`npm run verify:fresh` creates a uniquely named throwaway database on the configured
Neon project, runs every migration from empty, seeds synthetic data, verifies the schema,
runs the integration suite and drops the database. It requires
`ALLOW_REPLAY_DATABASE=true` and refuses production-looking URLs.

`npm run migrate:legacy` is dry-run only. `--apply` is guarded and refuses the temporary
Claimable Neon project; see `docs/migration/runbook.md`.

`npm run verify:storage` leaves a synthetic fixture in the test bucket/database. Do not
point it at production. The S3 emulator used for the spike is not a committed dependency;
the check runs against any configured private S3-compatible bucket.

## 9. CI

`.github/workflows/wp2.yml` uses a disposable PostgreSQL 17 service, generates fixture
secrets, runs migrations twice, verifies the schema, seeds, then runs lint, typecheck,
Vitest, build, Playwright, link checking and the WP4 Lighthouse suite. The workflow has
not run on GitHub because `upgrade/v2` is local; every step has been reproduced locally
on Node 22.23.5. Pushing the branch is owner-gated.

`npm run lhci:wp4` uses `lighthouserc.wp4.json`, which starts `next start` and measures
the cold first request. `lighthouserc.wp4-warm.json` is for local reproduction against a
server already listening on port 3000; it records the warm measurement used in the WP4
gate report. Both write JSON/HTML evidence under `docs/audit/evidence/`; those folders
are ignored by Git and can be regenerated from the committed configs.

## 10. Known limits and next work

- WP4 adds public routes for every legacy view, the legacy hash map, search,
  published-only SEO metadata and the accessibility-tested shell. WP5 adds the staff
  workflow UI, targeted revalidation and the five acceptance workflows.
- Content is synthetic. The importer parses the real legacy HTML and records every item
  in `docs/migration/manifest.csv`, but real content has not been written anywhere.
  Applying it requires a durable Neon project and explicit owner approval; media bytes
  stay unuploaded until a provider and consent records are approved.
- No production object storage, CDN, live signed-URL expiry test or quota check.
- No MFA, staff recovery, email delivery or least-privilege database roles.
- No CSP/HSTS, upload rate limiting or malware scanning. EXIF/GPS stripping is verified
  for uploaded images.
- No caching/revalidation, no field-data performance claims and no IGRIS integration.
- Warm Lighthouse runs on synthetic data: performance 0.90–1.00, accessibility 1.00,
  best practices 1.00. The cold run scored home 0.85 and academics 0.84 because of
  first-request server/Neon warm-up; the warm rerun passes. These are local lab runs,
  not CrUX field data.
- Lighthouse SEO is 0.69 on the preview because indexing is deliberately disabled; this
  is not a production SEO result.
- Manual keyboard and screen-reader passes, INP measurement and authorized load/abuse
  testing remain outstanding.
