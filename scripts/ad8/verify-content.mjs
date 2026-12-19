/**
 * AD-8 read-only content verification (gate C3).
 *
 * Confirms that no synthetic/probe rows are publicly visible, that published
 * rows are in a coherent workflow state, and that only intended staff accounts
 * are active. This runs SELECT-only queries and optional HTTP GETs — it never
 * inserts, updates or deletes anything.
 *
 * Run:
 *   node scripts/ad8/verify-content.mjs
 *   VERIFY_BASE_URL=http://127.0.0.1:3000 node scripts/ad8/verify-content.mjs
 *   EXPECTED_ACTIVE_USER_IDS=105,106 node scripts/ad8/verify-content.mjs
 *
 * The HTTP probes are skipped unless VERIFY_BASE_URL (or SMOKE_BASE) is set.
 */
import fs from 'node:fs'
import path from 'node:path'
import pg from 'pg'

/* Read the connection string from the local env without printing it. */
function loadEnv() {
  for (const name of ['.env.local', '.env']) {
    const file = path.join(process.cwd(), name)
    if (!fs.existsSync(file)) continue
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const match = /^\s*([A-Za-z0-9_]+)\s*=\s*(.*)$/.exec(line)
      if (!match) continue
      if (process.env[match[1]] !== undefined) continue
      process.env[match[1]] = match[2].trim().replace(/^["']|["']$/g, '')
    }
  }
}
loadEnv()

const url = process.env.DATABASE_URL
if (!url) {
  console.error('[content] DATABASE_URL is unset; cannot verify.')
  process.exit(1)
}

/*
 * Payload table names are not always the collection slugs. The previous
 * verifier queried "gallery-albums" and "placement-reports", which do not
 * exist, and its synthetic query referenced columns that most tables do not
 * have. Both errors were swallowed by catch blocks, so the check reported a
 * false PASS. Keep this map explicit and assert table existence below.
 */
/*
 * Each collection carries the SQL predicate that matches its anonymous read
 * access in `src/collections/*` and `src/globals/SiteSettings.ts`. A marker is
 * only a public-exposure failure when a visitor can actually read that row;
 * drafts, expired notices, unverified rows and private media still matter as
 * cleanup debt, but they are reported as informational rather than as leaks.
 * Keep these predicates in step with the collection access rules.
 */
const collections = [
  {
    name: 'announcements',
    table: 'announcements',
    listPath: '/announcements',
    publicPredicate:
      "t._status = 'published' AND t.workflow_status = 'published' " +
      'AND (t.published_at IS NULL OR t.published_at <= now()) ' +
      'AND (t.expires_at IS NULL OR t.expires_at > now())',
  },
  {
    name: 'faculty',
    table: 'faculty',
    listPath: '/faculty',
    publicPredicate: "t._status = 'published'",
  },
  {
    name: 'staff',
    table: 'staff',
    listPath: '/faculty/technical-staff',
    publicPredicate: "t._status = 'published' AND t.workflow_status = 'published'",
  },
  {
    name: 'events',
    table: 'events',
    listPath: '/events',
    publicPredicate: "t._status = 'published' AND t.workflow_status = 'published'",
  },
  {
    name: 'gallery-albums',
    table: 'gallery_albums',
    listPath: '/gallery',
    publicPredicate: "t._status = 'published' AND t.workflow_status = 'published'",
  },
  {
    name: 'facilities',
    table: 'facilities',
    listPath: null,
    publicPredicate: "t._status = 'published' AND t.workflow_status = 'published'",
  },
  {
    name: 'achievements',
    table: 'achievements',
    listPath: '/achievements',
    publicPredicate:
      "t._status = 'published' AND t.workflow_status = 'published' " +
      "AND t.verification_status = 'verified'",
  },
  {
    name: 'pages',
    table: 'pages',
    listPath: null,
    publicPredicate: "t._status = 'published' AND t.workflow_status = 'published'",
  },
  {
    name: 'resources',
    table: 'resources',
    listPath: '/resources',
    publicPredicate:
      "t._status = 'published' AND t.workflow_status = 'published' " +
      'AND t.verified_source = true ' +
      'AND (t.published_at IS NULL OR t.published_at <= now()) ' +
      'AND (t.expires_at IS NULL OR t.expires_at > now())',
  },
  {
    name: 'placement-reports',
    table: 'placement_reports',
    listPath: '/placements',
    publicPredicate:
      "t._status = 'published' AND t.workflow_status = 'published' " +
      "AND t.verification_status = 'verified'",
  },
  {
    name: 'companies',
    table: 'companies',
    listPath: '/placements',
    publicPredicate: 't.verified = true',
  },
  {
    name: 'media',
    table: 'media',
    listPath: null,
    publicPredicate: "t.visibility = 'public' AND t.consent_status = 'approved'",
  },
  {
    name: 'academic-years',
    table: 'academic_years',
    listPath: '/academics/calendar',
    publicPredicate: 'TRUE',
  },
  { name: 'programs', table: 'programs', listPath: '/academics', publicPredicate: 'TRUE' },
  { name: 'regulations', table: 'regulations', listPath: '/academics', publicPredicate: 'TRUE' },
  { name: 'subjects', table: 'subjects', listPath: '/academics', publicPredicate: 'TRUE' },
  { name: 'site-settings', table: 'site_settings', listPath: '/', publicPredicate: 'TRUE' },
]

/* Markers that must never be publicly visible. ILIKE is case-insensitive, so
   the list does not need capitalised duplicates. */
const syntheticPatterns = ['%synthetic%', '%probe%', '%example.test%', '%ad8-invalidation%']

const failures = []
const warnings = []

function finding(message) {
  failures.push(message)
  console.log(`  FINDING: ${message}`)
}

function warn(message) {
  warnings.push(message)
  console.log(`  WARNING: ${message}`)
}

function quoteIdent(value) {
  return `"${String(value).replaceAll('"', '""')}"`
}

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } })
await client.connect()

