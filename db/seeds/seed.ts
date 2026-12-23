import 'dotenv/config'

import { randomBytes } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'

import { getPayload } from 'payload'
import sharp from 'sharp'

import { assertSeedTarget } from '../../scripts/lib/seed-guard'
import config from '../../src/payload.config'

// Refuse production/main targets before Payload connects. `NEON_BRANCH=main`
// is the operational `.env` value; an isolated branch or local disposable
// Postgres must set a different branch (or leave it unset) and ALLOW_SEED=true.
assertSeedTarget()

const SEED_PASSWORD = process.env.SEED_PASSWORD

/**
 * Fixture accounts are test scaffolding, not operators. Creating them is opt-in
 * so an ordinary seed run can never mint an administrator with a known password.
 */
const SEED_TEST_ACCOUNTS = process.env.SEED_TEST_ACCOUNTS === '1'

if (SEED_TEST_ACCOUNTS && (!SEED_PASSWORD || SEED_PASSWORD.length < 12)) {
  throw new Error('SEED_PASSWORD must be set to at least 12 characters when SEED_TEST_ACCOUNTS=1.')
}

const payload = await getPayload({ config })

type SeedUser = {
  email: string
  name: string
  role: 'admin' | 'publisher' | 'editor' | 'faculty' | 'viewer'
}

const seedUsers: SeedUser[] = [
  { email: 'wp2.admin@example.test', name: 'WP2 Test Admin', role: 'admin' },
  { email: 'wp2.publisher@example.test', name: 'WP2 Test Publisher', role: 'publisher' },
  { email: 'wp2.editor@example.test', name: 'WP2 Test Editor', role: 'editor' },
  { email: 'wp2.faculty@example.test', name: 'WP2 Test Faculty', role: 'faculty' },
  { email: 'wp2.viewer@example.test', name: 'WP2 Test Viewer', role: 'viewer' },
]

/**
 * Reconcile a fixture account without ever re-enabling it or resetting its
 * password. An existing row only gets its cosmetic fields corrected; account
 * state stays whatever the operator last set. Reactivating a disabled fixture
 * here is what previously brought `WP2 Test Admin` back with a known password.
 */
async function ensureUser(seed: SeedUser) {
  const existing = await payload.find({
    collection: 'users',
    where: { email: { equals: seed.email } },
    limit: 1,
    overrideAccess: true,
  })

  if (existing.docs[0]) {
    return payload.update({
      collection: 'users',
      id: existing.docs[0].id,
      data: {
        name: seed.name,
        role: seed.role,
      },
      overrideAccess: true,
    })
  }

  // A new fixture account is created disabled: it must be enabled deliberately.
  return payload.create({
    collection: 'users',
    context: { provisionStaff: true },
    data: {
      email: seed.email,
      name: seed.name,
      role: seed.role,
      status: 'disabled',
      password: SEED_PASSWORD,
    },
    overrideAccess: true,
  })
}

if (SEED_TEST_ACCOUNTS) {
  for (const seed of seedUsers) {
    await ensureUser(seed)
  }
  payload.logger.info(
    'SEED_TEST_ACCOUNTS=1: fixture accounts reconciled (existing rows left as-is).',
  )
}

/**
 * Synthetic content still needs a real publishing actor, because the workflow
 * hooks require a publisher and attribution must point at a genuine account. A
 * fixture is never used for this any more: it would mean seeding required a
 * privileged test account to exist and be active.
 *
 * On a fresh isolated database (CI) there is no administrator yet. Setting
 * SEED_CREATE_ACTOR=1 creates a one-off publisher with a random password that is
 * never logged or recorded. The guard above prevents this on production/main.
 */
const SEED_CREATE_ACTOR = process.env.SEED_CREATE_ACTOR === '1'

let admin = (
  await payload.find({
    collection: 'users',
    where: { and: [{ role: { equals: 'admin' } }, { status: { equals: 'active' } }] },
    limit: 1,
    overrideAccess: true,
  })
).docs[0]

if (!admin && SEED_CREATE_ACTOR) {
  admin = await payload.create({
    collection: 'users',
    context: { provisionStaff: true },
    data: {
      email: `seed-publisher-${Date.now()}@seed.invalid`,
      name: 'Synthetic Seed Publisher (non-login)',
      role: 'admin',
      status: 'active',
      password: randomBytes(32).toString('hex'),
    },
    overrideAccess: true,
  })
  payload.logger.info(
    `Created a one-off seed publisher (id=${admin.id}) with a random, unrecorded password.`,
  )
}

