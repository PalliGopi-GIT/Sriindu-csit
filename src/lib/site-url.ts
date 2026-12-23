/**
 * The single source of truth for the public origin.
 *
 * Every canonical link, Open Graph URL, sitemap entry and CORS check must agree
 * on one origin, so this module owns normalization and validation instead of
 * nine route files each carrying their own copy of the same default.
 *
 * `server-only` is deliberately not imported: the sitemap and robots handlers
 * are server-only already, and metadata functions run in the Node runtime. The
 * value comes from a `NEXT_PUBLIC_` variable, so it is safe in any bundle.
 */
const fallback = 'http://localhost:3000'

/**
 * Normalize an absolute http(s) origin or base path. Returns null for anything
 * that would make a canonical URL ambiguous: non-http schemes, credentials,
 * query strings, fragments or unparsable input. A trailing slash is removed so
 * callers can append paths without producing `//`.
 */
export function normalizeSiteUrl(raw: string | undefined): string | null {
  const value = raw?.trim()
  if (!value) return null
  try {
    const url = new URL(value)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    if (url.username || url.password) return null
    if (url.search || url.hash) return null
    const pathname = url.pathname.replace(/\/+$/, '')
    return `${url.origin}${pathname}`
  } catch {
    return null
  }
}

export function siteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim()
  if (!configured) return fallback
  const normalized = normalizeSiteUrl(configured)
  if (!normalized) {
    throw new Error(
      'NEXT_PUBLIC_SITE_URL must be an absolute http(s) URL without credentials, query or hash.',
    )
  }
  return normalized
}

/**
 * Server-side origin for CORS/CSRF and IGRIS origin checks. `SITE_ORIGIN` is an
 * optional override for local preview servers; otherwise the canonical origin
 * from NEXT_PUBLIC_SITE_URL is used.
 */
export function resolveSiteOrigin(override: string | undefined = process.env.SITE_ORIGIN): string {
  const configured = override?.trim()
  if (!configured) return siteUrl()
  const normalized = normalizeSiteUrl(configured)
  if (!normalized) {
    throw new Error(
      'SITE_ORIGIN must be an absolute http(s) URL without credentials, query or hash.',
    )
  }
  return normalized
}

/** Absolute URL for a site-relative path, tolerant of a missing leading slash. */
export function absoluteUrl(pathname = '/'): string {
  const base = siteUrl()
  if (!pathname || pathname === '/') return base
  return `${base}${pathname.startsWith('/') ? '' : '/'}${pathname}`
}
