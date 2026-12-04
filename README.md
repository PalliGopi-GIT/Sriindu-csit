# Sri Indu CSIT department platform

The `upgrade/v2` branch contains the WP2 Next.js and Payload CMS spike. The original site,
API handlers and media are preserved unchanged in `legacy/`. This is not a production
deployment: the CMS/auth/storage decision is still awaiting owner approval at the WP2 gate.

- Current status and evidence: [PROJECT_STATUS.md](PROJECT_STATUS.md#wp2-gate-report-5-december-2026)
- Architecture: [docs/architecture/overview.md](docs/architecture/overview.md)
- CMS/auth/storage decision: [docs/adr/0001-wp2-cms.md](docs/adr/0001-wp2-cms.md)

## Run with synthetic data

1. Use Node 22.23.5 or a compatible newer Payload-supported version and run `npm ci`.
2. Copy `.env.example` to `.env`. Set a pooled runtime URL and a direct migration URL for
   an isolated development database. Generate fresh values for `PAYLOAD_SECRET` and
   `SEED_PASSWORD`. If `.env.local` exists, confirm its database URLs match. Next reads
   that file before `.env`.
3. Run `npm run db:check`, `npm run migrate`, `npm run verify:migration`, then
   `npm run seed`. Seeding sets passwords for the named synthetic accounts and writes
   synthetic content and media. Use it only on a test database.
4. Run `npm run dev` and open the local site. The seeded staff sign-in is at
   `/admin/login`. The fixture email addresses are in `db/seeds/seed.ts`. Use your local
   seed password. Development uploads use the ignored `media/` directory while live
   object storage is under evaluation.

Preview and development deployments must keep `ALLOW_INDEXING=false`. It is the default;
only the owner-approved production deployment may enable crawling and the sitemap.

## Verify the spike

Run the checks on Node 22.23.5:

```bash
npm run lint
npm run format:check
npm run typecheck
npm test                 # 21 unit + 11 integration tests
npm run build
```

Install Chromium with `npx playwright install chromium`, start the built server with
`npm start`, and point `PLAYWRIGHT_BASE_URL` at its loopback origin before running:

```bash
npm run test:e2e         # 12 browser/axe checks
npm run link-check       # starts its own server on port 3000
npm run lhci             # starts its own server; one run per route
```

Integration and browser tests create synthetic records. Do not point them at production
data. The home Lighthouse performance score is currently 0.89 (warning against the 0.90
threshold); accessibility is 1.00 on the tested routes. SEO is deliberately low on preview
because indexing is disabled.

## Verify object storage

Use a seeded development database and a dedicated private test bucket. Set the S3
endpoint, bucket, region and credentials in your local environment. Set
`S3_FORCE_PATH_STYLE=true` for Neon. Run `npm run migrate` on the direct connection to
install the media storage fields, then start the built app on a loopback address.

Run `npm run verify:storage` with the same environment as the server. It signs in as the
synthetic editor and publisher, uploads a generated image privately, checks anonymous
denial and a signed download, compares SHA-256, and publishes the image. It leaves that
fixture in the test bucket and database. The check does not log tokens, credentials or
signed URLs. CDN behavior, expiry enforcement by the provider and the account's quotas
require separate checks on the claimed project.

## Security and dependency notes

`npm audit --omit=dev` reports no critical or high findings. Five moderate findings remain
in the Payload PostgreSQL adapter's migration tooling, and the full tree adds two
dev-only moderate findings in the link checker; npm reports no compatible fix. Narrow
overrides pin patched `dompurify` and `happy-dom` versions. Review the audit output again
before production.

The GitHub Actions workflow uses its own disposable PostgreSQL service. It runs
migrations, seeds fixtures, builds, and checks roles, browser behavior, accessibility,
links and Lighthouse thresholds. It has not run on GitHub yet because this branch is
local; pushing it is an owner decision. Free-tier Neon SQL and live object storage require
separate provider checks.