if (!admin) {
  throw new Error(
    'Seeding needs an active administrator to act as the publisher. Sign in as a real admin ' +
      'account first, or set SEED_CREATE_ACTOR=1 on an isolated target to create a one-off ' +
      'publisher with an unrecorded random password. Fixture accounts are never reactivated.',
  )
}

const fixturesDir = path.resolve(process.cwd(), 'tests/fixtures/generated')
await mkdir(fixturesDir, { recursive: true })

async function makeImage(name: string, colour: { r: number; g: number; b: number }) {
  const filePath = path.join(fixturesDir, name)
  await sharp({
    create: { width: 320, height: 320, channels: 3, background: colour },
  })
    .png()
    .toFile(filePath)
  return filePath
}

async function ensureMedia(options: {
  originalFilename: string
  alt: string
  caption: string
  colour: { r: number; g: number; b: number }
}) {
  const existing = await payload.find({
    collection: 'media',
    where: { originalFilename: { equals: options.originalFilename } },
    limit: 1,
    overrideAccess: true,
  })
  if (existing.docs[0]) return existing.docs[0]

  const filePath = await makeImage(options.originalFilename, options.colour)
  return payload.create({
    collection: 'media',
    data: {
      alt: options.alt,
      caption: options.caption,
      consentStatus: 'approved',
      visibility: 'public',
      academicYear: '2026-27',
    },
    filePath,
    overrideAccess: true,
    user: admin,
  })
}

const facultyPhoto = await ensureMedia({
  originalFilename: 'seed-faculty-photo.png',
  alt: 'Solid blue placeholder used for the synthetic faculty test record.',
  caption: 'Synthetic test image generated by the seed script.',
  colour: { r: 29, g: 78, b: 216 },
})

const eventPhotoOne = await ensureMedia({
  originalFilename: 'seed-event-one.png',
  alt: 'Solid cyan placeholder used for the synthetic event album.',
  caption: 'Synthetic test image generated by the seed script.',
  colour: { r: 6, g: 182, b: 212 },
})

const eventPhotoTwo = await ensureMedia({
  originalFilename: 'seed-event-two.png',
  alt: 'Solid amber placeholder used for the synthetic event album.',
  caption: 'Synthetic test image generated by the seed script.',
  colour: { r: 245, g: 158, b: 11 },
})

await payload.updateGlobal({
  slug: 'site-settings',
  data: {
    departmentName: 'Department of Computer Science & Information Technology',
    collegeName: 'Sri Indu College of Engineering & Technology',
    canonicalBaseUrl: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  },
  overrideAccess: true,
  user: admin,
})

