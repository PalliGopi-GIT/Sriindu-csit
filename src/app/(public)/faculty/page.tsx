import type { Metadata } from 'next'

import { TeachingView } from '@/components/public/legacy/views/TeachingView'

import { DirectoryCard } from '@/components/public/legacy/PublishedContent'
import { getPublishedFaculty, getSiteSettings } from '@/server/content'

// Content pages are anonymous and cacheable. Publishing a record calls
// revalidatePath for the exact routes it affects, so a cache entry is
// refreshed on publish instead of being invalidated on every request.
export const revalidate = 60

export const metadata: Metadata = {
  title: 'Faculty Directory',
  description:
    'Meet the teaching faculty of the Department of Computer Science and Information Technology at Sri Indu College.',
  alternates: { canonical: '/faculty' },
}

export default async function FacultyPage() {
  const settings = await getSiteSettings()
  if (!settings?.usePublishedFaculty) return <TeachingView />
  const people = await getPublishedFaculty()
  const groups = [true, false].map((senior) =>
    people
      .filter(
        (person) =>
          /head of department|associate professor|^professor|\bhod\b/i.test(person.designation) ===
          senior,
      )
      .map((person) => <DirectoryCard key={person.id} person={person} faculty />),
  )
  return <TeachingView slots={groups} />
}
