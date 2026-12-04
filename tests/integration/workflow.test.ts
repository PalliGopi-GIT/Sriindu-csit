import { mkdir } from 'node:fs/promises'
import path from 'node:path'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Payload } from 'payload'
import sharp from 'sharp'

const hasDatabase = Boolean(process.env.DATABASE_URL)
const suffix = Date.now().toString(36)

describe.skipIf(!hasDatabase)('WP2 acceptance workflows (Neon)', () => {
  let payload: Payload
  let admin: Awaited<ReturnType<typeof findUser>>
  let publisher: Awaited<ReturnType<typeof findUser>>
  let editor: Awaited<ReturnType<typeof findUser>>
  let facultyUser: Awaited<ReturnType<typeof findUser>>

  const createdAnnouncements: Array<number | string> = []
  const createdFaculty: Array<number | string> = []
  const createdMedia: Array<number | string> = []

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
    facultyUser = await findUser('wp2.faculty@example.test')
  })

  afterAll(async () => {
    for (const id of createdFaculty) {
      await payload
        .delete({ collection: 'faculty', id, overrideAccess: true })
        .catch(() => undefined)
    }
    for (const id of createdAnnouncements) {
      await payload
        .delete({ collection: 'announcements', id, overrideAccess: true })
        .catch(() => undefined)
    }
    for (const id of createdMedia) {
      await payload.delete({ collection: 'media', id, overrideAccess: true }).catch(() => undefined)
    }
  })

  it('lets an editor create a draft that anonymous visitors cannot read', async () => {
    const doc = await payload.create({
      collection: 'announcements',
      data: {
        title: 'Integration draft notice',
        slug: `integration-draft-${suffix}`,
        excerpt: 'Draft created by an editor in the integration test.',
        workflowStatus: 'draft',
      },
      draft: true,
      overrideAccess: false,
      user: editor,
    })
    createdAnnouncements.push(doc.id)

    expect(doc.workflowStatus).toBe('draft')
    expect(doc._status).toBe('draft')
    const createdBy =
      doc.createdBy && typeof doc.createdBy === 'object' ? doc.createdBy.id : doc.createdBy
    expect(createdBy).toBe(editor.id)

    const anonymous = await payload.find({
      collection: 'announcements',
      where: { slug: { equals: doc.slug } },
      overrideAccess: false,
    })
    expect(anonymous.totalDocs).toBe(0)
  })

  it('blocks an editor from publishing, then allows a publisher to approve', async () => {
    const draft = await payload.find({
      collection: 'announcements',
      where: { slug: { equals: `integration-draft-${suffix}` } },
      limit: 1,
      overrideAccess: true,
    })
    const doc = draft.docs[0]
    expect(doc).toBeDefined()

    await expect(
      payload.update({
        collection: 'announcements',
        id: doc.id,
        data: { workflowStatus: 'published' },
        overrideAccess: false,
        user: editor,
      }),
    ).rejects.toThrow(/Only a publisher or admin/)

    const published = await payload.update({
      collection: 'announcements',
      id: doc.id,
      data: { workflowStatus: 'published' },
      overrideAccess: false,
      user: publisher,
    })
    expect(published.workflowStatus).toBe('published')
    expect(published._status).toBe('published')
    expect(published.publishedAt).toBeTruthy()
  })

  it('makes the approved notice public without any deploy', async () => {
    const anonymous = await payload.find({
      collection: 'announcements',
      where: { slug: { equals: `integration-draft-${suffix}` } },
      overrideAccess: false,
    })
    expect(anonymous.totalDocs).toBe(1)
    expect(anonymous.docs[0]?.title).toBe('Integration draft notice')
  })

  it('hides an archived notice, then restores it as a draft and republishes', async () => {
    const found = await payload.find({
      collection: 'announcements',
      where: { slug: { equals: `integration-draft-${suffix}` } },
      limit: 1,
      overrideAccess: true,
    })
    const doc = found.docs[0]

    await payload.update({
      collection: 'announcements',
      id: doc.id,
      data: { workflowStatus: 'archived' },
      overrideAccess: false,
      user: publisher,
    })

    let anonymous = await payload.find({
      collection: 'announcements',
      where: { slug: { equals: doc.slug } },
      overrideAccess: false,
    })
    expect(anonymous.totalDocs).toBe(0)

    const restored = await payload.update({
      collection: 'announcements',
      id: doc.id,
      data: { workflowStatus: 'draft' },
      overrideAccess: false,
      user: publisher,
    })
    expect(restored.workflowStatus).toBe('draft')

    await payload.update({
      collection: 'announcements',
      id: doc.id,
      data: { workflowStatus: 'published' },
      overrideAccess: false,
      user: publisher,
    })

    anonymous = await payload.find({
      collection: 'announcements',
      where: { slug: { equals: doc.slug } },
      overrideAccess: false,
    })
    expect(anonymous.totalDocs).toBe(1)
  })

  it('keeps expired notices and the seeded draft out of public reads', async () => {
    const expired = await payload.find({
      collection: 'announcements',
      where: { slug: { equals: 'synthetic-expired-notice' } },
      overrideAccess: false,
    })
    expect(expired.totalDocs).toBe(0)

    const draft = await payload.find({
      collection: 'announcements',
      where: { slug: { equals: 'synthetic-draft-notice' } },
      overrideAccess: false,
    })
    expect(draft.totalDocs).toBe(0)

    const published = await payload.find({
      collection: 'announcements',
      where: { slug: { equals: 'synthetic-published-notice' } },
      overrideAccess: false,
    })
    expect(published.totalDocs).toBe(1)
  })

  it('does not show one editor the other editor’s drafts', async () => {
    const secondEditor = await payload.create({
      collection: 'users',
      user: admin,
      data: {
        email: `wp2.editor2.${suffix}@example.test`,
        name: 'WP2 Second Editor',
        role: 'editor',
        status: 'active',
        password: `Test-${suffix}-password`,
      },
      overrideAccess: true,
    })

    const doc = await payload.create({
      collection: 'announcements',
      data: {
        title: 'Second editor draft',
        slug: `integration-editor2-${suffix}`,
        excerpt: 'Only its author and publishers should see this draft.',
        workflowStatus: 'draft',
      },
      draft: true,
      overrideAccess: false,
      user: secondEditor,
    })
    createdAnnouncements.push(doc.id)

    const asFirstEditor = await payload.find({
      collection: 'announcements',
      where: { slug: { equals: doc.slug } },
      overrideAccess: false,
      user: editor,
    })
    expect(asFirstEditor.totalDocs).toBe(0)

    const asPublisher = await payload.find({
      collection: 'announcements',
      where: { slug: { equals: doc.slug } },
      overrideAccess: false,
      user: publisher,
    })
    expect(asPublisher.totalDocs).toBe(1)

    await payload
      .delete({ collection: 'users', id: secondEditor.id, overrideAccess: true })
      .catch(() => undefined)
  })

  it('lets faculty edit their own draft profile but not publish or self-verify', async () => {
    const doc = await payload.create({
      collection: 'faculty',
      data: {
        name: 'Integration Test Faculty',
        slug: `integration-faculty-${suffix}`,
        designation: 'Test record',
        specialization: 'Testing',
        verificationStatus: 'unverified',
        workflowStatus: 'draft',
        user: facultyUser.id,
      },
      draft: true,
      overrideAccess: false,
      user: admin,
    })
    createdFaculty.push(doc.id)

    const edited = await payload.update({
      collection: 'faculty',
      id: doc.id,
      data: { specialization: 'Updated by the faculty member' },
      overrideAccess: false,
      user: facultyUser,
    })
    expect(edited.specialization).toBe('Updated by the faculty member')

    await expect(
      payload.update({
        collection: 'faculty',
        id: doc.id,
        data: { workflowStatus: 'published' },
        overrideAccess: false,
        user: facultyUser,
      }),
    ).rejects.toThrow(/Only a publisher or admin/)

    // Field-level access strips forbidden values rather than trusting them.
    await payload.update({
      collection: 'faculty',
      id: doc.id,
      data: { verificationStatus: 'verified' },
      overrideAccess: false,
      user: facultyUser,
    })

    const afterAttempt = await payload.findByID({
      collection: 'faculty',
      id: doc.id,
      overrideAccess: true,
      depth: 0,
    })
    expect(afterAttempt.verificationStatus).toBe('unverified')

    await expect(
      payload.update({
        collection: 'faculty',
        id: doc.id,
        data: { workflowStatus: 'published' },
        overrideAccess: false,
        user: publisher,
      }),
    ).rejects.toThrow(/Verify the faculty record/)

    const anonymousBefore = await payload.find({
      collection: 'faculty',
      where: { slug: { equals: doc.slug } },
      overrideAccess: false,
    })
    expect(anonymousBefore.totalDocs).toBe(0)

    await payload.update({
      collection: 'faculty',
      id: doc.id,
      data: { verificationStatus: 'verified', workflowStatus: 'published' },
      overrideAccess: false,
      user: publisher,
    })

    const anonymousAfter = await payload.find({
      collection: 'faculty',
      where: { slug: { equals: doc.slug } },
      overrideAccess: false,
    })
    expect(anonymousAfter.totalDocs).toBe(1)
  })

  it('refuses to delete media that a faculty profile still references', async () => {
    const fixturesDir = path.resolve(process.cwd(), 'tests/fixtures/generated')
    await mkdir(fixturesDir, { recursive: true })
    const filePath = path.join(fixturesDir, `integration-media-${suffix}.png`)
    await sharp({
      create: { width: 120, height: 120, channels: 3, background: { r: 99, g: 102, b: 241 } },
    })
      .png()
      .toFile(filePath)

    const media = await payload.create({
      collection: 'media',
      data: {
        alt: 'Integration test image',
        consentStatus: 'approved',
        visibility: 'public',
      },
      filePath,
      overrideAccess: false,
      user: admin,
    })
    createdMedia.push(media.id)

    const doc = await payload.create({
      collection: 'faculty',
      data: {
        name: 'Integration Media Reference',
        slug: `integration-media-ref-${suffix}`,
        designation: 'Test record',
        verificationStatus: 'unverified',
        workflowStatus: 'draft',
        photo: media.id,
      },
      draft: true,
      overrideAccess: true,
      user: admin,
    })

    await expect(
      payload.delete({ collection: 'media', id: media.id, overrideAccess: true }),
    ).rejects.toThrow(/referenced/)

    await payload.delete({ collection: 'faculty', id: doc.id, overrideAccess: true })
    await payload.delete({ collection: 'media', id: media.id, overrideAccess: true })
    createdMedia.splice(createdMedia.indexOf(media.id), 1)
  })

  it('keeps an editor upload private until a publisher approves it', async () => {
    const bytes = await sharp({ create: { width: 8, height: 8, channels: 3, background: 'white' } })
      .png()
      .toBuffer()
    const asset = await payload.create({
      collection: 'media',
      data: { alt: 'Synthetic private fixture', consentStatus: 'approved', visibility: 'public' },
      file: { data: bytes, mimetype: 'image/png', name: 'private-fixture.png', size: bytes.length },
      overrideAccess: false,
      user: editor,
    })
    createdMedia.push(asset.id)
    expect(asset.visibility).toBe('private')
    expect(asset.consentStatus).toBe('pending')
    expect(asset.originalFilename).toBe('private-fixture.png')
    expect(asset.filename).toMatch(/^[a-f0-9-]{36}\.png$/)
    const publicView = await payload.find({
      collection: 'media',
      where: { id: { equals: asset.id } },
      overrideAccess: false,
    })
    expect(publicView.totalDocs).toBe(0)
    const approved = await payload.update({
      collection: 'media',
      id: asset.id,
      data: { consentStatus: 'approved', visibility: 'public' },
      overrideAccess: false,
      user: publisher,
    })
    expect(approved.visibility).toBe('public')
  })

  it('records publish transitions in the append-only audit log', async () => {
    const found = await payload.find({
      collection: 'announcements',
      where: { slug: { equals: `integration-draft-${suffix}` } },
      limit: 1,
      overrideAccess: true,
    })
    const doc = found.docs[0]

    const logs = await payload.find({
      collection: 'audit-logs',
      where: { documentId: { equals: String(doc.id) } },
      limit: 10,
      overrideAccess: true,
    })

    expect(logs.totalDocs).toBeGreaterThan(0)
    expect(logs.docs.some((log) => log.action === 'published')).toBe(true)
  })

  it('denies a disabled account both login and role-based access', async () => {
    const email = `wp2.disabled.${suffix}@example.test`
    const password = `Disabled-${suffix}-password`

    const disabled = await payload.create({
      collection: 'users',
      user: admin,
      data: {
        email,
        name: 'WP2 Disabled User',
        role: 'admin',
        status: 'disabled',
        password,
      },
      overrideAccess: true,
    })

    // A staff member may already have a session when the administrator deactivates them.
    await payload.update({
      collection: 'users',
      id: disabled.id,
      data: { status: 'active' },
      user: admin,
      overrideAccess: false,
    })
    const login = await payload.login({ collection: 'users', data: { email, password } })
    if (!login.token) throw new Error('Expected a development session')
    await payload.update({
      collection: 'users',
      id: disabled.id,
      data: { status: 'disabled' },
      user: admin,
      overrideAccess: false,
    })
    const session = await payload.auth({
      headers: new Headers({ Authorization: 'JWT ' + login.token }),
    })
    const privateReads = await payload.find({
      collection: 'announcements',
      where: { slug: { equals: 'synthetic-draft-notice' } },
      user: session.user,
      overrideAccess: false,
    })
    expect(privateReads.totalDocs).toBe(0)

    await expect(payload.login({ collection: 'users', data: { email, password } })).rejects.toThrow(
      /disabled/i,
    )

    const drafts = await payload.find({
      collection: 'announcements',
      where: { slug: { equals: 'synthetic-draft-notice' } },
      overrideAccess: false,
      user: disabled,
    })
    expect(drafts.totalDocs).toBe(0)

    await payload
      .delete({ collection: 'users', id: disabled.id, overrideAccess: true })
      .catch(() => undefined)
  })
})
