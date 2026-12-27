import type { Metadata } from 'next'

import { LibraryView } from '@/components/public/legacy/views/LibraryView'

export const metadata: Metadata = {
  title: 'Central Library',
  description:
    '50,000+ volumes and digital library access via IEEE Xplore, DELNET, NPTEL and SpringerLink at Sri Indu College.',
  alternates: { canonical: '/infrastructure/library' },
}

export default function LibraryPage() {
  return <LibraryView />
}
