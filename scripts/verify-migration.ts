import 'dotenv/config'

import { Client } from 'pg'

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL

if (!url) throw new Error('DATABASE_URL is not configured')

const requiredTables = [
  'users',
  'media',
  'faculty',
  'staff',
  'announcements',
  'events',
  'academic_years',
  'programs',
  'regulations',
  'subjects',
  'resources',
  'gallery_albums',
  'gallery_albums_items',
  'gallery_albums_videos',
  'facilities',
  'companies',
  'placement_reports',
  'achievements',
  'pages',
  'audit_logs',
  'site_settings',
  'igris_usage',
  'igris_leases',
  'upload_limits',
  'payload_migrations',
  '_announcements_v',
  '_faculty_v',
  '_events_v',
  '_resources_v',
  '_gallery_albums_v',
  '_facilities_v',
  '_placement_reports_v',
  '_achievements_v',
  '_pages_v',
  '_staff_v',
]

const client = new Client({ connectionString: url })
let failures = 0

try {
  await client.connect()

  const tables = await client.query<{ table_name: string }>(
    `select table_name from information_schema.tables where table_schema = 'public'`,
  )
  const found = new Set(tables.rows.map((row) => row.table_name))

  for (const table of requiredTables) {
    if (found.has(table)) {
      console.log(`table ${table}: PASSED`)
    } else {
      failures += 1
      console.log(`table ${table}: MISSING`)
    }
  }

  const storageFields = await client.query(
    "select column_name from information_schema.columns where table_schema = 'public' and table_name = 'media' and column_name in ('prefix', '_objectkey', 'processing_status', 'storage_provider', 'object_key', 'legacy_source_id')",
  )
  if (storageFields.rowCount !== 6) {
    failures += 1
    console.error(`Media storage fields: MISSING (${storageFields.rowCount}/6)`)
  } else {
    console.log('Media storage fields: PASSED')
  }

  const migrations = await client.query<{ name: string; batch: number }>(
    `select name, batch from payload_migrations order by id`,
  )
  console.log(`applied migrations: ${migrations.rowCount}`)
  for (const row of migrations.rows) {
    console.log(`  ${row.name} (batch ${row.batch})`)
  }
  if (migrations.rowCount === 0) failures += 1

  const counts = await client.query<{
    announcements: string
    faculty: string
    events: string
    media: string
    users: string
    resources: string
    gallery_albums: string
    facilities: string
    placement_reports: string
    pages: string
  }>(`
    select
      (select count(*)::text from announcements) as announcements,
      (select count(*)::text from faculty) as faculty,
      (select count(*)::text from events) as events,
      (select count(*)::text from media) as media,
      (select count(*)::text from users) as users,
      (select count(*)::text from resources) as resources,
      (select count(*)::text from gallery_albums) as gallery_albums,
      (select count(*)::text from facilities) as facilities,
      (select count(*)::text from placement_reports) as placement_reports,
      (select count(*)::text from pages) as pages
  `)
  console.log(`rows: ${JSON.stringify(counts.rows[0])}`)
} catch (error) {
  failures += 1
  console.error(error instanceof Error ? error.message : error)
} finally {
  await client.end().catch(() => undefined)
}

process.exit(failures === 0 ? 0 : 1)
