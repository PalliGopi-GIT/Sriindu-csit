import type { Metadata } from 'next'
import Link from 'next/link'

import { Frame } from '@/components/staff/Frame'
import { ReviewActions } from '@/components/staff/review/ReviewActions'
import { loadReviewQueue, REVIEW_COLLECTION_LABELS } from '@/components/staff/review/review-data'
import { formatDate } from '@/components/staff/media/format'
import { requireSession } from '@/components/staff/session'
import { canPublish } from '@/lib/roles'
import { publicPathForWorkflowDoc } from '@/lib/workflow'

export const metadata: Metadata = { title: 'Review queue | Staff portal' }

function formatSubmitted(value: string | null): string {
  if (!value) return 'Not recorded'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Not recorded'
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(date)
}

export default async function ReviewQueue({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const returned = typeof params.returned === 'string' ? params.returned : ''
  const { payload, user } = await requireSession()
  if (!canPublish(user)) {
    return (
      <Frame user={user} title="Review queue">
        <h1>Review queue</h1>
        <section className="panel">
          <h2>Access denied</h2>
          <p>
            Only a publisher or administrator can approve content. You can still see the status of
            your own submissions on the dashboard.
          </p>
          <Link prefetch={false} href="/staff">
            Back to the dashboard
          </Link>
        </section>
      </Frame>
    )
  }

  const rows = await loadReviewQueue(payload, user)
  const mediaPending = rows.reduce((total, row) => total + row.mediaPending, 0)

  return (
    <Frame user={user} title="Review queue">
      <div className="library-head">
        <div>
          <h1>Review queue</h1>
          <p className="muted">
            One list across every content type. Publishing is immediate, so check the preview, the
            live version and any consent or verification warning first.
          </p>
        </div>
        <div className="actions">
          <Link prefetch={false} className="button-link" href="/staff/media/review">
            Bulk media review ({mediaPending} in queue)
          </Link>
          <Link prefetch={false} href="/staff/albums">
            Gallery albums
          </Link>
        </div>
      </div>

      {returned ? (
        <p className="notice notice-ok" role="status">
          Returned “{returned}” to the submitter with your note. It is no longer in this queue.
        </p>
      ) : null}

      {rows.length ? (
        <section className="panel" aria-labelledby="queue-heading">
          <div className="panel-head">
            <h2 id="queue-heading">
              {rows.length} item{rows.length === 1 ? '' : 's'} waiting
            </h2>
            <span className="muted">Newest submission first</span>
          </div>
          <ul className="review-queue">
            {rows.map((row) => {
              const detailHref = '/staff/review/' + row.collection + '/' + row.id
              const livePath =
                row.slug && publicPathForWorkflowDoc(row.collection, { slug: row.slug })
              return (
                <li key={row.collection + ':' + row.id} className="review-row">
                  <div className="review-row-main">
                    <div>
                      <small>{REVIEW_COLLECTION_LABELS[row.collection]}</small>
                      <h3>
                        <Link prefetch={false} href={detailHref}>
                          {row.title}
                        </Link>
                      </h3>
                    </div>
                    <dl className="review-meta">
                      <div>
                        <dt>Submitted</dt>
                        <dd>
                          {formatSubmitted(row.submittedAt)}
                          {row.submitter !== 'Not recorded' ? ' by ' + row.submitter : ''}
                        </dd>
                      </div>
                      <div>
                        <dt>Last update</dt>
                        <dd>{formatDate(row.updatedAt)}</dd>
                      </div>
                      <div>
                        <dt>Media pending</dt>
                        <dd>
                          {row.mediaPending
                            ? row.mediaPending + ' file' + (row.mediaPending === 1 ? '' : 's')
                            : 'None'}
                          {row.mediaMissing
                            ? ' · ' +
                              row.mediaMissing +
                              ' missing reference' +
                              (row.mediaMissing === 1 ? '' : 's')
                            : ''}
                        </dd>
                      </div>
                      <div>
                        <dt>Verification</dt>
                        <dd>{row.verificationNeeded ? 'Needed' : 'Not required'}</dd>
                      </div>
                    </dl>
                    <div className="actions">
                      <Link prefetch={false} className="button-link" href={detailHref}>
                        Open review
                      </Link>
                      <Link
                        prefetch={false}
                        href={'/preview/' + row.collection + '/' + row.id}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Preview
                      </Link>
                      {livePath ? (
                        <Link prefetch={false} href={livePath} target="_blank" rel="noreferrer">
                          View live
                        </Link>
                      ) : null}
                    </div>
                  </div>
                  <details className="row-decide">
                    <summary>Decide without leaving the queue</summary>
                    <ReviewActions
                      collection={row.collection}
                      id={row.id}
                      updatedAt={row.updatedAt}
                      verificationNeeded={row.verificationNeeded}
                      livePath={livePath}
                    />
                  </details>
                </li>
              )
            })}
          </ul>
        </section>
      ) : (
        <section className="panel">
          <h2>Nothing waiting</h2>
          <p>
            Every submitted item has been reviewed. New submissions appear here as soon as an editor
            sends them.
          </p>
          <Link prefetch={false} href="/staff/albums">
            Back to gallery albums
          </Link>
        </section>
      )}
    </Frame>
  )
}
