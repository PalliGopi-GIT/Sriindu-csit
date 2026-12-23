import type { Metadata } from 'next'
import Link from 'next/link'
import type { Where } from 'payload'

import { Frame } from '@/components/staff/Frame'
import { formatDate } from '@/components/staff/media/format'
import { requireSession } from '@/components/staff/session'
import { canEditContent, canPublish } from '@/lib/roles'
import { workflowLabels, type WorkflowStatus } from '@/lib/workflow'

export const metadata: Metadata = { title: 'Events | Staff portal' }

const STATUSES: WorkflowStatus[] = ['draft', 'in_review', 'published', 'archived', 'rejected']

type Params = Record<string, string | string[] | undefined>

function one(value: string | string[] | undefined): string {
  return typeof value === 'string' ? value : ''
}

export default async function EventList({ searchParams }: { searchParams: Promise<Params> }) {
  const { payload, user } = await requireSession()
  if (!canEditContent(user) && !canPublish(user)) {
    return (
      <Frame user={user} title="Events">
        <h1>Events</h1>
        <section className="panel">
          <h2>Access denied</h2>
          <p>Only an editor, publisher or administrator can manage events.</p>
          <Link prefetch={false} href="/staff">
            Back to the dashboard
          </Link>
        </section>
      </Frame>
    )
  }

  const params = await searchParams
  const q = one(params.q).trim().slice(0, 80)
  const status = STATUSES.includes(one(params.status) as WorkflowStatus)
    ? (one(params.status) as WorkflowStatus)
    : ''
  const publisher = canPublish(user)

  const and: Where[] = []
  if (q) and.push({ or: [{ title: { like: q } }, { description: { like: q } }] })
  if (status) and.push({ workflowStatus: { equals: status } })
  if (!publisher) and.push({ createdBy: { equals: user.id } })

  const result = await payload.find({
    collection: 'events',
    user,
    overrideAccess: false,
    draft: true,
    depth: 0,
    where: and.length ? { and } : undefined,
    limit: 20,
    sort: '-startDate',
  })

  return (
    <Frame user={user} title="Events">
      <div className="library-head">
        <div>
          <h1>Events</h1>
          <p className="muted">
            Workshops, fests and departmental activities. Published events appear in the public
            events list with their album links.
          </p>
        </div>
        <div className="actions">
          <Link prefetch={false} className="button-link" href="/staff/events/new">
            Create event
          </Link>
        </div>
      </div>

      <form className="filters" method="get" action="/staff/events">
        <label className="field">
          <span>Search</span>
          <input name="q" defaultValue={q} placeholder="Title or description" />
        </label>
        <label className="field">
          <span>Status</span>
          <select name="status" defaultValue={status}>
            <option value="">Any status</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {workflowLabels[value]}
              </option>
            ))}
          </select>
        </label>
        <div className="actions">
          <button type="submit" className="primary">
            Apply filters
          </button>
          <Link prefetch={false} href="/staff/events">
            Clear
          </Link>
        </div>
      </form>

      {result.docs.length ? (
        <section className="panel" aria-labelledby="events-heading">
          <div className="panel-head">
            <h2 id="events-heading">
              {result.totalDocs} event{result.totalDocs === 1 ? '' : 's'}
            </h2>
            <span className="muted">Newest date first</span>
          </div>
          <ul className="album-list">
            {result.docs.map((event) => (
              <li key={event.id} className="album-card">
                <div className="album-body">
                  <div className="album-title">
                    <h3>
                      <Link prefetch={false} href={'/staff/events/' + event.id}>
                        {event.title}
                      </Link>
                    </h3>
                    <span className={'badge status-' + event.workflowStatus}>
                      {workflowLabels[event.workflowStatus]}
                    </span>
                  </div>
                  <p className="muted album-meta">
                    {formatDate(event.startDate)}
                    {event.endDate ? ' to ' + formatDate(event.endDate) : ''} · {event.academicYear}{' '}
                    · {event.category}
                  </p>
                  {event.description ? <p>{event.description}</p> : null}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section className="panel">
          <h2>No events match these filters</h2>
          <p>Clear the filters, or create the first event.</p>
          <Link prefetch={false} href="/staff/events/new">
            Create event
          </Link>
        </section>
      )}
    </Frame>
  )
}
