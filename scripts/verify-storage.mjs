import 'dotenv/config'
import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import sharp from 'sharp'

const base = new URL(process.env.SITE_ORIGIN || process.env.NEXT_PUBLIC_SITE_URL)
assert(
  ['localhost', '127.0.0.1'].includes(base.hostname),
  'Run against the local synthetic fixture server',
)
const endpoint = process.env.S3_ENDPOINT ?? process.env.AWS_ENDPOINT_URL_S3
assert(
  endpoint && process.env.S3_BUCKET && process.env.SEED_PASSWORD,
  'Storage fixture configuration required',
)

async function request(path, options = {}) {
  return fetch(new URL(path, base), {
    redirect: 'manual',
    ...options,
    signal: AbortSignal.timeout(15000),
  })
}
async function login(role) {
  const response = await request('/api/users/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'wp2.' + role + '@example.test',
      password: process.env.SEED_PASSWORD,
    }),
  })
  assert.equal(response.status, 200, 'Fixture login failed')
  const { token } = await response.json()
  assert(typeof token === 'string', 'No session issued')
  return { Authorization: 'JWT ' + token }
}
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
let step = 'start'
async function verify() {
  step = 'login editor'
  const editor = await login('editor')
  step = 'login publisher'
  const publisher = await login('publisher')
  step = 'create synthetic image'
  const bytes = await sharp({ create: { width: 16, height: 16, channels: 3, background: 'teal' } })
    .png()
    .toBuffer()
  step = 'upload media'
  const form = new FormData()
  form.append('_payload', JSON.stringify({ alt: 'Synthetic WP2 storage fixture' }))
  form.append('file', new Blob([bytes], { type: 'image/png' }), 'wp2-' + randomUUID() + '.png')
  const uploaded = await request('/api/media', { method: 'POST', headers: editor, body: form })
  assert.equal(uploaded.status, 201, 'Payload upload failed')
  const { doc } = await uploaded.json()
  step = 'default visibility is private'
  assert.equal(doc.visibility, 'private')
  step = 'stored checksum is recorded'
  assert.match(doc.checksum, /^[a-f0-9]{64}$/)
  step = 'sanitised image dimensions are recorded'
  assert.equal(doc.width, 16)
  assert.equal(doc.height, 16)
  const path = '/api/media/file/' + encodeURIComponent(doc.filename)
  step = 'anonymous private download denied'
  const anonymous = await request(path)
  assert([401, 403, 404].includes(anonymous.status), 'Anonymous private download was allowed')
  step = 'authenticated private download redirects'
  const privateFile = await request(path, { headers: editor })
  assert.equal(
    privateFile.status,
    302,
    `Expected a signed object redirect, received HTTP ${privateFile.status}`,
  )
  step = 'signed redirect is not cacheable'
  assert.match(
    privateFile.headers.get('cache-control') || '',
    /no-store/,
    'Signed redirects must not be cached',
  )
  step = 'signed redirect targets the configured endpoint'
  const target = new URL(privateFile.headers.get('location'))
  assert.equal(target.origin, new URL(endpoint).origin)
  step = 'signed redirect expires in 60 seconds'
  assert.equal(target.searchParams.get('X-Amz-Expires'), '60')
  step = 'signed object download succeeds'
  const object = await fetch(target, { redirect: 'error', signal: AbortSignal.timeout(15000) })
  assert.equal(object.status, 200)
  step = 'downloaded object checksum matches the stored record'
  assert.equal(
    sha(Buffer.from(await object.arrayBuffer())),
    doc.checksum,
    'Export checksum mismatch',
  )
  step = 'publisher approves media'
  const published = await request('/api/media/' + doc.id, {
    method: 'PATCH',
    headers: { ...publisher, 'Content-Type': 'application/json' },
    body: JSON.stringify({ consentStatus: 'approved', visibility: 'public' }),
  })
  assert.equal(published.status, 200)
  step = 'anonymous published download succeeds'
  const publicFile = await request(path)
  assert.equal(publicFile.status, 200)
  step = 'published download checksum matches the stored record'
  assert.equal(sha(Buffer.from(await publicFile.arrayBuffer())), doc.checksum)
  console.log(
    'PASSED private upload, anonymous denial, signed download, export checksum and published download.',
  )
}
verify().catch((err) => {
  // Network errors can contain signed URLs. Print only an assertion label or error class.
  console.error(
    `Storage verification failed at "${step}":`,
    err.code === 'ERR_ASSERTION' ? err.message.split('\n')[0] : err.name,
  )
  process.exitCode = 1
})
