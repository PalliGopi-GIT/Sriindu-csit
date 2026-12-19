/**
 * AD-8 staff account inspection (read-only).
 * Prints the users table shape and account state. SELECT only.
 */
import fs from 'node:fs'
import path from 'node:path'
import pg from 'pg'

for (const name of ['.env.local', '.env']) {
  const file = path.join(process.cwd(), name)
  if (!fs.existsSync(file)) continue
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Za-z0-9_]+)\s*=\s*(.*)$/.exec(line)
    if (m && process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '')
    }
  }
}

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
})
await client.connect()

const cols = await client.query(
  "select column_name, data_type from information_schema.columns where table_name='users' order by ordinal_position",
)
console.log('users columns:')
for (const c of cols.rows) console.log(`  ${c.column_name} (${c.data_type})`)

const rows = await client.query('select * from users order by id')
console.log(`\nrows: ${rows.rowCount}`)
for (const r of rows.rows) {
  const email = String(r.email ?? '').replace(/^(.).*?(@.*)$/, (_, a, b) => `${a}***${b}`)
  const extras = Object.entries(r)
    .filter(
      ([k]) =>
        !['id', 'email', 'hash', 'salt', 'password', 'loginAttempts', 'lockUntil'].includes(k),
    )
    .map(([k, v]) => `${k}=${typeof v === 'object' ? JSON.stringify(v) : v}`)
    .join(' ')
  console.log(`  id=${r.id} ${email}\n    ${extras.slice(0, 400)}`)
}

await client.end()
