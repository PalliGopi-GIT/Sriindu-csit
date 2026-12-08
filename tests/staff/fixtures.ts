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
  await payload.destroy()
}
main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Fixture failed', err.name, err.status ?? '')
    process.exit(1)
  })
