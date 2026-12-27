import type { MetadataRoute } from 'next'

import {
  getPublishedAnnouncements,
  getPublishedEvents,
  getPublishedFacilities,
  getPublishedFaculty,
  getPublishedGalleryAlbums,
  getPublishedPages,
} from '@/server/content'
import { indexingAllowed } from '@/lib/indexing'
import { siteUrl } from '@/lib/site-url'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Preview builds are not indexed. The owner enables indexing only after the
  // final domain and content are approved. Read the shared flag so robots.txt
  // and the sitemap can never disagree.
  if (!indexingAllowed) return []

  const base = siteUrl()
  const [announcements, faculty, events, albums, facilities, pages] = await Promise.all([
    getPublishedAnnouncements(500),
    getPublishedFaculty(),
    getPublishedEvents(500),
    getPublishedGalleryAlbums(200),
    getPublishedFacilities(),
    getPublishedPages(),
  ])

  // Real 200-rendering routes only. /about, /academics and /infrastructure are
  // configured redirects (see next.config.ts), so listing them would submit
  // non-canonical URLs to crawlers.
  const staticRoutes = [
    '',
    '/objectives',
    '/academics/calendar',
    '/announcements',
    '/faculty',
    '/faculty/technical-staff',
    '/infrastructure/laboratories',
    '/infrastructure/library',
    '/infrastructure/classrooms',
    '/infrastructure/seminar-hall',
    '/placements',
    '/placement-guide',
    '/resources',
    '/events',
    '/gallery',
    '/achievements',
    '/search',
    '/igris',
    '/contact',
    '/privacy',
    '/accessibility',
  ]

  return [
    ...staticRoutes.map((route) => ({
      url: `${base}${route}`,
      changeFrequency: 'weekly' as const,
      priority: route === '' ? 1 : 0.6,
    })),
    ...announcements.map((announcement) => ({
      url: `${base}/announcements/${announcement.slug}`,
      lastModified: announcement.updatedAt ? new Date(announcement.updatedAt) : undefined,
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    })),
    ...faculty.map((member) => ({
      url: `${base}/faculty/${member.slug}`,
      lastModified: member.updatedAt ? new Date(member.updatedAt) : undefined,
      changeFrequency: 'yearly' as const,
      priority: 0.4,
    })),
    ...events.map((event) => ({
      url: `${base}/events/${event.slug}`,
      lastModified: event.updatedAt ? new Date(event.updatedAt) : undefined,
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    })),
    ...albums.map((album) => ({
      url: `${base}/gallery/${album.slug}`,
      lastModified: album.updatedAt ? new Date(album.updatedAt) : undefined,
      changeFrequency: 'yearly' as const,
      priority: 0.4,
    })),
    ...facilities.map((facility) => ({
      url: `${base}/infrastructure/${facility.slug}`,
      lastModified: facility.updatedAt ? new Date(facility.updatedAt) : undefined,
      changeFrequency: 'yearly' as const,
      priority: 0.4,
    })),
    ...pages.map((page) => ({
      url: `${base}/pages/${page.slug}`,
      lastModified: page.updatedAt ? new Date(page.updatedAt) : undefined,
      changeFrequency: 'yearly' as const,
      priority: 0.4,
    })),
  ]
}
