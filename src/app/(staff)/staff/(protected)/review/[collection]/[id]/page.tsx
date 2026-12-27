import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Frame } from '@/components/staff/Frame'
import { loadAlbumMedia } from '@/components/staff/albums/album-data'
import { formatDate, staffMediaSrc } from '@/components/staff/media/format'
import { ReviewActions } from '@/components/staff/review/ReviewActions'
import {
  loadLiveVersion,
  loadReviewMedia,
  REVIEW_COLLECTION_LABELS,
  reviewMediaIds,
  reviewVerificationNeeded,
} from '@/components/staff/review/review-data'
import { requireSession } from '@/components/staff/session'
import { resolveStaffNames } from '@/components/staff/staff-names'
import { canPublish } from '@/lib/roles'
import {
  isWorkflowCollection,
  isWorkflowStatus,
  publicPathForWorkflowDoc,
  workflowLabels,
} from '@/lib/workflow'
import type { Media } from '@/payload-types'

export const metadata: Metadata = { title: 'Review item | Staff portal' }

type Props = { params: Promise<{ collection: string; id: string }> }

function formatStamp(value: string | null | undefined): string {
  if (!value) return 'Not recorded'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Not recorded'
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(date)
}

function titleOf(collection: string, doc: Record<string, unknown>): string {
  const value = doc.title ?? doc.name ?? doc.academicYear
  return typeof value === 'string' && value.trim() ? value : collection + ' #' + String(doc.id)
}

