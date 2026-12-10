'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { createAlbum, saveAlbumDetails } from './album-actions'
import { ALBUM_CATEGORIES, type AlbumFormValues } from './album-types'
import { useUnsavedWarning } from './use-unsaved-warning'

type EventOption = { id: number; title: string; startDate: string }

type Props = {
  mode: 'create' | 'edit'
  albumId?: number
  updatedAt?: string
  slug?: string
  publishedBefore?: boolean
  initial: AlbumFormValues
  events: EventOption[]
}

export function AlbumDetailsForm({
  mode,
  albumId,
  updatedAt,
  slug,
  publishedBefore = false,
  initial,
  events,
}: Props) {
  const router = useRouter()
  const [values, setValues] = useState<AlbumFormValues>(initial)
  const [saved, setSaved] = useState<AlbumFormValues>(initial)
  const [currentUpdatedAt, setCurrentUpdatedAt] = useState(updatedAt)
  const [dirty, setDirty] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useUnsavedWarning(dirty)

  function set<K extends keyof AlbumFormValues>(key: K, value: AlbumFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }))
    setDirty(true)
    setNotice(null)
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setPending(true)
    setError(null)
    setNotice(null)
    try {
      if (mode === 'create') {
        const result = await createAlbum({ values })
        if (!result.ok) {
          setError(result.error)
          return
        }
        setDirty(false)
        router.push('/staff/albums/' + result.id + '?step=2')
        return
      }
      if (!albumId) return
      const result = await saveAlbumDetails({
        id: albumId,
        updatedAt: currentUpdatedAt,
        values,
      })
      if (!result.ok) {
        setError(result.error)
        return
      }
      setCurrentUpdatedAt(result.updatedAt)
      setSaved(values)
      setDirty(false)
      setNotice(result.message ?? 'Draft saved.')
      router.refresh()
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="album-form panel" onSubmit={submit}>
      <div className="panel-head">
        <h2>{mode === 'create' ? '1. Album details' : 'Details'}</h2>
        {dirty ? <span className="badge badge-pending">Unsaved changes</span> : null}
      </div>

      {error ? (
        <p className="notice notice-error" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="notice notice-ok" role="status">
          {notice}
        </p>
      ) : null}

      <div className="editor-grid">
        <label className="field field-wide">
          <span>Title</span>
          <input
            value={values.title}
            onChange={(event) => set('title', event.target.value)}
            maxLength={140}
            required
          />
          <small>Shown on the gallery card and as the page heading.</small>
        </label>

        <label className="field field-wide">
          <span>Description</span>
          <textarea
            value={values.description}
            onChange={(event) => set('description', event.target.value)}
            maxLength={2000}
            rows={4}
          />
          <small>Optional. Explain the event, date and what visitors are seeing.</small>
        </label>

        <label className="field">
          <span>Academic year</span>
          <input
            value={values.academicYear}
            onChange={(event) => set('academicYear', event.target.value)}
            maxLength={20}
            placeholder="2026-27"
          />
        </label>

        <label className="field">
          <span>Category</span>
          <select
            value={values.category}
            onChange={(event) => set('category', event.target.value as AlbumFormValues['category'])}
          >
            {ALBUM_CATEGORIES.map((category) => (
              <option key={category.value} value={category.value}>
                {category.label}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Linked event</span>
          <select
            value={values.eventId ?? ''}
            onChange={(event) => set('eventId', event.target.value ? Number(event.target.value) : null)}
          >
            <option value="">No linked event</option>
            {events.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.title} ({new Date(entry.startDate).toLocaleDateString('en-IN')})
              </option>
            ))}
          </select>
          <small>Linking an event supplies the event date in the album list.</small>
        </label>

        <div className="field">
          <span>URL slug</span>
          <p className="slug-box">
            {slug ? '/gallery/' + slug : 'Generated from the title when the draft is created.'}
          </p>
          <small>
            {publishedBefore
              ? 'Locked after first publication so existing public links keep working.'
              : 'Generated once. It is locked after the album is first published.'}
          </small>
        </div>

        <label className="check-field field-wide">
          <input
            type="checkbox"
            checked={values.listOnCampusGallery}
            onChange={(event) => set('listOnCampusGallery', event.target.checked)}
          />
          <span>
            Show on the Campus Gallery page{' '}
            <small>
              On by default. The album still has its own page when this is off, but it will not
              appear in the campus gallery grid.
            </small>
          </span>
        </label>
      </div>

      <div className="actions">
        <button type="submit" className="primary" disabled={pending}>
          {pending
            ? 'Saving...'
            : mode === 'create'
              ? 'Create draft and continue'
              : 'Save details'}
        </button>
        {mode === 'edit' ? (
          <button
            type="button"
            className="secondary"
            disabled={pending || !dirty}
            onClick={() => {
              setValues(saved)
              setDirty(false)
              setError(null)
              setNotice(null)
            }}
          >
            Discard unsaved changes
          </button>
        ) : null}
      </div>
    </form>
  )
}
