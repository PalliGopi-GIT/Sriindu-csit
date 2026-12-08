'use client'

import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'

import { addMediaToAlbum } from './album-actions'
import type { MediaOption } from './album-types'

const consentLabels = {
  approved: 'Approved',
  pending: 'Consent pending',
  denied: 'Consent denied',
} as const

export function AlbumPicker({
  albumId,
  options,
  linkedIds,
}: {
  albumId: number
  options: MediaOption[]
  linkedIds: number[]
}) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [type, setType] = useState<'all' | 'image' | 'video'>('all')
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const linked = useMemo(() => new Set(linkedIds), [linkedIds])

  const filtered = options.filter((option) => {
    if (type !== 'all' && !option.mimeType?.startsWith(type + '/')) return false
    if (!query.trim()) return true
    return option.alt.toLowerCase().includes(query.trim().toLowerCase())
  })

  function toggle(id: number) {
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function add() {
    setPending(true)
    setMessage(null)
    try {
      const result = await addMediaToAlbum({ albumId, mediaIds: [...selected] })
      if (!result.ok) {
        setMessage({ tone: 'error', text: result.error })
        return
      }
      setSelected(new Set())
      setMessage({ tone: 'ok', text: result.message ?? 'Added to the album.' })
      router.refresh()
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="panel" aria-labelledby="picker-heading">
      <div className="panel-head">
        <h2 id="picker-heading">Choose from the media library</h2>
        <span className="muted">{filtered.length} files shown</span>
      </div>
      <p className="muted">
        Files stay private and consent-pending until a publisher approves them. You can arrange
        them now; publication waits for approval.
      </p>

      <div className="filters">
        <label className="field">
          <span>Search</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Alt text"
          />
        </label>
        <label className="field">
          <span>Type</span>
          <select value={type} onChange={(event) => setType(event.target.value as typeof type)}>
            <option value="all">Photos and videos</option>
            <option value="image">Photos</option>
            <option value="video">Videos</option>
          </select>
        </label>
      </div>

      {message ? (
        <p
          className={'notice notice-' + message.tone}
          role={message.tone === 'error' ? 'alert' : 'status'}
        >
          {message.text}
        </p>
      ) : null}

      {filtered.length ? (
        <ul className="picker-grid">
          {filtered.map((option) => {
            const already = linked.has(option.id)
            const video = option.mimeType?.startsWith('video/')
            return (
              <li key={option.id}>
                <label className={'picker-card' + (already ? ' picker-linked' : '')}>
                  <input
                    type="checkbox"
                    checked={already || selected.has(option.id)}
                    disabled={already}
                    onChange={() => toggle(option.id)}
                  />
                  <span className="picker-thumb">
                    {option.thumb && !video ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={option.thumb} alt="" loading="lazy" width={160} height={120} />
                    ) : (
                      <span aria-hidden="true">{video ? 'Video' : 'File'}</span>
                    )}
                  </span>
                  <span className="picker-alt">{option.alt}</span>
                  <span className="badges">
                    <span className={'badge badge-' + option.consentStatus}>
                      {consentLabels[option.consentStatus]}
                    </span>
                    <span className={'badge badge-' + option.visibility}>
                      {option.visibility === 'public' ? 'Public' : 'Private'}
                    </span>
                    {already ? <span className="badge">In album</span> : null}
                  </span>
                </label>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="empty">
          No media matches this search. Upload files above, or clear the search.
        </p>
      )}

      <div className="actions">
        <button
          type="button"
          className="primary"
          disabled={pending || selected.size === 0}
          onClick={add}
        >
          {pending
            ? 'Adding...'
            : 'Add ' + selected.size + ' selected file' + (selected.size === 1 ? '' : 's')}
        </button>
        {selected.size ? (
          <button type="button" className="secondary" onClick={() => setSelected(new Set())}>
            Clear selection
          </button>
        ) : null}
      </div>
    </section>
  )
}
