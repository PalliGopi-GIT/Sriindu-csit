import type { Metadata } from 'next'

import { NonTeachingView } from '@/components/public/legacy/views/NonTeachingView'

import { DirectoryCard } from '@/components/public/legacy/PublishedContent'
import { getPublishedStaff, getSiteSettings } from '@/server/content'

// Content pages are anonymous and cacheable. Publishing a record calls
// revalidatePath for the exact routes it affects, so a cache entry is
// refreshed on publish instead of being invalidated on every request.
export const revalidate = 60

export const metadata: Metadata = {
  title: 'Technical Staff',
  description: 'Laboratory and technical support staff of the CSIT department at Sri Indu College.',
  alternates: { canonical: '/faculty/technical-staff' },
}

export default async function TechnicalStaffPage() {
  const settings = await getSiteSettings()
  if (!settings?.usePublishedStaff) return <NonTeachingView />
  const staff = await getPublishedStaff()
  return (
    <NonTeachingView
      slots={[staff.map((person) => <DirectoryCard key={person.id} person={person} />)]}
    />
  )
}
