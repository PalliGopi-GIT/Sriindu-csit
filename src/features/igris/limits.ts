import { createHmac } from 'node:crypto'

import { Pool, type PoolClient } from 'pg'

import type { CounterScope, IgrisStore, LimitDecision } from './types'

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000

export interface PeriodKeys {
  minute: string
  day: string
  month: string
}

/** Calendar keys in Asia/Kolkata, the institution's display timezone. */
export function periodKeys(now: Date): PeriodKeys {
  const ist = new Date(now.getTime() + IST_OFFSET_MS)
  const day = ist.toISOString().slice(0, 10)
  return {
    minute: `${day}T${ist.toISOString().slice(11, 16)}`,
    day,
    month: day.slice(0, 7),
  }
}

/** Seconds until the current minute/day/month window ends, for Retry-After. */
export function retryAfterSeconds(scope: CounterScope, now: Date): number {
  if (scope === 'client_minute') return Math.max(1, 60 - now.getUTCSeconds())

  const ist = new Date(now.getTime() + IST_OFFSET_MS)
  if (scope === 'client_day' || scope === 'global_day') {
    const next = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + 1, 0, 0, 0, 0)
    return Math.max(1, Math.ceil((next - ist.getTime()) / 1000))
  }

  const next = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth() + 1, 1, 0, 0, 0, 0)
  return Math.max(1, Math.ceil((next - ist.getTime()) / 1000))
}

/**
 * Stable, non-reversible client key. Raw IPs are never stored. Forwarded
 * headers are only trusted on Vercel or when a proxy is explicitly trusted,
 * because a direct client can spoof them to evade per-connection limits.
 */
export function clientFingerprint(
  request: Request,
  salt: string,
  trustForwardedFor = process.env.VERCEL === '1' || process.env.IGRIS_TRUST_PROXY === 'true',
): string {
  const forwarded = trustForwardedFor
    ? (request.headers.get('x-vercel-forwarded-for') ??
      request.headers.get('x-real-ip') ??
      request.headers.get('x-forwarded-for') ??
      'local')
    : 'local'
  const ip = forwarded.split(',')[0]?.trim() || 'local'
  return createHmac('sha256', salt).update(ip).digest('hex').slice(0, 32)
}

/**
 * In-memory implementation for unit tests and local scripts. It is not used by
 * the deployed route: serverless instances do not share memory.
 */
export class MemoryIgrisStore implements IgrisStore {
  private readonly counters = new Map<string, number>()
  private readonly leases = new Map<string, number>()

  constructor(private readonly now: () => number = () => Date.now()) {}

  async consume(scope: CounterScope, key: string, limit: number): Promise<LimitDecision> {
    const composite = `${scope}:${key}`
    const count = (this.counters.get(composite) ?? 0) + 1
    this.counters.set(composite, count)
    return { allowed: count <= limit, count, limit }
  }

  async read(scope: CounterScope, key: string): Promise<number> {
    return this.counters.get(`${scope}:${key}`) ?? 0
  }

  async addTokens(
    scope: 'tokens_day' | 'tokens_month',
    key: string,
    tokens: number,
  ): Promise<void> {
    const composite = `${scope}:${key}`
    this.counters.set(composite, (this.counters.get(composite) ?? 0) + Math.max(0, tokens))
  }

  async reserve(day: string, month: string, amount: number, daily: number, monthly: number) {
    const d = 'reserved_day:' + day,
      m = 'reserved_month:' + month
    const dayTotal = (this.counters.get(d) ?? 0) + amount
    const monthTotal = (this.counters.get(m) ?? 0) + amount
    if (dayTotal > daily || monthTotal > monthly) return false
    this.counters.set(d, dayTotal)
    this.counters.set(m, monthTotal)
    return true
  }

  async acquireLease(id: string, ttlMs: number, max: number): Promise<boolean> {
    const now = this.now()
    for (const [leaseId, expiresAt] of this.leases) {
      if (expiresAt <= now) this.leases.delete(leaseId)
    }
    if (this.leases.size >= max) return false
    this.leases.set(id, now + ttlMs)
    return true
  }

