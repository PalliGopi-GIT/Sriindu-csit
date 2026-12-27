# Sri Indu CSIT Department Platform

Department platform for the Computer Science & Information Technology (CSIT) department at Sri Indu College of Engineering & Technology (SICET), Hyderabad. The repository contains the upgraded Next.js App Router + TypeScript modular monolith (Payload CMS, Neon PostgreSQL, custom `/staff` portal, legacy-parity public pages) and the preserved original static site under `legacy/`.

> **Current status: `NO-GO` for production (latest audit 17 December 2026).** The operational (`.env`-configured Neon `main`) database contains **30 active `@example.test` fixture accounts with known credentials** (including privileged roles) and publicly reachable **synthetic/probe records**; 41 users / 32 active in total. The branch `staff/portal-redesign` at HEAD `c4202f9` is unpushed with a dirty working tree. **Do not deploy, share previews, enable indexing, or run seeds/tests against the operational database.** Start with [PROJECT_STATUS.md Part I](PROJECT_STATUS.md#current-status).

## Canonical documentation

The project's canonical documentation set has exactly four Markdown files; do not create additional plan/status/handoff Markdown files without owner approval:

| File                                         | Purpose                                                                                                                                                                                                                                                 |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [AGENTS.md](AGENTS.md)                       | Project specification, permissions, owner approval boundaries, locked/default decisions, quality bar and consolidated binding operating rules.                                                                                                          |
| [README.md](README.md)                       | This concise entry point: overview, local setup/checks, links to canonical documents.                                                                                                                                                                   |
| [PROJECT_STATUS.md](PROJECT_STATUS.md)       | Current state, completed/outstanding work, blockers, decisions, acceptance criteria, provisional roadmap and project history. **Part I** is the 17 December 2026 audit (formerly `PROGRESS.md`); **Part II** is the historical `PROJECT_STATUS.md` log. |
| [PROJECT_REFERENCE.md](PROJECT_REFERENCE.md) | Detailed architecture, ADRs, plans, audits, evidence/test records, staff guides, operations runbooks, migration, backup/restore, IGRIS and handoff snapshots, plus source provenance map.                                                               |

Quick links: [current status](PROJECT_STATUS.md#current-status) · [historical status log](PROJECT_STATUS.md#project-history) · [documentation authority](AGENTS.md#documentation-authority) · [operating rules](AGENTS.md#consolidated-operating-rules) · [architecture/ADRs](PROJECT_REFERENCE.md#part-a) · [audit evidence](PROJECT_REFERENCE.md#part-c) · [staff publishing guides](PROJECT_REFERENCE.md#part-d) · [operations/migration/backup/IGRIS](PROJECT_REFERENCE.md#part-e) · [source provenance map](PROJECT_REFERENCE.md#source-provenance-map).

## What is in the repository

- **Public site:** Next.js 16 App Router server-rendered routes covering the 15 legacy views via real URLs (redirects/hash map preserved), with legacy parity views, metadata/sitemap/robots/redirects, security headers/CSP, and legacy media optimization (hashed AVIF/WebP/JPEG variants, img srcset/dimensions, video poster + click-to-load, Font Awesome subset). CMS-backed public home/faculty/staff/resources are behind switches that default off; `/placements`, `/resources` and static pages still carry unverified legacy content (see current status).
- **CMS/backend:** Payload 3 embedded in the app (`/(payload)`, `/admin`), 18 collections + `site-settings` global, Neon PostgreSQL via `@payloadcms/db-postgres`, versioned drafts and server-enforced workflow on 10 collections, validation/audit/revalidation hooks, media library with private upload/approval/consent fields and S3-compatible/local storage support.
- **Staff portal:** custom `/staff` route group (role-scoped dashboard, notices/events, 5-step album wizard, faculty self-profile, publisher review queue, media library/review/bulk approval, 14 manage screens, settings/accounts; server actions re-check access).
- **IGRIS study assistant:** `/api/chat/stream` and `/api/study/chat`, shared handler with Phase A limits/budgets/leases; disabled by env (`IGRIS_ENABLED` unset) and not yet grounded (Phase B not started).
- **Tests/scripts/DB:** Vitest unit/integration suites, Playwright public/staff suites, axe/Lighthouse configs and `scripts/ad8/*` verifiers; migrations under `db/migrations/`, seeds under `db/seeds/`; evidence/reference in `docs/` and `legacy/Assets` (LFS original media as build input). See current status for verified/stale test and evidence state.

## Local development and verification — isolated/synthetic environments only

> **Safety warning — read first.** The operational Neon database (`main`) is contaminated with fixture accounts and synthetic/probe records and is **NO-GO**. Never point migrations, seeds, integration/staff tests or destructive scripts at it or at production/shared storage. Use a separate Neon branch/project and a dedicated test bucket, verify the target environment before any write, and never print, commit or share secrets. Backup and environment isolation are required before any DB remediation (owner approval required).

### Setup

1. Use **Node 22.23.5** (pinned in `.nvmrc`; `engines` requires `>=22.23.5`) and install with `npm ci`.
2. Copy `.env.example` to `.env` (placeholders only in the template). Set a pooled runtime URL and a direct migration URL for an **isolated** development database; generate fresh `PAYLOAD_SECRET` and `SEED_PASSWORD`. Confirm `.env.local`, if present, points to the same isolated database (Next reads it before `.env`). Production/preview/production-like secrets must remain separate.
3. On the isolated database only, run `npm run db:check`, `npm run migrate`, `npm run verify:migration`, then `npm run seed`. Seeding creates synthetic content and optional fixture accounts (`SEED_TEST_ACCOUNTS=1`); it has no non-local environment guard, so verify the target yourself.
4. Run `npm run dev` and open `http://localhost:3000`. Staff sign-in is `/staff/login` (custom portal) and Payload's built-in `/admin/login` remains as fallback/manage UI. Seeded fixture emails are in `db/seeds/seed.ts`; use your local seed password. Local development uploads use the ignored `media/` directory; live object storage requires a dedicated private test bucket.
5. Preview/development must keep `ALLOW_INDEXING=false` (default). Only the owner-approved production deployment may enable crawling/sitemap/indexing.

### Checks (run on Node 22.23.5; see PROJECT_STATUS for latest verified results)

```bash
npm run lint
npm run format:check
npm run typecheck
npm test                 # unit + integration; integration requires isolated DATABASE_URL
npm run build
```

With Chromium (`npx playwright install chromium`), a built server via `npm start` and `PLAYWRIGHT_BASE_URL` set to its loopback origin:

```bash
npm run test:e2e         # public browser/axe checks
npm run link-check       # starts its own server on port 3000
npm run lhci             # starts its own server; Lighthouse runs
```

Do not cite historical test counts or Lighthouse scores as current.

**18 December 2026 verification (Node 22.23.5, production build, local):** `tsc`, `eslint`, `prettier` PASSED; unit tests **118/118**; `next build` exit 0; `verify-runtime` **81/81**; axe accessibility **14/14** routes; public Playwright **22/22**; production security check PASSED preview/local only; `verify-content` **FAILED 23** (operational DB contamination — owner-gated, not modified). Integration/staff suites were **not run** because they write to the operational `main` database; they require an isolated Neon branch. The 17 December 2026 audit's other findings and full evidence/scope are in [PROJECT_STATUS.md Part I](PROJECT_STATUS.md#current-status) and §21.

### Verify object storage (dedicated test bucket only)

Use an isolated seeded development database and a dedicated private test bucket. Configure the S3-compatible endpoint, bucket, region and credentials in the local environment; set `S3_FORCE_PATH_STYLE=true` for Neon. Run `npm run migrate` on the direct connection to install media storage fields, start the built app on a loopback address, then run `npm run verify:storage` with the same environment as the server. It signs in as synthetic editor and publisher, uploads a generated image privately, checks anonymous denial and a signed download, compares SHA-256 and publishes the image; it leaves the fixture in the test bucket/database. It does not log tokens, credentials or signed URLs. CDN behaviour, expiry enforcement and provider quotas need separate checks; the verifier was not run by the 17 Dec audit.

## Operations, security and owner gates

- **Operational guides** (as archived, some dated): backup/restore, handover, IGRIS, staff publishing/portal guides, campus gallery and legacy migration runbook are in [PROJECT_REFERENCE.md Part D](PROJECT_REFERENCE.md#part-d) and [Part E](PROJECT_REFERENCE.md#part-e). Check current status before executing; backup destination/schedule, production domain/origin, auth recovery/MFA/session policy, upload path and monitoring remain owner decisions.
- **Dependencies/security:** historical dependency notes and original setup instructions are preserved in the archived [pre-consolidation README snapshot](PROJECT_REFERENCE.md#src-readme-md-original); re-run dependency and security checks before production. The 17 Dec security check passed preview/local only and is not production-attested.
- **Approval boundaries:** no deploy, domain/DNS change, billing/paid service, credential rotation, DB/migration write, media deletion, Git history rewrite, commit/push or destructive cleanup without explicit owner approval — see [AGENTS.md](AGENTS.md). Existing uncommitted working-tree changes must not be reset/stashed/discarded.
- **Owner decisions:** the open questions blocking roadmap finalisation are listed in [PROJECT_STATUS.md Part I §18](PROJECT_STATUS.md#18-open-questions-for-owner-roadmap-is-provisional-until-answered) and summarised in `AGENTS.md` §16. The roadmap is provisional until they are answered.
