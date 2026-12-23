import type { Metadata } from 'next'
import Link from 'next/link'
import type { Where } from 'payload'

import { Frame } from '@/components/staff/Frame'
import { requireSession } from '@/components/staff/session'
import { displayFilename, formatBytes, formatDate, mediaTypeLabel } from '@/components/staff/media/format'
import { MediaThumb } from '@/components/staff/media/MediaThumb'
import { MediaUploader } from '@/components/staff/media/MediaUploader'
import { findMediaReferences } from '@/components/staff/media/used-in'
import { canPublish, canUploadMedia } from '@/lib/roles'

export const metadata: Metadata = { title: 'Media library | Staff portal' }

type Params = Record<string, string | string[] | undefined>

function one(value: string | string[] | undefined): string {
  return typeof value === 'string' ? value : ''
}

function hrefFor(params: Params, patch: Record<string, string>): string {
  const query = new URLSearchParams()
  for (const key of ['q', 'type', 'status', 'visibility', 'view', 'page']) {
    const value = key in patch ? patch[key] : one(params[key])
    if (value) query.set(key, value)
  }
  const search = query.toString()
  return '/staff/media' + (search ? '?' + search : '')
}

const consentLabels = {
  approved: 'Approved',
  pending: 'Consent pending',
  denied: 'Consent denied',
} as const

