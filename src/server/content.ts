import 'server-only'

import config from '@payload-config'
import { getPayload } from 'payload'

import type { Announcement, Faculty, SiteSetting } from '@/payload-types'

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