async function ensureFaculty(options: {
  slug: string
  name: string
  workflowStatus: 'draft' | 'published'
  photo?: number
}) {
  const existing = await payload.find({
    collection: 'faculty',
    where: { slug: { equals: options.slug } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })

  const data = {
    name: options.name,
    slug: options.slug,
    designation: 'Test record — not a real appointment',
    specialization: 'Synthetic test data',
    bio: 'Created by the WP2 seed script to exercise the faculty workflow. This is not a real staff profile.',
    verificationStatus:
      options.workflowStatus === 'published' ? ('verified' as const) : ('unverified' as const),
    displayOrder: 1,
    workflowStatus: options.workflowStatus,
    ...(options.photo ? { photo: options.photo } : {}),
  }

  if (existing.docs[0]) {
    return payload.update({
      collection: 'faculty',
      id: existing.docs[0].id,
      data,
      overrideAccess: true,
      user: admin,
    })
  }

  return payload.create({
    collection: 'faculty',
    data,
    overrideAccess: true,
    user: admin,
  })
}

await ensureFaculty({
  slug: 'synthetic-faculty-a',
  name: 'Synthetic Faculty Record A',
  workflowStatus: 'published',
  photo: facultyPhoto.id as number,
})

await ensureFaculty({
  slug: 'synthetic-faculty-b',
  name: 'Synthetic Faculty Record B',
  workflowStatus: 'draft',
})

async function ensureAnnouncement(options: {
  slug: string
  title: string
  excerpt: string
  workflowStatus: 'draft' | 'published'
  pinned?: boolean
  publishedAt?: string
  expiresAt?: string
}) {
  const existing = await payload.find({
    collection: 'announcements',
    where: { slug: { equals: options.slug } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })

  const data = {
    title: options.title,
    slug: options.slug,
    excerpt: options.excerpt,
    workflowStatus: options.workflowStatus,
    pinned: options.pinned ?? false,
    priority: options.pinned ? 10 : 0,
    ...(options.publishedAt ? { publishedAt: options.publishedAt } : {}),
    ...(options.expiresAt ? { expiresAt: options.expiresAt } : {}),
  }

  if (existing.docs[0]) {
    return payload.update({
      collection: 'announcements',
      id: existing.docs[0].id,
      data,
      overrideAccess: true,
      user: admin,
    })
  }

  return payload.create({
    collection: 'announcements',
    data,
    overrideAccess: true,
    user: admin,
  })
}

await ensureAnnouncement({
  slug: 'synthetic-published-notice',
  title: 'Synthetic published notice (test data)',
  excerpt:
    'This notice was created by the WP2 seed script to prove the publish pipeline. It is not a department announcement.',
  workflowStatus: 'published',
  pinned: true,
  publishedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
})

await ensureAnnouncement({
  slug: 'synthetic-draft-notice',
  title: 'Synthetic draft notice (must stay private)',
  excerpt: 'If this text is visible on the public site, the draft access rules are broken.',
  workflowStatus: 'draft',
})

await ensureAnnouncement({
  slug: 'synthetic-expired-notice',
  title: 'Synthetic expired notice (must stay hidden)',
  excerpt: 'This notice expired and must not appear in public lists or search.',
  workflowStatus: 'published',
  publishedAt: '2025-01-10T00:00:00.000Z',
  expiresAt: '2025-02-10T00:00:00.000Z',
})

const existingEvent = await payload.find({
  collection: 'events',
  where: { slug: { equals: 'synthetic-event-album' } },
  limit: 1,
  depth: 0,
  overrideAccess: true,
})

const eventData = {
  title: 'Synthetic event album (test data)',
  slug: 'synthetic-event-album',
  description:
    'A synthetic album with two generated images, used to verify the gallery and media reference rules.',
  academicYear: '2026-27',
  category: 'technical' as const,
  startDate: '2026-11-01T00:00:00.000Z',
  cover: eventPhotoOne.id as number,
  gallery: [
    { image: eventPhotoOne.id as number, caption: 'Synthetic image one', order: 1 },
    { image: eventPhotoTwo.id as number, caption: 'Synthetic image two', order: 2 },
  ],
  workflowStatus: 'published' as const,
}

if (existingEvent.docs[0]) {
  await payload.update({
    collection: 'events',
    id: existingEvent.docs[0].id,
    data: eventData,
    overrideAccess: true,
    user: admin,
  })
} else {
  await payload.create({
    collection: 'events',
    data: eventData,
    overrideAccess: true,
    user: admin,
  })
}

const academicYear = await (async () => {
  const existing = await payload.find({
    collection: 'academic-years',
    where: { label: { equals: '2026-27' } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const data = {
    label: '2026-27',
    startDate: '2026-06-01T00:00:00.000Z',
    endDate: '2027-05-31T00:00:00.000Z',
    isCurrent: true,
    notes: 'Synthetic academic year created by the WP3 seed script.',
  }
  if (existing.docs[0]) {
    return payload.update({
      collection: 'academic-years',
      id: existing.docs[0].id,
      data,
      overrideAccess: true,
      user: admin,
    })
  }
  return payload.create({ collection: 'academic-years', data, overrideAccess: true, user: admin })
})()

const program = await (async () => {
  const existing = await payload.find({
    collection: 'programs',
    where: { slug: { equals: 'synthetic-btech-csit' } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const data = {
    name: 'Synthetic B.Tech CSIT Programme',
    slug: 'synthetic-btech-csit',
    code: 'SYN-CSIT',
    level: 'ug' as const,
    durationYears: 4,
    intake: 120,
    description: 'Synthetic programme record used only to verify the WP3 schema.',
    verificationStatus: 'verified' as const,
    displayOrder: 1,
  }
  if (existing.docs[0]) {
    return payload.update({
      collection: 'programs',
      id: existing.docs[0].id,
      data,
      overrideAccess: true,
      user: admin,
    })
  }
  return payload.create({ collection: 'programs', data, overrideAccess: true, user: admin })
})()

const regulation = await (async () => {
  const existing = await payload.find({
    collection: 'regulations',
    where: { code: { equals: 'SYN-R22' } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const data = {
    code: 'SYN-R22',
    name: 'Synthetic regulation 2022',
    program: program.id,
    effectiveFrom: '2022-23',
    description: 'Synthetic regulation record used only to verify the WP3 schema.',
  }
  if (existing.docs[0]) {
    return payload.update({
      collection: 'regulations',
      id: existing.docs[0].id,
      data,
      overrideAccess: true,
      user: admin,
    })
  }
  return payload.create({ collection: 'regulations', data, overrideAccess: true, user: admin })
})()

const subject = await (async () => {
  const existing = await payload.find({
    collection: 'subjects',
    where: { name: { equals: 'Synthetic Data Structures' } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const data = {
    name: 'Synthetic Data Structures',
    code: 'SYN-DS',
    program: program.id,
    regulation: regulation.id,
    year: 2,
    semester: 3,
    credits: 3,
  }
  if (existing.docs[0]) {
    return payload.update({
      collection: 'subjects',
      id: existing.docs[0].id,
      data,
      overrideAccess: true,
      user: admin,
    })
  }
  return payload.create({ collection: 'subjects', data, overrideAccess: true, user: admin })
})()

async function ensureResource() {
  const existing = await payload.find({
    collection: 'resources',
    where: { slug: { equals: 'synthetic-ds-notes' } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const data = {
    title: 'Synthetic Data Structures notes (test data)',
    slug: 'synthetic-ds-notes',
    type: 'notes' as const,
    program: program.id,
    regulation: regulation.id,
    subject: subject.id,
    year: 2,
    semester: 3,
    academicYear: academicYear.label,
    description: 'Synthetic resource used only to verify the WP3 resource workflow.',
    verifiedSource: true,
    workflowStatus: 'published' as const,
  }
  if (existing.docs[0]) {
    return payload.update({
      collection: 'resources',
      id: existing.docs[0].id,
      data,
      overrideAccess: true,
      user: admin,
    })
  }
  return payload.create({ collection: 'resources', data, overrideAccess: true, user: admin })
}

await ensureResource()

async function ensureGalleryAlbum() {
  const existing = await payload.find({
    collection: 'gallery-albums',
    where: { slug: { equals: 'synthetic-campus-album' } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const data = {
    title: 'Synthetic campus album (test data)',
    slug: 'synthetic-campus-album',
    academicYear: academicYear.label,
    category: 'technical' as const,
    description: 'Synthetic album used to verify ordered gallery media and approval rules.',
    cover: eventPhotoOne.id as number,
    items: [
      { image: eventPhotoOne.id as number, caption: 'Synthetic album image one', order: 1 },
      { image: eventPhotoTwo.id as number, caption: 'Synthetic album image two', order: 2 },
    ],
    workflowStatus: 'published' as const,
  }
  if (existing.docs[0]) {
    return payload.update({
      collection: 'gallery-albums',
      id: existing.docs[0].id,
      data,
      overrideAccess: true,
      user: admin,
    })
  }
  return payload.create({ collection: 'gallery-albums', data, overrideAccess: true, user: admin })
}

await ensureGalleryAlbum()

async function ensureFacility() {
  const existing = await payload.find({
    collection: 'facilities',
    where: { slug: { equals: 'synthetic-computing-lab' } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const data = {
    name: 'Synthetic Computing Lab (test data)',
    slug: 'synthetic-computing-lab',
    category: 'laboratory' as const,
    summary: 'Synthetic facility record used only to verify the WP3 schema.',
    features: [{ feature: 'Synthetic workstations' }, { feature: 'Synthetic network' }],
    photos: [{ image: eventPhotoOne.id as number, caption: 'Synthetic lab photo', order: 1 }],
    displayOrder: 1,
    workflowStatus: 'published' as const,
  }
  if (existing.docs[0]) {
    return payload.update({
      collection: 'facilities',
      id: existing.docs[0].id,
      data,
      overrideAccess: true,
      user: admin,
    })
  }
  return payload.create({ collection: 'facilities', data, overrideAccess: true, user: admin })
}

await ensureFacility()

async function ensureCompany() {
  const existing = await payload.find({
    collection: 'companies',
    where: { slug: { equals: 'synthetic-recruiter' } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const data = {
    name: 'Synthetic Recruiter (test data)',
    slug: 'synthetic-recruiter',
    sector: 'Synthetic sector',
    verified: true,
    displayOrder: 1,
  }
  if (existing.docs[0]) {
    return payload.update({
      collection: 'companies',
      id: existing.docs[0].id,
      data,
      overrideAccess: true,
      user: admin,
    })
  }
  return payload.create({ collection: 'companies', data, overrideAccess: true, user: admin })
}

await ensureCompany()

async function ensurePlacementReport() {
  const existing = await payload.find({
    collection: 'placement-reports',
    where: { academicYear: { equals: '2026-27' } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const data = {
    academicYear: academicYear.label,
    eligibleStudents: 100,
    placedStudents: 80,
    offersIssued: 90,
    highestPackageLpa: 20,
    averagePackageLpa: 6.5,
    medianPackageLpa: 6,
    sourceNote: 'Synthetic figures for testing only; not a real placement claim.',
    verificationStatus: 'verified' as const,
    workflowStatus: 'published' as const,
  }
  if (existing.docs[0]) {
    return payload.update({
      collection: 'placement-reports',
      id: existing.docs[0].id,
      data,
      overrideAccess: true,
      user: admin,
    })
  }
  return payload.create({
    collection: 'placement-reports',
    data,
    overrideAccess: true,
    user: admin,
  })
}

await ensurePlacementReport()

async function ensureAchievement() {
  const existing = await payload.find({
    collection: 'achievements',
    where: { slug: { equals: 'synthetic-achievement' } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const data = {
    title: 'Synthetic achievement (test data)',
    slug: 'synthetic-achievement',
    category: 'department' as const,
    date: '2026-11-15T00:00:00.000Z',
    description: 'Synthetic achievement used only to verify the WP3 schema.',
    verificationStatus: 'verified' as const,
    workflowStatus: 'published' as const,
  }
  if (existing.docs[0]) {
    return payload.update({
      collection: 'achievements',
      id: existing.docs[0].id,
      data,
      overrideAccess: true,
      user: admin,
    })
  }
  return payload.create({ collection: 'achievements', data, overrideAccess: true, user: admin })
}

await ensureAchievement()

async function ensurePage() {
  const existing = await payload.find({
    collection: 'pages',
    where: { slug: { equals: 'synthetic-about' } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const data = {
    title: 'Synthetic about page (test data)',
    slug: 'synthetic-about',
    section: 'about' as const,
    excerpt: 'Synthetic page used only to verify the WP3 page workflow.',
    workflowStatus: 'published' as const,
  }
  if (existing.docs[0]) {
    return payload.update({
      collection: 'pages',
      id: existing.docs[0].id,
      data,
      overrideAccess: true,
      user: admin,
    })
  }
  return payload.create({ collection: 'pages', data, overrideAccess: true, user: admin })
}

await ensurePage()

async function ensureStaff() {
  const existing = await payload.find({
    collection: 'staff',
    where: { slug: { equals: 'synthetic-lab-assistant' } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const data = {
    name: 'Synthetic Lab Assistant (test data)',
    slug: 'synthetic-lab-assistant',
    designation: 'Synthetic technical staff',
    role: 'Synthetic laboratory support',
    verificationStatus: 'verified' as const,
    workflowStatus: 'published' as const,
    displayOrder: 1,
  }
  if (existing.docs[0]) {
    return payload.update({
      collection: 'staff',
      id: existing.docs[0].id,
      data,
      overrideAccess: true,
      user: admin,
    })
  }
  return payload.create({ collection: 'staff', data, overrideAccess: true, user: admin })
}

await ensureStaff()

payload.logger.info(
  'WP3 seed complete: synthetic media, faculty, announcements, event, academic structure, ' +
    'resources, gallery, facilities, placements, achievements, pages and staff' +
    (SEED_TEST_ACCOUNTS ? ' (fixture accounts reconciled)' : '') +
    '.',
)
process.exit(0)
