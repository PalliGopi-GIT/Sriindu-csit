import type { Metadata } from 'next'

import { NotFoundContent } from '@/components/public/NotFoundContent'
import { PublicChrome } from '@/components/public/PublicChrome'
import { notFoundRobotsMetadata } from '@/lib/indexing'
import { siteUrl } from '@/lib/site-url'

/* `global-not-found` bypasses the root layout, so it owns the document and its
   styles. Keep these imports in the same order as `(public)/layout.tsx` so the
   legacy design system wins over Tailwind exactly as it does on every page. */
import '@/styles/fontawesome-subset.css'
import '@/styles/globals.css'
import '@/styles/legacy.css'
import '@/styles/parity-overrides.css'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: 'Page not found | CSIT, Sri Indu',
  description: 'The requested page could not be found on the Department of CSIT website.',
  robots: notFoundRobotsMetadata,
}

export default function GlobalNotFound() {
  return (
    <html lang="en-IN" data-scroll-behavior="smooth">
      <body>
        <PublicChrome>
          <NotFoundContent />
        </PublicChrome>
      </body>
    </html>
  )
}