export default async function ReviewItem({ params }: Props) {
  const { payload, user } = await requireSession()
  const { collection: collectionParam, id: idParam } = await params
  if (!canPublish(user) || !isWorkflowCollection(collectionParam)) notFound()
  const collection = collectionParam
  const id = Number.parseInt(idParam, 10)
  if (!Number.isInteger(id) || id <= 0) notFound()

  let doc: Record<string, unknown>
  try {
    doc = (await payload.findByID({
      collection,
      id,
      depth: 2,
      draft: true,
      user,
      overrideAccess: false,
    })) as unknown as Record<string, unknown>
  } catch {
    notFound()
  }

  const [live, logs] = await Promise.all([
    loadLiveVersion(payload, user, collection, id),
    payload.find({
      collection: 'audit-logs',
      where: {
        and: [
          { collectionSlug: { equals: collection } },
          { documentId: { equals: String(id) } },
          { toStatus: { equals: 'in_review' } },
        ],
      },
      sort: '-createdAt',
      limit: 1,
      depth: 0,
      user,
      overrideAccess: false,
    }),
  ])
  const submitLog = logs.docs[0]
  const names = await resolveStaffNames(
    payload,
    submitLog ? [submitLog.actor as number | string | null | undefined] : [],
  )
  const actorId =
    submitLog?.actor && typeof submitLog.actor === 'object'
      ? (submitLog.actor as { id: number | string }).id
      : (submitLog?.actor as number | string | undefined)
  const submitter = (actorId != null && names.get(String(actorId))) || 'Not recorded'

  const verification = reviewVerificationNeeded(collection, doc)
  const liveTitle = live ? titleOf(collection, live) : null
  const livePath = live ? publicPathForWorkflowDoc(collection, live) : null
  const status = isWorkflowStatus(doc.workflowStatus) ? doc.workflowStatus : 'draft'

  const albumBundle =
    collection === 'gallery-albums'
      ? await loadAlbumMedia(payload, user, {
          title: String(doc.title ?? ''),
          items: doc.items as never,
          videos: doc.videos as never,
          cover: doc.cover as never,
          externalAlbumUrl: (doc.externalAlbumUrl as string | null) ?? null,
        })
      : null

  const genericMedia = albumBundle
    ? { pending: albumBundle.pendingMedia, byId: albumBundle.mediaById }
    : await loadReviewMedia(payload, user, reviewMediaIds(collection, doc))

  return (
    <Frame user={user} title={'Review: ' + titleOf(collection, doc)}>
      <nav aria-label="Breadcrumb" className="crumb">
        <Link prefetch={false} href="/staff/review">
          Review queue
        </Link>{' '}
        / {REVIEW_COLLECTION_LABELS[collection]}
      </nav>

      <div className="library-head">
        <div>
          <h1>{titleOf(collection, doc)}</h1>
          <p className="muted">
            {REVIEW_COLLECTION_LABELS[collection]} ·{' '}
            <span className={'badge status-' + status}>{workflowLabels[status]}</span> · Updated{' '}
            {formatDate(String(doc.updatedAt ?? ''))}
          </p>
        </div>
        <Link prefetch={false} href="/staff/review">
          Back to the queue
        </Link>
      </div>

      <div className="review-layout">
        <section className="panel" aria-labelledby="submission-heading">
          <h2 id="submission-heading">Submission</h2>
          <dl className="technical">
            <dt>Submitted</dt>
            <dd>{formatStamp(submitLog?.createdAt)}</dd>
            <dt>Submitter</dt>
            <dd>{submitter}</dd>
            <dt>Media pending</dt>
            <dd>
              {genericMedia.pending.length
                ? genericMedia.pending.length +
                  ' file' +
                  (genericMedia.pending.length === 1 ? '' : 's') +
                  ' need consent or public visibility'
                : 'None'}
            </dd>
            <dt>Verification</dt>
            <dd>{verification ? 'Needed before publishing' : 'Not required'}</dd>
            <dt>Slug</dt>
            <dd>{typeof doc.slug === 'string' ? doc.slug : 'None'}</dd>
          </dl>
          {genericMedia.pending.length ? (
            <p>
              <Link prefetch={false} href="/staff/media/review">
                Open bulk media review
              </Link>
            </p>
          ) : null}
          {albumBundle ? (
            <>
              <h3>Readiness</h3>
              {albumBundle.readiness.issues.length ? (
                <ul className="issue-list">
                  {albumBundle.readiness.issues.map((issue, index) => (
                    <li key={index} className={'issue issue-' + issue.tone}>
                      {issue.message}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="field-ok">Everything required for publication is present.</p>
              )}
            </>
          ) : null}
        </section>

        <section className="panel" aria-labelledby="live-heading">
          <h2 id="live-heading">Currently live</h2>
          {live ? (
            <>
              <p>
                Visitors see <strong>{liveTitle}</strong> right now. Publishing this revision
                replaces the live content with the draft below.
              </p>
              <p className="muted">
                Last published version updated {formatDate(String(live.updatedAt ?? ''))}.
              </p>
              {livePath ? (
                <p>
                  <Link prefetch={false} href={livePath} target="_blank" rel="noreferrer">
                    Open the live page
                  </Link>
                </p>
              ) : null}
            </>
          ) : (
            <p>This item has not been published, so nothing is live yet.</p>
          )}
          <p>
            <Link
              prefetch={false}
              href={'/preview/' + collection + '/' + id}
              target="_blank"
              rel="noreferrer"
            >
              Open the staff preview
            </Link>
          </p>
        </section>
      </div>

      {albumBundle ? (
        <section className="panel" aria-labelledby="album-content-heading">
          <div className="panel-head">
            <h2 id="album-content-heading">Album content</h2>
            <span className="muted">
              {albumBundle.photos.length} photo{albumBundle.photos.length === 1 ? '' : 's'} ·{' '}
              {albumBundle.videos.length} video{albumBundle.videos.length === 1 ? '' : 's'}
            </span>
          </div>
          {albumBundle.photos.length ? (
            <ul className="review-gallery">
              {albumBundle.photos.map((photo, index) => (
                <li key={photo.mediaId}>
                  {photo.thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photo.thumb}
                      alt={photo.alt}
                      loading="lazy"
                      width={180}
                      height={135}
                    />
                  ) : (
                    <span aria-hidden="true">Photo {index + 1}</span>
                  )}
                  <p>{photo.caption || photo.alt || 'Photo ' + (index + 1)}</p>
                  <span className={'badge badge-' + photo.consentStatus}>
                    {photo.consentStatus === 'approved'
                      ? 'Consent approved'
                      : 'Consent ' + photo.consentStatus}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty">No photos in this album.</p>
          )}
          {albumBundle.videos.length ? (
            <ul className="review-gallery">
              {albumBundle.videos.map((video) => (
                <li key={video.mediaId}>
                  {video.posterThumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={video.posterThumb} alt="" loading="lazy" width={180} height={135} />
                  ) : (
                    <span aria-hidden="true">Video</span>
                  )}
                  <p>{video.title || video.caption || 'Video'}</p>
                  <span className={'badge badge-' + video.consentStatus}>
                    {video.consentStatus === 'approved'
                      ? 'Consent approved'
                      : 'Consent ' + video.consentStatus}
                  </span>
                  {!video.posterApproved ? (
                    <span className="badge badge-pending">Poster needs approval</span>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : (
        <section className="panel" aria-labelledby="media-heading">
          <h2 id="media-heading">Referenced media</h2>
          {genericMedia.pending.length ? (
            <ul className="review-gallery">
              {genericMedia.pending.map((media) => (
                <li key={media.id}>
                  <ReviewMediaThumb media={media} />
                  <p>{media.alt}</p>
                  <Link prefetch={false} href={'/staff/media/' + media.id}>
                    Open file
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty">No media is waiting for consent.</p>
          )}
        </section>
      )}

      <section className="panel" aria-labelledby="decision-heading">
        <h2 id="decision-heading">Decision</h2>
        <p className="muted">
          Approving publishes the latest draft exactly as the staff preview shows it. Returning it
          keeps the live version unchanged and sends your note to the submitter.
        </p>
        <ReviewActions
          collection={collection}
          id={id}
          updatedAt={String(doc.updatedAt ?? '')}
          verificationNeeded={verification}
          livePath={livePath}
          titleForQueue={titleOf(collection, doc)}
        />
      </section>
    </Frame>
  )
}

function ReviewMediaThumb({ media }: { media: Media }) {
  const thumb = staffMediaSrc(media, 'thumbnail')
  if (!thumb || !media.mimeType?.startsWith('image/')) {
    return <span aria-hidden="true">File</span>
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={thumb} alt="" loading="lazy" width={180} height={135} />
}
