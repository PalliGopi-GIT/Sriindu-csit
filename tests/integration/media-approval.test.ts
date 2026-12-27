import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Payload } from 'payload'
import sharp from 'sharp'

import { createTestUser, deleteTestUsers } from './test-users'

const hasDatabase = Boolean(process.env.DATABASE_URL)
const suffix = Date.now().toString(36)

/**
 * The two-account media model, enforced at the API rather than by hiding buttons.
 *
 *  - The administrator's own upload is published immediately.
 *  - An editor's upload stays pending and private.
 *  - An editor cannot approve, publish or delete, even by calling the API.
 *  - Video never publishes on upload, because a public video requires a poster
 *    and a captions note. It stays pending until an administrator supplies them.
 */
describe.skipIf(!hasDatabase)('Media approval model', () => {
  let payload: Payload
  let admin: Awaited<ReturnType<typeof createTestUser>>
  let editor: Awaited<ReturnType<typeof createTestUser>>

  const createdMedia: Array<number | string> = []

  async function image(name: string) {
    const bytes = await sharp({
      create: { width: 24, height: 24, channels: 3, background: { r: 40, g: 110, b: 170 } },
    })
      .png()
      .toBuffer()
    return { data: bytes, mimetype: 'image/png', name, size: bytes.length }
  }

  /** Smallest valid ISO base media file: a real `ftyp` box with an accepted brand. */
  function video(name: string) {
    const header = Buffer.alloc(32)
    header.writeUInt32BE(24, 0)
    header.write('ftyp', 4, 'ascii')
    header.write('isom', 8, 'ascii')
    header.writeUInt32BE(512, 12)
    header.write('isom', 16, 'ascii')
    header.write('mp41', 20, 'ascii')
    const data = Buffer.concat([header, Buffer.alloc(2048, 0)])
    return { data, mimetype: 'video/mp4', name, size: data.length }
  }

  beforeAll(async () => {
    const { default: config } = await import('../../src/payload.config')
    const { getPayload } = await import('payload')
    payload = await getPayload({ config })
    admin = await createTestUser(payload, 'admin', suffix)
    editor = await createTestUser(payload, 'editor', suffix)
  })

  afterAll(async () => {
    for (const id of createdMedia) {
      await payload.delete({ collection: 'media', id, overrideAccess: true }).catch(() => {})
    }
    await deleteTestUsers(payload, [admin, editor])
    // Release this suite's connection pool. The upload-limiter suite saturates a
    // ten-connection pool on purpose, so lingering pools from other files can
    // starve it.
    await payload.destroy()
  }, 120_000)

  it('publishes an administrator image upload immediately', async () => {
    const media = await payload.create({
      collection: 'media',
      data: { alt: 'Administrator upload', consentStatus: 'approved', visibility: 'public' },
      file: await image(`admin-upload-${suffix}.png`),
      overrideAccess: false,
      user: admin,
    })
    createdMedia.push(media.id)

    expect(media.visibility).toBe('public')
    expect(media.consentStatus).toBe('approved')
    // The approval trail records who published it, without a separate step.
    expect(media.approvedAt).toBeTruthy()
    const approvedBy =
      media.approvedBy && typeof media.approvedBy === 'object'
        ? media.approvedBy.id
        : media.approvedBy
    expect(approvedBy).toBe(admin.id)
  })

  it('keeps an editor upload pending and private', async () => {
    const media = await payload.create({
      collection: 'media',
      data: { alt: 'Editor upload', consentStatus: 'pending', visibility: 'private' },
      file: await image(`editor-upload-${suffix}.png`),
      overrideAccess: false,
      user: editor,
    })
    createdMedia.push(media.id)

    expect(media.visibility).toBe('private')
    expect(media.consentStatus).toBe('pending')
    expect(media.approvedBy ?? null).toBeNull()
  })

  it('refuses an editor attempt to approve their own upload through the API', async () => {
    const media = await payload.create({
      collection: 'media',
      data: {
        alt: 'Editor self-approval attempt',
        consentStatus: 'pending',
        visibility: 'private',
      },
      file: await image(`editor-self-approve-${suffix}.png`),
      overrideAccess: false,
      user: editor,
    })
    createdMedia.push(media.id)

    const updated = await payload.update({
      collection: 'media',
      id: media.id,
      data: { consentStatus: 'approved', visibility: 'public' },
      overrideAccess: false,
      user: editor,
    })

    // The field-level rule strips the publisher-only values, so the record stays
    // pending even though the request was accepted.
    expect(updated.consentStatus).toBe('pending')
    expect(updated.visibility).toBe('private')

    const reloaded = await payload.findByID({
      collection: 'media',
      id: media.id,
      overrideAccess: true,
      depth: 0,
    })
    expect(reloaded.consentStatus).toBe('pending')
    expect(reloaded.visibility).toBe('private')
  })

  it('hides an unapproved upload from anonymous visitors', async () => {
    const media = await payload.create({
      collection: 'media',
      data: { alt: 'Anonymous visibility probe', consentStatus: 'pending', visibility: 'private' },
      file: await image(`anonymous-probe-${suffix}.png`),
      overrideAccess: false,
      user: editor,
    })
    createdMedia.push(media.id)

    const anonymous = await payload.find({
      collection: 'media',
      where: { id: { equals: media.id } },
      overrideAccess: false,
    })
    expect(anonymous.totalDocs).toBe(0)

    // After approval the same query returns it.
    await payload.update({
      collection: 'media',
      id: media.id,
      data: { consentStatus: 'approved', visibility: 'public' },
      overrideAccess: false,
      user: admin,
    })
    const afterApproval = await payload.find({
      collection: 'media',
      where: { id: { equals: media.id } },
      overrideAccess: false,
    })
    expect(afterApproval.totalDocs).toBe(1)
  })

  it('lets an editor delete neither their own media nor anyone else’s', async () => {
    const media = await payload.create({
      collection: 'media',
      data: { alt: 'Editor delete probe', consentStatus: 'pending', visibility: 'private' },
      file: await image(`editor-delete-${suffix}.png`),
      overrideAccess: false,
      user: editor,
    })
    createdMedia.push(media.id)

    await expect(
      payload.delete({ collection: 'media', id: media.id, overrideAccess: false, user: editor }),
    ).rejects.toThrow()

    const stillThere = await payload.findByID({
      collection: 'media',
      id: media.id,
      overrideAccess: true,
      depth: 0,
    })
    expect(stillThere.id).toBe(media.id)
  })

  it('keeps an administrator video upload pending until a poster and captions exist', async () => {
    const media = await payload.create({
      collection: 'media',
      data: { alt: 'Administrator video upload', consentStatus: 'pending', visibility: 'private' },
      file: video(`admin-video-${suffix}.mp4`),
      overrideAccess: false,
      user: admin,
    })
    createdMedia.push(media.id)
    expect(media.mimeType).toBe('video/mp4')
    expect(media.visibility).toBe('private')

    // Publishing without a poster must be refused, not silently downgraded.
    await expect(
      payload.update({
        collection: 'media',
        id: media.id,
        data: { consentStatus: 'approved', visibility: 'public' },
        overrideAccess: false,
        user: admin,
      }),
    ).rejects.toThrow(/poster/i)

    const poster = await payload.create({
      collection: 'media',
      data: { alt: 'Video poster still', consentStatus: 'approved', visibility: 'public' },
      file: await image(`admin-video-poster-${suffix}.png`),
      overrideAccess: false,
      user: admin,
    })
    createdMedia.push(poster.id)

    // With a poster but no captions note it is still refused.
    await expect(
      payload.update({
        collection: 'media',
        id: media.id,
        data: { consentStatus: 'approved', visibility: 'public', poster: poster.id },
        overrideAccess: false,
        user: admin,
      }),
    ).rejects.toThrow(/caption|transcript/i)

    // Both present: it may go public.
    const published = await payload.update({
      collection: 'media',
      id: media.id,
      data: {
        consentStatus: 'approved',
        visibility: 'public',
        poster: poster.id,
        captionsNote: 'Captions available from the department office.',
      },
      overrideAccess: false,
      user: admin,
    })
    expect(published.visibility).toBe('public')
  }, 120_000)
})