const tableRows = await client.query(
  `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`,
)
const existingTables = new Set(tableRows.rows.map((row) => row.table_name))

const columnRows = await client.query(
  `SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = 'public'`,
)
const columnsByTable = new Map()
for (const row of columnRows.rows) {
  if (!columnsByTable.has(row.table_name)) columnsByTable.set(row.table_name, new Set())
  columnsByTable.get(row.table_name).add(row.column_name)
}

function columnsFor(table) {
  return columnsByTable.get(table) ?? new Set()
}

console.log('[content] read-only verification (SELECT only)\n')

/* ------------------------------------------------------------------ */
/* Collection/table inventory and status counts                        */
/* ------------------------------------------------------------------ */
const tableSummary = []
for (const collection of collections) {
  const { name, table } = collection
  if (!existingTables.has(table)) {
    finding(`table "${table}" for collection "${name}" does not exist`)
    tableSummary.push({ name, table, total: 0, published: null, note: 'missing table' })
    continue
  }

  const { rows: all } = await client.query(`SELECT count(*)::int AS n FROM ${quoteIdent(table)}`)
  const total = all[0]?.n ?? 0
  const hasStatus = columnsFor(table).has('_status')
  let published = null
  if (hasStatus) {
    const { rows } = await client.query(
      `SELECT count(*)::int AS n FROM ${quoteIdent(table)} WHERE _status = 'published'`,
    )
    published = rows[0]?.n ?? 0
  }
  tableSummary.push({ name, table, total, published })
}

console.log('collection            table                 total  published')
for (const row of tableSummary) {
  const published = row.published === null ? 'n/a' : String(row.published)
  console.log(
    `  ${row.name.padEnd(20)}${row.table.padEnd(22)}${String(row.total).padStart(5)}${published.padStart(10)}`,
  )
}

/* ------------------------------------------------------------------ */
/* Synthetic/probe scan                                                */
/* ------------------------------------------------------------------ */
console.log('\n[synthetic scan]')
const publicHits = []
const nonPublicHits = []

function rowLabel(row) {
  for (const key of [
    'slug',
    'title',
    'name',
    'label',
    'code',
    'filename',
    'academic_year',
    'department_name',
  ]) {
    if (typeof row[key] === 'string' && row[key].trim()) return row[key]
  }
  return ''
}

const scanStatusColumns = [
  '_status',
  'workflow_status',
  'verification_status',
  'verified_source',
  'verified',
  'visibility',
  'consent_status',
  'published_at',
  'expires_at',
]

