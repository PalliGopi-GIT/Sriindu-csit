import type { Metadata } from 'next'
import Link from 'next/link'
import type { Where } from 'payload'

import { Frame } from '@/components/staff/Frame'
import { formatDate } from '@/components/staff/media/format'
import { requireSession } from '@/components/staff/session'
import { canEditContent, canPublish } from '@/lib/roles'
import { workflowLabels, type WorkflowStatus } from '@/lib/workflow'

export const metadata: Metadata = { title: 'Notices | Staff portal' }

const STATUSES: WorkflowStatus[] = ['draft', 'in_review', 'published', 'archived', 'rejected']

type Params = Record<string, string | string[] | undefined>

function one(value: string | string[] | undefined): string {
  return typeof value === 'string' ? value : ''
}

function listHref(params: Params, patch: Record<string, string>): string {
  const query = new URLSearchParams()
  for (const key of ['q', 'status', 'page']) {
    const value = key in patch ? patch[key] : one(params[key])
    if (value) query.set(key, value)
  }
  const search = query.toString()
  return '/staff/announcements' + (search ? '?' + search : '')
}

export default async function NoticeList({
  searchParams,
}: {
  searchParams: Promise<Params>
}) {
  const { payload, user } = await requireSession()
  if (!canEditContent(user) && !canPublish(user)) {
    return (
      <Frame user={user} title="Notices">
        <h1>Notices</h1>
        <section className="panel">
          <h2>Access denied</h2>
          <p>Only an editor, publisher or administrator can manage notices.</p>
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
  const page = Math.max(1, Number.parseInt(one(params.page), 10) || 1)
  const publisher = canPublish(user)

  const and: Where[] = []
  if (q) and.push({ or: [{ title: { like: q } }, { excerpt: { like: q } }] })
  if (status) and.push({ workflowStatus: { equals: status } })
  if (!publisher) and.push({ createdBy: { equals: user.id } })

  const result = await payload.find({
    collection: 'announcements',
    user,
    overrideAccess: false,
    draft: true,
    depth: 0,
    where: and.length ? { and } : undefined,
    limit: 15,
    page,
    sort: '-updatedAt',
  })

  return (
    <Frame user={user} title="Notices">
      <div className="library-head">
        <div>
          <h1>Notices</h1>
          <p className="muted">
            Announcements for students and staff. Approved notices appear on the public site
            immediately; expired notices disappear on their own.
          </p>
        </div>
        <div className="actions">
          <Link prefetch={false} className="button-link" href="/staff/announcements/new">
            Create notice
          </Link>
        </div>
      </div>

      <form className="filters" method="get" action="/staff/announcements">
        <label className="field">
          <span>Search</span>
          <input name="q" defaultValue={q} placeholder="Title or summary" />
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
          <Link prefetch={false} href="/staff/announcements">
            Clear
          </Link>
        </div>
      </form>

      {result.docs.length ? (
        <section className="panel" aria-labelledby="notices-heading">
          <div className="panel-head">
            <h2 id="notices-heading">
              {result.totalDocs} notice{result.totalDocs === 1 ? '' : 's'}
            </h2>
            <span className="muted">Newest update first</span>
          </div>
          <ul className="album-list">
            {result.docs.map((notice) => (
              <li key={notice.id} className="album-card">
                <div className="album-body">
                  <div className="album-title">
                    <h3>
                      <Link prefetch={false} href={'/staff/announcements/' + notice.id}>
                        {notice.title}
                      </Link>
                    </h3>
                    <span className={'badge status-' + notice.workflowStatus}>
                      {workflowLabels[notice.workflowStatus]}
                    </span>
                  </div>
                  <p className="muted album-meta">
                    Updated {formatDate(notice.updatedAt)}
                    {notice.pinned ? ' · Pinned' : ''}
                    {notice.expiresAt ? ' · Expires ' + formatDate(notice.expiresAt) : ''}
                  </p>
                  <p>{notice.excerpt}</p>
                </div>
              </li>
            ))}
          </ul>
          {result.totalPages > 1 ? (
            <nav className="pager" aria-label="Notice pages">
              {result.page && result.page > 1 ? (
                <Link prefetch={false} href={listHref(params, { page: String(result.page - 1) })}>
                  Previous
                </Link>
              ) : null}
              <span>
                Page {result.page} of {result.totalPages}
              </span>
              {result.page && result.page < result.totalPages ? (
                <Link prefetch={false} href={listHref(params, { page: String(result.page + 1) })}>
                  Next
                </Link>
              ) : null}
            </nav>
          ) : null}
        </section>
      ) : (
        <section className="panel">
          <h2>No notices match these filters</h2>
          <p>Clear the filters, or create the first notice.</p>
          <Link prefetch={false} href="/staff/announcements/new">
            Create notice
          </Link>
        </section>
      )}
    </Frame>
  )
}
