'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { publishContent, returnContent } from '@/components/staff/albums/album-actions'
import type { WorkflowCollection } from '@/lib/workflow'

export function ReviewActions({
  collection,
  id,
  updatedAt,
  verificationNeeded,
  livePath,
  queueHref = '/staff/review',
  titleForQueue = 'this item',
}: {
  collection: WorkflowCollection
  id: number
  updatedAt: string
  verificationNeeded: boolean
  livePath: string | null
  queueHref?: string
  /** Shown in the queue confirmation after a return. */
  titleForQueue?: string
}) {
  const router = useRouter()
  const [currentUpdatedAt, setCurrentUpdatedAt] = useState(updatedAt)
  const [pending, setPending] = useState<'publish' | 'return' | null>(null)
  const [verified, setVerified] = useState(!verificationNeeded)
  const [returning, setReturning] = useState(false)
  const [returned, setReturned] = useState(false)
  const [note, setNote] = useState('')
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)

  async function publish() {
    if (verificationNeeded && !verified) {
      setMessage({
        tone: 'error',
        text: 'Confirm that the official source is verified before publishing.',
      })
      return
    }
    if (
      !window.confirm(
        'Approve and publish this item? The public page changes immediately for every visitor.',
      )
    ) {
      return
    }
    setPending('publish')
    setMessage(null)
    setReturned(false)
    try {
      const result = await publishContent({
        collection,
        id,
        updatedAt: currentUpdatedAt,
        markVerified: verificationNeeded ? verified : undefined,
      })
      if (!result.ok) {
        setMessage({ tone: 'error', text: result.error })
        return
      }
      if (result.updatedAt) setCurrentUpdatedAt(result.updatedAt)
      setMessage({ tone: 'ok', text: result.message ?? 'Published.' })
      router.refresh()
    } finally {
      setPending(null)
    }
  }

  async function returnForChanges(event: React.FormEvent) {
    event.preventDefault()
    if (note.trim().length < 5) {
      setMessage({ tone: 'error', text: 'Add a reason of at least five characters.' })
      return
    }
    if (!window.confirm('Return this item to the submitter with this note?')) return
    setPending('return')
    setMessage(null)
    setReturned(false)
    try {
      const result = await returnContent({
        collection,
        id,
        note,
        updatedAt: currentUpdatedAt,
      })
      if (!result.ok) {
        setMessage({ tone: 'error', text: result.error })
        return
      }
      if (result.updatedAt) setCurrentUpdatedAt(result.updatedAt)
      setReturned(true)
      setReturning(false)
      setNote('')
      router.push(queueHref + '?returned=' + encodeURIComponent(titleForQueue))
    } finally {
      setPending(null)
    }
  }

  return (
    <div className="review-actions">
      {message ? (
        <p
          className={'notice notice-' + message.tone}
          role={message.tone === 'error' ? 'alert' : 'status'}
        >
          {message.text}
          {message.tone === 'ok' && !returned && livePath ? (
            <>
              {' '}
              <Link prefetch={false} href={livePath} target="_blank" rel="noreferrer">
                Open the live page
              </Link>
            </>
          ) : null}
        </p>
      ) : null}

      {verificationNeeded ? (
        <label className="check-field">
          <input
            type="checkbox"
            checked={verified}
            onChange={(event) => setVerified(event.target.checked)}
          />
          <span>
            I have checked the official source and confirm this item may be verified and published.
          </span>
        </label>
      ) : null}

      <div className="actions">
        <button type="button" className="primary" disabled={pending !== null} onClick={publish}>
          {pending === 'publish' ? 'Publishing...' : 'Approve and publish'}
        </button>
        <button
          type="button"
          className="secondary"
          disabled={pending !== null}
          onClick={() => {
            setReturning((current) => !current)
            setMessage(null)
          }}
          aria-expanded={returning}
        >
          Return for changes
        </button>
        <Link
          prefetch={false}
          href={'/preview/' + collection + '/' + id}
          target="_blank"
          rel="noreferrer"
        >
          Open the staff preview
        </Link>
      </div>

      {returning ? (
        <form className="return-form" onSubmit={returnForChanges}>
          <label className="field">
            <span>Reason for returning (required)</span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={3}
              maxLength={1000}
              required
              autoFocus
            />
            <small>
              The submitter sees this note and can correct the item before resubmitting.
            </small>
          </label>
          <div className="actions">
            <button type="submit" className="primary" disabled={pending !== null}>
              {pending === 'return' ? 'Returning...' : 'Send back with this note'}
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => {
                setReturning(false)
                setNote('')
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}
    </div>
  )
}
