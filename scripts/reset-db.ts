import 'dotenv/config'

import { Client } from 'pg'

/**
 * Destructive: drops the public schema so `payload migrate` can be replayed
 * from empty. Refuses to run without an explicit opt-in and never runs against
 * a production environment.
 */
if (process.env.ALLOW_DB_RESET !== 'true') {
  throw new Error('Refusing to reset: set ALLOW_DB_RESET=true to confirm intent.')
}

if (process.env.NODE_ENV === 'production') {
  throw new Error('Refusing to reset a production database.')
}

const url = process.env.DATABASE_URL_UNPOOLED
if (!url) throw new Error('DATABASE_URL_UNPOOLED is required for a reset.')

const target = new URL(url)
if (!/^\/wp2_(?:ci|replay_\d+)$/.test(target.pathname)) {
  throw new Error('Reset is limited to disposable WP2 replay and CI databases.')
}
const host = target.host
console.log(`Resetting database schema on ${host} ...`)

const client = new Client({ connectionString: url })
try {
  await client.connect()
  await client.query('drop schema if exists public cascade')
  await client.query('create schema public')
  console.log('Schema reset complete.')
} finally {
  await client.end().catch(() => undefined)
}