for (const collection of collections) {
  const { name, table, publicPredicate } = collection
  if (!existingTables.has(table)) continue

  const cols = columnsFor(table)
  const selectParts = ['t.id']
  for (const column of scanStatusColumns) {
    if (cols.has(column)) selectParts.push(`t.${quoteIdent(column)}`)
  }
  for (const column of [
    'slug',
    'title',
    'name',
    'label',
    'code',
    'filename',
    'academic_year',
    'department_name',
  ]) {
    if (cols.has(column)) selectParts.push(`t.${quoteIdent(column)}`)
  }
  selectParts.push(`(${publicPredicate}) AS is_public`)

  const query =
    `SELECT ${selectParts.join(', ')} FROM ${quoteIdent(table)} t ` +
    `WHERE to_jsonb(t)::text ILIKE ANY($1::text[]) ORDER BY t.id`
  let rows
  try {
    ;({ rows } = await client.query(query, [syntheticPatterns]))
  } catch (error) {
    // Fail closed. A predicate that cannot run must not turn into a false PASS.
    finding(`synthetic scan failed for "${table}": ${error.message}`)
    continue
  }

  for (const row of rows) {
    const record = {
      collection: name,
      table,
      id: row.id,
      label: rowLabel(row),
      status: row._status ?? null,
      workflowStatus: row.workflow_status ?? null,
      verificationStatus: row.verification_status ?? null,
      verified: row.verified ?? row.verified_source ?? null,
      visibility: row.visibility ?? null,
      consentStatus: row.consent_status ?? null,
      publishedAt: row.published_at ?? null,
      expiresAt: row.expires_at ?? null,
    }
    if (row.is_public === true) publicHits.push(record)
    else nonPublicHits.push(record)
  }
}

if (publicHits.length === 0) {
  console.log('  no synthetic/probe marker found in publicly reachable rows')
} else {
  for (const hit of publicHits) {
    const details = [
      hit.status ? `status=${hit.status}` : null,
      hit.workflowStatus ? `workflow=${hit.workflowStatus}` : null,
      hit.verificationStatus ? `verification=${hit.verificationStatus}` : null,
      hit.verified !== null && hit.verified !== undefined ? `verified=${hit.verified}` : null,
      hit.visibility ? `visibility=${hit.visibility}` : null,
      hit.consentStatus ? `consent=${hit.consentStatus}` : null,
    ]
      .filter(Boolean)
      .join(', ')
    finding(
      `${hit.collection} id=${hit.id}${hit.label ? ` (${hit.label})` : ''} ` +
        `is publicly reachable and contains a synthetic/probe marker` +
        (details ? ` (${details})` : ''),
    )
  }
}

if (nonPublicHits.length) {
  console.log(
    `  ${nonPublicHits.length} non-public row(s) still contain synthetic markers ` +
      '(not publicly reachable under collection access rules; cleanup tracked by containment):',
  )
  for (const hit of nonPublicHits) {
    const state = [
      hit.status ? `status=${hit.status}` : null,
      hit.workflowStatus ? `workflow=${hit.workflowStatus}` : null,
      hit.verificationStatus ? `verification=${hit.verificationStatus}` : null,
      hit.verified !== null && hit.verified !== undefined ? `verified=${hit.verified}` : null,
      hit.visibility ? `visibility=${hit.visibility}` : null,
      hit.consentStatus ? `consent=${hit.consentStatus}` : null,
    ]
      .filter(Boolean)
      .join(', ')
    console.log(`    ${hit.collection} id=${hit.id}${state ? ` ${state}` : ''}`)
  }
}

/* ------------------------------------------------------------------ */
/* Workflow / visibility coherence                                     */
/* ------------------------------------------------------------------ */
console.log('\n[workflow coherence]')
for (const collection of collections) {
  const { name, table } = collection
  if (!existingTables.has(table)) continue
  const cols = columnsFor(table)
  if (!cols.has('_status') || !cols.has('workflow_status')) continue

  const { rows: mismatchPublished } = await client.query(
    `SELECT count(*)::int AS n FROM ${quoteIdent(table)}
     WHERE _status = 'published' AND workflow_status <> 'published'`,
  )
  const { rows: mismatchDraft } = await client.query(
    `SELECT count(*)::int AS n FROM ${quoteIdent(table)}
     WHERE _status <> 'published' AND workflow_status = 'published'`,
  )
  const publishedMismatch = mismatchPublished[0]?.n ?? 0
  const draftMismatch = mismatchDraft[0]?.n ?? 0
  if (publishedMismatch || draftMismatch) {
    warn(
      `${name}: ${publishedMismatch} published _status row(s) with non-published workflow_status; ` +
        `${draftMismatch} non-published _status row(s) with published workflow_status`,
    )
  }
}