export default async function MediaLibrary({
  searchParams,
}: {
  searchParams: Promise<Params>
}) {
  const { payload, user } = await requireSession()
  const params = await searchParams
  const q = one(params.q).trim().slice(0, 80)
  const type = ['image', 'pdf', 'video'].includes(one(params.type)) ? one(params.type) : ''
  const status = ['pending', 'approved', 'denied'].includes(one(params.status))
    ? one(params.status)
    : ''
  const visibility = ['public', 'private'].includes(one(params.visibility))
    ? one(params.visibility)
    : ''
  const view = one(params.view) === 'list' ? 'list' : 'grid'
  const page = Math.max(1, Number.parseInt(one(params.page), 10) || 1)
  const publisher = canPublish(user)

  const and: Where[] = []
  if (q) {
    and.push({
      or: [
        { alt: { like: q } },
        { caption: { like: q } },
        { originalFilename: { like: q } },
        { credit: { like: q } },
      ],
    })
  }
  if (type === 'image') and.push({ mimeType: { like: 'image/' } })
  if (type === 'pdf') and.push({ mimeType: { equals: 'application/pdf' } })
  if (type === 'video') and.push({ mimeType: { like: 'video/' } })
  if (status) and.push({ consentStatus: { equals: status } })
  if (visibility) and.push({ visibility: { equals: visibility } })

  const access = { user, overrideAccess: false, depth: 0 } as const
  const [result, pending] = await Promise.all([
    payload.find({
      collection: 'media',
      ...access,
      where: and.length ? { and } : undefined,
      limit: 24,
      page,
      sort: '-createdAt',
    }),
    publisher
      ? payload.count({
          collection: 'media',
          user,
          overrideAccess: false,
          where: { consentStatus: { equals: 'pending' } },
        })
      : Promise.resolve({ totalDocs: 0 }),
  ])
  const references = await findMediaReferences(
    payload,
    user,
    result.docs.map((doc) => doc.id),
  )

  return (
    <Frame user={user} title="Media library">
      <div className="library-head">
        <div>
          <h1>Media library</h1>
          <p className="muted">
            Private uploads and approved public files. Staff see files they uploaded plus every
            approved public file; publishers see every file.
          </p>
        </div>
        {publisher ? (
          <Link prefetch={false} className="button-link" href="/staff/media/review">
            Review {pending.totalDocs} pending file{pending.totalDocs === 1 ? '' : 's'}
          </Link>
        ) : null}
      </div>

      {canUploadMedia(user) ? <MediaUploader /> : null}

      <section className="panel" aria-labelledby="library-heading">
        <div className="panel-head">
          <h2 id="library-heading">Find a file</h2>
          <span className="muted">{result.totalDocs} matching files</span>
        </div>
        <form className="filters" method="get" action="/staff/media">
          <label className="field">
            <span>Search</span>
            <input
              name="q"
              defaultValue={q}
              placeholder="Alt text, caption, credit or filename"
            />
          </label>
          <label className="field">
            <span>Type</span>
            <select name="type" defaultValue={type}>
              <option value="">All types</option>
              <option value="image">Images</option>
              <option value="pdf">PDFs</option>
              <option value="video">Video</option>
            </select>
          </label>
          <label className="field">
            <span>Consent</span>
            <select name="status" defaultValue={status}>
              <option value="">Any consent state</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="denied">Denied</option>
            </select>
          </label>
          <label className="field">
            <span>Visibility</span>
            <select name="visibility" defaultValue={visibility}>
              <option value="">Any visibility</option>
              <option value="public">Public</option>
              <option value="private">Private</option>
            </select>
          </label>
          {view === 'list' ? <input type="hidden" name="view" value="list" /> : null}
          <div className="filter-actions">
            <button type="submit" className="primary">
              Apply filters
            </button>
            <Link prefetch={false} href="/staff/media">
              Clear
            </Link>
          </div>
        </form>
        <nav className="tabs view-switch" aria-label="Library view">
          <Link
            prefetch={false}
            aria-current={view === 'grid' ? 'page' : undefined}
            href={hrefFor(params, { view: '' })}
          >
            Grid
          </Link>
          <Link
            prefetch={false}
            aria-current={view === 'list' ? 'page' : undefined}
            href={hrefFor(params, { view: 'list' })}
          >
            List
          </Link>
        </nav>

        {result.docs.length ? (
          view === 'grid' ? (
            <ul className="media-grid">
              {result.docs.map((media) => {
                const used = references.get(String(media.id)) ?? []
                return (
                  <li key={media.id}>
                    <Link prefetch={false} className="media-card" href={'/staff/media/' + media.id}>
                      <span className="media-thumb">
                        <MediaThumb media={media} />
                      </span>
                      <span className="media-title">
                        {displayFilename(media.originalFilename ?? media.filename)}
                      </span>
                      <span className="muted media-alt">{media.alt}</span>
                      <span className="badges">
                        <span className={'badge badge-' + media.consentStatus}>
                          {consentLabels[media.consentStatus]}
                        </span>
                        <span className={'badge badge-' + media.visibility}>
                          {media.visibility === 'public' ? 'Public' : 'Private'}
                        </span>
                      </span>
                      <span className="muted media-meta">
                        {mediaTypeLabel(media.mimeType)} · {formatBytes(media.filesize)} ·{' '}
                        {formatDate(media.createdAt)}
                      </span>
                      <span className="muted media-meta">
                        {used.length ? 'Used in ' + used.length + ' record' + (used.length === 1 ? '' : 's') : 'Not used yet'}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          ) : (
            <div className="table-wrap">
              <table className="media-table">
                <caption className="visually-hidden">Files matching the current filters</caption>
                <thead>
                  <tr>
                    <th scope="col">File</th>
                    <th scope="col">Type</th>
                    <th scope="col">Size</th>
                    <th scope="col">Updated</th>
                    <th scope="col">Consent</th>
                    <th scope="col">Visibility</th>
                    <th scope="col">Used in</th>
                  </tr>
                </thead>
                <tbody>
                  {result.docs.map((media) => {
                    const used = references.get(String(media.id)) ?? []
                    return (
                      <tr key={media.id}>
                        <th scope="row">
                          <span className="table-file">
                            <MediaThumb media={media} />
                            <span>
                              <Link prefetch={false} href={'/staff/media/' + media.id}>
                                {displayFilename(media.originalFilename ?? media.filename)}
                              </Link>
                              <small>{media.alt}</small>
                            </span>
                          </span>
                        </th>
                        <td>{mediaTypeLabel(media.mimeType)}</td>
                        <td>{formatBytes(media.filesize)}</td>
                        <td>{formatDate(media.updatedAt)}</td>
                        <td>
                          <span className={'badge badge-' + media.consentStatus}>
                            {consentLabels[media.consentStatus]}
                          </span>
                        </td>
                        <td>{media.visibility === 'public' ? 'Public' : 'Private'}</td>
                        <td>{used.length ? used.length + ' record' + (used.length === 1 ? '' : 's') : 'None'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : (
          <p className="empty">
            No files match these filters. Upload a file above, or clear the filters.
          </p>
        )}

        {result.totalPages > 1 ? (
          <nav className="pager" aria-label="Media pages">
            {result.page && result.page > 1 ? (
              <Link prefetch={false} href={hrefFor(params, { page: String(result.page - 1) })}>
                Previous
              </Link>
            ) : null}
            <span>
              Page {result.page} of {result.totalPages}
            </span>
            {result.page && result.page < result.totalPages ? (
              <Link prefetch={false} href={hrefFor(params, { page: String(result.page + 1) })}>
                Next
              </Link>
            ) : null}
          </nav>
        ) : null}
      </section>
    </Frame>
  )
}
