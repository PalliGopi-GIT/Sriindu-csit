import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Frame } from '@/components/staff/Frame'
import { requireSession } from '@/components/staff/session'
import { DeleteMedia } from '@/components/staff/media/DeleteMedia'
import {
  displayFilename,
  formatBytes,
  formatDate,
  mediaTypeLabel,
  staffMediaSrc,
} from '@/components/staff/media/format'
import { MediaEditor } from '@/components/staff/media/MediaEditor'
import { MediaThumb } from '@/components/staff/media/MediaThumb'
import { findMediaReferences } from '@/components/staff/media/used-in'
import { canPublish, canManageUsers, canUploadMedia } from '@/lib/roles'
import type { Media } from '@/payload-types'

export const metadata: Metadata = { title: 'Media details | Staff portal' }

export default async function MediaDetail({ params }: { params: Promise<{ id: string }> }) {
  const { payload, user } = await requireSession()
  const id = Number((await params).id)
  if (!Number.isInteger(id) || id <= 0) notFound()

  const media = (await payload.findByID({
    collection: 'media',
    id,
    user,
    overrideAccess: false,
    depth: 1,
    disableErrors: true,
  })) as Media | null
  if (!media) notFound()

  const publisher = canPublish(user)
  const isVideo = media.mimeType === 'video/mp4'
  const isImage = Boolean(media.mimeType?.startsWith('image/'))
  let posters: Array<{ id: number; alt: string }> = []
  if (isVideo) {
    const found = await payload.find({
      collection: 'media',
      user,
      overrideAccess: false,
      where: {
        and: [
          { mimeType: { like: 'image/' } },
          { consentStatus: { equals: 'approved' } },
          { visibility: { equals: 'public' } },
        ],
      },
      limit: 100,
      depth: 0,
      sort: 'alt',
    })
    posters = found.docs.map((doc) => ({ id: doc.id, alt: doc.alt }))
    const currentPoster = media.poster && typeof media.poster === 'object' ? media.poster : null
    if (currentPoster && !posters.some((entry) => entry.id === currentPoster.id)) {
      posters.unshift({ id: currentPoster.id, alt: currentPoster.alt })
    }
  }

  const references = (await findMediaReferences(payload, user, [media.id])).get(String(media.id)) ?? []
  const poster =
    media.poster && typeof media.poster === 'object' ? (media.poster as Media) : null
  const posterId =
    poster?.id ?? (typeof media.poster === 'number' ? media.poster : null)
  const fullSrc = staffMediaSrc(media, 'full')

  return (
    <Frame user={user} title="Media details">
      <nav aria-label="Breadcrumb" className="crumb">
        <Link prefetch={false} href="/staff/media">
          Media library
        </Link>{' '}
        / {displayFilename(media.originalFilename ?? media.filename)}
      </nav>
      <div className="detail-head">
        <div>
          <h1>{displayFilename(media.originalFilename ?? media.filename)}</h1>
          <p className="muted">
            {mediaTypeLabel(media.mimeType)} · {formatBytes(media.filesize)} · uploaded{' '}
            {formatDate(media.createdAt)}
          </p>
        </div>
        <span className={'badge badge-' + media.consentStatus}>
          {media.consentStatus === 'approved'
            ? 'Consent approved'
            : media.consentStatus === 'denied'
              ? 'Consent denied'
              : 'Consent pending'}
        </span>
      </div>

      <div className="detail-grid">
        <section className="panel" aria-labelledby="preview-heading">
          <h2 id="preview-heading">Preview</h2>
          {isImage ? (
            <MediaThumb media={media} size="card" className="detail-image" />
          ) : isVideo && fullSrc ? (
            <video
              className="detail-video"
              controls
              preload="none"
              poster={poster ? (staffMediaSrc(poster, 'card') ?? undefined) : undefined}
            >
              <source src={fullSrc} type="video/mp4" />
              <p>
                This video needs a browser that supports MP4 playback. The captions note is{' '}
                {media.captionsNote || 'missing'}.
              </p>
            </video>
          ) : (
            <p>
              {mediaTypeLabel(media.mimeType)} preview is not shown here.{' '}
              {fullSrc ? (
                <a href={fullSrc} target="_blank" rel="noreferrer">
                  Open the file in a new tab
                </a>
              ) : null}
            </p>
          )}
          {fullSrc ? (
            <p>
              <a href={fullSrc} target="_blank" rel="noreferrer">
                Open the original file
              </a>
            </p>
          ) : null}
          <p className="muted">
            {media.width && media.height
              ? 'Stored dimensions ' + media.width + ' × ' + media.height + '. '
              : ''}
            Private previews use your signed-in session.
          </p>
        </section>

        <section className="panel" aria-labelledby="details-heading">
          <h2 id="details-heading">File details</h2>
          {canUploadMedia(user) ? (
          <MediaEditor
            media={{
              id: media.id,
              alt: media.alt,
              caption: media.caption ?? null,
              credit: media.credit ?? null,
              copyright: media.copyright ?? null,
              consentNotes: media.consentNotes ?? null,
              academicYear: media.academicYear ?? null,
              visibility: media.visibility,
              consentStatus: media.consentStatus,
              mimeType: media.mimeType ?? null,
              durationSeconds: media.durationSeconds ?? null,
              captionsNote: media.captionsNote ?? null,
              posterId,
              updatedAt: media.updatedAt,
            }}
            canPublish={publisher}
            posterOptions={posters}
          />
          ) : (
            <dl className="technical">
              <dt>Alt text</dt>
              <dd>{media.alt}</dd>
              <dt>Caption</dt>
              <dd>{media.caption ?? 'Not provided'}</dd>
              <dt>Visibility</dt>
              <dd>{media.visibility === 'public' ? 'Public' : 'Private'}</dd>
            </dl>
          )}
        </section>
      </div>

      <section className="panel" aria-labelledby="used-heading">
        <h2 id="used-heading">Used in</h2>
        {references.length ? (
          <ul className="records">
            {references.map((reference) => (
              <li key={reference.collection + reference.id}>
                <div>
                  <small>{reference.label}</small>
                  <Link
                    prefetch={false}
                    href={'/admin/collections/' + reference.collection + '/' + reference.id}
                  >
                    {reference.title}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">
            Not used in any record this account can see. Deleting an unused file is still a
            permanent action.
          </p>
        )}
      </section>

      <section className="panel" aria-labelledby="technical-heading">
        <h2 id="technical-heading">Technical record</h2>
        <dl className="technical">
          <dt>Stored filename</dt>
          <dd>{media.filename ?? 'Unknown'}</dd>
          <dt>Original filename</dt>
          <dd>{displayFilename(media.originalFilename) || 'Unknown'}</dd>
          <dt>MIME type</dt>
          <dd>{media.mimeType ?? 'Unknown'}</dd>
          <dt>Size</dt>
          <dd>{formatBytes(media.filesize)}</dd>
          <dt>Checksum</dt>
          <dd>{media.checksum ? media.checksum.slice(0, 24) + '…' : 'Not recorded'}</dd>
          <dt>Storage</dt>
          <dd>
            {media.storageProvider ?? 'local'} / {media.bucket ?? 'local'}
          </dd>
          <dt>Uploaded by</dt>
          <dd>
            {media.uploadedBy && typeof media.uploadedBy === 'object'
              ? media.uploadedBy.name || media.uploadedBy.email
              : 'Unknown'}
          </dd>
          <dt>Approved</dt>
          <dd>
            {media.approvedAt ? formatDate(media.approvedAt) : 'Not approved'}
            {media.approvedBy && typeof media.approvedBy === 'object'
              ? ' by ' + (media.approvedBy.name || media.approvedBy.email)
              : ''}
          </dd>
          <dt>Last updated</dt>
          <dd>{formatDate(media.updatedAt)}</dd>
        </dl>
      </section>

      {canManageUsers(user) ? <DeleteMedia id={media.id} alt={media.alt} /> : null}
    </Frame>
  )
}