  async releaseLease(id: string): Promise<void> {
    this.leases.delete(id)
  }
}

/**
 * Postgres implementation. Counter increments are single atomic upserts; lease
 * acquisition is serialized with a transaction-scoped advisory lock so
 * concurrent serverless instances cannot exceed the configured concurrency.
 */
export class PostgresIgrisStore implements IgrisStore {
  constructor(private readonly pool: Pool) {}

  async consume(scope: CounterScope, key: string, limit: number): Promise<LimitDecision> {
    const result = await this.pool.query<{ count: number }>(
      `insert into igris_usage (scope, key, count, updated_at)
       values ($1, $2, 1, now())
       on conflict (scope, key)
       do update set count = igris_usage.count + 1, updated_at = now()
       returning count`,
      [scope, key],
    )
    const count = Number(result.rows[0]?.count ?? 1)
    return { allowed: count <= limit, count, limit }
  }

  async read(scope: CounterScope, key: string): Promise<number> {
    const result = await this.pool.query<{ count: number }>(
      `select count from igris_usage where scope = $1 and key = $2`,
      [scope, key],
    )
    return Number(result.rows[0]?.count ?? 0)
  }

  async addTokens(
    scope: 'tokens_day' | 'tokens_month',
    key: string,
    tokens: number,
  ): Promise<void> {
    const amount = Math.max(0, Math.trunc(tokens))
    if (amount === 0) return
    await this.pool.query(
      `insert into igris_usage (scope, key, count, updated_at)
       values ($1, $2, $3, now())
       on conflict (scope, key)
       do update set count = igris_usage.count + excluded.count, updated_at = now()`,
      [scope, key, amount],
    )
  }

  async reserve(day: string, month: string, amount: number, daily: number, monthly: number) {
    if (amount > daily || amount > monthly) return false
    const client = await this.pool.connect()
    try {
      await client.query('begin')
      for (const [scope, key, cap] of [
        ['reserved_day', day, daily],
        ['reserved_month', month, monthly],
      ]) {
        const result = await client.query(
          'insert into igris_usage(scope,key,count) values($1,$2,$3) on conflict(scope,key) do update set count=igris_usage.count+excluded.count, updated_at=now() where igris_usage.count+excluded.count <= $4',
          [scope, key, amount, cap],
        )
        if (!result.rowCount) {
          await client.query('rollback')
          return false
        }
      }
      await client.query('commit')
      return true
    } catch (error) {
      await this.rollback(client)
      throw error
    } finally {
      client.release()
    }
  }

  async acquireLease(id: string, ttlMs: number, max: number): Promise<boolean> {
    const client = await this.pool.connect()
    try {
      await client.query('begin')
      await client.query(`select pg_advisory_xact_lock(hashtext('igris_lease'))`)
      // Bounded, indexed cleanup during active service. Raw addresses and prompts are never stored.
      await client.query(
        "delete from igris_usage where (scope,key) in (select scope,key from igris_usage where updated_at < now() - interval '35 days' order by updated_at limit 64)",
      )
      await client.query(`delete from igris_leases where expires_at < now()`)
      const active = await client.query<{ count: number }>(
        `select count(*)::int as count from igris_leases`,
      )
      if (Number(active.rows[0]?.count ?? 0) >= max) {
        await client.query('rollback')
        return false
      }
      await client.query(
        `insert into igris_leases (id, expires_at)
         values ($1, now() + ($2::int * interval '1 millisecond'))`,
        [id, ttlMs],
      )
      await client.query('commit')
      return true
    } catch (error) {
      await this.rollback(client)
      throw error
    } finally {
      client.release()
    }
  }

  async releaseLease(id: string): Promise<void> {
    await this.pool.query(`delete from igris_leases where id = $1`, [id])
  }

  private async rollback(client: PoolClient): Promise<void> {
    await client.query('rollback').catch(() => undefined)
  }
}

export function createIgrisPool(connectionString: string): Pool {
  return new Pool({ connectionString, max: 3, idleTimeoutMillis: 30_000 })
}
