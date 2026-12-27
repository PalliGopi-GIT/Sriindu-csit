import { randomUUID } from 'node:crypto'
import { Pool } from 'pg'
import { expect, it } from 'vitest'

import { admitUpload } from '@/lib/upload-limit'

it.skipIf(!process.env.DATABASE_URL)(
  'limits simultaneous uploads per staff account and resets next minute',
  async () => {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL })
    let staffId: number | undefined
    try {
      const { rows } = await pool.query<{ id: number }>(
        "INSERT INTO users (name, email) VALUES ('Synthetic upload test', $1) RETURNING id",
        [randomUUID() + '@example.test'],
      )
      staffId = rows[0].id
      const id = staffId
      // A future window isolates the concurrent assertion from the wall-clock minute boundary.
      await pool.query("INSERT INTO upload_limits VALUES ($1, now() + interval '1 minute', 1)", [
        id,
      ])
      const results = await Promise.all(Array.from({ length: 35 }, () => admitUpload(pool, id)))
      expect(results.filter(Boolean)).toHaveLength(29)
      await pool.query(
        "UPDATE upload_limits SET window_start = now() - interval '1 minute' WHERE staff_id = $1",
        [id],
      )
      expect(await admitUpload(pool, id)).toBe(true)
    } finally {
      try {
        if (staffId) await pool.query('DELETE FROM users WHERE id = $1', [staffId])
      } finally {
        await pool.end()
      }
    }
  },
)
