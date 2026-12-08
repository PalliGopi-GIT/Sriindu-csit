import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Frame } from '@/components/staff/Frame'
import { AlbumArrangement } from '@/components/staff/albums/AlbumArrangement'
import { AlbumDetailsForm } from '@/components/staff/albums/AlbumDetailsForm'
import { AlbumMediaStep } from '@/components/staff/albums/AlbumMediaStep'
import { AlbumSubmitPanel } from '@/components/staff/albums/AlbumSubmitPanel'
import {
  loadAlbumMedia,
  loadMediaOptions,
  loadPosterOptions,
} from '@/components/staff/albums/album-data'
import { idOf, type AlbumFormValues, type AlbumStatus } from '@/components/staff/albums/album-types'
import { formatDate } from '@/components/staff/media/format'
import { requireSession } from '@/components/staff/session'
import { canEditContent, canPublish } from '@/lib/roles'
import { workflowLabels } from '@/lib/workflow'

export const metadata: Metadata = { title: 'Edit album | Staff portal' }

const STEPS = [
  { number: 1, label: 'Details' },
  { number: 2, label: 'Media' },
  { number: 3, label: 'Arrange' },
  { number: 4, label: 'Preview' },
  { number: 5, label: 'Submit' },
] as const

type Props = {
  params: Promise<{ id: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

function one(value: string | string[] | undefined): string {
  return typeof value === 'string' ? value : ''
}

export default async function AlbumWizard({ params, searchParams }: Props) {
  const { payload, user } = await requireSession()
  if (!canEditContent(user)) notFound()
  const { id } = await params
  const albumId = Number.parseInt(id, 10)
  if (!Number.isInteger(albumId) || albumId <= 0) notFound()

  let album
  try {
    album = await payload.findByID({
      collection: 'gallery-albums',
      id: albumId,
      user,
      overrideAccess: false,
      depth: 0,
      draft: true,
    })
  } catch {
    notFound()
  }

  const live = await payload.findByID({
    collection: 'gallery-albums',
    id: albumId,
    user,
    overrideAccess: false,
    depth: 0,
    draft: false,
    disableErrors: true,
  })
  const liveRecord = live as unknown as { _status?: string | null } | null
  const publishedBefore = liveRecord?._status === 'published'
  const status = album.workflowStatus as AlbumStatus
  const slug = album.slug ?? ''
  const publisher = canPublish(user)
  const requested = Number.parseInt(one((await searchParams).step), 10)
  const step = STEPS.some((entry) => entry.number === requested) ? requested : 1

  const mediaBundle =
    step === 3 || step === 4 || step === 5
      ? await loadAlbumMedia(payload, user, {
          title: album.title,
          items: album.items as never,
          videos: album.videos as never,
          cover: album.cover as never,
          externalAlbumUrl: album.externalAlbumUrl ?? null,
        })
      : null

  const linkedIds = [
    ...(album.items ?? [])
      .map((entry) => idOf(entry.image))
      .filter((value): value is number => value !== null),
    ...(album.videos ?? [])
      .map((entry) => idOf(entry.video))
      .filter((value): value is number => value !== null),
  ]

  const [mediaOptions, posterOptions, events] = await Promise.all([
    step === 2 ? loadMediaOptions(payload, user, 300) : Promise.resolve([]),
    step === 3 ? loadPosterOptions(payload, user) : Promise.resolve([]),
    step === 1
      ? payload.find({
          collection: 'events',
          user,
          overrideAccess: false,
          depth: 0,
          limit: 100,
          sort: '-startDate',
        })
      : Promise.resolve(null),
  ])

  const formValues: AlbumFormValues = {
    title: album.title,
    description: album.description ?? '',
    academicYear: album.academicYear ?? '',
    category: album.category,
    eventId: idOf(album.event as number | { id: number } | null | undefined),
    listOnCampusGallery: Boolean(album.listOnCampusGallery),
  }

  return (
    <Frame user={user} title={'Album: ' + album.title}>
      <nav aria-label="Breadcrumb" className="crumb">
        <Link prefetch={false} href="/staff/albums">
          Gallery albums
        </Link>{' '}
        / {album.title}
      </nav>

      <div className="library-head">
        <div>
          <h1>{album.title}</h1>
          <p className="muted">
            <span className={'badge status-' + status}>{workflowLabels[status]}</span>{' '}
            Updated {formatDate(album.updatedAt)}
            {publishedBefore && slug ? (
              <>
                {' '}
                · Live at{' '}
                <Link prefetch={false} href={'/gallery/' + slug} target="_blank" rel="noreferrer">
                  /gallery/{slug}
                </Link>
              </>
            ) : null}
          </p>
        </div>
        {publisher && status === 'in_review' ? (
          <Link
            prefetch={false}
            className="button-link"
            href={'/staff/review/gallery-albums/' + albumId}
          >
            Open in the review queue
          </Link>
        ) : null}
      </div>

      {album.reviewNote ? (
        <p className="notice notice-error">
          <strong>Reviewer note:</strong> {album.reviewNote}
        </p>
      ) : null}
      {publishedBefore && status !== 'published' ? (
        <p className="notice">
          This album is already live. Saving here creates a draft revision; the public album stays
          unchanged until a publisher approves the revision.
        </p>
      ) : null}
      {status === 'in_review' && !publisher ? (
        <p className="notice">
          This album is waiting for a publisher. You can keep correcting it, then resubmit from the
          submit step.
        </p>
      ) : null}
      {status === 'archived' ? (
        <p className="notice">
          This album is archived and hidden from the public gallery. A publisher can restore it as a
          draft from the submit step.
        </p>
      ) : null}

      <nav className="stepper" aria-label="Album steps">
        <ol>
          {STEPS.map((entry) => (
            <li key={entry.number}>
              <Link
                prefetch={false}
                href={'/staff/albums/' + albumId + '?step=' + entry.number}
                aria-current={entry.number === step ? 'step' : undefined}
              >
                <span>{entry.number}</span> {entry.label}
              </Link>
            </li>
          ))}
        </ol>
      </nav>

      {step === 1 ? (
        <>
          <AlbumDetailsForm
            mode="edit"
            albumId={albumId}
            updatedAt={album.updatedAt}
            slug={slug}
            publishedBefore={publishedBefore}
            initial={formValues}
            events={(events?.docs ?? []).map((event) => ({
              id: event.id,
              title: event.title,
              startDate: event.startDate,
            }))}
          />
          <p className="step-next">
            <Link prefetch={false} href={'/staff/albums/' + albumId + '?step=2'}>
              Next: choose photos and videos
            </Link>
          </p>
        </>
      ) : null}

      {step === 2 ? (
        <>
          <p className="muted">
            {linkedIds.length} file{linkedIds.length === 1 ? '' : 's'} in this album. New uploads are
            added automatically. Files stay private and consent-pending until a publisher approves
            them.
          </p>
          <AlbumMediaStep albumId={albumId} options={mediaOptions} linkedIds={linkedIds} />
          <p className="step-next">
            <Link prefetch={false} href={'/staff/albums/' + albumId + '?step=3'}>
              Next: arrange the album
            </Link>
          </p>
        </>
      ) : null}

      {step === 3 && mediaBundle ? (
        <AlbumArrangement
          albumId={albumId}
          updatedAt={album.updatedAt}
          photos={mediaBundle.photos}
          videos={mediaBundle.videos}
          initialCoverId={idOf(album.cover as number | { id: number } | null | undefined)}
          posterOptions={posterOptions}
          publishedBefore={publishedBefore}
        />
      ) : null}

      {step === 4 && mediaBundle ? (
        <section className="panel" aria-labelledby="preview-heading">
          <div className="panel-head">
            <h2 id="preview-heading">4. Preview the album</h2>
            <span className="muted">
              {mediaBundle.photos.length} photo{mediaBundle.photos.length === 1 ? '' : 's'} ·{' '}
              {mediaBundle.videos.length} video{mediaBundle.videos.length === 1 ? '' : 's'}
            </span>
          </div>
          <p>
            The staff preview uses your session and is never linked from the public site. It shows
            the latest draft, including anything a visitor will not see until publication.
          </p>
          <div className="actions">
            <Link
              prefetch={false}
              className="button-link"
              href={'/preview/gallery-albums/' + albumId}
              target="_blank"
              rel="noreferrer"
            >
              Open the staff preview
            </Link>
            <Link prefetch={false} href={'/staff/albums/' + albumId + '?step=3'}>
              Back to arrange
            </Link>
            <Link prefetch={false} href={'/staff/albums/' + albumId + '?step=5'}>
              Next: submit for review
            </Link>
          </div>
          <h3>Readiness</h3>
          {mediaBundle.readiness.issues.length ? (
            <ul className="issue-list">
              {mediaBundle.readiness.issues.map((issue, index) => (
                <li key={index} className={'issue issue-' + issue.tone}>
                  {issue.message}
                </li>
              ))}
            </ul>
          ) : (
            <p className="field-ok">Everything required for publication is present.</p>
          )}
        </section>
      ) : null}

      {step === 5 && mediaBundle ? (
        <AlbumSubmitPanel
          albumId={albumId}
          updatedAt={album.updatedAt}
          status={status}
          readiness={mediaBundle.readiness}
          publishedBefore={publishedBefore}
          slug={slug}
          reviewNote={album.reviewNote ?? null}
          publisher={publisher}
        />
      ) : null}
    </Frame>
  )
}
