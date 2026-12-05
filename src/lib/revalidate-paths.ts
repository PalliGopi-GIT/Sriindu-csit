/**
 * Public routes affected by a content change. Kept free of server-only imports
 * so it can be unit tested and reused by the revalidation hooks.
 */
export const ALL_PUBLIC_PATHS = [
  '/',
  '/about',
  '/academics',
  '/faculty',
  '/infrastructure',
  '/placements',
  '/resources',
  '/events',
  '/gallery',
  '/achievements',
  '/announcements',
  '/search',
  '/contact',
  '/sitemap.xml',
]

export function pathsForCollection(collection: string, doc: Record<string, unknown>): string[] {
  const slug = typeof doc.slug === 'string' ? doc.slug : null
  switch (collection) {
    case 'announcements':
      return [
        '/',
        '/announcements',
        ...(slug ? [`/announcements/${slug}`] : []),
        '/search',
        '/sitemap.xml',
      ]
    case 'faculty':
      return ['/', '/faculty', ...(slug ? [`/faculty/${slug}`] : []), '/search', '/sitemap.xml']
    case 'staff':
      return ['/faculty', '/sitemap.xml']
    case 'events':
      return ['/', '/events', ...(slug ? [`/events/${slug}`] : []), '/search', '/sitemap.xml']
    case 'gallery-albums':
      return ['/gallery', ...(slug ? [`/gallery/${slug}`] : []), '/sitemap.xml']
    case 'facilities':
      return ['/', '/infrastructure', ...(slug ? [`/infrastructure/${slug}`] : []), '/sitemap.xml']
    case 'resources':
      return ['/resources', '/search', '/sitemap.xml']
    case 'placement-reports':
      return ['/', '/placements', '/sitemap.xml']
    case 'achievements':
      return ['/achievements', '/search', '/sitemap.xml']
    case 'pages':
      return ['/about', ...(slug ? [`/pages/${slug}`] : []), '/search', '/sitemap.xml']
    case 'media':
      return ['/', '/faculty', '/gallery', '/events', '/infrastructure', '/resources']
    default:
      return []
  }
}
