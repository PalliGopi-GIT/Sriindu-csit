import type { MetadataRoute } from 'next'

import { indexingAllowed } from '@/lib/indexing'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

export default function robots(): MetadataRoute.Robots {
  // Preview builds must never be indexed. Indexing is enabled deliberately by
  // the owner after the domain and content are approved.
  if (!indexingAllowed) {
    return {
      rules: [{ userAgent: '*', disallow: '/' }],
      sitemap: `${siteUrl}/sitemap.xml`,
    }
  }

  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api'] }],
    sitemap: `${siteUrl}/sitemap.xml`,
  }
}
