import type { Metadata } from 'next'

import { PlacementsView } from '@/components/public/legacy/views/PlacementsView'

export const metadata: Metadata = {
  title: 'Placement Records',
  description:
    'Placement highlights, recruiting partners and training programmes for CSIT graduates at Sri Indu College.',
  alternates: { canonical: '/placements' },
}

export default function PlacementsPage() {
  return <PlacementsView />
}
