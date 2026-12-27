import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Frame } from '@/components/staff/Frame'
import { loadPosterOptions } from '@/components/staff/albums/album-data'
import { EventForm } from '@/components/staff/content/EventForm'
import { toDateInput } from '@/components/staff/content/date-input'
import { idOf } from '@/components/staff/albums/album-types'
import { formatDate } from '@/components/staff/media/format'
import { requireSession } from '@/components/staff/session'
import { canEditContent, canPublish } from '@/lib/roles'
import { workflowLabels, type WorkflowStatus } from '@/lib/workflow'

export const metadata: Metadata = { title: 'Edit event | Staff portal' }

type Props = { params: Promise<{ id: string }> }

export default async function EditEvent({ params }: Props) {
  const { payload, user } = await requireSession()
  if (!canEditContent(user) && !canPublish(user)) notFound()
  const { id } = await params
  const eventId = Number.parseInt(id, 10)
  if (!Number.isInteger(eventId) || eventId <= 0) notFound()

  let event
  try {
    event = await payload.findByID({
      collection: 'events',
      id: eventId,
      user,
      overrideAccess: false,
      depth: 0,
      draft: true,
    })
  } catch {
    notFound()
  }

  const live = await payload.findByID({
    collection: 'events',
    id: eventId,
    user,
    overrideAccess: false,
    depth: 0,
    draft: false,
    disableErrors: true,
  })
  const publishedBefore =
    (live as unknown as { _status?: string | null } | null)?._status === 'published'
  const status = event.workflowStatus as WorkflowStatus
  const covers = await loadPosterOptions(payload, user)

  return (
    <Frame user={user} title={'Event: ' + event.title}>
      <nav aria-label="Breadcrumb" className="crumb">
        <Link prefetch={false} href="/staff/events">
          Events
        </Link>{' '}
        / {event.title}
      </nav>

      <div className="library-head">
        <div>
          <h1>{event.title}</h1>
          <p className="muted">
            <span className={'badge status-' + status}>{workflowLabels[status]}</span> · Updated{' '}
            {formatDate(event.updatedAt)}
            {publishedBefore && event.slug ? (
              <>
                {' '}
                · Live at{' '}
                <Link
                  prefetch={false}
                  href={'/events/' + event.slug}
                  target="_blank"
                  rel="noreferrer"
                >
                  /events/{event.slug}
                </Link>
              </>
            ) : null}
          </p>
        </div>
      </div>

      {event.reviewNote ? (
        <p className="notice notice-error">
          <strong>Reviewer note:</strong> {event.reviewNote}
        </p>
      ) : null}
      {publishedBefore && status !== 'published' ? (
        <p className="notice">
          This event is already live. Saving here creates a draft revision; the public event stays
          unchanged until a publisher approves the revision.
        </p>
      ) : null}

      <EventForm
        mode="edit"
        publisher={canPublish(user)}
        eventId={eventId}
        updatedAt={event.updatedAt}
        slug={event.slug ?? undefined}
        status={status}
        covers={covers}
        initial={{
          title: event.title,
          description: event.description ?? '',
          academicYear: event.academicYear,
          category: event.category,
          startDate: toDateInput(event.startDate),
          endDate: toDateInput(event.endDate ?? null),
          cover: idOf(event.cover as number | { id: number } | null | undefined),
        }}
      />
    </Frame>
  )
}
