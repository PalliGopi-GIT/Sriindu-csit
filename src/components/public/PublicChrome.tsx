import type { ReactNode } from 'react'

import { LegacyHashRedirect } from '@/components/public/LegacyHashRedirect'
import { JsonLd } from '@/components/public/JsonLd'
import { LegacyRuntime } from '@/components/public/legacy/LegacyRuntime'
import { SiteFooter } from '@/components/public/legacy/SiteFooter'
import { SiteHeader } from '@/components/public/legacy/SiteHeader'
import { siteUrl } from '@/lib/site-url'

/**
 * Shared public site chrome (header, footer, metadata scripts and legacy
 * runtime). Used by the public root layout and by `global-not-found`, which
 * replaces the layout when a URL does not match any route in the multi-root
 * app.
 */
export function PublicChrome({ children }: { children: ReactNode }) {
  // One institution entity, emitted on every public page, so search engines and
  // assistants resolve the department to a single Organisation rather than
  // inferring it per page. Only facts already published in the site are
  // asserted; nothing here is invented.
  const organization = {
    '@context': 'https://schema.org',
    '@type': 'CollegeOrUniversity',
    name: 'Sri Indu College of Engineering & Technology',
    department: {
      '@type': 'Organization',
      name: 'Department of Computer Science and Information Technology (CSIT)',
    },
    url: siteUrl(),
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Hyderabad',
      addressRegion: 'Telangana',
      addressCountry: 'IN',
    },
  }

  return (
    <>
      <JsonLd data={organization} />
      <LegacyHashRedirect />
      <a className="skip-link" href="#main">
        Skip to main content
      </a>

      <SiteHeader />

      <main id="main" tabIndex={-1}>
        {children}
      </main>

      <SiteFooter />

      <button className="scroll-top" id="scrollTop" type="button" aria-label="Scroll back to top">
        <i className="fa-solid fa-arrow-up" />
      </button>

      <LegacyRuntime />
    </>
  )
}
