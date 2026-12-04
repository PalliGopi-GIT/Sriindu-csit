import type { MetadataRoute } from 'next'

import {
  getPublishedAnnouncements,
  getPublishedEvents,
  getPublishedFacilities,
  getPublishedFaculty,
  getPublishedGalleryAlbums,
  getPublishedPages,
} from '@/server/content'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Preview builds are not indexed. The owner enables indexing only after the
  // final domain and content are approved.
  if (process.env.ALLOW_INDEXING !== 'true') return []

  const [announcements, faculty, events, albums, facilities, pages] = await Promise.all([
    getPublishedAnnouncements(500),
    getPublishedFaculty(),
    getPublishedEvents(500),
    getPublishedGalleryAlbums(200),
    getPublishedFacilities(),
    getPublishedPages(),
  ])

  const staticRoutes = [
    '',
    '/about',
    '/academics',
    '/announcements',
    '/faculty',
    '/infrastructure',
    '/placements',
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
      url: `${siteUrl}${route}`,
      changeFrequency: 'weekly' as const,
      priority: route === '' ? 1 : 0.6,
    })),
    ...announcements.map((announcement) => ({
      url: `${siteUrl}/announcements/${announcement.slug}`,
      lastModified: announcement.updatedAt ? new Date(announcement.updatedAt) : undefined,
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    })),
    ...faculty.map((member) => ({
      url: `${siteUrl}/faculty/${member.slug}`,
      lastModified: member.updatedAt ? new Date(member.updatedAt) : undefined,
      changeFrequency: 'yearly' as const,
      priority: 0.4,
    })),
    ...events.map((event) => ({
      url: `${siteUrl}/events/${event.slug}`,
      lastModified: event.updatedAt ? new Date(event.updatedAt) : undefined,
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    })),
    ...albums.map((album) => ({
      url: `${siteUrl}/gallery/${album.slug}`,
      lastModified: album.updatedAt ? new Date(album.updatedAt) : undefined,
      changeFrequency: 'yearly' as const,
      priority: 0.4,
    })),
    ...facilities.map((facility) => ({
      url: `${siteUrl}/infrastructure/${facility.slug}`,
      lastModified: facility.updatedAt ? new Date(facility.updatedAt) : undefined,
      changeFrequency: 'yearly' as const,
      priority: 0.4,
    })),
    ...pages.map((page) => ({
      url: `${siteUrl}/pages/${page.slug}`,
      lastModified: page.updatedAt ? new Date(page.updatedAt) : undefined,
      changeFrequency: 'yearly' as const,
      priority: 0.4,
    })),
  ]
}
