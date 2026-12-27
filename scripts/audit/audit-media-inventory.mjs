import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.env.AUDIT_BASE_URL || 'http://localhost:3001'
const login = await fetch(`${BASE}/api/users/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'wp2.admin@example.test', password: process.env.SEED_PASSWORD }),
})
const { token } = await login.json()
const media = await fetch(`${BASE}/api/media?limit=100&depth=0`, {
  headers: { Authorization: `JWT ${token}` },
}).then((r) => r.json())

const rows = (media.docs || []).map((doc) => ({
  id: doc.id,
  filename: doc.filename,
  mimeType: doc.mimeType,
  filesize: doc.filesize,
  width: doc.width,
  height: doc.height,
  storageProvider: doc.storageProvider,
  bucket: doc.bucket,
  objectKey: doc.objectKey,
  visibility: doc.visibility,
  consentStatus: doc.consentStatus,
  url: doc.url,
  sizes: doc.sizes ? Object.keys(doc.sizes) : [],
  poster: doc.poster,
  captionsNote: doc.captionsNote,
  durationSeconds: doc.durationSeconds,
}))

const delivery = []
for (const row of rows) {
  if (!row.url) continue
  const anonymous = await fetch(`${BASE}${new URL(row.url, BASE).pathname}`)
  const headers = Object.fromEntries(
    [...anonymous.headers.entries()].filter(([key]) =>
      ['content-type', 'cache-control', 'content-length', 'location', 'x-robots-tag'].includes(key),
    ),
  )
  delivery.push({
    id: row.id,
    filename: row.filename,
    visibility: row.visibility,
    status: anonymous.status,
    headers,
  })
}

const localDir = path.resolve('media')
let local = { exists: fs.existsSync(localDir), files: 0, bytes: 0 }
if (local.exists) {
  for (const entry of fs.readdirSync(localDir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue
    const stat = fs.statSync(path.join(entry.parentPath || entry.path, entry.name))
    local.files += 1
    local.bytes += stat.size
  }
}

const out = { generatedAt: new Date().toISOString(), rows, delivery, local }
fs.writeFileSync(
  path.resolve('docs/audit/final-evidence/media-inventory.json'),
  JSON.stringify(out, null, 2),
)
console.log(JSON.stringify({ rows, delivery, local }, null, 2))
