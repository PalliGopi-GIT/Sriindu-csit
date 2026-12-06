import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Payload } from 'payload'
import sharp from 'sharp'

const hasDatabase = Boolean(process.env.DATABASE_URL)
const suffix = Date.now().toString(36)

describe.skipIf(!hasDatabase)('WP5 admin workflows (Neon)', () => {
  let payload: Payload
  let admin: Awaited<ReturnType<typeof findUser>>
  let publisher: Awaited<ReturnType<typeof findUser>>
  let editor: Awaited<ReturnType<typeof findUser>>
  let faculty: Awaited<ReturnType<typeof findUser>>
  let secondEditor: Awaited<ReturnType<typeof findUser>>

  const createdMedia: Array<number | string> = []
  const createdEvents: Array<number | string> = []
  const createdResources: Array<number | string> = []
  const createdFaculty: Array<number | string> = []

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

  async function createImage(label: string) {
    const bytes = await sharp({
      create: { width: 24, height: 24, channels: 3, background: { r: 30, g: 90, b: 160 } },
    })
      .png()
      .toBuffer()
    const media = await payload.create({
      collection: 'media',
      data: {
        alt: label,
        consentStatus: 'approved',
        visibility: 'public',
        caption: label,
      },
      file: { data: bytes, mimetype: 'image/png', name: `${label}.png`, size: bytes.length },
      overrideAccess: false,
      user: publisher,
    })
    createdMedia.push(media.id)
    return media
  }

  /** A minimal but structurally valid PDF with a real xref table. */
  function buildPdf(): Buffer {
    const objects = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >>',
      '<< /Length 0 >>\nstream\n\nendstream',
    ]
    let pdf = '%PDF-1.4\n'
    const offsets: number[] = []
    objects.forEach((body, index) => {
      offsets.push(Buffer.byteLength(pdf, 'latin1'))
      pdf += `${index + 1} 0 obj\n${body}\nendobj\n`
    })
    const xrefOffset = Buffer.byteLength(pdf, 'latin1')
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
    for (const offset of offsets) {
      pdf += `${String(offset).padStart(10, '0')} 00000 n \n`
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
    return Buffer.from(pdf, 'latin1')
  }

  beforeAll(async () => {
    const { default: config } = await import('../../src/payload.config')
    const { getPayload } = await import('payload')
    payload = await getPayload({ config })
    admin = await findUser('wp2.admin@example.test')
    publisher = await findUser('wp2.publisher@example.test')
    editor = await findUser('wp2.editor@example.test')
    faculty = await findUser('wp2.faculty@example.test')
    secondEditor = await payload.create({
      collection: 'users',
      data: {
        email: `wp5.editor2.${suffix}@example.test`,
        name: 'WP5 Second Editor',
        password: process.env.SEED_PASSWORD ?? 'SyntheticPassw0rd!',
        role: 'editor',
        status: 'active',
      },
      context: { provisionStaff: true },
      overrideAccess: true,
    })
  })

  afterAll(async () => {
    for (const id of createdResources) {
      await payload.delete({ collection: 'resources', id, overrideAccess: true }).catch(() => {})
    }
    for (const id of createdFaculty) {
      await payload.delete({ collection: 'faculty', id, overrideAccess: true }).catch(() => {})
    }
    for (const id of createdEvents) {
      await payload.delete({ collection: 'events', id, overrideAccess: true }).catch(() => {})
    }
    for (const id of createdMedia) {
      await payload.delete({ collection: 'media', id, overrideAccess: true }).catch(() => {})
    }
    if (secondEditor?.id) {
      await payload
        .delete({ collection: 'users', id: secondEditor.id, overrideAccess: true })
        .catch(() => {})
    }
  }, 180_000)

  it('keeps a published revision live while an editor prepares changes', async () => {
    const slug = `wp5-revision-${suffix}`
    const draft = await payload.create({
      collection: 'announcements',
      data: {
        title: 'WP5 revision original',
        slug,
        excerpt: 'Original published text.',
        workflowStatus: 'draft',
      },
      draft: true,
      overrideAccess: false,
      user: editor,
    })

    const submitted = await payload.update({
      collection: 'announcements',
      id: draft.id,
      data: { workflowStatus: 'in_review' },
      draft: true,
      overrideAccess: false,
      user: editor,
    })
    expect(submitted.workflowStatus).toBe('in_review')

    const published = await payload.update({
      collection: 'announcements',
      id: draft.id,
      data: { _status: 'published', workflowStatus: 'published' },
      overrideAccess: false,
      user: publisher,
    })
    expect(published.workflowStatus).toBe('published')

    const revision = await payload.update({
      collection: 'announcements',
      id: draft.id,
      data: { title: 'WP5 revision updated', _status: 'draft' },
      draft: true,
      overrideAccess: false,
      user: editor,
    })
    expect(revision.workflowStatus).toBe('draft')

    const publicDuringRevision = await payload.find({
      collection: 'announcements',
      where: { slug: { equals: slug } },
      overrideAccess: false,
    })
    expect(publicDuringRevision.totalDocs).toBe(1)
    expect(publicDuringRevision.docs[0]?.title).toBe('WP5 revision original')

    await payload.update({
      collection: 'announcements',
      id: draft.id,
      data: { workflowStatus: 'in_review' },
      draft: true,
      overrideAccess: false,
      user: editor,
    })
    await payload.update({
      collection: 'announcements',
      id: draft.id,
      data: { _status: 'published', workflowStatus: 'published' },
      overrideAccess: false,
      user: publisher,
    })

    const publicAfterApproval = await payload.find({
      collection: 'announcements',
      where: { slug: { equals: slug } },
      overrideAccess: false,
    })
    expect(publicAfterApproval.docs[0]?.title).toBe('WP5 revision updated')

    await payload.delete({ collection: 'announcements', id: draft.id, overrideAccess: true })
  })

  it('lets faculty edit their own profile draft and a publisher approve it', async () => {
    const slug = `wp5-faculty-${suffix}`
    // `faculty.user` is unique, so a leftover profile from an interrupted run
    // would block every later run. Clear this fixture user's profile first.
    const existing = await payload.find({
      collection: 'faculty',
      where: { user: { equals: faculty.id } },
      limit: 10,
      overrideAccess: true,
    })
    for (const doc of existing.docs) {
      await payload.delete({ collection: 'faculty', id: doc.id, overrideAccess: true })
    }
    const record = await payload.create({
      collection: 'faculty',
      data: {
        name: 'WP5 Faculty Original',
        slug,
        designation: 'Synthetic appointment for the WP5 acceptance test',
        verificationStatus: 'verified',
        workflowStatus: 'published',
        user: faculty.id,
      },
      overrideAccess: false,
      user: admin,
    })
    createdFaculty.push(record.id)

    const publicBefore = await payload.find({
      collection: 'faculty',
      where: { slug: { equals: slug } },
      overrideAccess: false,
    })
    expect(publicBefore.totalDocs).toBe(1)
    expect(publicBefore.docs[0]?.name).toBe('WP5 Faculty Original')

    const revision = await payload.update({
      collection: 'faculty',
      id: record.id,
      data: { name: 'WP5 Faculty Revised', _status: 'draft' },
      draft: true,
      overrideAccess: false,
      user: faculty,
    })
    expect(revision.workflowStatus).toBe('draft')

    const publicDuringRevision = await payload.find({
      collection: 'faculty',
      where: { slug: { equals: slug } },
      overrideAccess: false,
    })
    expect(publicDuringRevision.docs[0]?.name).toBe('WP5 Faculty Original')

    await payload.update({
      collection: 'faculty',
      id: record.id,
      data: { workflowStatus: 'in_review' },
      draft: true,
      overrideAccess: false,
      user: faculty,
    })

    const approved = await payload.update({
      collection: 'faculty',
      id: record.id,
      data: { workflowStatus: 'published', _status: 'published' },
      overrideAccess: false,
      user: publisher,
    })
    expect(approved.name).toBe('WP5 Faculty Revised')

    const publicAfterApproval = await payload.find({
      collection: 'faculty',
      where: { slug: { equals: slug } },
      overrideAccess: false,
    })
    expect(publicAfterApproval.docs[0]?.name).toBe('WP5 Faculty Revised')
  })

  it('publishes an event album with ten approved photos', async () => {
    const media = await Promise.all(
      Array.from({ length: 10 }, (_, index) => createImage(`wp5-event-${suffix}-${index}`)),
    )
    const event = await payload.create({
      collection: 'events',
      data: {
        title: `WP5 event album ${suffix}`,
        slug: `wp5-event-${suffix}`,
        description: 'Synthetic event album used by the WP5 acceptance test.',
        startDate: new Date('2026-01-15T09:00:00.000Z').toISOString(),
        academicYear: '2026-27',
        cover: media[0]?.id,
        gallery: media.map((item, index) => ({
          image: item.id,
          caption: `Photo ${index + 1}`,
          order: index,
        })),
        workflowStatus: 'draft',
      },
      draft: true,
      overrideAccess: false,
      user: editor,
    })
    createdEvents.push(event.id)

    await payload.update({
      collection: 'events',
      id: event.id,
      data: { workflowStatus: 'in_review' },
      draft: true,
      overrideAccess: false,
      user: editor,
    })
    await payload.update({
      collection: 'events',
      id: event.id,
      data: { _status: 'published', workflowStatus: 'published' },
      overrideAccess: false,
      user: publisher,
    })

    const publicEvent = await payload.find({
      collection: 'events',
      where: { slug: { equals: `wp5-event-${suffix}` } },
      depth: 1,
      overrideAccess: false,
    })
    expect(publicEvent.totalDocs).toBe(1)
    expect(publicEvent.docs[0]?.gallery).toHaveLength(10)
    for (const item of publicEvent.docs[0]?.gallery ?? []) {
      const image = item.image
      expect(image && typeof image === 'object' ? image.visibility : null).toBe('public')
    }
  })

  it('publishes a PDF timetable only after a publisher verifies the source', async () => {
    const pdf = buildPdf()
    const file = await payload.create({
      collection: 'media',
      data: { alt: 'WP5 timetable PDF', consentStatus: 'pending', visibility: 'private' },
      file: {
        data: pdf,
        mimetype: 'application/pdf',
        name: `wp5-timetable-${suffix}.pdf`,
        size: pdf.length,
      },
      overrideAccess: false,
      user: editor,
    })
    createdMedia.push(file.id)
    expect(file.visibility).toBe('private')

    await payload.update({
      collection: 'media',
      id: file.id,
      data: { consentStatus: 'approved', visibility: 'public' },
      overrideAccess: false,
      user: publisher,
    })

    const resource = await payload.create({
      collection: 'resources',
      data: {
        title: `WP5 timetable ${suffix}`,
        type: 'timetable',
        year: 2,
        semester: 3,
        academicYear: '2026-27',
        file: file.id,
        description: 'Synthetic timetable used by the WP5 acceptance test.',
        workflowStatus: 'draft',
      },
      draft: true,
      overrideAccess: false,
      user: editor,
    })
    createdResources.push(resource.id)

    await payload.update({
      collection: 'resources',
      id: resource.id,
      data: { workflowStatus: 'in_review' },
      draft: true,
      overrideAccess: false,
      user: editor,
    })

    await expect(
      payload.update({
        collection: 'resources',
        id: resource.id,
        data: { _status: 'published', workflowStatus: 'published' },
        overrideAccess: false,
        user: publisher,
      }),
    ).rejects.toThrow(/verifiedSource|source is verified/i)

    await payload.update({
      collection: 'resources',
      id: resource.id,
      data: { verifiedSource: true, _status: 'published', workflowStatus: 'published' },
      overrideAccess: false,
      user: publisher,
    })

    const publicResource = await payload.find({
      collection: 'resources',
      where: { slug: { equals: resource.slug } },
      depth: 1,
      overrideAccess: false,
    })
    expect(publicResource.totalDocs).toBe(1)
    expect(publicResource.docs[0]?.verifiedSource).toBe(true)
  })

  it('hides a private upload from other staff and anonymous visitors', async () => {
    const bytes = await sharp({
      create: { width: 16, height: 16, channels: 3, background: { r: 120, g: 30, b: 30 } },
    })
      .png()
      .toBuffer()
    const media = await payload.create({
      collection: 'media',
      data: {
        alt: 'WP5 private upload',
        consentStatus: 'pending',
        visibility: 'private',
      },
      file: {
        data: bytes,
        mimetype: 'image/png',
        name: `wp5-private-${suffix}.png`,
        size: bytes.length,
      },
      overrideAccess: false,
      user: editor,
    })
    createdMedia.push(media.id)

    const anon = await payload.find({
      collection: 'media',
      where: { id: { equals: media.id } },
      overrideAccess: false,
    })
    expect(anon.totalDocs).toBe(0)

    const owner = await payload.find({
      collection: 'media',
      where: { id: { equals: media.id } },
      overrideAccess: false,
      user: editor,
    })
    expect(owner.totalDocs).toBe(1)

    const otherStaff = await payload.find({
      collection: 'media',
      where: { id: { equals: media.id } },
      overrideAccess: false,
      user: faculty,
    })
    expect(otherStaff.totalDocs).toBe(0)

    const publisherView = await payload.find({
      collection: 'media',
      where: { id: { equals: media.id } },
      overrideAccess: false,
      user: publisher,
    })
    expect(publisherView.totalDocs).toBe(1)
  })

  it('archives a published record, removes it from public reads and restores it', async () => {
    const event = createdEvents[0]
    if (!event) throw new Error('Event fixture missing')

    await payload.update({
      collection: 'events',
      id: event,
      data: { workflowStatus: 'archived' },
      overrideAccess: false,
      user: publisher,
    })

    const hidden = await payload.find({
      collection: 'events',
      where: { id: { equals: event } },
      overrideAccess: false,
    })
    expect(hidden.totalDocs).toBe(0)

    await payload.update({
      collection: 'events',
      id: event,
      data: { workflowStatus: 'draft' },
      overrideAccess: false,
      user: publisher,
    })

    const restored = await payload.findByID({
      collection: 'events',
      id: event,
      draft: true,
      overrideAccess: false,
      user: publisher,
    })
    expect(restored.workflowStatus).toBe('draft')
    expect(restored._status).toBe('draft')
  })

  it('refuses to delete media that a published record still references', async () => {
    const mediaId = createdMedia[0]
    if (!mediaId) throw new Error('Event media fixture missing')
    await expect(
      payload.delete({
        collection: 'media',
        id: mediaId,
        overrideAccess: false,
        user: admin,
      }),
    ).rejects.toThrow(/still referenced/)
  })

  it('scopes audit log reads to the actor unless the user can publish', async () => {
    const editorLogs = await payload.find({
      collection: 'audit-logs',
      limit: 100,
      overrideAccess: false,
      user: editor,
    })
    expect(editorLogs.totalDocs).toBeGreaterThan(0)
    for (const log of editorLogs.docs) {
      const actor = log.actor
      expect(actor && typeof actor === 'object' ? actor.id : actor).toBe(editor.id)
    }

    const publisherLogs = await payload.find({
      collection: 'audit-logs',
      limit: 100,
      overrideAccess: false,
      user: publisher,
    })
    expect(publisherLogs.totalDocs).toBeGreaterThan(editorLogs.totalDocs)
    expect(publisherLogs.docs.some((log) => log.action === 'published')).toBe(true)
  })

  it('lets staff preview their own draft but not another editor’s draft', async () => {
    const draft = await payload.create({
      collection: 'announcements',
      data: {
        title: 'WP5 preview draft',
        slug: `wp5-preview-${suffix}`,
        excerpt: 'Only its author and publishers can preview this.',
        workflowStatus: 'draft',
      },
      draft: true,
      overrideAccess: false,
      user: editor,
    })

    const own = await payload.findByID({
      collection: 'announcements',
      id: draft.id,
      draft: true,
      overrideAccess: false,
      user: editor,
    })
    expect(own.title).toBe('WP5 preview draft')

    const publisherView = await payload.findByID({
      collection: 'announcements',
      id: draft.id,
      draft: true,
      overrideAccess: false,
      user: publisher,
    })
    expect(publisherView.title).toBe('WP5 preview draft')

    if (secondEditor.id !== editor.id) {
      await expect(
        payload.findByID({
          collection: 'announcements',
          id: draft.id,
          draft: true,
          overrideAccess: false,
          user: secondEditor,
        }),
      ).rejects.toThrow()
    }

    await payload.delete({ collection: 'announcements', id: draft.id, overrideAccess: true })
  })
})
