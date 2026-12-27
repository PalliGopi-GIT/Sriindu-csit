'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import {
  createAnnouncement,
  saveAnnouncement,
  setAnnouncementStatus,
} from '@/components/staff/content/notice-actions'
import { useUnsavedWarning } from '@/components/staff/albums/use-unsaved-warning'
import type { WorkflowStatus } from '@/lib/workflow'

export type NoticeFormValues = {
  title: string
  excerpt: string
  body: string
  publishedAt: string
  expiresAt: string
  pinned: boolean
  priority: number
}

export function NoticeForm({
  mode,
  noticeId,
  updatedAt,
  slug,
  status,
  publisher = false,
  initial,
}: {
  mode: 'create' | 'edit'
  noticeId?: number
  updatedAt?: string
  slug?: string
  status?: WorkflowStatus
  publisher?: boolean
  initial: NoticeFormValues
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

  function set<K extends keyof NoticeFormValues>(key: K, value: NoticeFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }))
    setDirty(true)
    setMessage(null)
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setPending(true)
    setMessage(null)
    try {
      const payload = {
        title: values.title,
        excerpt: values.excerpt,
        ...(mode === 'create' || values.body !== saved.body ? { body: values.body } : {}),
        ...(values.publishedAt !== saved.publishedAt
          ? { publishedAt: values.publishedAt ? new Date(values.publishedAt).toISOString() : null }
          : {}),
        ...(values.expiresAt !== saved.expiresAt
          ? { expiresAt: values.expiresAt ? new Date(values.expiresAt).toISOString() : null }
          : {}),
        pinned: values.pinned,
        priority: values.priority,
      }
      if (mode === 'create') {
        const result = await createAnnouncement({ values: payload })
        if (!result.ok) {
          setMessage({ tone: 'error', text: result.error })
          return
        }
        setDirty(false)
        router.push('/staff/announcements/' + result.id)
        return
      }
      if (!noticeId) return
      const result = await saveAnnouncement({
        id: noticeId,
        updatedAt: currentUpdatedAt,
        values: payload,
      })
      if (!result.ok) {
        setMessage({
          tone: 'error',
          text: result.conflict ? result.error : result.error,
        })
        return
      }
      setCurrentUpdatedAt(result.updatedAt)
      if (result.status) setCurrentStatus(result.status as WorkflowStatus)
      setSaved(values)
      setDirty(false)
      setMessage({ tone: 'ok', text: result.message ?? 'Draft saved.' })
      router.refresh()
    } finally {
      setPending(false)
    }
  }

  async function move(next: WorkflowStatus, note?: string) {
    if (!noticeId) return
    if (
      next === 'published' &&
      !window.confirm('Publish this notice? It appears on the public site immediately.')
    ) {
      return
    }
    if (
      next === 'archived' &&
      !window.confirm('Archive this notice? It is removed from the public site.')
    ) {
      return
    }
    setPending(true)
    setMessage(null)
    try {
      const result = await setAnnouncementStatus({
        id: noticeId,
        next,
        note,
        updatedAt: currentUpdatedAt,
      })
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
          <small>Shown as the public heading and in lists.</small>
        </label>

        <label className="field field-wide">
          <span>Short summary</span>
          <textarea
            value={values.excerpt}
            onChange={(event) => set('excerpt', event.target.value)}
            maxLength={600}
            rows={3}
            required
          />
          <small>One or two sentences shown in public lists and search results.</small>
        </label>

        <label className="field field-wide">
          <span>Full text</span>
          <textarea
            value={values.body}
            onChange={(event) => set('body', event.target.value)}
            rows={10}
          />
          <small>Optional. Leave a blank line between paragraphs.</small>
        </label>

        <label className="field">
          <span>Publish date</span>
          <input
            type="datetime-local"
            value={values.publishedAt}
            onChange={(event) => set('publishedAt', event.target.value)}
          />
          <small>Leave blank to publish as soon as it is approved.</small>
        </label>

        <label className="field">
          <span>Expires</span>
          <input
            type="datetime-local"
            value={values.expiresAt}
            onChange={(event) => set('expiresAt', event.target.value)}
          />
          <small>Optional. Expired notices drop out of the public lists.</small>
        </label>

        <label className="check-field">
          <input
            type="checkbox"
            checked={values.pinned}
            onChange={(event) => set('pinned', event.target.checked)}
          />
          <span>Pin to the top of the notice list</span>
        </label>

        <label className="field">
          <span>Priority</span>
          <input
            type="number"
            value={values.priority}
            onChange={(event) => set('priority', Number(event.target.value))}
            step={1}
          />
          <small>Higher numbers sort first among pinned notices.</small>
        </label>

        {slug ? (
          <div className="field field-wide">
            <span>Public address</span>
            <p className="slug-box">/announcements/{slug}</p>
            <small>The address is fixed once the notice is created.</small>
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
        {mode === 'edit' && noticeId ? (
          <>
            {currentStatus === 'draft' || currentStatus === 'rejected' ? (
              <button
                type="button"
                className="secondary"
                disabled={pending || dirty}
                onClick={() => void move('in_review')}
              >
                {pending ? 'Working...' : 'Send for approval'}
              </button>
            ) : null}
            {publisher && currentStatus === 'in_review' ? (
              <button
                type="button"
                className="primary"
                disabled={pending || dirty}
                onClick={() => void move('published')}
              >
                {pending ? 'Working...' : 'Approve and publish'}
              </button>
            ) : null}
            {publisher && currentStatus === 'published' ? (
              <button
                type="button"
                className="secondary"
                disabled={pending || dirty}
                onClick={() => void move('archived')}
              >
                {pending ? 'Working...' : 'Archive notice'}
              </button>
            ) : null}
            {currentStatus === 'published' && slug ? (
              <Link prefetch={false} href={'/announcements/' + slug} target="_blank">
                Open the public notice
              </Link>
            ) : null}
          </>
        ) : null}
      </div>

      {dirty && mode === 'edit' ? (
        <p className="muted">Save your changes before changing the status.</p>
      ) : null}
      {mode === 'create' ? (
        <p className="muted">
          The notice is saved as a draft first. You can add the full text before sending it for
          approval.
        </p>
      ) : null}
    </form>
  )
}
