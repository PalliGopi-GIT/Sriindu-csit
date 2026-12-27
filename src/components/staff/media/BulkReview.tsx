'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import { formatBytes, formatDate, mediaTypeLabel } from './format'
import { bulkApproveMedia } from '../actions'

export type ReviewItem = {
  id: number
  alt: string
  consentNotes: string | null
  filename: string
  uploadedBy: string
  createdAt: string
  filesize: number | null
  mimeType: string | null
  thumb: string | null
}

export function BulkReview({ items }: { items: ReviewItem[] }) {
  const router = useRouter()
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [confirming, setConfirming] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [failures, setFailures] = useState<Array<{ id: number; error: string }>>([])
  const [pending, startTransition] = useTransition()

  function toggle(id: number) {
    setMessage(null)
    setFailures([])
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function approve() {
    setMessage(null)
    setFailures([])
    startTransition(async () => {
      const result = await bulkApproveMedia({ ids: [...selected] })
      if (result.error) {
        setMessage(result.error)
        setConfirming(false)
        return
      }
      setConfirming(false)
      setSelected(new Set())
      setMessage(
        result.approved
          ? result.approved +
              ' file' +
              (result.approved === 1 ? '' : 's') +
              ' approved and made public.' +
              (result.failed.length ? ' The failed items remain pending below.' : '')
          : 'No files were approved.',
      )
      setFailures(
        result.failed.map((entry) => ({
          id: Number(entry.id),
          error: entry.error,
        })),
      )
      router.refresh()
    })
  }

  const altById = new Map(items.map((item) => [item.id, item.alt]))

  return (
    <div className="review">
      <p className="muted">
        Nothing is selected by default. Open each preview, read the description and consent note,
        then select only the files you have reviewed. Approval makes a file public wherever an
        approved record references it.
      </p>

      {message ? (
        <p className="notice notice-ok" role="status">
          {message}
        </p>
      ) : null}

      {failures.length ? (
        <div className="notice notice-error" role="alert">
          <p>These files could not be approved and remain pending:</p>
          <ul>
            {failures.map((failure) => (
              <li key={failure.id}>
                <strong>{altById.get(failure.id) ?? 'File ' + failure.id}</strong>: {failure.error}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {items.length ? (
        <>
          <ul className="review-list">
            {items.map((item) => {
              const checked = selected.has(item.id)
              return (
                <li key={item.id} className={checked ? 'review-item review-selected' : 'review-item'}>
                  <label className="review-check">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(item.id)}
                      aria-label={'Select ' + item.alt}
                    />
                    <span>{checked ? 'Selected for approval' : 'Not reviewed'}</span>
                  </label>
                  <div className="review-thumb">
                    {item.thumb ? (
                      // Authenticated private preview; the browser must send the session.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.thumb} alt="" width={160} height={120} loading="lazy" />
                    ) : (
                      <span aria-hidden="true">{mediaTypeLabel(item.mimeType)}</span>
                    )}
                  </div>
                  <div className="review-body">
                    <h3>{item.alt}</h3>
                    <p className="muted">
                      {mediaTypeLabel(item.mimeType)} · {formatBytes(item.filesize)} · uploaded by{' '}
                      {item.uploadedBy} on {formatDate(item.createdAt)}
                    </p>
                    <dl>
                      <dt>Consent note</dt>
                      <dd>{item.consentNotes?.trim() || 'No consent note was supplied.'}</dd>
                      <dt>Stored file</dt>
                      <dd>{item.filename}</dd>
                    </dl>
                    <Link prefetch={false} href={'/staff/media/' + item.id}>
                      Open full details and preview
                    </Link>
                  </div>
                </li>
              )
            })}
          </ul>

          <div className="review-actions panel">
            <p aria-live="polite">
              {selected.size} of {items.length} pending files selected
            </p>
            <div className="actions">
              <button
                type="button"
                className="primary"
                disabled={!selected.size || pending}
                onClick={() => {
                  setMessage(null)
                  setConfirming(true)
                }}
              >
                Approve consent and make public for {selected.size} item
                {selected.size === 1 ? '' : 's'}
              </button>
              {selected.size ? (
                <button type="button" className="secondary" onClick={() => setSelected(new Set())}>
                  Clear selection
                </button>
              ) : null}
            </div>
            {confirming ? (
              <div className="notice notice-error" role="alert">
                <p>
                  Confirm: approve consent and make {selected.size} file
                  {selected.size === 1 ? '' : 's'} public? Each file is updated under your own
                  access rules; failures stay pending.
                </p>
                <div className="actions">
                  <button type="button" className="primary" onClick={approve} disabled={pending}>
                    {pending ? 'Approving…' : 'Confirm approval for ' + selected.size}
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setConfirming(false)}
                    disabled={pending}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </>
      ) : (
        <p className="empty">Nothing is waiting for consent review.</p>
      )}
    </div>
  )
}
