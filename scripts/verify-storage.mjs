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

/** Smallest accepted ISO base media header (`ftyp` + a known brand) plus padding. */
function buildMp4(size = 4096) {
  const header = Buffer.alloc(32)
  header.writeUInt32BE(24, 0)
  header.write('ftyp', 4, 'ascii')
  header.write('isom', 8, 'ascii')
  header.writeUInt32BE(512, 12)
  header.write('isom', 16, 'ascii')
  header.write('mp41', 20, 'ascii')
  return Buffer.concat([header, Buffer.alloc(size - 32, 7)])
}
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

  // Video must take the same store path, but is served unchanged rather than
  // re-encoded, so the stored object must be byte-identical to the upload.
  step = 'upload synthetic video'
  const videoBytes = buildMp4()
  const videoForm = new FormData()
  videoForm.append('_payload', JSON.stringify({ alt: 'Synthetic video fixture' }))
  videoForm.append(
    'file',
    new Blob([videoBytes], { type: 'video/mp4' }),
    'wp7-' + randomUUID() + '.mp4',
  )
  const videoUpload = await request('/api/media', {
    method: 'POST',
    headers: editor,
    body: videoForm,
  })
  assert.equal(videoUpload.status, 201, 'Video upload failed')
  const { doc: videoDoc } = await videoUpload.json()
  step = 'video keeps the detected mime type'
  assert.equal(videoDoc.mimeType, 'video/mp4')
  step = 'video is stored unchanged'
  assert.equal(videoDoc.checksum, sha(videoBytes), 'Video was re-encoded')
  step = 'video object key uses the media prefix'
  assert.match(videoDoc.objectKey || '', /^media\/.+\.mp4$/)

  const videoPath = '/api/media/file/' + encodeURIComponent(videoDoc.filename)
  step = 'anonymous private video denied'
  const anonVideo = await request(videoPath)
  assert([401, 403, 404].includes(anonVideo.status), 'Private video was downloadable')

  step = 'video needs poster and captions before publication'
  const videoPublish = await request('/api/media/' + videoDoc.id, {
    method: 'PATCH',
    headers: { ...publisher, 'Content-Type': 'application/json' },
    body: JSON.stringify({ consentStatus: 'approved', visibility: 'public' }),
  })
  assert.equal(videoPublish.status, 400, 'Video published without accessibility fields')

  step = 'publisher approves video with poster and captions'
  const videoApproved = await request('/api/media/' + videoDoc.id, {
    method: 'PATCH',
    headers: { ...publisher, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      consentStatus: 'approved',
      visibility: 'public',
      poster: doc.id,
      captionsNote: 'Synthetic caption note for the storage fixture.',
    }),
  })
  assert.equal(videoApproved.status, 200)

  step = 'published video downloads anonymously'
  const publicVideo = await request(videoPath)
  assert.equal(publicVideo.status, 200)
  step = 'published video checksum matches the upload'
  assert.equal(sha(Buffer.from(await publicVideo.arrayBuffer())), sha(videoBytes))

  console.log(
    'PASSED private upload, anonymous denial, signed download, export checksum, published download and unchanged video delivery.',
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
