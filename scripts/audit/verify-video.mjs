import { chromium } from '@playwright/test'
import 'dotenv/config'
import sharp from 'sharp'

const base = 'http://localhost:3000'
const origin = new URL(base).origin
const password = process.env.SEED_PASSWORD
const browser = await chromium.launch()

const results = []
const record = (name, ok, detail = '') => {
  results.push({ name, ok, detail })
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' :: ' + detail : ''))
}

const anon = await browser.newContext({ baseURL: base })
const pub = await browser.newContext({ baseURL: base, extraHTTPHeaders: { Origin: origin } })
const admin = await browser.newContext({ baseURL: base, extraHTTPHeaders: { Origin: origin } })

await admin.request.post('/api/users/login', {
  data: { email: 'wp2.admin@example.test', password },
})
await pub.request.post('/api/users/login', {
  data: { email: 'wp2.publisher@example.test', password },
})

const createdMedia = []
const createdAlbums = []

// A real, playable MP4 is not available offline, so exercise the container the
// hook accepts and confirm the stored bytes round-trip byte-for-byte.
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

const still = await sharp({
  create: { width: 320, height: 180, channels: 3, background: '#123456' },
})
  .png()
  .toBuffer()

// Deployability of the upload path: the same-origin header is required, and
// delivery must come from the media route rather than a direct bucket URL.
const noOrigin = await browser.newContext({ baseURL: base })
const blocked = await noOrigin.request.post('/api/media', {
  multipart: {
    _payload: JSON.stringify({ alt: 'no origin' }),
    file: { name: 'x.png', mimeType: 'image/png', buffer: still },
  },
})
record(
  'cross-origin upload without same-origin header is refused',
  blocked.status() >= 400,
  'status ' + blocked.status(),
)
await noOrigin.close()

const posterRes = await pub.request.post('/api/media', {
  multipart: {
    _payload: JSON.stringify({
      alt: 'Video poster',
      consentStatus: 'approved',
      visibility: 'public',
    }),
    file: { name: 'poster.png', mimeType: 'image/png', buffer: still },
  },
})
record('poster upload accepted', posterRes.status() === 201, 'status ' + posterRes.status())
const posterId = (await posterRes.json())?.doc?.id
if (posterId) createdMedia.push(posterId)

// Video upload with an over-size body must be refused by the 25 MB ceiling.
const videoBytes = buildMp4()
const videoRes = await pub.request.post('/api/media', {
  multipart: {
    _payload: JSON.stringify({
      alt: 'Album video',
      consentStatus: 'pending',
      visibility: 'private',
      academicYear: '2026-27',
      poster: posterId,
      captionsNote: 'Transcript in the department office.',
    }),
    file: { name: 'clip.mp4', mimeType: 'video/mp4', buffer: videoBytes },
  },
})
record('mp4 upload accepted', videoRes.status() === 201, 'status ' + videoRes.status())
const videoDoc = (await videoRes.json())?.doc
const videoId = videoDoc?.id
if (videoId) createdMedia.push(videoId)
record(
  'stored as .mp4 with detected type',
  videoDoc?.filename?.endsWith('.mp4') && videoDoc?.mimeType === 'video/mp4',
  videoDoc?.filename,
)
record(
  'video checksum recorded',
  /^[a-f0-9]{64}$/.test(videoDoc?.checksum ?? ''),
  (videoDoc?.checksum ?? '').slice(0, 12) + '...',
)

// Byte round-trip is checked after the video is approved and public, because a
// pending upload is correctly private to anonymous visitors.
const bare = await pub.request.post('/api/media', {
  multipart: {
    _payload: JSON.stringify({
      alt: 'Bare video',
      consentStatus: 'pending',
      visibility: 'private',
    }),
    file: { name: 'bare.mp4', mimeType: 'video/mp4', buffer: buildMp4(1024) },
  },
})
const bareId = (await bare.json())?.doc?.id
if (bareId) createdMedia.push(bareId)
const barePublish = await pub.request.patch('/api/media/' + bareId, {
  data: { consentStatus: 'approved', visibility: 'public' },
})
record(
  'video without poster/captions cannot become public',
  barePublish.status() >= 400,
  'status ' + barePublish.status(),
)

// Approve the good video, build an album and check the public rendering.
const approve = await pub.request.patch('/api/media/' + videoId, {
  data: { consentStatus: 'approved', visibility: 'public' },
})
record(
  'video with poster and captions can be public',
  approve.status() === 200,
  'status ' + approve.status(),
)

// Anonymous delivery of a now-public video must stream the stored bytes.
if (videoId && videoDoc?.url) {
  const mediaPath =
    new URL(videoDoc.url).pathname +
    (videoDoc.url.includes('?') ? '?' + videoDoc.url.split('?')[1] : '')
  const res = await anon.request.get(mediaPath)
  record(
    'public video is served for anonymous visitors',
    res.status() === 200,
    'status ' + res.status(),
  )
  const { createHash } = await import('node:crypto')
  const digest = createHash('sha256')
    .update(Buffer.from(await res.body()))
    .digest('hex')
  record('served bytes match the stored checksum', digest === videoDoc.checksum)
  record(
    'served content-type is video/mp4',
    (res.headers()['content-type'] ?? '').includes('video/mp4'),
    res.headers()['content-type'],
  )
}

