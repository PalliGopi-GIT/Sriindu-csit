import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { PublicChrome } from '@/components/public/PublicChrome'
import { robotsMetadata } from '@/lib/indexing'
import { siteUrl } from '@/lib/site-url'

/* AD-14: the public layout imported `@fortawesome/fontawesome-free/css/all.min.css`,
   which is 100.2 KB of render-blocking CSS carrying 1,873 icon definitions and
   four font binaries. The site references 85 icons, all solid. The generated
   subset (18.4 KB CSS + a 9.5 KB icon font) is produced by
   `scripts/ad8/build-fontawesome-subset.mjs`; regenerate it after adding an icon. */
import '@/styles/fontawesome-subset.css'
import '@/styles/globals.css'
/* Legacy design system: loaded after Tailwind so the original presentation
   wins on every public route. Generated from legacy/style.css. */
import '@/styles/legacy.css'
import '@/styles/parity-overrides.css'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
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
        <PublicChrome>{children}</PublicChrome>
      </body>
    </html>
  )
}
