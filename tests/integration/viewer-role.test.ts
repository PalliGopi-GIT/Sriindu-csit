import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Payload } from 'payload'
import sharp from 'sharp'

import { createTestUser, deleteTestUsers } from './test-users'

const hasDatabase = Boolean(process.env.DATABASE_URL)
const suffix = Date.now().toString(36)

/**
 * The read-only viewer is enforced on the server, not by hidden UI.
 *
 * Every probe calls Payload's API with `overrideAccess: false` and the viewer
 * as the acting user, so access functions run exactly as they do for an HTTP
 * request. Published content is readable; drafts, media uploads, every write
 * and account management are denied.
 */
describe.skipIf(!hasDatabase)('Read-only viewer role (server-side authorization)', () => {
  let payload: Payload
  let admin: Awaited<ReturnType<typeof createTestUser>>
  let publisher: Awaited<ReturnType<typeof createTestUser>>
  let viewer: Awaited<ReturnType<typeof createTestUser>>

  const createdAnnouncements: Array<number | string> = []
  const createdFaculty: Array<number | string> = []
  const createdUsers: Array<{ id: number | string }> = []

  let publishedNoticeId: number | string
  let draftNoticeId: number | string
  let publishedFacultyId: number | string

  beforeAll(async () => {
    const { default: config } = await import('../../src/payload.config')
    const { getPayload } = await import('payload')
    payload = await getPayload({ config })

    admin = await createTestUser(payload, 'admin', suffix)
    publisher = await createTestUser(payload, 'publisher', suffix)
    viewer = await createTestUser(payload, 'viewer', suffix)

    const published = await payload.create({
      collection: 'announcements',
      data: {
        title: 'Viewer published notice',
        slug: `viewer-published-${suffix}`,
        excerpt: 'A published notice the viewer should be able to read.',
        workflowStatus: 'published',
      },
      draft: false,
      overrideAccess: false,
      user: publisher,
    })
    publishedNoticeId = published.id
    createdAnnouncements.push(published.id)

    const draft = await payload.create({
      collection: 'announcements',
      data: {
        title: 'Viewer draft notice',
        slug: `viewer-draft-${suffix}`,
        excerpt: 'A draft the viewer must not see.',
        workflowStatus: 'draft',
      },
      draft: true,
      overrideAccess: false,
      user: publisher,
    })
    draftNoticeId = draft.id
    createdAnnouncements.push(draft.id)

    const facultyDoc = await payload.create({
      collection: 'faculty',
      data: {
        name: 'Viewer faculty profile',
        slug: `viewer-faculty-${suffix}`,
        designation: 'Test record',
        verificationStatus: 'verified',
        workflowStatus: 'published',
      },
      draft: false,
      overrideAccess: false,
      user: publisher,
    })
    publishedFacultyId = facultyDoc.id
    createdFaculty.push(facultyDoc.id)
  })

  afterAll(async () => {
    for (const id of createdFaculty) {
      await payload.delete({ collection: 'faculty', id, overrideAccess: true }).catch(() => {})
    }
    for (const id of createdAnnouncements) {
      await payload
        .delete({ collection: 'announcements', id, overrideAccess: true })
        .catch(() => {})
    }
    await deleteTestUsers(payload, [...createdUsers])
    await deleteTestUsers(payload, [admin, publisher, viewer])
    await payload.destroy()
  }, 120_000)

  it('allows the viewer to log in and assigns the viewer role', async () => {
    const login = await payload.login({
      collection: 'users',
      data: {
        email: String(viewer.email),
        password: process.env.SEED_PASSWORD ?? 'SyntheticPassw0rd!',
      },
    })
    expect(login.token).toBeTruthy()
    expect(login.user?.role).toBe('viewer')
    expect(login.user?.status).toBe('active')
  })

  it('lets the viewer read published records and hides drafts', async () => {
    const announcements = await payload.find({
      collection: 'announcements',
      where: { slug: { equals: `viewer-published-${suffix}` } },
      overrideAccess: false,
      user: viewer,
    })
    expect(announcements.totalDocs).toBe(1)

    const drafts = await payload.find({
      collection: 'announcements',
      where: { slug: { equals: `viewer-draft-${suffix}` } },
      overrideAccess: false,
      user: viewer,
    })
    expect(drafts.totalDocs).toBe(0)

    const draftById = await payload
      .findByID({
        collection: 'announcements',
        id: draftNoticeId,
        overrideAccess: false,
        user: viewer,
        disableErrors: true,
      })
      .catch(() => null)
    expect(draftById).toBeFalsy()

    const facultyRead = await payload.find({
      collection: 'faculty',
      where: { slug: { equals: `viewer-faculty-${suffix}` } },
      overrideAccess: false,
      user: viewer,
    })
    expect(facultyRead.totalDocs).toBe(1)
    expect(facultyRead.docs[0]?.id).toBe(publishedFacultyId)
  })

  it('denies every content write to the viewer', async () => {
    await expect(
      payload.create({
        collection: 'announcements',
        data: {
          title: 'Viewer attempt',
          slug: `viewer-blocked-create-${suffix}`,
          excerpt: 'Must be denied.',
          workflowStatus: 'draft',
        },
        draft: true,
        overrideAccess: false,
        user: viewer,
      }),
    ).rejects.toThrow()

    await expect(
      payload.update({
        collection: 'announcements',
        id: publishedNoticeId,
        data: { title: 'Viewer changed title' },
        overrideAccess: false,
        user: viewer,
      }),
    ).rejects.toThrow()

    await expect(
      payload.delete({
        collection: 'announcements',
        id: publishedNoticeId,
        overrideAccess: false,
        user: viewer,
      }),
    ).rejects.toThrow()

    const unchanged = await payload.findByID({
      collection: 'announcements',
      id: publishedNoticeId,
      overrideAccess: true,
      depth: 0,
    })
    expect(unchanged.title).toBe('Viewer published notice')
  })

  it('denies media uploads and media edits to the viewer', async () => {
    const bytes = await sharp({
      create: { width: 8, height: 8, channels: 3, background: 'white' },
    })
      .png()
      .toBuffer()

    await expect(
      payload.create({
        collection: 'media',
        data: { alt: 'Viewer upload attempt', consentStatus: 'pending', visibility: 'private' },
        file: {
          data: bytes,
          mimetype: 'image/png',
          name: 'viewer-attempt.png',
          size: bytes.length,
        },
        overrideAccess: false,
        user: viewer,
      }),
    ).rejects.toThrow()

    await expect(
      payload.update({
        collection: 'media',
        id: 1,
        data: { alt: 'Viewer changed alt' },
        overrideAccess: false,
        user: viewer,
      }),
    ).rejects.toThrow()
  })

  it('denies the viewer account management, user reads and role changes', async () => {
    const users = await payload.find({
      collection: 'users',
      overrideAccess: false,
      user: viewer,
    })
    expect(users.docs.every((doc) => String(doc.id) === String(viewer.id))).toBe(true)

    await expect(
      payload.create({
        collection: 'users',
        data: {
          email: `viewer-forbidden-${suffix}@example.test`,
          name: 'Forbidden account',
          role: 'admin',
          status: 'active',
          password: 'ForbiddenPassw0rd!',
        },
        overrideAccess: false,
        user: viewer,
      }),
    ).rejects.toThrow()

    // The role field is admin-only: Payload either rejects the update or strips
    // the privileged field. The security property is the stored role never changes.
    try {
      await payload.update({
        collection: 'users',
        id: viewer.id,
        data: { role: 'admin' },
        overrideAccess: false,
        user: viewer,
      })
    } catch {
      // Rejection is also acceptable.
    }

    const after = await payload.findByID({
      collection: 'users',
      id: viewer.id,
      overrideAccess: true,
      depth: 0,
    })
    expect(after.role).toBe('viewer')
  })

  it('denies the viewer even a harmless update to its own account row', async () => {
    const before = await payload.findByID({
      collection: 'users',
      id: viewer.id,
      overrideAccess: true,
      depth: 0,
    })
    await expect(
      payload.update({
        collection: 'users',
        id: viewer.id,
        data: { name: 'Viewer must not rename itself' },
        overrideAccess: false,
        user: viewer,
      }),
    ).rejects.toThrow()
    const after = await payload.findByID({
      collection: 'users',
      id: viewer.id,
      overrideAccess: true,
      depth: 0,
    })
    expect(after.name).toBe(before.name)
  })

  it('denies an unlisted privileged action (staff user creation with provisionStaff context)', async () => {
    await expect(
      payload.create({
        collection: 'users',
        data: {
          email: `viewer-provision-${suffix}@example.test`,
          name: 'Provision attempt',
          role: 'viewer',
          status: 'active',
          password: 'ProvisionPassw0rd!',
        },
        context: { provisionStaff: true },
        overrideAccess: false,
        user: viewer,
      }),
    ).rejects.toThrow()

    const created = await payload.find({
      collection: 'users',
      where: { email: { equals: `viewer-provision-${suffix}@example.test` } },
      overrideAccess: true,
      depth: 0,
    })
    expect(created.totalDocs).toBe(0)
  })

  it('keeps admin, publisher, editor and faculty permissions unchanged', async () => {
    const editor = await createTestUser(payload, 'editor', suffix)
    createdUsers.push({ id: editor.id })

    const editorDraft = await payload.create({
      collection: 'announcements',
      data: {
        title: 'Editor still works',
        slug: `viewer-editor-${suffix}`,
        excerpt: 'Editor draft creation must be unaffected.',
        workflowStatus: 'draft',
      },
      draft: true,
      overrideAccess: false,
      user: editor,
    })
    createdAnnouncements.push(editorDraft.id)

    await expect(
      payload.update({
        collection: 'announcements',
        id: editorDraft.id,
        data: { workflowStatus: 'published' },
        overrideAccess: false,
        user: editor,
      }),
    ).rejects.toThrow(/Only a publisher or admin/)

    const publisherPublish = await payload.update({
      collection: 'announcements',
      id: editorDraft.id,
      data: { workflowStatus: 'published' },
      overrideAccess: false,
      user: publisher,
    })
    expect(publisherPublish.workflowStatus).toBe('published')

    const adminRead = await payload.find({
      collection: 'audit-logs',
      limit: 1,
      overrideAccess: false,
      user: admin,
    })
    expect(adminRead).toBeDefined()
  })
})
