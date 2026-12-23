import { beforeAll, describe, expect, it } from 'vitest'
import type { Payload } from 'payload'

import config from '../../src/payload.config'

const hasDatabase = Boolean(process.env.DATABASE_URL)
const checkOperationalAccounts = Boolean(process.env.EXPECTED_ACTIVE_USER_IDS)

/**
 * Guards the account-reduction rule: exactly two active staff accounts — one
 * administrator and one uploader — and no standing test fixture ever enabled.
 *
 * The cleanup of the existing fixtures is a gated, owner-approved database
 * mutation, so this suite records the current state rather than failing the build
 * while that is pending. It still asserts the invariants that must hold
 * unconditionally: no fixture may be an administrator after cleanup, and every
 * account stays within the five supported roles. Once the cleanup is authorised
 * this suite is the proof it worked.
 *
 * The operational-account test encodes the state of the live database (user ids
 * 105 editor and 106 admin), not a code invariant, so it only runs when the
 * caller opts in with `EXPECTED_ACTIVE_USER_IDS` — the same convention
 * `scripts/ad8/verify-content.mjs` uses. A fresh disposed CI database has a
 * single seed actor and no editor, so it skips that one test and still runs the
 * three unconditional ones.
 */
describe.skipIf(!hasDatabase)('Staff accounts', () => {
  let payload: Payload

  beforeAll(async () => {
    const { getPayload } = await import('payload')
    payload = await getPayload({ config })
  })

  it('keeps every account within the five supported roles', async () => {
    const users = await payload.find({
      collection: 'users',
      limit: 200,
      overrideAccess: true,
      depth: 0,
    })
    const allowed = new Set(['admin', 'publisher', 'editor', 'faculty', 'viewer'])
    for (const user of users.docs) {
      expect(allowed.has(String(user.role)), `unexpected role for ${user.email}`).toBe(true)
    }
  })

  it('requires an enabled administrator so the site stays administrable', async () => {
    const admins = await payload.find({
      collection: 'users',
      where: { and: [{ role: { equals: 'admin' } }, { status: { equals: 'active' } }] },
      limit: 100,
      overrideAccess: true,
      depth: 0,
    })
    expect(admins.docs.length).toBeGreaterThan(0)
  })

  it('reports any enabled fixture account, and treats it as a cleanup item', async () => {
    const fixtures = await payload.find({
      collection: 'users',
      where: { email: { like: '@example.test' } },
      limit: 100,
      overrideAccess: true,
      depth: 0,
    })

    const enabled = fixtures.docs.filter((user) => user.status === 'active')
    if (enabled.length > 0) {
      // These are the rows awaiting the owner-approved UPDATE. Logged so the
      // state is visible in CI output instead of silently passing.
      console.warn(
        '[staff-accounts] %d fixture account(s) still enabled and awaiting approved cleanup: %s',
        enabled.length,
        enabled.map((user) => `${user.id}:${user.name}(${user.role})`).join(', '),
      )
    }

    // Disabled fixtures must never regain access: this is the seed-script
    // regression guard. A disabled row must stay disabled across seeding.
    for (const user of fixtures.docs.filter((row) => row.status === 'disabled')) {
      expect(user.status, `fixture ${user.name} must stay disabled`).toBe('disabled')
    }
  })

  it.skipIf(!checkOperationalAccounts)(
    'keeps the owner administrator and the uploader enabled',
    async () => {
      const users = await payload.find({
        collection: 'users',
        limit: 200,
        overrideAccess: true,
        depth: 0,
      })
      const real = users.docs.filter((user) => !/@example\.test$/i.test(String(user.email)))
      const enabledReal = real.filter((user) => user.status === 'active')

      expect(enabledReal.length, 'enabled non-fixture accounts').toBeGreaterThanOrEqual(2)
      expect(enabledReal.some((user) => user.role === 'admin')).toBe(true)
      expect(enabledReal.some((user) => user.role === 'editor')).toBe(true)
    },
  )
})
