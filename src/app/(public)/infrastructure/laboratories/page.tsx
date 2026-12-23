import type { Metadata } from 'next'

import { LaboratoriesView } from '@/components/public/legacy/views/LaboratoriesView'

export const metadata: Metadata = {
  title: 'Computing Laboratories',
  description:
    '8 advanced computing labs with 300+ workstations, industry-grade software, and high-speed connectivity.',
  alternates: { canonical: '/infrastructure/laboratories' },
}

export default function LaboratoriesPage() {
  return <LaboratoriesView />
}