/* Expired announcements are expected in the database; the public query must
   hide them. Report the count so the HTTP check below can prove it. */
const announcementsColumns = columnsFor('announcements')
if (existingTables.has('announcements') && announcementsColumns.has('expires_at')) {
  const { rows } = await client.query(
    `SELECT count(*)::int AS n FROM "announcements"
     WHERE _status = 'published' AND expires_at IS NOT NULL AND expires_at < now()`,
  )
  const expired = rows[0]?.n ?? 0
  if (expired) {
    console.log(
      `  ${expired} published announcement(s) are expired and must be hidden by public queries`,
    )
  }
}

/* Gallery detail routes currently serve any published album, even when the
   campus list flag is false. Report the state; the synthetic scan decides
   whether a row is a finding. */
if (
  existingTables.has('gallery_albums') &&
  columnsFor('gallery_albums').has('list_on_campus_gallery')
) {
  const { rows } = await client.query(
    `SELECT count(*)::int AS n FROM "gallery_albums"
     WHERE _status = 'published' AND list_on_campus_gallery = false`,
  )
  const hiddenFromList = rows[0]?.n ?? 0
  if (hiddenFromList) {
    console.log(
      `  ${hiddenFromList} published gallery album(s) have list_on_campus_gallery=false; ` +
        'detail routes may still serve them',
    )
  }
}

/* Verification gates: published rows that are not verified should not be
   publicly projected. Report counts; the content scan still governs failures. */
for (const table of ['faculty', 'achievements', 'placement_reports']) {
  if (!existingTables.has(table)) continue
  const cols = columnsFor(table)
  if (!cols.has('_status') || !cols.has('verification_status')) continue
  const { rows } = await client.query(
    `SELECT count(*)::int AS n FROM ${quoteIdent(table)}
     WHERE _status = 'published' AND verification_status <> 'verified'`,
  )
  const unverified = rows[0]?.n ?? 0
  if (unverified) {
    warn(`${table}: ${unverified} published row(s) have verification_status <> 'verified'`)
  }
}