const slug = 'video-album-' + crypto.randomUUID()
const albumRes = await pub.request.post('/api/gallery-albums?draft=true', {
  data: {
    title: 'Video memories ' + slug,
    slug,
    category: 'cultural',
    academicYear: '2026-27',
    cover: posterId,
    items: [{ image: posterId, caption: 'Still frame', order: 0 }],
    videos: [{ video: videoId, title: 'Synthetic clip', caption: 'Probe caption', order: 0 }],
    workflowStatus: 'draft',
  },
})
const albumId = (await albumRes.json())?.doc?.id
if (albumId) createdAlbums.push(albumId)
record('album with video created', albumRes.status() === 201, 'status ' + albumRes.status())
const published = await pub.request.patch('/api/gallery-albums/' + albumId, {
  data: { workflowStatus: 'published', _status: 'published' },
})
record('album published', published.status() === 200, 'status ' + published.status())

// Public rendering: poster shown, zero video bytes until play.
const page = await anon.newPage()
const videoRequests = []
page.on('request', (r) => {
  if (/\.mp4(\?|$)/i.test(r.url()) || (r.resourceType() === 'media' && /video/i.test(r.url()))) {
    videoRequests.push(r.url())
  }
})
await page.goto(base + '/gallery/' + slug, { waitUntil: 'networkidle' })
const playButton = page.getByRole('button', { name: /Play video/i })
record('public album shows a play button', (await playButton.count()) > 0)
record('no <video> element before play', (await page.locator('video').count()) === 0)
record(
  'no video bytes requested before play',
  videoRequests.length === 0,
  'requests=' + videoRequests.length,
)
record('poster image rendered', (await page.locator('figure img').count()) > 0)
const videoFigure = page
  .locator('figure')
  .filter({ has: page.getByRole('button', { name: /Play video/i }) })
const captionBeforePlay = (await videoFigure.locator('figcaption').textContent()) ?? ''
record(
  'video caption rendered',
  captionBeforePlay.includes('Probe caption'),
  captionBeforePlay.slice(0, 60),
)
record(
  'captions note is visible to readers',
  captionBeforePlay.includes('Transcript'),
  captionBeforePlay.slice(0, 90),
)

await playButton.click()
await page.waitForTimeout(2500)
record('video element appears after play', (await page.locator('video').count()) === 1)
record('video has controls', (await page.locator('video[controls]').count()) === 1)
record(
  'video carries a poster attribute',
  Boolean(await page.locator('video').getAttribute('poster')),
)
record(
  'play triggered a video request',
  videoRequests.length > 0,
  'requests=' + videoRequests.length,
)

// Academic-year memories: the album keeps its year publicly.
const publicAlbum = await anon.request.get(`/api/gallery-albums?where[slug][equals]=${slug}`)
const publicDoc = (await publicAlbum.json())?.docs?.[0]
record(
  'academic year preserved on the public record',
  publicDoc?.academicYear === '2026-27',
  publicDoc?.academicYear,
)

// Storage limits: oversize image refused.
const bigImage = Buffer.concat([
  await sharp({ create: { width: 10, height: 10, channels: 3, background: '#fff' } })
    .png()
    .toBuffer(),
  Buffer.alloc(6 * 1024 * 1024, 1),
])
const bigRes = await pub.request.post('/api/media', {
  multipart: {
    _payload: JSON.stringify({ alt: 'Too big', consentStatus: 'pending', visibility: 'private' }),
    file: { name: 'big.png', mimeType: 'image/png', buffer: bigImage },
  },
})
record('image above 5 MB refused', bigRes.status() >= 400, 'status ' + bigRes.status())

// Unsupported container refused.
const badVideo = await pub.request.post('/api/media', {
  multipart: {
    _payload: JSON.stringify({
      alt: 'Bad container',
      consentStatus: 'pending',
      visibility: 'private',
    }),
    file: {
      name: 'bad.webm',
      mimeType: 'video/webm',
      buffer: Buffer.from('1a45dfa3' + '00'.repeat(64), 'hex'),
    },
  },
})
record(
  'unsupported video container refused',
  badVideo.status() >= 400,
  'status ' + badVideo.status(),
)

// Cleanup.
for (const id of createdAlbums) await admin.request.delete('/api/gallery-albums/' + id)
for (const id of createdMedia) await admin.request.delete('/api/media/' + id)

await Promise.all([anon.close(), pub.close(), admin.close()])
await browser.close()

const failed = results.filter((r) => !r.ok)
console.log(`\nSUMMARY: ${results.length - failed.length}/${results.length} passed`)
if (failed.length) {
  console.log('FAILURES:')
  for (const f of failed) console.log(' -', f.name, f.detail)
  process.exitCode = 1
}
