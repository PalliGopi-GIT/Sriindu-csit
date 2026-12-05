import { describe, expect, it } from 'vitest'

import {
  clientFingerprint,
  MemoryIgrisStore,
  periodKeys,
  retryAfterSeconds,
} from '@/features/igris/limits'

describe('IGRIS period keys', () => {
  it('uses the Asia/Kolkata calendar day around UTC midnight', () => {
    const keys = periodKeys(new Date('2026-12-05T18:35:00.000Z'))
    expect(keys.day).toBe('2026-12-06')
    expect(keys.month).toBe('2026-12')
    expect(keys.minute).toBe('2026-12-06T00:05')
  })

  it('keeps the previous IST day before 18:30 UTC', () => {
    const keys = periodKeys(new Date('2026-12-05T18:29:00.000Z'))
    expect(keys.day).toBe('2026-12-05')
    expect(keys.minute).toBe('2026-12-05T23:59')
  })
})

describe('IGRIS retry windows', () => {
  it('returns the seconds left in the minute', () => {
    expect(retryAfterSeconds('client_minute', new Date('2026-12-05T10:00:15.000Z'))).toBe(45)
  })

  it('returns the seconds left in the IST day', () => {
    const seconds = retryAfterSeconds('client_day', new Date('2026-12-05T18:30:00.000Z'))
    expect(seconds).toBe(24 * 60 * 60)
  })

  it('returns the seconds left in the IST month', () => {
    const seconds = retryAfterSeconds('global_month', new Date('2026-12-31T18:29:00.000Z'))
    expect(seconds).toBe(60)
  })
})

describe('IGRIS client fingerprint', () => {
  const request = (ip: string) =>
    new Request('http://localhost:3000/api/chat/stream', {
      headers: { 'x-forwarded-for': `${ip}, 10.0.0.1` },
    })

  it('is stable and does not expose the raw address', () => {
    const first = clientFingerprint(request('203.0.113.7'), 'test-salt', true)
    const second = clientFingerprint(request('203.0.113.7'), 'test-salt', true)
    expect(first).toBe(second)
    expect(first).toHaveLength(32)
    expect(first).not.toContain('203.0.113.7')
  })

  it('separates different addresses and salts', () => {
    expect(clientFingerprint(request('203.0.113.7'), 'a', true)).not.toBe(
      clientFingerprint(request('203.0.113.8'), 'a', true),
    )
    expect(clientFingerprint(request('203.0.113.7'), 'a', true)).not.toBe(
      clientFingerprint(request('203.0.113.7'), 'b', true),
    )
  })

  it('ignores a spoofable forwarded header unless a proxy is trusted', () => {
    expect(clientFingerprint(request('203.0.113.7'), 'a', false)).toBe(
      clientFingerprint(new Request('http://localhost/api/chat/stream'), 'a', false),
    )
  })

  it('ignores the Vercel header outside a trusted proxy', () => {
    const vercel = new Request('http://localhost/api/chat/stream', {
      headers: { 'x-vercel-forwarded-for': '203.0.113.9', 'x-forwarded-for': '10.0.0.1' },
    })
    expect(clientFingerprint(vercel, 'a', false)).toBe(
      clientFingerprint(
        new Request('http://localhost/api/chat/stream', {
          headers: {},
        }),
        'a',
        false,
      ),
    )
  })
})

describe('MemoryIgrisStore', () => {
  it('allows exactly the configured number of counter events', async () => {
    const store = new MemoryIgrisStore()
    const results = await Promise.all(
      Array.from({ length: 5 }, () => store.consume('client_minute', 'client-1', 3)),
    )
    expect(results.filter((result) => result.allowed)).toHaveLength(3)
    expect(await store.read('client_minute', 'client-1')).toBe(5)
  })

  it('limits concurrent leases and releases them', async () => {
    const store = new MemoryIgrisStore()
    expect(await store.acquireLease('a', 10_000, 2)).toBe(true)
    expect(await store.acquireLease('b', 10_000, 2)).toBe(true)
    expect(await store.acquireLease('c', 10_000, 2)).toBe(false)
    await store.releaseLease('a')
    expect(await store.acquireLease('c', 10_000, 2)).toBe(true)
  })

  it('expires stale leases', async () => {
    let now = 1_000
    const store = new MemoryIgrisStore(() => now)
    expect(await store.acquireLease('a', 50, 1)).toBe(true)
    expect(await store.acquireLease('b', 50, 1)).toBe(false)
    now = 1_100
    expect(await store.acquireLease('b', 50, 1)).toBe(true)
  })

  it('accumulates token totals', async () => {
    const store = new MemoryIgrisStore()
    await store.addTokens('tokens_day', '2026-12-05', 120)
    await store.addTokens('tokens_day', '2026-12-05', 80)
    expect(await store.read('tokens_day', '2026-12-05')).toBe(200)
  })
})
