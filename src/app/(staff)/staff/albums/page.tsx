import type { Metadata } from 'next'
import Link from 'next/link'
import type { Where } from 'payload'

import { Frame } from '@/components/staff/Frame'
import { categoryLabels, type AlbumCategory } from '@/components/staff/albums/album-types'
import { formatDate, staffMediaSrc } from '@/components/staff/media/format'
import { requireSession } from '@/components/staff/session'
import { canEditContent, canPublish } from '@/lib/roles'
import { workflowLabels, type WorkflowStatus } from '@/lib/workflow'
import type { Event, Media } from '@/payload-types'

export const metadata: Metadata = { title: 'Gallery albums | Staff portal' }

type Params = Record<string, string | string[] | undefined>

function one(value: string | string[] | undefined): string {
  return typeof value === 'string' ? value : ''
}

const STATUSES: WorkflowStatus[] = ['draft', 'in_review', 'published', 'archived', 'rejected']
const SORTS = [
  { value: '-updatedAt', label: 'Last updated (newest)' },
  { value: 'updatedAt', label: 'Last updated (oldest)' },
  { value: 'title', label: 'Title A–Z' },
  { value: '-academicYear', label: 'Academic year (newest)' },
] as const

function listHref(params: Params, patch: Record<string, string>): string {
  const query = new URLSearchParams()
  for (const key of ['q', 'status', 'category', 'year', 'sort', 'page']) {
    const value = key in patch ? patch[key] : one(params[key])
    if (value) query.set(key, value)
  }
  const search = query.toString()
  return '/staff/albums' + (search ? '?' + search : '')
}

