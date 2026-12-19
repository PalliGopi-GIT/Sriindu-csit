import type { MetadataRoute } from 'next'

import { indexingAllowed } from '@/lib/indexing'
import { siteUrl } from '@/lib/site-url'

export default function robots(): MetadataRoute.Robots {
  // Preview builds must never be indexed. Indexing is enabled deliberately by
  // the owner after the domain and content are approved.
  if (!indexingAllowed) {
    // Do not advertise a sitemap while crawling is disallowed: before the
    // production origin is configured it would point crawlers at localhost.
    return {
      rules: [{ userAgent: '*', disallow: '/' }],
    }
  }

  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api', '/staff', '/preview'] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  }
}
