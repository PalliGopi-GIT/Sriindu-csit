import type { Metadata } from 'next'

import { ObjectivesView } from '@/components/public/legacy/views/ObjectivesView'

export const metadata: Metadata = {
  title: 'Vision, Mission & Objectives',
  description:
    'Institution and department vision, mission, PEOs, PSOs and program outcomes for B.Tech CSIT at Sri Indu College.',
  alternates: { canonical: '/objectives' },
}

export default function ObjectivesPage() {
  return <ObjectivesView />
}
