'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { useUnsavedWarning } from '@/components/staff/albums/use-unsaved-warning'
import {
  createEvent,
  saveEvent,
  setEventStatus,
  type EventValues,
} from '@/components/staff/content/event-actions'
import type { MediaOption } from '@/components/staff/albums/album-types'
import type { WorkflowStatus } from '@/lib/workflow'

const CATEGORIES = [
  { value: 'academic', label: 'Academic' },
  { value: 'cultural', label: 'Cultural' },
  { value: 'technical', label: 'Technical' },
  { value: 'sports', label: 'Sports' },
  { value: 'other', label: 'Other' },
] as const

function toDateInput(value: string | null | undefined): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 10)
}

export function EventForm({
  mode,
  eventId,
  updatedAt,
  slug,
  status,
  initial,
  covers,
}: {
  mode: 'create' | 'edit'
  eventId?: number
  updatedAt?: string
  slug?: string
  status?: WorkflowStatus
  initial: {
    title: string
    description: string
    academicYear: string
    category: EventValues['category']
    startDate: string
    endDate: string
    cover: number | null
  }
  covers: MediaOption[]
}) {
  const router = useRouter()
  const [values, setValues] = useState(initial)
  const [saved, setSaved] = useState(initial)
  const [currentUpdatedAt, setCurrentUpdatedAt] = useState(updatedAt)
  const [dirty, setDirty] = useState(false)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const [currentStatus, setCurrentStatus] = useState<WorkflowStatus>(status ?? 'draft')

  useUnsavedWarning(dirty)

  function set<K extends keyof typeof values>(key: K, value: (typeof values)[K]) {
    setValues((current) => ({ ...current, [key]: value }))
    setDirty(true)
    setMessage(null)
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setPending(true)
    setMessage(null)
    try {
      const payload: EventValues = {
        title: values.title,
        description: values.description,
        academicYear: values.academicYear,
        category: values.category,
        startDate: values.startDate,
        endDate: values.endDate || null,
        cover: values.cover,
      }
      if (mode === 'create') {
        const result = await createEvent({ values: payload })
        if (!result.ok) {
          setMessage({ tone: 'error', text: result.error })
          return
        }
        setDirty(false)
        router.push('/staff/events/' + result.id)
        return
      }
      if (!eventId) return
      const result = await saveEvent({ id: eventId, updatedAt: currentUpdatedAt, values: payload })
      if (!result.ok) {
        setMessage({ tone: 'error', text: result.error })
        return
      }
      setCurrentUpdatedAt(result.updatedAt)
      setSaved(values)
      setDirty(false)
      setMessage({ tone: 'ok', text: result.message ?? 'Draft saved.' })
      router.refresh()
    } finally {
      setPending(false)
    }
  }

  async function move(next: WorkflowStatus) {
    if (!eventId) return
    if (next === 'published' && !window.confirm('Publish this event? It appears on the public site immediately.')) {
      return
    }
    if (next === 'archived' && !window.confirm('Archive this event? It is removed from the public site.')) {
      return
    }
    setPending(true)
    setMessage(null)
    try {
      const result = await setEventStatus({ id: eventId, next, updatedAt: currentUpdatedAt })
      if (!result.ok) {
        setMessage({ tone: 'error', text: result.error })
        return
      }
      setCurrentUpdatedAt(result.updatedAt)
      if (result.status) setCurrentStatus(result.status as WorkflowStatus)
      setDirty(false)
      setSaved(values)
      setMessage({ tone: 'ok', text: result.message ?? 'Status updated.' })
      router.refresh()
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="notice-form" onSubmit={submit} noValidate>
      {message ? (
        <p
          className={'notice notice-' + message.tone}
          role={message.tone === 'error' ? 'alert' : 'status'}
        >
          {message.text}
        </p>
      ) : null}

      <div className="form-grid">
        <label className="field field-wide">
          <span>Title</span>
          <input
            value={values.title}
            onChange={(event) => set('title', event.target.value)}
            maxLength={180}
            required
          />
        </label>

        <label className="field field-wide">
          <span>Description</span>
          <textarea
            value={values.description}
            onChange={(event) => set('description', event.target.value)}
            rows={4}
            maxLength={2000}
          />
        </label>

        <label className="field">
          <span>Academic year</span>
          <input
            value={values.academicYear}
            onChange={(event) => set('academicYear', event.target.value)}
            placeholder="2026-27"
            maxLength={20}
            required
          />
        </label>

        <label className="field">
          <span>Category</span>
          <select
            value={values.category}
            onChange={(event) => set('category', event.target.value as EventValues['category'])}
          >
            {CATEGORIES.map((entry) => (
              <option key={entry.value} value={entry.value}>
                {entry.label}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Start date</span>
          <input
            type="date"
            value={values.startDate}
            onChange={(event) => set('startDate', event.target.value)}
            required
          />
        </label>

        <label className="field">
          <span>End date</span>
          <input
            type="date"
            value={values.endDate}
            onChange={(event) => set('endDate', event.target.value)}
          />
          <small>Optional. Leave blank for a single-day event.</small>
        </label>

        <label className="field">
          <span>Cover photo</span>
          <select
            value={values.cover ?? ''}
            onChange={(event) => set('cover', event.target.value ? Number(event.target.value) : null)}
          >
            <option value="">No cover photo</option>
            {covers.map((media) => (
              <option key={media.id} value={media.id}>
                {media.alt}
              </option>
            ))}
          </select>
          <small>Only approved, public photos can be a cover.</small>
        </label>

        {slug ? (
          <div className="field field-wide">
            <span>Public address</span>
            <p className="slug-box">/events/{slug}</p>
            <small>The address is fixed once the event is created.</small>
          </div>
        ) : null}
      </div>

      <div className="actions">
        <button type="submit" className="primary" disabled={pending}>
          {pending ? 'Saving...' : mode === 'create' ? 'Create draft' : 'Save draft'}
        </button>
        {mode === 'edit' ? (
          <button
            type="button"
            className="secondary"
            disabled={pending || !dirty}
            onClick={() => {
              setValues(saved)
              setDirty(false)
              setMessage(null)
            }}
          >
            Discard unsaved changes
          </button>
        ) : null}
        {mode === 'edit' && eventId ? (
          <>
            {currentStatus === 'draft' || currentStatus === 'rejected' ? (
              <button
                type="button"
                className="secondary"
                disabled={pending || dirty}
                onClick={() => void move('in_review')}
              >
                Send for approval
              </button>
            ) : null}
            {currentStatus === 'in_review' ? (
              <button
                type="button"
                className="primary"
                disabled={pending || dirty}
                onClick={() => void move('published')}
              >
                Approve and publish
              </button>
            ) : null}
            {currentStatus === 'published' ? (
              <button
                type="button"
                className="secondary"
                disabled={pending}
                onClick={() => void move('archived')}
              >
                Archive event
              </button>
            ) : null}
            {currentStatus === 'published' && slug ? (
              <Link prefetch={false} href={'/events/' + slug} target="_blank">
                Open the public event
              </Link>
            ) : null}
          </>
        ) : null}
      </div>

      {dirty && mode === 'edit' ? (
        <p className="muted">Save your changes before changing the status.</p>
      ) : null}
    </form>
  )
}

export { toDateInput }
