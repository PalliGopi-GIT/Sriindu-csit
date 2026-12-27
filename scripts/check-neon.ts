import 'dotenv/config'

import { Client } from 'pg'

type Target = { label: string; url: string | undefined }

const targets: Target[] = [
  { label: 'pooled  (runtime)', url: process.env.DATABASE_URL },
  { label: 'direct  (migrations)', url: process.env.DATABASE_URL_UNPOOLED },
]

let failures = 0

for (const target of targets) {
  if (!target.url) {
    console.log(`${target.label}: NOT CONFIGURED`)
    failures += 1
    continue
  }

  const host = new URL(target.url).host
  const client = new Client({ connectionString: target.url })

  try {
    await client.connect()
    const result = await client.query<{
      database: string
      role: string
      tables: string
      version: string
    }>(`
      select
        current_database() as database,
        current_user as role,
        (select count(*)::text from information_schema.tables where table_schema = 'public') as tables,
        version() as version
    `)
    const row = result.rows[0]
    console.log(`${target.label}: PASSED  host=${host}  pooler=${host.includes('-pooler')}`)
    console.log(`  database=${row.database} role=${row.role} public_tables=${row.tables}`)
    console.log(`  ${row.version.split(',')[0]}`)
  } catch (error) {
    failures += 1
    console.error(`${target.label}: FAILED  host=${host}`)
    console.error(error instanceof Error ? error.message : error)
  } finally {
    await client.end().catch(() => undefined)
  }
}

process.exit(failures === 0 ? 0 : 1)
