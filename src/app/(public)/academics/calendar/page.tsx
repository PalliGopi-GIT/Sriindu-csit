import type { Metadata } from 'next'

import { CalendarView } from '@/components/public/legacy/views/CalendarView'

export const metadata: Metadata = {
  title: 'Academic Calendar 2026-27',
  description:
    'Official B.Tech CSIT academic calendar for II, III and IV year — semester schedules and examination dates.',
  alternates: { canonical: '/academics/calendar' },
}

export default function AcademicCalendarPage() {
  return <CalendarView />
}
