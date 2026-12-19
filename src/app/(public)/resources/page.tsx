import type { Metadata } from 'next'

import { NotesView } from '@/components/public/legacy/views/NotesView'

import { ResourceRows } from '@/components/public/legacy/PublishedContent'
import { getPublishedResources, getSiteSettings } from '@/server/content'

// Content pages are anonymous and cacheable. Publishing a record calls
// revalidatePath for the exact routes it affects, so a cache entry is
// refreshed on publish instead of being invalidated on every request.
export const revalidate = 60

export const metadata: Metadata = {
  title: 'Notes & Resources',
  description:
    'Semester-wise lecture notes, lab manuals, question banks and previous exam papers for B.Tech CSIT.',
  alternates: { canonical: '/resources' },
}

export default async function ResourcesPage() {
  const settings = await getSiteSettings()
  if (!settings?.usePublishedResources) return <NotesView />
  const resources = await getPublishedResources()
  const slots = [[1], [2], [3], [4], [5, 6]].map((group) => (
    <ResourceRows
      key={group[0]}
      resources={resources.filter((row) => group.includes(row.semester ?? 0))}
    />
  ))
  const extraPanels = [7, 8, 0].map((semester) => {
    const rows = resources.filter((row) => (row.semester ?? 0) === semester)
    if (!rows.length) return null
    const id = 'published-sem-' + semester
    return (
      <div className="semester-accordion-card" key={id}>
        <button type="button" className="sem-card-trigger" data-accordion={id}>
          <span className="sem-trigger-left">
            {semester ? 'Semester ' + semester : 'General resources'}
          </span>
          <i className="fa-solid fa-chevron-down arrow-toggle" />
        </button>
        <div className="sem-expandable-panel" id={id}>
          <ResourceRows resources={rows} />
        </div>
      </div>
    )
  })
  return <NotesView slots={[...slots, extraPanels]} />
}
