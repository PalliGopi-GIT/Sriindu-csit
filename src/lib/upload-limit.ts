import { Pool } from 'pg'

import { env } from '@/lib/env'

/** Attempts allowed per staff account in one fixed UTC minute. */
const ATTEMPTS_PER_MINUTE = 30

interface UploadCounterDatabase {
  query(sql: string, values: number[]): Promise<{ rowCount: number | null }>
}

/**
 * Counts one upload attempt for the account in the current minute.
 *
 * The increment is a single atomic upsert, so concurrent serverless instances
 * cannot over-admit. It also has to commit independently of the upload itself:
 * a rejected file must still consume an attempt, otherwise an abusive client
 * could send invalid uploads forever without ever reaching the limit.
 */
export async function admitUpload(
  db: UploadCounterDatabase,
  staffId: number,
): Promise<boolean> {
  const result = await db.query(
    `INSERT INTO upload_limits AS current (staff_id, window_start, attempts)
     VALUES ($1, date_trunc('minute', now()), 1)
     ON CONFLICT (staff_id) DO UPDATE SET
       window_start = greatest(current.window_start, excluded.window_start),
       attempts = CASE WHEN current.window_start < excluded.window_start
                       THEN 1 ELSE current.attempts + 1 END
     WHERE current.window_start < excluded.window_start OR current.attempts < $2
     RETURNING staff_id`,
    [staffId, ATTEMPTS_PER_MINUTE],
  )
  return result.rowCount === 1
}

const globalForUploadLimit = globalThis as unknown as { uploadLimitPool?: Pool }

/**
 * Dedicated pool for the counter table.
 *
 * Payload opens the upload transaction before `beforeOperation` hooks run, so
 * querying `payload.db.pool` here would wait for a connection that the
 * surrounding transaction already holds. Ten simultaneous uploads exhaust the
 * default pool and every request blocks forever. A small separate pool keeps
 * the admission check on its own connections, which is also what lets the
 * increment survive a rolled-back upload.
 */
export function uploadCounterPool(): Pool {
  if (!globalForUploadLimit.uploadLimitPool) {
    const pool = new Pool({
      // The pooler absorbs connection churn; a direct Neon endpoint would spend
      // a backend per lambda instance.
      connectionString: env.DATABASE_URL,
      // Four connections is enough for one lambda's admission checks and keeps
      // a burst of warm instances well inside the provider's connection cap.
      max: 4,
      // Never queue an upload behind the pool for longer than a request should
      // wait. Exceeding this rejects rather than holding the transaction open.
      connectionTimeoutMillis: 5_000,
      // Release idle sockets quickly; serverless instances are frozen, and Neon
      // charges for holds.
      idleTimeoutMillis: 10_000,
      allowExitOnIdle: true,
      application_name: 'csit-upload-limit',
    })
    // An idle client error must not take the process down; the upload path
    // surfaces real query failures to the caller as a 5xx.
    pool.on('error', () => {})
    globalForUploadLimit.uploadLimitPool = pool
  }
  return globalForUploadLimit.uploadLimitPool
}