export default async function AlbumList({
  searchParams,
}: {
  searchParams: Promise<Params>
}) {
  const { payload, user } = await requireSession()
  if (!canEditContent(user)) {
    return (
      <Frame user={user} title="Gallery albums">
        <h1>Gallery albums</h1>
        <section className="panel">
          <h2>Access denied</h2>
          <p>Only an editor, publisher or administrator can manage gallery albums.</p>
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
  const category = categoryLabels[one(params.category) as AlbumCategory]
    ? (one(params.category) as AlbumCategory)
    : ''
  const year = one(params.year).trim().slice(0, 20)
  const sort = SORTS.some((entry) => entry.value === one(params.sort))
    ? one(params.sort)
    : '-updatedAt'
  const page = Math.max(1, Number.parseInt(one(params.page), 10) || 1)
  const publisher = canPublish(user)

  const and: Where[] = []
  if (q) and.push({ or: [{ title: { like: q } }, { description: { like: q } }] })
  if (status) and.push({ workflowStatus: { equals: status } })
  if (category) and.push({ category: { equals: category } })
  if (year) and.push({ academicYear: { like: year } })

  const access = { user, overrideAccess: false } as const
  const [result, reviewCount] = await Promise.all([
    payload.find({
      collection: 'gallery-albums',
      ...access,
      draft: true,
      depth: 0,
      where: and.length ? { and } : undefined,
      limit: 12,
      page,
      sort,
    }),
    publisher
      ? payload.find({
          collection: 'gallery-albums',
          ...access,
          draft: true,
          depth: 0,
          limit: 1,
          page: 1,
          where: { workflowStatus: { equals: 'in_review' } },
        })
      : Promise.resolve({ totalDocs: 0 }),
  ])

  const coverIds = result.docs
    .map((doc) => (typeof doc.cover === 'number' ? doc.cover : doc.cover?.id))
    .filter((id): id is number => typeof id === 'number')
  const eventIds = result.docs
    .map((doc) => (typeof doc.event === 'number' ? doc.event : doc.event?.id))
    .filter((id): id is number => typeof id === 'number')

  const [covers, events] = await Promise.all([
    coverIds.length
      ? payload.find({
          collection: 'media',
          ...access,
          where: { id: { in: coverIds } },
          limit: coverIds.length,
          depth: 0,
          pagination: false,
        })
      : Promise.resolve({ docs: [] as Media[] }),
    eventIds.length
      ? payload.find({
          collection: 'events',
          ...access,
          where: { id: { in: eventIds } },
          limit: eventIds.length,
          depth: 0,
          pagination: false,
        })
      : Promise.resolve({ docs: [] as Event[] }),
  ])
  const coverById = new Map((covers.docs as Media[]).map((media) => [media.id, media]))
  const eventById = new Map((events.docs as Event[]).map((event) => [event.id, event]))

  return (
    <Frame user={user} title="Gallery albums">
      <div className="library-head">
        <div>
          <h1>Gallery albums</h1>
          <p className="muted">
            Every album is a numbered draft until a publisher approves it. Photos and videos stay in
            the shared media library; removing one from an album never deletes the file.
          </p>
        </div>
        <div className="actions">
          <Link prefetch={false} className="button-link" href="/staff/albums/new">
            Create album
          </Link>
          {publisher ? (
            <Link prefetch={false} className="button-link" href="/staff/review">
              Review queue ({reviewCount.totalDocs})
            </Link>
          ) : null}
        </div>
      </div>

      <section className="panel" aria-labelledby="album-list-heading">
        <div className="panel-head">
          <h2 id="album-list-heading">Find an album</h2>
          <span className="muted">{result.totalDocs} matching albums</span>
        </div>
        <form className="filters" method="get" action="/staff/albums">
          <label className="field">
            <span>Search</span>
            <input name="q" defaultValue={q} placeholder="Title or description" />
          </label>
          <label className="field">
            <span>Status</span>
            <select name="status" defaultValue={status}>
              <option value="">Any status</option>
              {STATUSES.map((entry) => (
                <option key={entry} value={entry}>
                  {workflowLabels[entry]}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Category</span>
            <select name="category" defaultValue={category}>
              <option value="">Any category</option>
              {Object.entries(categoryLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Academic year</span>
            <input name="year" defaultValue={year} placeholder="2026-27" />
          </label>
          <label className="field">
            <span>Sort</span>
            <select name="sort" defaultValue={sort}>
              {SORTS.map((entry) => (
                <option key={entry.value} value={entry.value}>
                  {entry.label}
                </option>
              ))}
            </select>
          </label>
          <div className="filter-actions">
            <button type="submit" className="primary">
              Apply filters
            </button>
            <Link prefetch={false} href="/staff/albums">
              Clear
            </Link>
          </div>
        </form>

        {result.docs.length ? (
          <ul className="album-list">
            {result.docs.map((album) => {
              const coverId = typeof album.cover === 'number' ? album.cover : album.cover?.id
              const cover = coverId ? coverById.get(coverId) : null
              const thumb = staffMediaSrc(cover ?? null, 'card')
              const eventId = typeof album.event === 'number' ? album.event : album.event?.id
              const event = eventId ? eventById.get(eventId) : null
              const photoCount = album.items?.length ?? 0
              const videoCount = album.videos?.length ?? 0
              return (
                <li key={album.id} className="album-card">
                  <Link prefetch={false} className="album-cover" href={'/staff/albums/' + album.id}>
                    {thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumb} alt={album.title} loading="lazy" width={200} height={150} />
                    ) : (
                      <span className="no-cover">{album.title}</span>
                    )}
                  </Link>
                  <div className="album-body">
                    <div className="album-title">
                      <h3>
                        <Link prefetch={false} href={'/staff/albums/' + album.id}>
                          {album.title}
                        </Link>
                      </h3>
                      <span className={'badge status-' + album.workflowStatus}>
                        {workflowLabels[album.workflowStatus]}
                      </span>
                    </div>
                    <p className="muted album-meta">
                      {categoryLabels[album.category]} · {album.academicYear || 'No academic year'} ·{' '}
                      {photoCount} photo{photoCount === 1 ? '' : 's'} · {videoCount} video
                      {videoCount === 1 ? '' : 's'}
                    </p>
                    <p className="muted album-meta">
                      {event
                        ? 'Event: ' + event.title + ' (' + formatDate(event.startDate) + ')'
                        : 'No linked event'}
                    </p>
                    <p className="muted album-meta">Updated {formatDate(album.updatedAt)}</p>
                  </div>
                  <div className="album-actions">
                    <Link prefetch={false} href={'/staff/albums/' + album.id}>
                      Edit
                    </Link>
                    {album.workflowStatus === 'published' && album.slug ? (
                      <Link
                        prefetch={false}
                        href={'/gallery/' + album.slug}
                        target="_blank"
                        rel="noreferrer"
                      >
                        View live
                      </Link>
                    ) : null}
                    {publisher && album.workflowStatus === 'in_review' ? (
                      <Link prefetch={false} href={'/staff/review/gallery-albums/' + album.id}>
                        Review
                      </Link>
                    ) : null}
                  </div>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="empty">
            No albums match these filters. Create the first album, or clear the filters.
          </p>
        )}

        {result.totalPages > 1 ? (
          <nav className="pager" aria-label="Album pages">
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
    </Frame>
  )
}
