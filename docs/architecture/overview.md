# WP2 architecture overview

**Status:** WP2 spike, 4 December 2026. This document describes what exists on
`upgrade/v2`; it is not a production readiness statement. The CMS/auth/storage decision is
recorded in `docs/adr/0001-wp2-cms.md`.

## 1. Scope

WP2 proves the foundation: one Next.js application with an embedded Payload CMS, Neon
PostgreSQL, server-enforced staff roles, draft/review/publish/archive, media handling and
a small public site that reads only published content. The legacy site remains untouched
in `legacy/`. Full route parity, content migration, caching and IGRIS are later work.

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

| Path                          | Responsibility                                                                                     |
| ----------------------------- | -------------------------------------------------------------------------------------------------- |
| `src/app/(public)/`           | Server-rendered public pages: home, about, faculty, announcements, contact, privacy, accessibility |
| `src/app/(payload)/`          | Payload admin, REST and GraphQL route handlers                                                     |
| `src/server/content.ts`       | Server-only public queries with `overrideAccess: false`                                            |
| `src/collections/`            | Users, Media, Faculty, Announcements, Events and AuditLogs                                         |
| `src/globals/SiteSettings.ts` | Department/college display settings                                                                |
| `src/access/index.ts`         | Collection and field access rules                                                                  |
| `src/lib/roles.ts`            | Role and active-account predicates                                                                 |
| `src/payload/hooks/`          | Workflow guard, audit trail, ownership, referenced-media delete guard                              |
| `src/payload.config.ts`       | Payload, Neon adapter, S3 adapter, CORS/CSRF and admin config                                      |
| `db/migrations/`              | Versioned schema migrations (the schema source of truth)                                           |
| `db/seeds/seed.ts`            | Synthetic users, media, faculty, notices and an event                                              |
| `tests/`                      | Unit, integration and Playwright/axe suites                                                        |
| `legacy/`                     | Original static site, API handlers and media, preserved unchanged                                  |

## 4. Data and access boundaries

Public pages never query the database directly. They call `src/server/content.ts`, which
imports `server-only`, uses the Payload Local API with `overrideAccess: false`, and
returns empty sections on failure rather than exposing an error page. Payload's
collection access rules are therefore the single public projection.

| Collection    | Public read                                                      | Staff write                                                                        |
| ------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Announcements | Published, workflow-published, publish time reached, not expired | Editor owns drafts; publisher/admin approves                                       |
| Faculty       | Published profiles; public email only when approved              | Faculty owns linked profile; editor owns created records; publisher/admin approves |
| Events        | Published and started; drafts stay private                       | Editor owns drafts; publisher/admin approves                                       |
| Media         | `visibility = public` **and** `consentStatus = approved`         | Staff upload; publisher controls consent/visibility; admin deletes                 |
| Users         | None                                                             | Admin creates/updates; self-read; disabled accounts denied                         |
| AuditLogs     | None                                                             | Admin read only; API create/update/delete denied                                   |
| SiteSettings  | Global read                                                      | Admin/publisher update                                                             |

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
- Filename: random UUID; original filename, checksum and uploader stored as metadata.
- Variants: 400x400 thumbnail, 800 px card, 1600 px hero; alt text required.
- Default state: private and consent-pending. Publisher approval is required before
  public delivery.
- Storage: local `media/` when `S3_BUCKET` is empty; otherwise the S3 adapter with the
  `media` prefix and `signedDownloads` for authenticated staff.
- Deletion is refused while another record references the asset.

The loopback S3 test verified private upload, anonymous denial, a 60-second signed
redirect, SHA-256 equality and public delivery after approval. A real provider, CDN,
expiry enforcement, EXIF/GPS stripping and malware scanning are still unverified.

## 7. Rendering, caching and indexing

- Routes that read content are dynamic (`force-dynamic` on the home route; the build
  output marks announcements and faculty dynamic). Static informational pages are
  prerendered. Publishing is visible on the next request without a build.
- No ISR, cache tags or `revalidatePath` yet. WP4 will add targeted revalidation after
  publish/archive and measure cache behavior.
- `/admin` and `/api` send `Cache-Control: private, no-store` and `X-Robots-Tag`.
- `ALLOW_INDEXING` defaults to false. Until it is `true`, `robots.txt` disallows all
  crawling and `sitemap.xml` is empty. Preview deployments must keep it false.
- Security headers currently include `X-Content-Type-Options`, `Referrer-Policy`,
  `X-Frame-Options` and `Permissions-Policy`. CSP and HSTS are later work.
- Payload CORS and CSRF allow only `SITE_ORIGIN`/`NEXT_PUBLIC_SITE_URL`.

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
npm run seed              # synthetic fixture data only
npm run lint && npm run typecheck && npm test
npm run build
npm run test:e2e          # needs a running server and seeded database
npm run link-check
npm run lhci
npm run verify:storage    # needs a seeded DB and an S3-compatible test bucket
```

`npm run verify:storage` leaves a synthetic fixture in the test bucket/database. Do not
point it at production. The S3 emulator used for the spike is not a committed dependency;
the check runs against any configured private S3-compatible bucket.

## 9. CI

`.github/workflows/wp2.yml` uses a disposable PostgreSQL 17 service, generates fixture
secrets, runs migrations twice, verifies the schema, seeds, then runs lint, typecheck,
Vitest, build, Playwright, link checking and Lighthouse. The workflow has not run on
GitHub because `upgrade/v2` is local; every step has been reproduced locally on Node
22.23.5. Pushing the branch is owner-gated.

## 10. Known limits and next work

- Public route parity is incomplete: events, gallery, resources, placements, search and
  the legacy hash map are WP4, not WP2.
- Content is synthetic. Real content must arrive as drafts with provenance and consent.
- No production object storage, CDN, live signed-URL expiry test or quota check.
- No MFA, staff recovery, email delivery or least-privilege database roles.
- No CSP/HSTS, upload rate limiting, malware scanning or verified EXIF/GPS stripping.
- No caching/revalidation, no field-data performance claims and no IGRIS integration.
- Lighthouse SEO is 0.63 on the preview because indexing is deliberately disabled; this
  is not a production SEO result.
- The home Lighthouse performance score is 0.89, below the 0.90 warning threshold. WP4
  owns the public performance work.
