/**
 * Read-only inventory of the development database and the configured object
 * store. Writes aggregate facts only; no credentials or row contents beyond
 * schema metadata and counts.
 */
import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import pg from 'pg'
import { S3Client, ListObjectsV2Command, HeadBucketCommand } from '@aws-sdk/client-s3'

const OUT = path.resolve('docs/audit/final-evidence')
fs.mkdirSync(OUT, { recursive: true })

const connectionString = process.env.DATABASE_URL_UNPOOLED
if (!connectionString) throw new Error('DATABASE_URL_UNPOOLED missing')
const client = new pg.Client({ connectionString, ssl: { rejectUnauthorized: false } })
await client.connect()

const q = async (text, values) => (await client.query(text, values)).rows

const tables = await q(`
  select table_name
  from information_schema.tables
  where table_schema = 'public' and table_type = 'BASE TABLE'
  order by table_name
`)

const tableRows = []
for (const { table_name } of tables) {
  const [{ count }] = await q(`select count(*)::int as count from "${table_name}"`)
  const [{ bytes }] = await q(`select pg_total_relation_size($1)::bigint as bytes`, [
    `public.${table_name}`,
  ])
  tableRows.push({ table: table_name, rows: count, bytes: Number(bytes) })
}

const columns = await q(`
  select table_name, column_name, data_type, is_nullable, column_default
  from information_schema.columns
  where table_schema = 'public'
  order by table_name, ordinal_position
`)

const constraints = await q(`
  select
    c.conname as name,
    c.contype as type,
    t.relname as table,
    coalesce(f.relname, '') as referenced_table,
    pg_get_constraintdef(c.oid) as definition
  from pg_constraint c
  join pg_class t on t.oid = c.conrelid
  left join pg_class f on f.oid = c.confrelid
  join pg_namespace n on n.oid = t.relnamespace
  where n.nspname = 'public'
  order by t.relname, c.conname
`)

const indexes = await q(`
  select tablename as table, indexname as index, indexdef as definition
  from pg_indexes
  where schemaname = 'public'
  order by tablename, indexname
`)

const [{ size }] = await q(`select pg_database_size(current_database())::bigint as size`)
const [{ version }] = await q('select version() as version')
const migrations = await q(`select * from payload_migrations order by created_at`).catch(() => [])

await client.end()

const db = {
  generatedAt: new Date().toISOString(),
  serverVersion: version,
  databaseBytes: Number(size),
  tableCount: tableRows.length,
  tables: tableRows.sort((a, b) => b.bytes - a.bytes),
  columns,
  constraints,
  indexes,
  migrations: migrations.map((row) => ({
    name: row.name,
    batch: row.batch,
    createdAt: row.created_at,
  })),
}
fs.writeFileSync(path.join(OUT, 'database-inventory.json'), JSON.stringify(db, null, 2))

const storage = { generatedAt: new Date().toISOString(), configured: false }
const bucket = process.env.S3_BUCKET
if (bucket) {
  const s3 = new S3Client({
    region: process.env.S3_REGION || process.env.AWS_REGION || 'auto',
    endpoint: process.env.S3_ENDPOINT || process.env.AWS_ENDPOINT_URL_S3,
    forcePathStyle: String(process.env.S3_FORCE_PATH_STYLE || 'true') === 'true',
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY,
    },
  })
  storage.configured = true
  storage.bucket = bucket
  try {
    await s3.send(new HeadBucketCommand({ Bucket: bucket }))
    storage.headBucket = 'reachable'
  } catch (error) {
    storage.headBucket = `error: ${error.name}`
  }
  let token
  let objects = 0
  let bytes = 0
  const prefixes = {}
  do {
    const page = await s3.send(
      new ListObjectsV2Command({ Bucket: bucket, ContinuationToken: token, MaxKeys: 1000 }),
    )
    for (const item of page.Contents || []) {
      objects += 1
      bytes += item.Size || 0
      const top = (item.Key || '').split('/')[0] || '(root)'
      prefixes[top] = prefixes[top] || { objects: 0, bytes: 0 }
      prefixes[top].objects += 1
      prefixes[top].bytes += item.Size || 0
    }
    token = page.IsTruncated ? page.NextContinuationToken : undefined
  } while (token)
  storage.objects = objects
  storage.bytes = bytes
  storage.prefixes = prefixes
}
fs.writeFileSync(path.join(OUT, 'storage-inventory.json'), JSON.stringify(storage, null, 2))

console.log(
  JSON.stringify(
    {
      tables: db.tableCount,
      databaseMB: Number((db.databaseBytes / 1024 / 1024).toFixed(2)),
      topTables: db.tables.slice(0, 8).map((t) => `${t.table}=${t.rows}`),
      migrations: db.migrations.length,
      storage,
    },
    null,
    2,
  ),
)
