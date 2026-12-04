import type { MetadataRoute } from 'next'

import { getPublishedAnnouncements, getPublishedFaculty } from '@/server/content'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (process.env.ALLOW_INDEXING !== 'true') return []

  const [announcements, faculty] = await Promise.all([
    getPublishedAnnouncements(500),
    getPublishedFaculty(),
  ])

  const staticRoutes = [
    '',
    '/about',
    '/announcements',
    '/faculty',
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
  ]
}
