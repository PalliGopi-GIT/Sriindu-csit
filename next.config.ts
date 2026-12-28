import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'

/* When object storage is configured, approved media and private previews are
   served straight from the bucket/CDN host, not from this origin. The policy is
   built from the configured endpoint so a deployment never has to hand-edit it,
   and a missing endpoint simply adds nothing. */
const storageOrigin = (() => {
  const endpoint = process.env.S3_ENDPOINT ?? process.env.AWS_ENDPOINT_URL_S3
  if (!endpoint) return null
  try {
    return new URL(endpoint).origin
  } catch {
    return null
  }
})()

/* Every origin the public site actually loads. Fonts are self-hosted from
   `public/fonts`, icons are bundled from Font Awesome at build time, and the
   only remote images are the project-logo avatars on the placement guide plus
   whatever object-storage host is configured. `'unsafe-inline'` is required for
   scripts and styles because Next inlines its bootstrap and hydration payload
   and the legacy views use inline styles; the rest of the policy is
   deliberately narrow. */
const mediaOrigins = storageOrigin ? ` ${storageOrigin}` : ''

const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: https://avatars.githubusercontent.com https://cdn.codechef.com${mediaOrigins}`,
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "connect-src 'self'",
  `media-src 'self'${mediaOrigins}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

const baseSecurityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: contentSecurityPolicy,
  },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()',
  },
]

/* HSTS is only meaningful over HTTPS, and a preview deployment can be served on
   a different host than production. Send it only when the configured origin is
   HTTPS, so a local or preview build never pins a browser to a scheme it cannot
   serve. */
const httpsOrigin = (process.env.NEXT_PUBLIC_SITE_URL ?? '').startsWith('https://')

const securityHeaders = httpsOrigin
  ? [
      ...baseSecurityHeaders,
      {
        key: 'Strict-Transport-Security',
        value: 'max-age=31536000; includeSubDomains',
      },
    ]
  : baseSecurityHeaders

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    // The app has separate root layouts (public, staff, preview, Payload).
    // `global-not-found` is the supported way to render one branded 404 for
    // unmatched URLs without picking one group's layout.
    globalNotFound: true,
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [],
    // Payload's S3 adapter appends ?prefix=media to file URLs. Allow that
    // query string only for media and the checked-in brand assets.
    localPatterns: [{ pathname: '/api/media/file/**' }, { pathname: '/logos/**' }],
  },
  async redirects() {
    return [
      // The legacy navigation had no standalone /about, /academics or
      // /infrastructure index; each menu opened its first page. Keep those
      // URLs working without inventing duplicate screens.
      { source: '/about', destination: '/objectives', permanent: false },
      { source: '/academics', destination: '/objectives', permanent: false },
      { source: '/infrastructure', destination: '/infrastructure/laboratories', permanent: false },
    ]
  },
  /*
  The single `headers()` entries below intentionally add security
  headers only once, through the catch-all rule. Next merges every matching
  rule's headers; repeating the same keys on overlapping rules is redundant.
  Cache-Control and X-Robots-Tag are set only on the routes that need them,
  and later specific rules override the catch-all's cache policy.

  `/api/:path*` stays `private, no-store` on purpose: media metadata/media
  files are served through `/api/media/file/*`, where the response depends on
  the caller (anonymous visitors get only approved public media, while signed-in
  staff can be redirected to a short-lived signed URL for private media).
  Sharing that response in a cache would leak private media, so public media
  caching relies on the immutable `/media-optimized/*` variants instead.
  */
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
      // Public routes are anonymous, so a shared cache may hold them briefly.
      // `s-maxage` keeps a stale page for at most a minute and lets the CDN
      // serve stale copy while it revalidates, so a publish is visible quickly
      // without every visitor forcing a render. The more specific rules below
      // override this for staff, admin, preview and API responses.
      {
        source: '/((?!staff|admin|preview|api|_next|media-optimized).*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, s-maxage=60, stale-while-revalidate=300',
          },
        ],
      },
      // Generated image variants (AD-12 decision C).
      //
      // Every filename now carries a hash of its own encoded bytes, e.g.
      // `campus-campus2-768.287cdc29e3.jpg`, so a given URL can never come to
      // mean different pixels: changing the source image, the width list or the
      // encode settings produces a different name. That is what makes
      // `immutable` safe here — the one-year lifetime cannot serve stale bytes,
      // because there is no such thing as a newer version of this URL.
      //
      // Deliberately scoped to this directory. The legacy archive under
      // `/Assets/` keeps its deterministic names and must NOT be marked
      // immutable: those files can legitimately be replaced under a stable path.
      {
        source: '/media-optimized/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/staff/:path*',
        headers: [
          { key: 'Cache-Control', value: 'private, no-store' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
        ],
      },
      {
        source: '/admin/:path*',
        headers: [
          { key: 'Cache-Control', value: 'private, no-store' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
        ],
      },
      {
        source: '/preview/:path*',
        headers: [
          { key: 'Cache-Control', value: 'private, no-store' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
        ],
      },
      {
        source: '/api/:path*',
        headers: [
          { key: 'Cache-Control', value: 'private, no-store' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
    ]
  },
}

export default withPayload(nextConfig)
