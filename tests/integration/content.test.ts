import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Payload } from 'payload'
import sharp from 'sharp'

const hasDatabase = Boolean(process.env.DATABASE_URL)
const suffix = Date.now().toString(36)

describe.skipIf(!hasDatabase)('WP3 content, media and verification workflows', () => {
  let payload: Payload
  let admin: Awaited<ReturnType<typeof findUser>>
  let publisher: Awaited<ReturnType<typeof findUser>>
  let editor: Awaited<ReturnType<typeof findUser>>

  const createdMedia: Array<number | string> = []
  const created: Array<{ collection: string; id: number | string }> = []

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

  beforeAll(async () => {
    const { default: config } = await import('../../src/payload.config')
    const { getPayload } = await import('payload')
    payload = await getPayload({ config })
    admin = await findUser('wp2.admin@example.test')
    publisher = await findUser('wp2.publisher@example.test')
    editor = await findUser('wp2.editor@example.test')
  })

  afterAll(async () => {
    for (const record of created.reverse()) {
      await payload
        .delete({ collection: record.collection as never, id: record.id, overrideAccess: true })
        .catch(() => undefined)
    }
    for (const id of createdMedia) {
      await payload.delete({ collection: 'media', id, overrideAccess: true }).catch(() => undefined)
    }
  })

  async function makePng(name: string, colour: { r: number; g: number; b: number }) {
    const bytes = await sharp({
      create: { width: 24, height: 24, channels: 3, background: colour },
    })
      .png()
      .toBuffer()
    return { data: bytes, mimetype: 'image/png', name, size: bytes.length }
  }

  it('refuses to publish a placement report until an official source is verified', async () => {
    const report = await payload.create({
      collection: 'placement-reports',
      data: {
        academicYear: `WP3-${suffix}`,
        eligibleStudents: 100,
        placedStudents: 80,
        offersIssued: 90,
        verificationStatus: 'unverified',
        sourceNote: 'Integration test fixture; not a real claim.',
        workflowStatus: 'draft',
      },
      draft: true,
      overrideAccess: false,
      user: publisher,
    })
    created.push({ collection: 'placement-reports', id: report.id })

    await expect(
      payload.update({
        collection: 'placement-reports',
        id: report.id,
        data: { workflowStatus: 'published' },
        overrideAccess: false,
        user: publisher,
      }),
    ).rejects.toThrow(/verified/)

    const published = await payload.update({
      collection: 'placement-reports',
      id: report.id,
      data: { verificationStatus: 'verified', workflowStatus: 'published' },
      overrideAccess: false,
      user: publisher,
    })
    expect(published.placementPercentage).toBe(80)
    expect(published._status).toBe('published')

    const anonymous = await payload.find({
      collection: 'placement-reports',
      where: { academicYear: { equals: `WP3-${suffix}` } },
      overrideAccess: false,
    })
    expect(anonymous.totalDocs).toBe(1)
  })

  it('refuses to publish a resource whose source has not been verified', async () => {
    const resource = await payload.create({
      collection: 'resources',
      data: {
        title: 'WP3 unverified resource',
        slug: `wp3-unverified-resource-${suffix}`,
        type: 'notes',
        workflowStatus: 'draft',
      },
      draft: true,
      overrideAccess: false,
      user: editor,
    })
    created.push({ collection: 'resources', id: resource.id })

    await expect(
      payload.update({
        collection: 'resources',
        id: resource.id,
        data: { workflowStatus: 'published' },
        overrideAccess: false,
        user: publisher,
      }),
    ).rejects.toThrow(/source is verified/)

    const published = await payload.update({
      collection: 'resources',
      id: resource.id,
      data: { verifiedSource: true, workflowStatus: 'published' },
      overrideAccess: false,
      user: publisher,
    })
    expect(published._status).toBe('published')

    const anonymous = await payload.find({
      collection: 'resources',
      where: { slug: { equals: resource.slug } },
      overrideAccess: false,
    })
    expect(anonymous.totalDocs).toBe(1)
  })

  it('keeps a gallery album private while any referenced image is unapproved', async () => {
    const file = await makePng(`wp3-private-${suffix}.png`, { r: 120, g: 40, b: 200 })
    const media = await payload.create({
      collection: 'media',
      data: { alt: 'Private integration fixture', consentStatus: 'approved', visibility: 'public' },
      file,
      overrideAccess: false,
      user: editor,
    })
    createdMedia.push(media.id)
    expect(media.visibility).toBe('private')

    const album = await payload.create({
      collection: 'gallery-albums',
      data: {
        title: 'WP3 private album',
        slug: `wp3-private-album-${suffix}`,
        category: 'technical',
        cover: media.id,
        items: [{ image: media.id, caption: 'Private image', order: 1 }],
        workflowStatus: 'draft',
      },
      draft: true,
      overrideAccess: false,
      user: editor,
    })
    created.push({ collection: 'gallery-albums', id: album.id })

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
      id: media.id,
      data: { consentStatus: 'approved', visibility: 'public' },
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
  })

  it('strips EXIF, records dimensions and checksums the stored bytes', async () => {
    const original = await sharp({
      create: { width: 40, height: 20, channels: 3, background: { r: 10, g: 90, b: 160 } },
    })
      .jpeg()
      .withMetadata({ orientation: 6 })
      .toBuffer()
    const before = await sharp(original).metadata()
    expect(before.exif).toBeDefined()
    expect(before.orientation).toBe(6)

    const asset = await payload.create({
      collection: 'media',
      data: {
        alt: 'EXIF integration fixture',
        consentStatus: 'approved',
        visibility: 'public',
      },
      file: {
        data: original,
        mimetype: 'image/jpeg',
        name: `wp3-exif-${suffix}.jpg`,
        size: original.length,
      },
      overrideAccess: true,
      user: admin,
    })
    createdMedia.push(asset.id)

    expect(asset.processingStatus).toBe('ready')
    expect(asset.storageProvider).toBe('local')
    expect(asset.width).toBe(20)
    expect(asset.height).toBe(40)
    expect(asset.filename).toMatch(/^[a-f0-9-]{36}\.jpg$/)

    const storedPath = path.resolve(process.cwd(), 'media', asset.filename as string)
    const stored = await readFile(storedPath)
    const metadata = await sharp(stored).metadata()
    expect(metadata.exif).toBeUndefined()
    expect(metadata.orientation ?? 1).toBe(1)

    const checksum = createHash('sha256').update(stored).digest('hex')
    expect(asset.checksum).toBe(checksum)
  })

  it('rejects a spoofed image type based on magic bytes', async () => {
    const bytes = Buffer.from('<html><script>alert(1)</script></html>')
    await expect(
      payload.create({
        collection: 'media',
        data: {
          alt: 'Spoofed upload fixture',
          consentStatus: 'approved',
          visibility: 'public',
        },
        file: { data: bytes, mimetype: 'image/png', name: 'spoofed.png', size: bytes.length },
        overrideAccess: true,
        user: admin,
      }),
    ).rejects.toThrow(/Unsupported file type/)
  })

  it('publishes verified staff and hides the draft staff record', async () => {
    const draft = await payload.create({
      collection: 'staff',
      data: {
        name: 'WP3 Draft Staff',
        slug: `wp3-draft-staff-${suffix}`,
        designation: 'Integration fixture',
        verificationStatus: 'unverified',
        workflowStatus: 'draft',
      },
      draft: true,
      overrideAccess: false,
      user: editor,
    })
    created.push({ collection: 'staff', id: draft.id })

    let anonymous = await payload.find({
      collection: 'staff',
      where: { slug: { equals: draft.slug } },
      overrideAccess: false,
    })
    expect(anonymous.totalDocs).toBe(0)

    await payload.update({
      collection: 'staff',
      id: draft.id,
      data: { verificationStatus: 'verified', workflowStatus: 'published' },
      overrideAccess: false,
      user: publisher,
    })

    anonymous = await payload.find({
      collection: 'staff',
      where: { slug: { equals: draft.slug } },
      overrideAccess: false,
    })
    expect(anonymous.totalDocs).toBe(1)
  })
})
