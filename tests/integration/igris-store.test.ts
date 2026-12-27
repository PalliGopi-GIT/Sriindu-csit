import { afterAll, describe, expect, it } from 'vitest'

import { createIgrisPool, PostgresIgrisStore } from '@/features/igris/limits'

const hasDatabase = Boolean(process.env.DATABASE_URL)
const suffix = `test-${Date.now().toString(36)}`

describe.skipIf(!hasDatabase)('IGRIS usage store (Neon)', () => {
  const pool = createIgrisPool(process.env.DATABASE_URL as string)
  const store = new PostgresIgrisStore(pool)
  const leaseIds: string[] = []

  afterAll(async () => {
    await pool.query(`delete from igris_usage where key like $1`, [`${suffix}%`])
    if (leaseIds.length > 0) {
      await pool.query(`delete from igris_leases where id = any($1::text[])`, [leaseIds])
    }
    await pool.end()
  })

  it('increments counters atomically under concurrency', async () => {
    const key = `${suffix}-atomic`
    const results = await Promise.all(
      Array.from({ length: 20 }, () => store.consume('client_minute', key, 5)),
    )

    expect(results.filter((result) => result.allowed)).toHaveLength(5)
    expect(await store.read('client_minute', key)).toBe(20)
  })

  it('reserves day and month together under contention', async () => {
    const reserve = () => store.reserve(suffix + '-day', suffix + '-month', 50, 200, 100)
    expect((await Promise.all(Array.from({ length: 6 }, reserve))).filter(Boolean)).toHaveLength(2)
    expect(await store.reserve(suffix + '-day', suffix + '-new-month', 100, 200, 100)).toBe(true)
  })

  it('accumulates token totals across separate calls', async () => {
    const key = `${suffix}-tokens`
    await store.addTokens('tokens_day', key, 120)
    await store.addTokens('tokens_day', key, 80)
    expect(await store.read('tokens_day', key)).toBe(200)
  })

  it('enforces the shared concurrency lease and releases it', async () => {
    const first = `${suffix}-lease-a`
    const second = `${suffix}-lease-b`
    const third = `${suffix}-lease-c`
    leaseIds.push(first, second, third)

    expect(await store.acquireLease(first, 30_000, 2)).toBe(true)
    expect(await store.acquireLease(second, 30_000, 2)).toBe(true)
    expect(await store.acquireLease(third, 30_000, 2)).toBe(false)

    await store.releaseLease(first)
    expect(await store.acquireLease(third, 30_000, 2)).toBe(true)

    await store.releaseLease(second)
    await store.releaseLease(third)
  })

  it('clears an expired lease before counting active leases', async () => {
    const expired = `${suffix}-lease-expired`
    const fresh = `${suffix}-lease-fresh`
    leaseIds.push(expired, fresh)

    await pool.query(
      `insert into igris_leases (id, expires_at) values ($1, now() - interval '1 minute')`,
      [expired],
    )

    expect(await store.acquireLease(fresh, 30_000, 1)).toBe(true)
  })
})
