import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Payload } from 'payload'

import { createTestUser, deleteTestUsers } from './test-users'

const hasDatabase = Boolean(process.env.DATABASE_URL)
const suffix = Date.now().toString(36)

/**
 * Reproduces the production archived-row leak: cleanup changed the main row to
 * archived, but the latest version snapshot still says "published". An
 * anonymous `?draft=true` read queries the version snapshot, so the before-fix
 * code returned the archived record. These tests act through `overrideAccess:
 * false` and real users so Payload runs the same access control and collection
 * hooks as the REST endpoints.
 */
describe.skipIf(!hasDatabase)('Draft reads cannot expose archived records', () => {
  let payload: Payload
  let admin: Awaited<ReturnType<typeof createTestUser>>
  let publisher: Awaited<ReturnType<typeof createTestUser>>
  let editor: Awaited<ReturnType<typeof createTestUser>>
  let facultyUser: Awaited<ReturnType<typeof createTestUser>>
  let viewer: Awaited<ReturnType<typeof createTestUser>>

  const created: Array<{ collection: string; id: number | string }> = []

  let publishedAnnouncementId: number | string
  let staleAnnouncementId: number | string
  let editorDraftId: number | string
  let publishedResourceId: number | string
  let staleResourceId: number | string
  let publishedFacultyId: number | string
  let staleFacultyId: number | string
  let facultyOwnDraftId: number | string

  const slug = (label: string) => `draft-guard-${label}-${suffix}`

  async function createPublished(
    collection: 'announcements' | 'resources' | 'faculty',
    data: Record<string, unknown>,
  ) {
    const doc = await payload.create({
      collection,
      data: { ...data, workflowStatus: 'published' } as never,
      draft: false,
      overrideAccess: false,
      user: publisher,
    })
    created.push({ collection, id: doc.id })
    return doc
  }

  async function archiveMainRowOnly(
    collection: 'announcements' | 'resources' | 'faculty',
    id: number | string,
  ) {
    await payload.db.updateOne({
      collection,
      id,
      data: { _status: 'draft', workflowStatus: 'archived' },
    })
  }

  beforeAll(async () => {
    const { default: config } = await import('../../src/payload.config')
    const { getPayload } = await import('payload')
    payload = await getPayload({ config })

    admin = await createTestUser(payload, 'admin', suffix)
    publisher = await createTestUser(payload, 'publisher', suffix)
    editor = await createTestUser(payload, 'editor', suffix)
    facultyUser = await createTestUser(payload, 'faculty', suffix)
    viewer = await createTestUser(payload, 'viewer', suffix)

    const publishedAnnouncement = await createPublished('announcements', {
      title: 'Draft guard public notice',
      slug: slug('announcement-public'),
      excerpt: 'Visible to everyone after publication.',
    })
    publishedAnnouncementId = publishedAnnouncement.id

    const staleAnnouncement = await createPublished('announcements', {
      title: 'Draft guard archived notice',
      slug: slug('announcement-archived'),
      excerpt: 'Archived, but its old version snapshot still says published.',
    })
    staleAnnouncementId = staleAnnouncement.id
    await archiveMainRowOnly('announcements', staleAnnouncementId)

    const editorDraft = await payload.create({
      collection: 'announcements',
      data: {
        title: 'Draft guard editor draft',
        slug: slug('announcement-editor-draft'),
        excerpt: 'Only its author and publishers may read this draft.',
        workflowStatus: 'draft',
      },
      draft: true,
      overrideAccess: false,
      user: editor,
    })
    editorDraftId = editorDraft.id
    created.push({ collection: 'announcements', id: editorDraft.id })

    const publishedResource = await createPublished('resources', {
      title: 'Draft guard public resource',
      slug: slug('resource-public'),
      type: 'notes',
      verifiedSource: true,
    })
    publishedResourceId = publishedResource.id

    const staleResource = await createPublished('resources', {
      title: 'Draft guard archived resource',
      slug: slug('resource-archived'),
      type: 'notes',
      verifiedSource: true,
    })
    staleResourceId = staleResource.id
    await archiveMainRowOnly('resources', staleResourceId)

    const publishedFaculty = await createPublished('faculty', {
      name: 'Draft guard public faculty',
      slug: slug('faculty-public'),
      designation: 'Test record',
      verificationStatus: 'verified',
    })
    publishedFacultyId = publishedFaculty.id

    const staleFaculty = await createPublished('faculty', {
      name: 'Draft guard archived faculty',
      slug: slug('faculty-archived'),
      designation: 'Test record',
      verificationStatus: 'verified',
    })
    staleFacultyId = staleFaculty.id
    await archiveMainRowOnly('faculty', staleFacultyId)

    const facultyOwnDraft = await payload.create({
      collection: 'faculty',
      data: {
        name: 'Draft guard own faculty draft',
        slug: slug('faculty-own-draft'),
        designation: 'Test record',
        verificationStatus: 'unverified',
        workflowStatus: 'draft',
        user: facultyUser.id,
      },
      draft: true,
      overrideAccess: false,
      user: publisher,
    })
    facultyOwnDraftId = facultyOwnDraft.id
    created.push({ collection: 'faculty', id: facultyOwnDraft.id })
  })

  afterAll(async () => {
    for (const record of created.reverse()) {
      await payload
        .delete({ collection: record.collection as never, id: record.id, overrideAccess: true })
        .catch(() => undefined)
    }
    await deleteTestUsers(payload, [admin, publisher, editor, facultyUser, viewer])
    await payload.destroy()
  }, 120_000)

  it('reproduces an archived main row with a stale published version snapshot', async () => {
    const mainRow = await payload.findByID({
      collection: 'announcements',
      id: staleAnnouncementId,
      draft: false,
      depth: 0,
      overrideAccess: true,
    })
    expect(mainRow._status).toBe('draft')
    expect(mainRow.workflowStatus).toBe('archived')

    const snapshot = await payload.findByID({
      collection: 'announcements',
      id: staleAnnouncementId,
      draft: true,
      depth: 0,
      overrideAccess: true,
    })
    expect(snapshot._status).toBe('published')
    expect(snapshot.workflowStatus).toBe('published')
  })

  it('hides archived rows from anonymous draft lists and details while keeping published rows readable', async () => {
    for (const entry of [
      {
        collection: 'announcements' as const,
        staleId: staleAnnouncementId,
        staleSlug: slug('announcement-archived'),
        publicId: publishedAnnouncementId,
        publicSlug: slug('announcement-public'),
      },
      {
        collection: 'resources' as const,
        staleId: staleResourceId,
        staleSlug: slug('resource-archived'),
        publicId: publishedResourceId,
        publicSlug: slug('resource-public'),
      },
      {
        collection: 'faculty' as const,
        staleId: staleFacultyId,
        staleSlug: slug('faculty-archived'),
        publicId: publishedFacultyId,
        publicSlug: slug('faculty-public'),
      },
    ]) {
      const archivedList = await payload.find({
        collection: entry.collection,
        where: { slug: { equals: entry.staleSlug } },
        draft: true,
        overrideAccess: false,
        depth: 0,
      })
      expect(archivedList.totalDocs, `${entry.collection} archived list`).toBe(0)

      const publicList = await payload.find({
        collection: entry.collection,
        where: { slug: { equals: entry.publicSlug } },
        draft: true,
        overrideAccess: false,
        depth: 0,
      })
      expect(publicList.totalDocs, `${entry.collection} public list`).toBe(1)
      expect(publicList.docs[0]?.id, `${entry.collection} public list id`).toBe(entry.publicId)

      const archivedDetail = await payload
        .findByID({
          collection: entry.collection,
          id: entry.staleId,
          draft: true,
          overrideAccess: false,
          disableErrors: true,
          depth: 0,
        })
        .catch(() => null)
      expect(archivedDetail, `${entry.collection} archived detail`).toBeFalsy()

      const publicDetail = await payload.findByID({
        collection: entry.collection,
        id: entry.publicId,
        draft: true,
        overrideAccess: false,
        depth: 0,
      })
      expect(publicDetail.id, `${entry.collection} public detail`).toBe(entry.publicId)
    }

    const allNotices = await payload.find({
      collection: 'announcements',
      draft: true,
      overrideAccess: false,
      depth: 0,
      limit: 100,
    })
    expect(
      allNotices.docs.some((doc) => String(doc.id) === String(staleAnnouncementId)),
      'archived notice missing from unfiltered anonymous draft list',
    ).toBe(false)
    expect(allNotices.docs.every((doc) => doc.workflowStatus === 'published')).toBe(true)
  })

  it('keeps the read-only viewer on published reads only', async () => {
    const archivedList = await payload.find({
      collection: 'announcements',
      where: { slug: { equals: slug('announcement-archived') } },
      draft: true,
      overrideAccess: false,
      user: viewer,
      depth: 0,
    })
    expect(archivedList.totalDocs).toBe(0)

    const publicList = await payload.find({
      collection: 'announcements',
      where: { slug: { equals: slug('announcement-public') } },
      draft: true,
      overrideAccess: false,
      user: viewer,
      depth: 0,
    })
    expect(publicList.totalDocs).toBe(1)

    const archivedDetail = await payload
      .findByID({
        collection: 'announcements',
        id: staleAnnouncementId,
        draft: true,
        overrideAccess: false,
        user: viewer,
        disableErrors: true,
        depth: 0,
      })
      .catch(() => null)
    expect(archivedDetail).toBeFalsy()

    await expect(
      payload.update({
        collection: 'announcements',
        id: publishedAnnouncementId,
        data: { title: 'Viewer must not edit this' },
        overrideAccess: false,
        user: viewer,
      }),
    ).rejects.toThrow()
  })

  it('preserves editor draft and preview access without exposing archived rows owned by others', async () => {
    const ownDraft = await payload.findByID({
      collection: 'announcements',
      id: editorDraftId,
      draft: true,
      overrideAccess: false,
      user: editor,
      depth: 0,
    })
    expect(ownDraft.id).toBe(editorDraftId)
    expect(ownDraft.workflowStatus).toBe('draft')

    const ownList = await payload.find({
      collection: 'announcements',
      where: { slug: { equals: slug('announcement-editor-draft') } },
      draft: true,
      overrideAccess: false,
      user: editor,
      depth: 0,
    })
    expect(ownList.totalDocs).toBe(1)

    const publicDetail = await payload.findByID({
      collection: 'announcements',
      id: publishedAnnouncementId,
      draft: true,
      overrideAccess: false,
      user: editor,
      depth: 0,
    })
    expect(publicDetail.id).toBe(publishedAnnouncementId)

    const archivedList = await payload.find({
      collection: 'announcements',
      where: { slug: { equals: slug('announcement-archived') } },
      draft: true,
      overrideAccess: false,
      user: editor,
      depth: 0,
    })
    expect(archivedList.totalDocs).toBe(0)

    const archivedDetail = await payload
      .findByID({
        collection: 'announcements',
        id: staleAnnouncementId,
        draft: true,
        overrideAccess: false,
        user: editor,
        disableErrors: true,
        depth: 0,
      })
      .catch(() => null)
    expect(archivedDetail).toBeFalsy()
  })

  it('preserves faculty draft access to their own profile without exposing archived profiles', async () => {
    const ownDraft = await payload.findByID({
      collection: 'faculty',
      id: facultyOwnDraftId,
      draft: true,
      overrideAccess: false,
      user: facultyUser,
      depth: 0,
    })
    expect(ownDraft.id).toBe(facultyOwnDraftId)
    expect(ownDraft.workflowStatus).toBe('draft')

    const ownList = await payload.find({
      collection: 'faculty',
      where: { slug: { equals: slug('faculty-own-draft') } },
      draft: true,
      overrideAccess: false,
      user: facultyUser,
      depth: 0,
    })
    expect(ownList.totalDocs).toBe(1)

    const publicDetail = await payload.findByID({
      collection: 'faculty',
      id: publishedFacultyId,
      draft: true,
      overrideAccess: false,
      user: facultyUser,
      depth: 0,
    })
    expect(publicDetail.id).toBe(publishedFacultyId)

    const archivedList = await payload.find({
      collection: 'faculty',
      where: { slug: { equals: slug('faculty-archived') } },
      draft: true,
      overrideAccess: false,
      user: facultyUser,
      depth: 0,
    })
    expect(archivedList.totalDocs).toBe(0)

    const archivedDetail = await payload
      .findByID({
        collection: 'faculty',
        id: staleFacultyId,
        draft: true,
        overrideAccess: false,
        user: facultyUser,
        disableErrors: true,
        depth: 0,
      })
      .catch(() => null)
    expect(archivedDetail).toBeFalsy()
  })

  it('preserves publisher and admin draft access to archived rows and drafts', async () => {
    for (const user of [admin, publisher]) {
      const archivedDetail = await payload.findByID({
        collection: 'announcements',
        id: staleAnnouncementId,
        draft: true,
        overrideAccess: false,
        user,
        depth: 0,
      })
      expect(archivedDetail.id, user.role).toBe(staleAnnouncementId)

      const draftList = await payload.find({
        collection: 'announcements',
        where: { slug: { equals: slug('announcement-editor-draft') } },
        draft: true,
        overrideAccess: false,
        user,
        depth: 0,
      })
      expect(draftList.totalDocs, user.role).toBe(1)

      const archivedList = await payload.find({
        collection: 'announcements',
        where: { slug: { equals: slug('announcement-archived') } },
        draft: true,
        overrideAccess: false,
        user,
        depth: 0,
      })
      expect(archivedList.totalDocs, user.role).toBe(1)
    }
  })
})
