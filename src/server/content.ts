import 'server-only'

import config from '@payload-config'
import { getPayload } from 'payload'

import type {
  AcademicYear,
  Achievement,
  Announcement,
  Company,
  Event,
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

export async function getFacultyBySlug(slug: string): Promise<Faculty | null> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'faculty',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 1,
      overrideAccess: false,
    })
    return result.docs[0] ?? null
  } catch {
    console.error('[content] faculty profile unavailable')
    return null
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

export async function getPublishedGalleryAlbums(
  limit = 50,
  campusOnly = false,
): Promise<GalleryAlbum[]> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'gallery-albums',
      where: campusOnly ? { listOnCampusGallery: { equals: true } } : undefined,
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
      // Video posters are a second-level relationship (video → poster), so the
      // album needs depth 2 for the poster to arrive populated. Without it the
      // public <video> would fall back to fetching video bytes for a frame.
      depth: 2,
      overrideAccess: false,
    })
    return result.docs[0] ?? null
  } catch {
    console.error('[content] gallery album unavailable')
    return null
  }
}

export async function getPublishedFacilities(limit = 100): Promise<Facility[]> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'facilities',
      limit,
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

export async function getPublishedPlacementReports(limit = 20): Promise<PlacementReport[]> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'placement-reports',
      limit,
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

export async function getPublishedEvents(limit = 50): Promise<Event[]> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'events',
      limit,
      depth: 1,
      sort: '-startDate',
      overrideAccess: false,
    })
    return result.docs
  } catch {
    console.error('[content] events unavailable')
    return []
  }
}

export async function getUpcomingEvents(limit = 3): Promise<Event[]> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'events',
      where: { startDate: { greater_than_equal: new Date().toISOString() } },
      limit,
      depth: 1,
      sort: 'startDate',
      overrideAccess: false,
    })
    return result.docs
  } catch {
    console.error('[content] upcoming events unavailable')
    return []
  }
}

/** Split published events into upcoming and past, newest first for past. */
export function splitEventsByStart(events: Event[]): { upcoming: Event[]; past: Event[] } {
  const now = Date.now()
  const startTime = (value: string | null | undefined): number => {
    if (!value) return 0
    const time = new Date(value).getTime()
    return Number.isNaN(time) ? 0 : time
  }
  const upcoming = events
    .filter((event) => startTime(event.startDate) >= now)
    .sort((left, right) => startTime(left.startDate) - startTime(right.startDate))
  const past = events
    .filter((event) => startTime(event.startDate) < now)
    .sort((left, right) => startTime(right.startDate) - startTime(left.startDate))
  return { upcoming, past }
}

export async function getEventBySlug(slug: string): Promise<Event | null> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'events',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 2,
      overrideAccess: false,
    })
    return result.docs[0] ?? null
  } catch {
    console.error('[content] event unavailable')
    return null
  }
}

export type SearchGroup = {
  label: string
  items: Array<{ title: string; href: string; description?: string | null }>
}

/** Simple indexed `like` search across published content. No external service. */
export async function searchContent(rawQuery: string): Promise<SearchGroup[]> {
  const query = rawQuery.trim().slice(0, 100)
  if (query.length < 2) return []

  const payload = await client().catch(() => null)
  if (!payload) return []
  const db = payload

  const groups: SearchGroup[] = []

  async function run<T extends { title?: string | null; name?: string | null }>(
    label: string,
    collection: Parameters<typeof db.find>[0]['collection'],
    where: Record<string, unknown>,
    toItem: (doc: T) => { title: string; href: string; description?: string | null },
  ) {
    try {
      const result = await db.find({
        collection,
        where: where as never,
        limit: 8,
        depth: 0,
        overrideAccess: false,
      })
      const items = (result.docs as unknown as T[]).map(toItem)
      if (items.length > 0) groups.push({ label, items })
    } catch {
      console.error(`[content] search failed for ${collection}`)
    }
  }

  await Promise.all([
    run<Announcement>(
      'Announcements',
      'announcements',
      { or: [{ title: { like: query } }, { excerpt: { like: query } }] },
      (doc) => ({ title: doc.title, href: `/announcements/${doc.slug}`, description: doc.excerpt }),
    ),
    run<Faculty>(
      'Faculty',
      'faculty',
      {
        or: [
          { name: { like: query } },
          { designation: { like: query } },
          { specialization: { like: query } },
        ],
      },
      (doc) => ({
        title: doc.name,
        href: `/faculty/${doc.slug}`,
        description: doc.designation,
      }),
    ),
    run<Resource>(
      'Resources',
      'resources',
      { or: [{ title: { like: query } }, { description: { like: query } }] },
      (doc) => ({
        title: doc.title,
        href: `/resources#resource-${doc.slug}`,
        description: doc.description,
      }),
    ),
    run<Event>(
      'Events',
      'events',
      { or: [{ title: { like: query } }, { description: { like: query } }] },
      (doc) => ({ title: doc.title, href: `/events/${doc.slug}`, description: doc.description }),
    ),
    run<GalleryAlbum>(
      'Gallery',
      'gallery-albums',
      { or: [{ title: { like: query } }, { description: { like: query } }] },
      (doc) => ({
        title: doc.title,
        href: `/gallery/${doc.slug}`,
        description: doc.description,
      }),
    ),
    run<Facility>(
      'Facilities',
      'facilities',
      { or: [{ name: { like: query } }, { summary: { like: query } }] },
      (doc) => ({
        title: doc.name,
        href: `/infrastructure/${doc.slug}`,
        description: doc.summary,
      }),
    ),
    run<Achievement>(
      'Achievements',
      'achievements',
      { or: [{ title: { like: query } }, { description: { like: query } }] },
      (doc) => ({
        title: doc.title,
        href: `/achievements#achievement-${doc.slug}`,
        description: doc.description,
      }),
    ),
    run<Page>(
      'Pages',
      'pages',
      { or: [{ title: { like: query } }, { excerpt: { like: query } }] },
      (doc) => ({
        title: doc.title,
        href: `/pages/${doc.slug}`,
        description: doc.excerpt,
      }),
    ),
  ])

  return groups
}

export async function getPublishedPages(): Promise<Page[]> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'pages',
      limit: 200,
      depth: 0,
      sort: 'title',
      overrideAccess: false,
    })
    return result.docs
  } catch {
    console.error('[content] pages unavailable')
    return []
  }
}

export async function getPagesBySection(section: Page['section']): Promise<Page[]> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'pages',
      where: { section: { equals: section } },
      limit: 50,
      depth: 1,
      sort: 'title',
      overrideAccess: false,
    })
    return result.docs
  } catch {
    console.error('[content] pages unavailable')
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
