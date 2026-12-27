/**
 * Public routes affected by a content change. Kept free of server-only imports
 * so it can be unit tested and reused by the revalidation hooks.
 *
 * Rules that keep this list honest now that public routes are cached:
 *
 *   1. Every literal path here must be a real route that renders 200.
 *      Revalidating a redirect source (`/about`, `/academics`,
 *      `/infrastructure`) or a page that reads no collection is a silent
 *      no-op — Next matches on the route file, not the address bar.
 *   2. Any route that reads `getSiteSettings()` must be reachable from
 *      `ALL_PUBLIC_PATHS`, because a settings change can swap the whole view.
 *   3. Dynamic segments are listed separately and must be revalidated with
 *      `revalidatePath(pattern, 'page')`.
 */

/** Literal public routes, safe to pass to `revalidatePath` without a type. */
export const ALL_PUBLIC_PATHS = [
  '/',
  '/objectives',
  '/academics/calendar',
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
  '/announcements',
  '/search',
  '/contact',
  '/privacy',
  '/accessibility',
]

/** Route patterns that read site settings; revalidate with `type: 'page'`. */
export const ALL_DYNAMIC_PATHS = [
  '/faculty/[slug]',
  '/events/[slug]',
  '/infrastructure/[slug]',
  '/pages/[slug]',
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
      // Technical staff render on their own index, gated by `usePublishedStaff`.
      // Staff records are not in the sitemap, so it is not revalidated here.
      return ['/faculty/technical-staff']
    case 'events':
      return ['/', '/events', ...(slug ? [`/events/${slug}`] : []), '/search', '/sitemap.xml']
    case 'gallery-albums':
      return ['/gallery', ...(slug ? [`/gallery/${slug}`] : []), '/sitemap.xml']
    case 'facilities':
      // `/infrastructure` is a 307 redirect to `/infrastructure/laboratories`,
      // so revalidating it is a silent no-op (rule 1). Facilities render on the
      // four infrastructure pages, so all of those are the real cache entries.
      return [
        '/infrastructure/laboratories',
        '/infrastructure/library',
        '/infrastructure/classrooms',
        '/infrastructure/seminar-hall',
        ...(slug ? [`/infrastructure/${slug}`] : []),
        '/sitemap.xml',
      ]
    case 'resources':
      return ['/resources', '/search', '/sitemap.xml']
    case 'placement-reports':
      // `/placements` is still the static legacy view; binding it later makes
      // this entry start mattering.
      return ['/placements', '/sitemap.xml']
    case 'achievements':
      return ['/achievements', '/search', '/sitemap.xml']
    case 'pages':
      // `/about` redirects to `/objectives`; revalidate the real target.
      return ['/objectives', ...(slug ? [`/pages/${slug}`] : []), '/search', '/sitemap.xml']
    case 'media':
      return [
        '/',
        '/faculty',
        '/gallery',
        '/events',
        '/infrastructure/laboratories',
        '/infrastructure/library',
        '/infrastructure/classrooms',
        '/infrastructure/seminar-hall',
        '/resources',
        // Dynamic detail routes that can render media.
        '/announcements/[slug]',
        '/faculty/[slug]',
        '/events/[slug]',
        '/gallery/[slug]',
        '/infrastructure/[slug]',
        '/pages/[slug]',
      ]
    default:
      return []
  }
}
