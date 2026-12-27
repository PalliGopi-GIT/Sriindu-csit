import type { Metadata } from 'next'
import Link from 'next/link'

import { Frame } from '@/components/staff/Frame'
import { loadPosterOptions } from '@/components/staff/albums/album-data'
import { EventForm } from '@/components/staff/content/EventForm'
import { toDateInput } from '@/components/staff/content/date-input'
import { requireSession } from '@/components/staff/session'
import { canEditContent, canPublish } from '@/lib/roles'

export const metadata: Metadata = { title: 'Create event | Staff portal' }

export default async function NewEvent() {
  const { payload, user } = await requireSession()
  if (!canEditContent(user) && !canPublish(user)) {
    return (
      <Frame user={user} title="Create event">
        <h1>Create event</h1>
        <section className="panel">
          <h2>Access denied</h2>
          <p>Only an editor, publisher or administrator can create events.</p>
          <Link prefetch={false} href="/staff">
            Back to the dashboard
          </Link>
        </section>
      </Frame>
    )
  }

  const covers = await loadPosterOptions(payload, user)

  return (
    <Frame user={user} title="Create event">
      <nav aria-label="Breadcrumb" className="crumb">
        <Link prefetch={false} href="/staff/events">
          Events
        </Link>{' '}
        / New
      </nav>
      <div className="library-head">
        <div>
          <h1>Create an event</h1>
          <p className="muted">Save a draft first, then send it for approval.</p>
        </div>
      </div>
      <EventForm
        mode="create"
        covers={covers}
        initial={{
          title: '',
          description: '',
          academicYear: '',
          category: 'academic',
          startDate: toDateInput(null),
          endDate: '',
          cover: null,
        }}
      />
    </Frame>
  )
}
