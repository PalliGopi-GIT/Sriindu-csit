import type { Metadata } from 'next'

import { ClassroomsView } from '@/components/public/legacy/views/ClassroomsView'

export const metadata: Metadata = {
  title: 'Smart Classrooms',
  description:
    'Acoustically designed smart lecture halls with interactive projection and campus-wide Wi-Fi 6 connectivity.',
  alternates: { canonical: '/infrastructure/classrooms' },
}

export default function ClassroomsPage() {
  return <ClassroomsView />
}
