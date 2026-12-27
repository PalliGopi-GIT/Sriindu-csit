import 'dotenv/config'

import { getPayload } from 'payload'

import { assertSeedTarget } from '../lib/seed-guard'
import config from '../../src/payload.config'

/**
 * CI-only fixture provisioning.
 *
 * The Playwright suite signs in as the five `wp2.*@example.test` release-check
 * accounts with `SEED_PASSWORD`. `db/seeds/seed.ts` deliberately creates those
 * fixture accounts disabled so an ordinary seed run can never mint a known
 * login — CI therefore needs an explicit step that enables them on its
 * disposable Postgres service, never on the operational Neon branch.
 *
 * Refuses unless the target is an opted-in disposable local database: the seed
 * guard must pass, the database host must be localhost, and SEED_PASSWORD must
 * be present. It never touches production/main.
 */
assertSeedTarget()

if (process.env.NODE_ENV === 'production') {
  throw new Error('Refusing to provision e2e accounts in a production environment.')
}

const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) throw new Error('DATABASE_URL is unset')

const host = new URL(databaseUrl).hostname
if (!['localhost', '127.0.0.1', '::1'].includes(host)) {
  throw new Error(
    `Refusing to provision e2e accounts against ${host}: this step is limited to a local disposable Postgres.`,
  )
}

const password = process.env.SEED_PASSWORD
if (!password || password.length < 12) {
  throw new Error('SEED_PASSWORD must be set to at least 12 characters.')
}

const fixtures = [
  { email: 'wp2.admin@example.test', name: 'WP2 Test Admin', role: 'admin' as const },
  { email: 'wp2.publisher@example.test', name: 'WP2 Test Publisher', role: 'publisher' as const },
  { email: 'wp2.editor@example.test', name: 'WP2 Test Editor', role: 'editor' as const },
  { email: 'wp2.faculty@example.test', name: 'WP2 Test Faculty', role: 'faculty' as const },
  { email: 'wp2.viewer@example.test', name: 'WP2 Test Viewer', role: 'viewer' as const },
]

const payload = await getPayload({ config })

for (const fixture of fixtures) {
  const existing = await payload.find({
    collection: 'users',
    where: { email: { equals: fixture.email } },
    limit: 1,
    overrideAccess: true,
  })

  if (existing.docs[0]) {
    await payload.update({
      collection: 'users',
      id: existing.docs[0].id,
      overrideAccess: true,
      context: { provisionStaff: true },
      data: {
        name: fixture.name,
        role: fixture.role,
        status: 'active',
        password,
      },
    })
  } else {
    await payload.create({
      collection: 'users',
      overrideAccess: true,
      context: { provisionStaff: true },
      data: {
        email: fixture.email,
        name: fixture.name,
        role: fixture.role,
        status: 'active',
        password,
      },
    })
  }
}

payload.logger.info(`Provisioned ${fixtures.length} active e2e fixture accounts on ${host}.`)
await payload.destroy()
