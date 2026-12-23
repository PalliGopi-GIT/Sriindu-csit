'use client'

import { useAuth, useDocumentInfo, useFormModified } from '@payloadcms/ui'
import { useState, useSyncExternalStore } from 'react'

import type { Role } from '@/lib/roles'
import {
  availableTransitions,
  isWorkflowCollection,
  isWorkflowStatus,
  transitionLabel,
  workflowLabels,
  type WorkflowStatus,
} from '@/lib/workflow'

const guidance: Record<WorkflowStatus, string> = {
  draft: 'Not public. Save your changes, then submit the item for review.',
  in_review: 'Waiting for a publisher. The public site still shows the last approved version.',
  published:
    'Live. Editing creates a draft revision; the published version stays live until a publisher approves it.',
  archived: 'Removed from public lists and search. Restore it as a draft to edit it again.',
  rejected: 'Returned for changes. Read the reviewer note, update the item, then resubmit.',
}

export function WorkflowActions() {
  const { user } = useAuth()
  const { collectionSlug, data, id } = useDocumentInfo()
  const modified = useFormModified()
  const [pending, setPending] = useState<WorkflowStatus | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [rejecting, setRejecting] = useState(false)
  const [note, setNote] = useState('')
  // The server-rendered markup shows the same buttons before React attaches
  // their handlers. Keep them disabled until hydration so a fast click cannot
  // silently do nothing. `useSyncExternalStore` reports false on the server and
  // during hydration, then true once the client has taken over.
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )

  if (!collectionSlug || !isWorkflowCollection(collectionSlug)) return null

  const status = isWorkflowStatus(data?.workflowStatus) ? data.workflowStatus : 'draft'
  const role = (user as { role?: Role } | null)?.role
  const transitions = availableTransitions(role, status)

  if (!id) {
    return (
      <section className="csit-workflow" aria-label="Publishing workflow">
        <p className="csit-workflow__hint">
          Save this item as a draft first. The review actions appear once it has an ID.
        </p>
      </section>
    )
  }

  async function apply(next: WorkflowStatus) {
    if (modified) {
      setError('Save your changes before changing the workflow.')
      return
    }
    if (
      next === 'archived' &&
      !window.confirm('Archive this item? It will disappear from the public site.')
    ) {
      return
    }
    if (
      next === 'draft' &&
      status === 'published' &&
      !window.confirm('Unpublish this item and keep it as a draft?')
    ) {
      return
    }

    setPending(next)
    setError(null)
    try {
      const body: Record<string, unknown> = {
        workflowStatus: next,
        _status: next === 'published' ? 'published' : 'draft',
      }
      if (next === 'rejected') {
        if (!note.trim()) {
          setError('Add a reason before returning the item.')
          setPending(null)
          return
        }
        body.reviewNote = note.trim()
      }

      // Submitting or returning keeps the last published version live, so the
      // change is saved as a draft revision. Publishing promotes that revision;
      // archiving and unpublishing update the main document and hide it.
      const saveAsDraft =
        next === 'in_review' ||
        next === 'rejected' ||
        (next === 'draft' && status !== 'published' && status !== 'archived')
      const query = saveAsDraft ? '?draft=true' : ''

      const response = await fetch(`/api/${collectionSlug}/${id}${query}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          errors?: Array<{ message?: string }>
        } | null
        throw new Error(payload?.errors?.[0]?.message ?? `Request failed (${response.status}).`)
      }

      window.location.reload()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The workflow action failed.')
      setPending(null)
    }
  }

  return (
    <section className="csit-workflow" aria-label="Publishing workflow">
      <div className="csit-workflow__status">
        <span className={`csit-workflow__badge csit-workflow__badge--${status}`}>
          {workflowLabels[status]}
        </span>
        <span className="csit-workflow__hint">{guidance[status]}</span>
      </div>

      {data?.reviewNote ? (
        <p className="csit-workflow__note">
          <strong>Reviewer note:</strong> {String(data.reviewNote)}
        </p>
      ) : null}

      {modified ? (
        <p className="csit-workflow__hint">
          Save your changes first; workflow actions apply to the saved version.
        </p>
      ) : null}

      {error ? (
        <p className="csit-workflow__error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="csit-workflow__actions">
        <a
          className="csit-workflow__link"
          href={`/preview/${collectionSlug}/${id}`}
          target="_blank"
          rel="noreferrer"
        >
          Open staff preview
        </a>

        {transitions.map((next) => (
          <button
            key={next}
            type="button"
            className={`csit-workflow__button csit-workflow__button--${next}`}
            disabled={!hydrated || pending !== null || modified}
            onClick={() => {
              if (next === 'rejected') {
                setRejecting(true)
                return
              }
              void apply(next)
            }}
          >
            {pending === next ? 'Working...' : transitionLabel(status, next)}
          </button>
        ))}
      </div>

      {rejecting ? (
        <div className="csit-workflow__reject">
          <label htmlFor="workflow-review-note">Reason for returning</label>
          <textarea
            id="workflow-review-note"
            rows={3}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <div className="csit-workflow__actions">
            <button
              type="button"
              className="csit-workflow__button csit-workflow__button--rejected"
              disabled={!hydrated || pending !== null || !note.trim()}
              onClick={() => void apply('rejected')}
            >
              {pending === 'rejected' ? 'Working...' : 'Confirm return'}
            </button>
            <button
              type="button"
              className="csit-workflow__button"
              disabled={pending !== null}
              onClick={() => {
                setRejecting(false)
                setNote('')
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}
    </section>
  )
}
