import { randomUUID } from 'node:crypto'

import { Pool } from 'pg'
import type { Payload } from 'payload'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { admitUpload, uploadCounterPool } from '@/lib/upload-limit'

const hasDatabase = Boolean(process.env.DATABASE_URL)
const suffix = Date.now().toString(36)

/** A fixed future minute keeps every assertion clear of the wall-clock boundary. */
const FUTURE_MINUTE_SQL = "date_trunc('minute', now()) + interval '1 minute'"

describe.skipIf(!hasDatabase)('Staff upload limiter (Neon)', () => {
  let payload: Payload
  let staff: { id: number | string }
  let direct: Pool
  let staffId: number
  const createdMedia: Array<number | string> = []

  async function setCounter(attempts: number) {
    await direct.query(
      `INSERT INTO upload_limits (staff_id, window_start, attempts)
       VALUES ($1, ${FUTURE_MINUTE_SQL}, $2)
       ON CONFLICT (staff_id) DO UPDATE SET window_start = excluded.window_start, attempts = excluded.attempts`,
      [staffId, attempts],
    )
  }

  async function counterValue() {
    const result = await direct.query<{ attempts: number }>(
      'SELECT attempts FROM upload_limits WHERE staff_id = $1',
      [staffId],
    )
    return result.rows[0]?.attempts
  }

  async function png(name: string, colour: { r: number; g: number; b: number }) {
    const bytes = await sharp({
      create: { width: 16, height: 16, channels: 3, background: colour },
    })
      .png()
      .toBuffer()
    return { data: bytes, mimetype: 'image/png', name, size: bytes.length }
  }

  beforeAll(async () => {
    const { default: config } = await import('../../src/payload.config')
    const { getPayload } = await import('payload')
    payload = await getPayload({ config })
    direct = new Pool({ connectionString: process.env.DATABASE_URL, max: 2 })
    staff = await payload.create({
      collection: 'users',
      data: {
        email: `wp7.upload.${suffix}@example.test`,
        name: 'WP7 Upload Fixture',
        password: process.env.SEED_PASSWORD ?? 'SyntheticPassw0rd!',
        role: 'editor',
        status: 'active',
      },
      context: { provisionStaff: true },
      overrideAccess: true,
    })
    staffId = Number(staff.id)
  })

  afterAll(async () => {
    for (const id of createdMedia) {
      await payload.delete({ collection: 'media', id, overrideAccess: true }).catch(() => undefined)
    }
    if (staff?.id) {
      await payload
        .delete({ collection: 'users', id: staff.id, overrideAccess: true })
        .catch(() => undefined)
    }
    await direct.end()
  }, 120_000)

  it('completes more concurrent uploads than the default connection pool holds', async () => {
    // Regression: the counter query used to borrow a second connection from
    // Payload's pool while the upload transaction already held one. Twelve
    // uploads against a pool of ten blocked forever instead of completing.
    await setCounter(0)
    const concurrent = 12
    const files = await Promise.all(
      Array.from({ length: concurrent }, (_, index) =>
        png(`wp7-concurrent-${index}-${suffix}.png`, { r: index * 8, g: 60, b: 120 }),
      ),
    )
    const results = await Promise.all(
      files.map((file) =>
        payload.create({
          collection: 'media',
          data: { alt: 'Concurrent upload', consentStatus: 'approved', visibility: 'public' },
          file,
          overrideAccess: false,
          user: staff,
        }),
      ),
    )
    createdMedia.push(...results.map((media) => media.id))
    expect(results).toHaveLength(concurrent)
    for (const media of results) expect(media.processingStatus).toBe('ready')
    expect(await counterValue()).toBe(concurrent)
  }, 120_000)

  it('rejects the upload after the per-minute allowance is spent', async () => {
    await setCounter(29)
    expect(await admitUpload(uploadCounterPool(), staffId)).toBe(true)
    await expect(
      payload.create({
        collection: 'media',
        data: { alt: 'Over limit upload', consentStatus: 'approved', visibility: 'public' },
        file: await png(`wp7-over-limit-${suffix}.png`, { r: 10, g: 10, b: 10 }),
        overrideAccess: false,
        user: staff,
      }),
    ).rejects.toThrow(/Upload limit reached/)
    expect(await counterValue()).toBe(30)
  }, 120_000)

  it('keeps an attempt when the file itself is rejected', async () => {
    // A rejected file must still count, otherwise an abusive client could
    // stream invalid uploads forever and never reach the limit.
    await setCounter(7)
    const bytes = Buffer.from('<html><script>alert(1)</script></html>')
    await expect(
      payload.create({
        collection: 'media',
        data: { alt: 'Spoofed upload', consentStatus: 'approved', visibility: 'public' },
        file: { data: bytes, mimetype: 'image/png', name: 'spoofed.png', size: bytes.length },
        overrideAccess: false,
        user: staff,
      }),
    ).rejects.toThrow(/Unsupported file type/)
    expect(await counterValue()).toBe(8)
  }, 120_000)

  it('resets the allowance in the next window', async () => {
    await setCounter(30)
    await direct.query(
      `UPDATE upload_limits SET window_start = ${FUTURE_MINUTE_SQL} - interval '2 minutes' WHERE staff_id = $1`,
      [staffId],
    )
    expect(await admitUpload(uploadCounterPool(), staffId)).toBe(true)
    const result = await direct.query<{ attempts: number; window_start: Date }>(
      'SELECT attempts, window_start FROM upload_limits WHERE staff_id = $1',
      [staffId],
    )
    expect(result.rows[0]?.attempts).toBe(1)
  }, 120_000)

  it('does not admit anonymous uploads', async () => {
    const bytes = await sharp({
      create: { width: 8, height: 8, channels: 3, background: { r: 5, g: 5, b: 5 } },
    })
      .png()
      .toBuffer()
    await expect(
      payload.create({
        collection: 'media',
        data: { alt: 'Anonymous upload', consentStatus: 'approved', visibility: 'public' },
        file: {
          data: bytes,
          mimetype: 'image/png',
          name: `wp7-anon-${randomUUID()}.png`,
          size: bytes.length,
        },
        overrideAccess: false,
      }),
    ).rejects.toThrow()
  }, 120_000)
})
