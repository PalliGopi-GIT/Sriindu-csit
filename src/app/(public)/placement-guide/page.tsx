import type { Metadata } from 'next'

import { PlacementGuideView } from '@/components/public/legacy/views/PlacementGuideView'

export const metadata: Metadata = {
  title: 'Placement Preparation Guide',
  description:
    'A 4-year roadmap covering DSA, projects, internships, mock interviews and curated prep resources.',
  alternates: { canonical: '/placement-guide' },
}

export default function PlacementGuidePage() {
  return <PlacementGuideView />
}
