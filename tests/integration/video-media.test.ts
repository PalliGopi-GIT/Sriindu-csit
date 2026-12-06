import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Payload } from 'payload'
import sharp from 'sharp'

const hasDatabase = Boolean(process.env.DATABASE_URL)
const suffix = Date.now().toString(36)

/**
 * Build the smallest valid ISO base media file: a real `ftyp` box with an
 * accepted brand followed by an `mdat` box. The upload hook only trusts the
 * brand bytes, so this exercises the same path a real MP4 takes.
 */
function buildMp4(bytes = 2048): Buffer {
  const header = Buffer.alloc(32)
  header.writeUInt32BE(24, 0)
  header.write('ftyp', 4, 'ascii')
  header.write('isom', 8, 'ascii')
  header.writeUInt32BE(512, 12)
  header.write('isom', 16, 'ascii')
  header.write('mp41', 20, 'ascii')
  const body = Buffer.alloc(Math.max(0, bytes - 32), 0)
  return Buffer.concat([header, body])
}

function buildFakeVideoWithBrand(brand: string): Buffer {
  const header = Buffer.alloc(32)
  header.writeUInt32BE(24, 0)
  header.write('ftyp', 4, 'ascii')
  header.write(brand, 8, 'ascii')
  return Buffer.concat([header, Buffer.alloc(64, 0)])
}

