import type { Metadata } from 'next'

import { SeminarView } from '@/components/public/legacy/views/SeminarView'

export const metadata: Metadata = {
  title: 'Auditorium & Seminar Halls',
  description:
    '500+ seat auditorium and departmental seminar hall for conferences, hackathons and guest lectures.',
  alternates: { canonical: '/infrastructure/seminar-hall' },
}

export default function SeminarHallPage() {
  return <SeminarView />
}
