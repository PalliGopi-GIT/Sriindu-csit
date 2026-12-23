export const RESERVED_SLUGS = [
  'admin',
  'api',
  'about',
  'academics',
  'faculty',
  'infrastructure',
  'research',
  'industry',
  'placements',
  'resources',
  'events',
  'gallery',
  'achievements',
  'alumni',
  'accreditation',
  'announcements',
  'igris',
  'search',
  'contact',
  'privacy',
  'accessibility',
  'sitemap.xml',
  'robots.txt',
] as const

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 80)
}

export function isValidSlug(value: string): boolean {
  return value.length >= 2 && value.length <= 80 && SLUG_PATTERN.test(value)
}

export function isReservedSlug(value: string): boolean {
  return (RESERVED_SLUGS as readonly string[]).includes(value)
}

export function assertValidSlug(value: string): void {
  if (!isValidSlug(value)) {
    throw new Error(
      'Slug must be 2–80 characters of lowercase letters, numbers and single hyphens.',
    )
  }
  if (isReservedSlug(value)) {
    throw new Error(`Slug "${value}" is reserved by the application.`)
  }
}