describe.skipIf(!hasDatabase)('Video media and album memories (Neon)', () => {
  let payload: Payload
  let publisher: Awaited<ReturnType<typeof findUser>>
  let editor: Awaited<ReturnType<typeof findUser>>
  const createdMedia: Array<number | string> = []
  const createdAlbums: Array<number | string> = []

  async function findUser(email: string) {
    const result = await payload.find({
      collection: 'users',
      where: { email: { equals: email } },
      limit: 1,
      overrideAccess: true,
    })
    const doc = result.docs[0]
    if (!doc) throw new Error(`Seed user missing: ${email}. Run npm run seed first.`)
    return doc
  }

  async function poster(label: string, colour: { r: number; g: number; b: number }) {
    const bytes = await sharp({
      create: { width: 32, height: 18, channels: 3, background: colour },
    })
      .png()
      .toBuffer()
    const media = await payload.create({
      collection: 'media',
      data: { alt: label, consentStatus: 'approved', visibility: 'public' },
      file: { data: bytes, mimetype: 'image/png', name: `${label}.png`, size: bytes.length },
      overrideAccess: false,
      user: publisher,
    })
    createdMedia.push(media.id)
    return media
  }

  async function uploadVideo(name: string) {
    const data = buildMp4()
    return payload.create({
      collection: 'media',
      data: {
        alt: 'Synthetic album video',
        academicYear: '2026-27',
        consentStatus: 'pending',
        visibility: 'private',
      },
      file: { data, mimetype: 'video/mp4', name, size: data.length },
      overrideAccess: false,
      user: editor,
    })
  }

  beforeAll(async () => {
    const { default: config } = await import('../../src/payload.config')
    const { getPayload } = await import('payload')
    payload = await getPayload({ config })
    publisher = await findUser('wp2.publisher@example.test')
    editor = await findUser('wp2.editor@example.test')
  })

  afterAll(async () => {
    for (const id of createdAlbums) {
      await payload
        .delete({ collection: 'gallery-albums', id, overrideAccess: true })
        .catch(() => {})
    }
    for (const id of createdMedia) {
      await payload.delete({ collection: 'media', id, overrideAccess: true }).catch(() => {})
    }
  }, 120_000)

  it('accepts an MP4 upload and keeps the client extension out of the stored name', async () => {
    const video = await uploadVideo(`synthetic-${suffix}.mp4`)
    createdMedia.push(video.id)
    expect(video.mimeType).toBe('video/mp4')
    expect(video.filename).toMatch(/^[a-f0-9-]{36}\.mp4$/)
    expect(video.processingStatus).toBe('ready')
    // Video is not re-encoded, so the stored bytes match what was sent.
    expect(video.checksum).toMatch(/^[a-f0-9]{64}$/)
  }, 120_000)

  it('rejects a video container whose brand is not on the allow list', async () => {
    const data = buildFakeVideoWithBrand('evil')
    await expect(
      payload.create({
        collection: 'media',
        data: { alt: 'Spoofed video', consentStatus: 'pending', visibility: 'private' },
        file: { data, mimetype: 'video/mp4', name: 'spoofed.mp4', size: data.length },
        overrideAccess: false,
        user: editor,
      }),
    ).rejects.toThrow(/Unsupported file type/)
  }, 120_000)

  it('refuses to publish a video without a poster and captions note', async () => {
    const video = await uploadVideo(`no-poster-${suffix}.mp4`)
    createdMedia.push(video.id)

    await expect(
      payload.update({
        collection: 'media',
        id: video.id,
        data: { consentStatus: 'approved', visibility: 'public' },
        overrideAccess: false,
        user: publisher,
      }),
    ).rejects.toThrow(/poster image/i)
  }, 120_000)

  it('publishes a video once a poster and captions note are supplied', async () => {
    const video = await uploadVideo(`with-poster-${suffix}.mp4`)
    createdMedia.push(video.id)
    const still = await poster(`video-poster-${suffix}`, { r: 90, g: 20, b: 120 })

    const updated = await payload.update({
      collection: 'media',
      id: video.id,
      data: {
        consentStatus: 'approved',
        visibility: 'public',
        poster: still.id,
        captionsNote: 'Transcript held in the department office.',
        durationSeconds: 42,
      },
      overrideAccess: false,
      user: publisher,
    })
    expect(updated.visibility).toBe('public')
    expect(updated.durationSeconds).toBe(42)
  }, 120_000)

  it('keeps an album with an unapproved video private, then publishes it', async () => {
    const still = await poster(`album-cover-${suffix}`, { r: 20, g: 120, b: 60 })
    const posterStill = await poster(`album-video-poster-${suffix}`, { r: 120, g: 90, b: 10 })
    const video = await uploadVideo(`album-video-${suffix}.mp4`)
    createdMedia.push(video.id)

    const slug = `wp7-memories-${suffix}`
    const album = await payload.create({
      collection: 'gallery-albums',
      data: {
        title: `Synthetic memories ${suffix}`,
        slug,
        academicYear: '2026-27',
        category: 'cultural',
        cover: still.id,
        items: [{ image: still.id, caption: 'Opening still', order: 0 }],
        videos: [{ video: video.id, title: 'Synthetic video', order: 0 }],
        workflowStatus: 'draft',
      },
      draft: true,
      overrideAccess: false,
      user: editor,
    })
    createdAlbums.push(album.id)

    // The video is still private, so publication must be refused.
    await expect(
      payload.update({
        collection: 'gallery-albums',
        id: album.id,
        data: { workflowStatus: 'published' },
        overrideAccess: false,
        user: publisher,
      }),
    ).rejects.toThrow(/approved and public/)

    await payload.update({
      collection: 'media',
      id: video.id,
      data: {
        consentStatus: 'approved',
        visibility: 'public',
        poster: posterStill.id,
        captionsNote: 'Transcript held in the department office.',
      },
      overrideAccess: false,
      user: publisher,
    })

    const published = await payload.update({
      collection: 'gallery-albums',
      id: album.id,
      data: { workflowStatus: 'published' },
      overrideAccess: false,
      user: publisher,
    })
    expect(published._status).toBe('published')

    // The academic year survives publication, which is what the memories
    // archive groups on.
    const publicAlbum = await payload.find({
      collection: 'gallery-albums',
      where: { slug: { equals: slug } },
      depth: 1,
      overrideAccess: false,
    })
    expect(publicAlbum.docs[0]?.academicYear).toBe('2026-27')
    const publicVideo = publicAlbum.docs[0]?.videos?.[0]?.video
    expect(publicVideo && typeof publicVideo === 'object' ? publicVideo.mimeType : null).toBe(
      'video/mp4',
    )
    expect(publicVideo && typeof publicVideo === 'object' ? publicVideo.poster : null).toBeTruthy()
  }, 180_000)
})
