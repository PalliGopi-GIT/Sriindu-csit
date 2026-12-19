'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { archiveAlbum, publishContent, restoreAlbum, submitAlbum } from './album-actions'
import type { AlbumReadiness, AlbumStatus } from './album-types'

const statusLabels: Record<AlbumStatus, string> = {
  draft: 'Draft',
  in_review: 'In review',
  published: 'Published',
  archived: 'Archived',
  rejected: 'Returned for changes',
}

export function AlbumSubmitPanel({
  albumId,
  updatedAt,
  status,
  readiness,
  publishedBefore,
  slug,
  reviewNote,
  publisher,
}: {
  albumId: number
  updatedAt: string
  status: AlbumStatus
  readiness: AlbumReadiness
  publishedBefore: boolean
  slug: string
  reviewNote: string | null
  publisher: boolean
}) {
  const router = useRouter()
  const [pending, setPending] = useState<string | null>(null)
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const [currentStatus, setCurrentStatus] = useState<AlbumStatus>(status)
  const [currentUpdatedAt, setCurrentUpdatedAt] = useState(updatedAt)

  async function run(action: 'submit' | 'publish' | 'archive' | 'restore') {
    if (
      action === 'publish' &&
      !window.confirm('Publish this album? It will appear on the public gallery immediately.')
    ) {
      return
    }
    if (
      action === 'archive' &&
      !window.confirm(
        'Archive this album? It will be removed from the public gallery. You can restore it later.',
      )
    ) {
      return
    }
    if (
      action === 'restore' &&
      !window.confirm(
        'Restore this album as a draft? It stays hidden until it is submitted and published again.',
      )
    ) {
      return
    }
    setPending(action)
    setMessage(null)
    try {
      const result =
        action === 'submit'
          ? await submitAlbum({ id: albumId, updatedAt: currentUpdatedAt })
          : action === 'publish'
            ? await publishContent({
                collection: 'gallery-albums',
                id: albumId,
                updatedAt: currentUpdatedAt,
              })
            : action === 'archive'
              ? await archiveAlbum({ id: albumId, updatedAt: currentUpdatedAt })
              : await restoreAlbum({ id: albumId, updatedAt: currentUpdatedAt })
      if (!result.ok) {
        setMessage({ tone: 'error', text: result.error })
        return
      }
      if (result.updatedAt) setCurrentUpdatedAt(result.updatedAt)
      if (result.status && result.status in statusLabels) {
        setCurrentStatus(result.status as AlbumStatus)
      }
      setMessage({ tone: 'ok', text: result.message ?? 'Done.' })
      router.refresh()
    } finally {
      setPending(null)
    }
  }

  return (
    <section className="panel" aria-labelledby="submit-heading">
      <div className="panel-head">
        <h2 id="submit-heading">5. Review and submit</h2>
        <span className={'badge status-' + currentStatus}>{statusLabels[currentStatus]}</span>
      </div>

      {publishedBefore && currentStatus !== 'published' && currentStatus !== 'archived' ? (
        <p className="notice">
          <strong>Currently live:</strong>{' '}
          <Link prefetch={false} href={'/gallery/' + slug} target="_blank">
            /gallery/{slug}
          </Link>
          . This draft revision does not change the public album until it is published.
        </p>
      ) : null}

      {reviewNote ? (
        <p className="notice notice-error">
          <strong>Reviewer note:</strong> {reviewNote}
        </p>
      ) : null}

      {message ? (
        <p
          className={'notice notice-' + message.tone}
          role={message.tone === 'error' ? 'alert' : 'status'}
        >
          {message.text}
        </p>
      ) : null}

      <h3>Before submission</h3>
      {readiness.issues.length ? (
        <ul className="issue-list">
          {readiness.issues.map((issue, index) => (
            <li key={index} className={'issue issue-' + issue.tone}>
              <span>{issue.message}</span>
              {issue.href ? (
                <Link prefetch={false} href={issue.href}>
                  Open
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="field-ok">Everything required for publication is present.</p>
      )}

      <div className="actions">
        {currentStatus !== 'published' && currentStatus !== 'archived' ? (
          <button
            type="button"
            className="primary"
            disabled={pending !== null || !readiness.canSubmit}
            onClick={() => void run('submit')}
          >
            {pending === 'submit'
              ? 'Submitting...'
              : currentStatus === 'in_review'
                ? 'Resubmit for review'
                : 'Submit for review'}
          </button>
        ) : null}

        {publisher && currentStatus !== 'published' && currentStatus !== 'archived' ? (
          <button
            type="button"
            className="primary"
            disabled={pending !== null || !readiness.canPublish}
            onClick={() => void run('publish')}
          >
            {pending === 'publish' ? 'Publishing...' : 'Publish now'}
          </button>
        ) : null}

        {publisher && currentStatus === 'published' ? (
          <button
            type="button"
            className="secondary"
            disabled={pending !== null}
            onClick={() => void run('archive')}
          >
            {pending === 'archive' ? 'Archiving...' : 'Archive album'}
          </button>
        ) : null}

        {publisher && currentStatus === 'archived' ? (
          <button
            type="button"
            className="primary"
            disabled={pending !== null}
            onClick={() => void run('restore')}
          >
            {pending === 'restore' ? 'Restoring...' : 'Restore as draft'}
          </button>
        ) : null}

        {currentStatus === 'published' ? (
          <Link prefetch={false} className="button-link" href={'/gallery/' + slug} target="_blank">
            Open the live album
          </Link>
        ) : null}

        {publisher && currentStatus === 'in_review' ? (
          <Link
            prefetch={false}
            className="button-link"
            href={'/staff/review/gallery-albums/' + albumId}
          >
            Open this album in the review queue
          </Link>
        ) : null}
      </div>

      {currentStatus === 'in_review' && !publisher ? (
        <p className="muted">
          Waiting for a publisher. You can still correct the album and resubmit, or wait for a
          reviewer note.
        </p>
      ) : null}
      {readiness.pendingMedia ? (
        <p className="muted">
          {readiness.pendingMedia} file{readiness.pendingMedia === 1 ? '' : 's'} need consent
          approval. A publisher can approve them in{' '}
          <Link prefetch={false} href="/staff/media/review">
            bulk media review
          </Link>
          .
        </p>
      ) : null}
    </section>
  )
}