/* ------------------------------------------------------------------ */
/* Staff accounts                                                      */
/* ------------------------------------------------------------------ */
console.log('\n[staff accounts]')
try {
  const { rows } = await client.query('SELECT id, email, name, role, status FROM users ORDER BY id')
  console.log(`  total users: ${rows.length}`)
  for (const row of rows) {
    const email = String(row.email ?? '').replace(/^(.).*?(@.*)$/, (_, a, b) => `${a}***${b}`)
    console.log(
      `    id=${String(row.id).padStart(3)} ${email.padEnd(26)} role=${String(row.role).padEnd(10)} status=${row.status}  name=${row.name}`,
    )
  }

  const active = rows.filter((row) => row.status === 'active')
  console.log(`  active accounts: ${active.length} (informational; only fixtures are checked)`)

  const fixtureActive = active.filter((row) => /example\.test$/i.test(String(row.email ?? '')))
  if (fixtureActive.length) {
    finding(`${fixtureActive.length} seed/test fixture account(s) are still ACTIVE`)
    for (const row of fixtureActive) {
      console.log(`    - ${row.name} (${row.role}) id=${row.id}`)
    }
  } else {
    console.log('  no seed/test fixture account is active')
  }

  const seedActorActive = active.filter((row) => /@seed\.invalid$/i.test(String(row.email ?? '')))
  if (seedActorActive.length) {
    warn(
      `${seedActorActive.length} active seed actor account(s) exist (@seed.invalid); ` +
        'expected only on isolated seed targets',
    )
  }

  const expected = String(process.env.EXPECTED_ACTIVE_USER_IDS ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
  if (expected.length) {
    const expectedIds = new Set(expected)
    const activeIds = new Set(active.map((row) => String(row.id)))
    const missing = [...expectedIds].filter((id) => !activeIds.has(id))
    const extra = [...activeIds].filter((id) => !expectedIds.has(id))
    if (missing.length || extra.length) {
      finding(
        `active account IDs do not match EXPECTED_ACTIVE_USER_IDS ` +
          `(missing=${missing.join(',') || 'none'}; unexpected=${extra.join(',') || 'none'})`,
      )
    } else {
      console.log(`  active account IDs match EXPECTED_ACTIVE_USER_IDS (${expected.join(',')})`)
    }
  }
} catch (error) {
  finding(`user query failed: ${error.message}`)
}

/* ------------------------------------------------------------------ */
/* Optional HTTP probes                                                */
/* ------------------------------------------------------------------ */
const baseUrl = String(process.env.VERIFY_BASE_URL ?? process.env.SMOKE_BASE ?? '').replace(
  /\/$/,
  '',
)
if (!baseUrl) {
  console.log('\n[http probes] skipped (set VERIFY_BASE_URL or SMOKE_BASE to enable)')
} else {
  console.log(`\n[http probes] ${baseUrl}`)

  const routes = [
    '/',
    '/announcements',
    '/events',
    '/gallery',
    '/faculty',
    '/resources',
    '/placements',
    '/achievements',
    '/academics/calendar',
  ]

  /* These markers avoid the bare word "synthetic", which appears in the search
     query itself. Slugs and fixture titles are both covered. */
  const syntheticMarkers = [
    /synthetic-(published|expired|campus|faculty|event|ds|recruiter|achievement|about|lab|computing)/i,
    /Synthetic published notice/i,
    /Synthetic draft notice/i,
    /Synthetic expired notice/i,
    /Synthetic event album/i,
    /Synthetic campus album/i,
    /Synthetic Faculty Record/i,
    /Synthetic Data Structures/i,
    /Synthetic Recruiter/i,
    /Synthetic achievement/i,
    /Synthetic about page/i,
    /Synthetic Lab Assistant/i,
    /Synthetic Computing Lab/i,
    /Synthetic academic year/i,
    /Synthetic B\.Tech CSIT/i,
    /Synthetic regulation/i,
    /Synthetic programme/i,
    /SYN-(CSIT|R22|DS)\b/i,
    /WP5 Faculty Revised/i,
    /Browser approval fixture/i,
    /AD-8 invalidation probe/i,
  ]

  function containsSynthetic(text) {
    return syntheticMarkers.some((marker) => marker.test(text))
  }

  for (const route of routes) {
    try {
      const response = await fetch(`${baseUrl}${route}`, { redirect: 'follow' })
      const text = await response.text()
      if (!response.ok) {
        finding(`GET ${route} returned ${response.status}`)
        continue
      }
      if (containsSynthetic(text)) {
        finding(`GET ${route} contains a synthetic record marker`)
      }
    } catch (error) {
      finding(`GET ${route} failed: ${error.message}`)
    }
  }

  try {
    const response = await fetch(`${baseUrl}/search?q=synthetic`, { redirect: 'follow' })
    const text = await response.text()
    if (!response.ok) {
      finding(`GET /search?q=synthetic returned ${response.status}`)
    } else if (containsSynthetic(text)) {
      finding('GET /search?q=synthetic returns a synthetic record')
    }
  } catch (error) {
    finding(`GET /search?q=synthetic failed: ${error.message}`)
  }

  /* Payload's REST endpoints are public for published records. Probe each
     collection anonymously, with draft=true where supported, so an access
     control regression that leaks drafts is caught as well. Anonymous reads
     must return published records only. */
  const apiRoutes = [
    '/api/announcements?draft=true',
    '/api/events?draft=true',
    '/api/gallery-albums?draft=true',
    '/api/faculty?draft=true',
    '/api/staff?draft=true',
    '/api/resources?draft=true',
    '/api/facilities?draft=true',
    '/api/placement-reports?draft=true',
    '/api/achievements?draft=true',
    '/api/pages?draft=true',
    '/api/programs',
    '/api/regulations',
    '/api/subjects',
    '/api/academic-years',
    '/api/companies',
    '/api/media?limit=100',
    '/api/globals/site-settings',
  ]

  for (const route of apiRoutes) {
    try {
      const response = await fetch(`${baseUrl}${route}`, { redirect: 'follow' })
      const text = await response.text()
      if (!response.ok) {
        finding(`GET ${route} returned ${response.status}`)
        continue
      }
      if (containsSynthetic(text)) {
        finding(`GET ${route} contains a synthetic record marker`)
      }
    } catch (error) {
      finding(`GET ${route} failed: ${error.message}`)
    }
  }
}

await client.end()

console.log(`\n[summary] ${failures.length} failure(s), ${warnings.length} warning(s)`)
if (failures.length) {
  console.log('CONTENT VERIFY FAILED')
  for (const failure of failures) console.log(`  - ${failure}`)
  process.exitCode = 1
} else {
  console.log('CONTENT VERIFY PASSED')
}
