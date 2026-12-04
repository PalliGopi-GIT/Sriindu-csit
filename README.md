# Sri Indu CSIT department platform

The `upgrade/v2` branch contains the WP2 Next.js and Payload CMS spike. The original site and its assets are preserved in `legacy/`. Use [PROJECT_STATUS.md](PROJECT_STATUS.md#wp2-continuation---3-december-2026) for test results and [the CMS decision record](docs/adr/0001-wp2-cms.md) for the open storage and hosting checks.

## Run with synthetic data

1. Use Node 22.23.5 or a compatible newer Payload-supported version and run `npm ci`.
2. Copy `.env.example` to `.env`. Set a pooled runtime URL and direct migration URL for an isolated development database. Generate fresh values for `PAYLOAD_SECRET` and `SEED_PASSWORD`. If `.env.local` exists, confirm its database URLs match. Next reads that file before `.env`.
3. Run `npm run db:check`, `npm run migrate`, `npm run verify:migration`, then `npm run seed`. Seeding sets passwords for the named synthetic accounts and writes synthetic content and media. Use it only on a test database.
4. Run `npm run dev` and open the local site. The seeded staff sign-in is at `/admin/login`. The fixture email addresses are in `db/seeds/seed.ts`. Use your local seed password. Development uploads use the ignored `media/` directory while live object storage is under evaluation.

## Verify the spike

Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. Install Chromium with `npx playwright install chromium`. Start the built server with `npm start` and point `PLAYWRIGHT_BASE_URL` at its loopback origin before running `npm run test:e2e`. If the server uses a different port, set `SITE_ORIGIN` to that origin too. Integration and browser tests create synthetic records.

The GitHub Actions workflow uses its own disposable PostgreSQL service. It runs migrations, seeds fixtures, builds, and checks roles, browser behavior, accessibility, links and Lighthouse thresholds. Free-tier Neon SQL and live object storage require separate provider checks.

## Verify object storage

Use a seeded development database and a dedicated private test bucket. Set the S3 endpoint, bucket, region and credentials in your local environment. Set `S3_FORCE_PATH_STYLE=true` for Neon. Run `npm run migrate` on the direct connection to install the media storage fields, then start the built app on a loopback address.

Run `npm run verify:storage` with the same environment as the server. It signs in as the synthetic editor and publisher, uploads a generated image privately, checks anonymous denial and a signed download, compares SHA-256, and publishes the image. It leaves that fixture in the test bucket and database. The check does not log tokens, credentials or signed URLs. CDN behavior, expiry enforcement by the provider and the account's quotas require separate checks on the claimed project.
