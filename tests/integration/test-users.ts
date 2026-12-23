import type { Payload } from 'payload'

export type TestRole = 'admin' | 'publisher' | 'editor' | 'faculty' | 'viewer'

/**
 * Integration suites need accounts to act as. They used to borrow the standing
 * `wp2.*` seed fixtures, which meant the suites only passed while privileged
 * test accounts existed and were enabled in the database. Each suite now creates
 * its own accounts and removes them again, so no fixture has to stay active.
 *
 * `provisionStaff` is the documented provisioning context: the users collection
 * refuses an unauthenticated create without it.
 */
export async function createTestUser(payload: Payload, role: TestRole, suffix: string) {
  return payload.create({
    collection: 'users',
    data: {
      email: `test.${role}.${suffix}@example.test`,
      name: `Test ${role} ${suffix}`,
      password: process.env.SEED_PASSWORD ?? 'SyntheticPassw0rd!',
      role,
      status: 'active',
    },
    context: { provisionStaff: true },
    overrideAccess: true,
  })
}

export async function deleteTestUsers(
  payload: Payload,
  users: Array<{ id: number | string } | null | undefined>,
): Promise<void> {
  for (const user of users) {
    if (!user?.id) continue
    await payload.delete({ collection: 'users', id: user.id, overrideAccess: true }).catch(() => {})
  }
}
