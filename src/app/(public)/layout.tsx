import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { LegacyHashRedirect } from '@/components/public/LegacyHashRedirect'
import { LegacyRuntime } from '@/components/public/legacy/LegacyRuntime'
import { SiteFooter } from '@/components/public/legacy/SiteFooter'
import { SiteHeader } from '@/components/public/legacy/SiteHeader'
import { robotsMetadata } from '@/lib/indexing'

import '@fortawesome/fontawesome-free/css/all.min.css'
import '@/styles/globals.css'
/* Legacy design system: loaded after Tailwind so the original presentation
   wins on every public route. Generated from legacy/style.css. */
import '@/styles/legacy.css'
import '@/styles/parity-overrides.css'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Department of CSIT | Sri Indu College of Engineering & Technology',
    template: '%s | CSIT, Sri Indu',
  },
  description:
    'Department of Computer Science and Information Technology (CSIT) at Sri Indu College of Engineering and Technology (Autonomous). Explore curriculum, faculty, placement records, and academic resources.',
  robots: robotsMetadata,
}

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" data-scroll-behavior="smooth">
      <body>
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
      </body>
    </html>
  )
}
