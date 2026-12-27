import 'dotenv/config'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { getPayload } from 'payload'
import sharp from 'sharp'
import config from '../../src/payload.config'

async function main() {
  assert.equal(new URL(process.env.DATABASE_URL!).host, '127.0.0.1:55446')
  assert.equal(process.env.S3_BUCKET, 'staff-portal-ad-dev')
  const payload = await getPayload({ config })
  const users = []
  for (const role of ['publisher', 'editor', 'faculty', 'admin'] as const) {
    users.push(
      await payload.create({
        collection: 'users',
        data: {
          email: role + '@example.test',
          name: 'Test ' + role,
          password: process.env.SEED_PASSWORD,
          role,
          status: 'active',
        },
        context: { system: true, provisionStaff: true },
      }),
    )
  }
  await payload.create({
    collection: 'users',
    data: {
      email: 'disabled@example.test',
      name: 'Test disabled',
      password: process.env.SEED_PASSWORD,
      role: 'editor',
      status: 'disabled',
    },
    context: { system: true, provisionStaff: true },
  })
  await payload.create({
    collection: 'users',
    data: {
      email: 'locked@example.test',
      name: 'Test locked',
      password: process.env.SEED_PASSWORD,
      role: 'editor',
      status: 'active',
    },
    context: { system: true, provisionStaff: true },
  })
  const [user, editor] = users
  const bytes = await sharp({ create: { width: 16, height: 16, channels: 3, background: 'teal' } })
    .png()
    .toBuffer()
  const media = await payload.create({
    collection: 'media',
    user: editor,
    overrideAccess: false,
    data: { alt: 'Synthetic teal square', consentStatus: 'pending', visibility: 'private' },
    file: { name: randomUUID() + '.png', mimetype: 'image/png', size: bytes.length, data: bytes },
  })
  assert.equal(media.visibility, 'private')
  await payload.update({
    collection: 'media',
    id: media.id,
    user,
    overrideAccess: false,
    data: { visibility: 'public', consentStatus: 'approved' },
  })
  console.log('PASS private upload and publisher approval')
  const draft = await payload.create({
    collection: 'gallery-albums',
    draft: true,
    user: editor,
    overrideAccess: false,
    data: {
      title: 'Orientation photographs',
      slug: 'orientation-test',
      category: 'academic',
      cover: media.id,
      items: [{ image: media.id, order: 1 }],
      workflowStatus: 'draft',
    },
  })
  const album = { collection: 'gallery-albums' as const, id: draft.id, overrideAccess: false }
  await payload.update({
    ...album,
    user: editor,
    draft: true,
    data: { workflowStatus: 'in_review' },
  })
  await payload.update({ ...album, user, data: { workflowStatus: 'published' } })
  await payload.update({
    ...album,
    user: editor,
    draft: true,
    data: { title: 'Revised orientation photographs' },
  })
  console.log('PASS published album draft save')
  const publicAlbum = await payload.findByID({ ...album, depth: 0 })
  assert.equal(publicAlbum.title, 'Orientation photographs')
  const revision = await payload.findByID({ ...album, user, draft: true, depth: 0 })
  assert.equal(revision.title, 'Revised orientation photographs')
  await payload.update({
    ...album,
    user: editor,
    draft: true,
    data: { workflowStatus: 'in_review' },
  })
  const notice = await payload.create({
    collection: 'announcements',
    user: editor,
    overrideAccess: false,
    draft: true,
    data: {
      title: 'Laboratory timetable',
      slug: 'timetable-test',
      excerpt: 'Synthetic review exercise.',
      workflowStatus: 'draft',
    },
  })
  await payload.update({
    collection: 'announcements',
    id: notice.id,
    user: editor,
    overrideAccess: false,
    draft: true,
    data: { workflowStatus: 'in_review' },
  })
  console.log('PASS isolated private upload and published album revision isolation')

  // AD-2 media library fixtures. They stay separate from the workflow records
  // above so the AD-1 dashboard assertions keep their existing top eight.
  const pendingImages: Array<[string, string]> = [
    ['Assembly audience in the main auditorium', 'Students seated at the department assembly.'],
    ['Workshop participants at the robotics lab', 'Participants testing a small robot arm.'],
    [
      'Seminar speaker beside the projector screen',
      'Guest speaker answering questions after the seminar.',
    ],
  ]
  for (const [alt, notes] of pendingImages) {
    const bytes = await sharp({
      create: { width: 640, height: 480, channels: 3, background: '#2f5d8a' },
    })
      .jpeg({ quality: 70 })
      .toBuffer()
    await payload.create({
      collection: 'media',
      user: editor,
      overrideAccess: false,
      data: { alt, consentNotes: notes, consentStatus: 'pending', visibility: 'private' },
      file: {
        name: randomUUID() + '.jpg',
        mimetype: 'image/jpeg',
        size: bytes.length,
        data: bytes,
      },
    })
  }
  const facultyBytes = await sharp({
    create: { width: 640, height: 480, channels: 3, background: '#6b4c2a' },
  })
    .jpeg({ quality: 70 })
    .toBuffer()
  await payload.create({
    collection: 'media',
    user: users[2],
    overrideAccess: false,
    data: {
      alt: 'Library reading room during examinations',
      consentNotes: 'Library staff confirmed the room may be photographed.',
      consentStatus: 'pending',
      visibility: 'private',
    },
    file: {
      name: randomUUID() + '.jpg',
      mimetype: 'image/jpeg',
      size: facultyBytes.length,
      data: facultyBytes,
    },
  })
  // A structurally valid ISO base media container: an ftyp box followed by a
  // free box. Payload rejects buffers that do not parse as boxes, and this
  // fixture only needs to be recognised as video/mp4.
  const video = Buffer.alloc(32)
  video.writeUInt32BE(16, 0)
  video.write('ftyp', 4, 'ascii')
  video.write('isom', 8, 'ascii')
  video.writeUInt32BE(512, 12)
  video.writeUInt32BE(16, 16)
  video.write('free', 20, 'ascii')
  await payload.create({
    collection: 'media',
    user: editor,
    overrideAccess: false,
    data: {
      alt: 'Orientation highlights video',
      consentNotes: 'Consent note is incomplete until a poster is chosen.',
      consentStatus: 'pending',
      visibility: 'private',
    },
    file: {
      name: randomUUID() + '.mp4',
      mimetype: 'video/mp4',
      size: video.length,
      data: video,
    },
  })
  const pdf = Buffer.from(
    '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\nxref\n0 2\n0000000000 65535 f \n0000000009 00000 n \ntrailer\n<< /Size 2 /Root 1 0 R >>\nstartxref\n45\n%%EOF\n',
  )
  await payload.create({
    collection: 'media',
    user: editor,
    overrideAccess: false,
    data: {
      alt: 'Synthetic laboratory manual',
      consentNotes: 'Synthetic fixture.',
      consentStatus: 'pending',
      visibility: 'private',
    },
    file: {
      name: randomUUID() + '.pdf',
      mimetype: 'application/pdf',
      size: pdf.length,
      data: pdf,
    },
  })
  console.log('PASS media library fixtures')

  // AD-3 gallery album fixtures. The AD-3 browser spec creates its own albums
  // through the portal, so these only seed the list and review-queue screens
  // with one archived album and one submitted announcement already waiting.
  const [publisherUser, editorUser] = users
  const albumImage = await sharp({
    create: { width: 800, height: 600, channels: 3, background: '#3f6c4f' },
  })
    .jpeg({ quality: 70 })
    .toBuffer()
  const albumPhoto = await payload.create({
    collection: 'media',
    user: publisherUser,
    overrideAccess: false,
    data: {
      alt: 'Refurbished study hall with new shelving',
      consentStatus: 'approved',
      visibility: 'public',
    },
    file: {
      name: randomUUID() + '.jpg',
      mimetype: 'image/jpeg',
      size: albumImage.length,
      data: albumImage,
    },
  })
  await payload.create({
    collection: 'gallery-albums',
    user: publisherUser,
    overrideAccess: false,
    data: {
      title: 'Library renovation archive',
      slug: 'library-renovation-archive',
      category: 'academic',
      academicYear: '2025-26',
      cover: albumPhoto.id,
      items: [{ image: albumPhoto.id, order: 0, caption: 'Reading room' }],
      workflowStatus: 'archived',
      _status: 'draft',
    },
  })
  await payload.create({
    collection: 'announcements',
    user: editorUser,
    overrideAccess: false,
    draft: true,
    data: {
      title: 'Guest lecture on distributed systems',
      slug: 'guest-lecture-distributed-systems',
      excerpt: 'Synthetic AD-3 queue fixture awaiting a publisher decision.',
      workflowStatus: 'in_review',
    },
  })
  console.log('PASS gallery and review queue fixtures')

  // AD-4 faculty self-service fixture. The profile belongs to the faculty
  // account, which is what the edit rule checks.
  const facultyProfile = await payload.create({
    collection: 'faculty',
    user: publisherUser,
    overrideAccess: false,
    data: {
      name: 'Test faculty',
      slug: 'test-faculty-profile',
      designation: 'Assistant Professor',
      qualifications: 'M.Tech (verified in fixture only)',
      specialization: 'Synthetic data systems',
      bio: 'Synthetic profile used by the staff portal browser test.',
      verificationStatus: 'verified',
      user: users[2].id,
      workflowStatus: 'published',
      _status: 'published',
    },
  })
  if (!facultyProfile.id) throw new Error('Faculty profile fixture was not created')

  // AD-4 event fixture: published, with a cover, so the events list and the
  // publish transition have real data.
  const eventBytes = await sharp({
    create: { width: 800, height: 500, channels: 3, background: '#2f5d8a' },
  })
    .jpeg({ quality: 70 })
    .toBuffer()
  const eventCover = await payload.create({
    collection: 'media',
    user: publisherUser,
    overrideAccess: false,
    data: {
      alt: 'Auditorium during a department seminar',
      consentStatus: 'approved',
      visibility: 'public',
    },
    file: {
      name: randomUUID() + '.jpg',
      mimetype: 'image/jpeg',
      size: eventBytes.length,
      data: eventBytes,
    },
  })
  await payload.create({
    collection: 'events',
    user: publisherUser,
    overrideAccess: false,
    data: {
      title: 'Synthetic industry seminar',
      slug: 'synthetic-industry-seminar',
      description: 'Synthetic event used by the staff portal browser test.',
      academicYear: '2026-27',
      category: 'technical',
      startDate: new Date('2026-02-10T09:00:00.000Z').toISOString(),
      cover: eventCover.id,
      workflowStatus: 'published',
      _status: 'published',
    },
  })
  console.log('PASS faculty self-service and event fixtures')
  await payload.destroy()
}
main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Fixture failed', err.name, err.status ?? '')
    process.exit(1)
  })
