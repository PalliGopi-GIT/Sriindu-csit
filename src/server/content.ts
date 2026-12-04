import 'server-only'

import config from '@payload-config'
import { getPayload } from 'payload'

import type {
  AcademicYear,
  Achievement,
  Announcement,
  Company,
  Facility,
  Faculty,
  GalleryAlbum,
  Page,
  PlacementReport,
  Program,
  Regulation,
  Resource,
  SiteSetting,
  Staff,
  Subject,
} from '@/payload-types'

/**
 * Server-only content access. Public pages call these helpers with
 * `overrideAccess: false`, so Payload's collection access rules (published +
 * not expired + approved media) are the single source of truth. Failures
 * degrade to an empty section rather than a 500 page.
 */
async function client() {
  return getPayload({ config })
}

export async function getSiteSettings(): Promise<SiteSetting | null> {
  try {
    const payload = await client()
    return await payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: false })
  } catch {
    console.error('[content] site settings unavailable')
    return null
  }
}

export async function getPublishedAnnouncements(limit = 10): Promise<Announcement[]> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'announcements',
      limit,
      depth: 0,
      sort: ['-pinned', '-publishedAt'],
      overrideAccess: false,
    })
    return result.docs
  } catch {
    console.error('[content] announcements unavailable')
    return []
  }
}

export async function getAnnouncementBySlug(slug: string): Promise<Announcement | null> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'announcements',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 0,
      overrideAccess: false,
    })
    return result.docs[0] ?? null
  } catch {
    console.error('[content] announcement unavailable')
    return null
  }
}

export async function getPublishedFaculty(): Promise<Faculty[]> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'faculty',
      limit: 100,
      depth: 1,
      sort: 'displayOrder',
      overrideAccess: false,
    })
    return result.docs
  } catch {
    console.error('[content] faculty unavailable')
    return []
  }
}

export async function getPublishedStaff(): Promise<Staff[]> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'staff',
      limit: 100,
      depth: 1,
      sort: 'displayOrder',
      overrideAccess: false,
    })
    return result.docs
  } catch {
    console.error('[content] staff unavailable')
    return []
  }
}

export async function getAcademicYears(): Promise<AcademicYear[]> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'academic-years',
      limit: 50,
      depth: 0,
      sort: '-startDate',
      overrideAccess: false,
    })
    return result.docs
  } catch {
    console.error('[content] academic years unavailable')
    return []
  }
}

export async function getPrograms(): Promise<Program[]> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'programs',
      limit: 50,
      depth: 1,
      sort: 'displayOrder',
      overrideAccess: false,
    })
    return result.docs
  } catch {
    console.error('[content] programmes unavailable')
    return []
  }
}

export async function getRegulations(): Promise<Regulation[]> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'regulations',
      limit: 100,
      depth: 1,
      sort: 'code',
      overrideAccess: false,
    })
    return result.docs
  } catch {
    console.error('[content] regulations unavailable')
    return []
  }
}

export async function getSubjects(): Promise<Subject[]> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'subjects',
      limit: 500,
      depth: 0,
      sort: ['year', 'semester', 'name'],
      overrideAccess: false,
    })
    return result.docs
  } catch {
    console.error('[content] subjects unavailable')
    return []
  }
}

export async function getPublishedResources(limit = 100): Promise<Resource[]> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'resources',
      limit,
      depth: 1,
      sort: ['year', 'semester', 'title'],
      overrideAccess: false,
    })
    return result.docs
  } catch {
    console.error('[content] resources unavailable')
    return []
  }
}

export async function getResourceBySlug(slug: string): Promise<Resource | null> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'resources',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 1,
      overrideAccess: false,
    })
    return result.docs[0] ?? null
  } catch {
    console.error('[content] resource unavailable')
    return null
  }
}

export async function getPublishedGalleryAlbums(limit = 50): Promise<GalleryAlbum[]> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'gallery-albums',
      limit,
      depth: 1,
      sort: ['-academicYear', 'title'],
      overrideAccess: false,
    })
    return result.docs
  } catch {
    console.error('[content] gallery albums unavailable')
    return []
  }
}

export async function getGalleryAlbumBySlug(slug: string): Promise<GalleryAlbum | null> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'gallery-albums',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 1,
      overrideAccess: false,
    })
    return result.docs[0] ?? null
  } catch {
    console.error('[content] gallery album unavailable')
    return null
  }
}

export async function getPublishedFacilities(): Promise<Facility[]> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'facilities',
      limit: 100,
      depth: 1,
      sort: 'displayOrder',
      overrideAccess: false,
    })
    return result.docs
  } catch {
    console.error('[content] facilities unavailable')
    return []
  }
}

export async function getFacilityBySlug(slug: string): Promise<Facility | null> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'facilities',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 1,
      overrideAccess: false,
    })
    return result.docs[0] ?? null
  } catch {
    console.error('[content] facility unavailable')
    return null
  }
}

export async function getVerifiedCompanies(): Promise<Company[]> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'companies',
      limit: 200,
      depth: 1,
      sort: 'displayOrder',
      overrideAccess: false,
    })
    return result.docs
  } catch {
    console.error('[content] companies unavailable')
    return []
  }
}

export async function getPublishedPlacementReports(): Promise<PlacementReport[]> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'placement-reports',
      limit: 20,
      depth: 1,
      sort: '-academicYear',
      overrideAccess: false,
    })
    return result.docs
  } catch {
    console.error('[content] placement reports unavailable')
    return []
  }
}

export async function getPublishedAchievements(limit = 50): Promise<Achievement[]> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'achievements',
      limit,
      depth: 1,
      sort: '-date',
      overrideAccess: false,
    })
    return result.docs
  } catch {
    console.error('[content] achievements unavailable')
    return []
  }
}

export async function getPageBySlug(slug: string): Promise<Page | null> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'pages',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 1,
      overrideAccess: false,
    })
    return result.docs[0] ?? null
  } catch {
    console.error('[content] page unavailable')
    return null
  }
}
