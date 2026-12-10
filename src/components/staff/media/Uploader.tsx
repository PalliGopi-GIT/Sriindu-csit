'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'

import { formatBytes, mediaTypeLabel } from './format'
import { prepareUpload } from './prepare-image'

type Status = 'preparing' | 'ready' | 'uploading' | 'done' | 'failed'

type QueueItem = {
  key: string
  source: File | null
  name: string
  sourceSize: number
  alt: string
  selected: boolean
  status: Status
  progress: number
  error?: string
  mediaId?: number
  duplicate?: boolean
  preview?: string
  prepared?: { blob: Blob; name: string; type: string; width?: number; height?: number }
}

type UploadResponse = {
  ok?: boolean
  id?: number
  duplicate?: boolean
  error?: string
  retryAfter?: number
}

const CONCURRENCY = 3
const MAX_FILES = 30

const statusLabels: Record<Status, string> = {
  preparing: 'Preparing…',
  ready: 'Ready',
  uploading: 'Uploading…',
  done: 'Uploaded',
  failed: 'Failed',
}

function newKey(): string {
  return crypto.randomUUID().replaceAll('-', '')
}

export function Uploader({
  onUploaded,
  onDone,
  doneHref = '/staff/media',
  doneLabel = 'Open media library',
}: {
  /** Called once per accepted file, including a reused duplicate. */
  onUploaded?: (mediaId: number, duplicate: boolean) => void
  /** When provided, the finished-queue action refreshes in place instead of linking away. */
  onDone?: () => void
  doneHref?: string
  doneLabel?: string
} = {}) {
  const [items, setItems] = useState<QueueItem[]>([])
  const [shared, setShared] = useState('')
  const [note, setNote] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const [started, setStarted] = useState(false)
  const [pausedUntil, setPausedUntil] = useState(0)
  const [clock, setClock] = useState(() => Date.now())
  const [dragging, setDragging] = useState(false)
  const active = useRef(new Map<string, XMLHttpRequest>())
  const removed = useRef(new Set<string>())
  const previews = useRef(new Set<string>())

  const patch = useCallback((key: string, value: Partial<QueueItem>) => {
    setItems((current) => current.map((item) => (item.key === key ? { ...item, ...value } : item)))
  }, [])

  useEffect(() => {
    if (!pausedUntil) return
    const timer = window.setInterval(() => setClock(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [pausedUntil])

  useEffect(() => {
    if (!pausedUntil) return
    const timer = window.setTimeout(
      () => {
        setPausedUntil(0)
        setClock(Date.now())
        setNote({ tone: 'ok', text: 'The wait is over. Uploads resumed.' })
      },
      Math.max(0, pausedUntil - Date.now()),
    )
    return () => window.clearTimeout(timer)
  }, [pausedUntil])

  useEffect(
    () => () => {
      for (const url of previews.current) URL.revokeObjectURL(url)
      for (const request of active.current.values()) request.abort()
    },
    [],
  )

  const prepare = useCallback(
    async (key: string, file: File) => {
      try {
        const prepared = await prepareUpload(file)
        if (removed.current.has(key)) return
        const preview = prepared.type.startsWith('image/')
          ? URL.createObjectURL(prepared.blob)
          : undefined
        if (preview) previews.current.add(preview)
        patch(key, {
          prepared,
          preview,
          source: null,
          status: 'ready',
        })
      } catch (error) {
        if (removed.current.has(key)) return
        patch(key, {
          status: 'failed',
          error: error instanceof Error ? error.message : 'This file could not be prepared.',
        })
      }
    },
    [patch],
  )

  const upload = useCallback(
    (item: QueueItem) => {
      if (!item.prepared || active.current.has(item.key)) return
      const request = new XMLHttpRequest()
      active.current.set(item.key, request)
      patch(item.key, { status: 'uploading', progress: 1, error: undefined })

      const finish = () => active.current.delete(item.key)

      request.open('POST', '/staff/upload')
      request.responseType = 'json'
      request.upload.onprogress = (event) => {
        if (!event.lengthComputable) return
        patch(item.key, {
          progress: Math.min(90, Math.max(1, Math.round((event.loaded / event.total) * 90))),
        })
      }
      request.onload = () => {
        finish()
        const body = (request.response ?? {}) as UploadResponse
        if (request.status === 429) {
          const until = Date.now() + (body.retryAfter ?? 60) * 1000
          patch(item.key, {
            status: 'ready',
            progress: 0,
            error: 'Upload limit reached. This file will retry when the queue resumes.',
          })
          setClock(Date.now())
          setPausedUntil(until)
          setNote({
            tone: 'error',
            text: 'The upload limit was reached. The queue paused so nothing is lost. Resume now or wait for the countdown.',
          })
          return
        }
        if (request.status >= 200 && request.status < 300 && body.ok && body.id) {
          patch(item.key, {
            status: 'done',
            progress: 100,
            mediaId: body.id,
            duplicate: Boolean(body.duplicate),
            error: undefined,
          })
          onUploaded?.(body.id, Boolean(body.duplicate))
          return
        }
        patch(item.key, {
          status: 'failed',
          progress: 0,
          error: body.error ?? 'The upload failed (' + request.status + ').',
        })
      }
      request.onerror = () => {
        finish()
        patch(item.key, {
          status: 'failed',
          progress: 0,
          error: 'Network error. The server may already have saved this file; retry is safe.',
        })
      }
      request.onabort = () => {
        finish()
        patch(item.key, { status: 'failed', progress: 0, error: 'Upload cancelled.' })
      }

      const body = new FormData()
      body.set('file', item.prepared.blob, item.name)
      body.set('alt', item.alt.trim())
      body.set('uploadKey', item.key)
      request.send(body)
    },
    [onUploaded, patch],
  )

  useEffect(() => {
    if (!started || (pausedUntil && clock < pausedUntil)) return
    const slots = CONCURRENCY - active.current.size
    if (slots <= 0) return
    const next = items
      .filter(
        (item) =>
          item.status === 'ready' &&
          item.selected &&
          item.prepared &&
          item.alt.trim() &&
          !active.current.has(item.key),
      )
      .slice(0, slots)
    for (const item of next) upload(item)
  }, [clock, items, pausedUntil, started, upload])

  function addFiles(list: FileList | null) {
    if (!list) return
    const room = MAX_FILES - items.length
    if (room <= 0) {
      setNote({ tone: 'error', text: 'This queue holds up to ' + MAX_FILES + ' files. Upload them first.' })
      return
    }
    const chosen = Array.from(list).slice(0, room)
    if (chosen.length < list.length) {
      setNote({
        tone: 'error',
        text: 'Only the first ' + room + ' files were added. This queue holds ' + MAX_FILES + '.',
      })
    }
    const next: QueueItem[] = chosen.map((file) => ({
      key: newKey(),
      source: file,
      name: file.name,
      sourceSize: file.size,
      alt: '',
      selected: true,
      status: 'preparing',
      progress: 0,
    }))
    setItems((current) => [...current, ...next])
    for (const item of next) void prepare(item.key, item.source as File)
  }

  function remove(key: string) {
    removed.current.add(key)
    active.current.get(key)?.abort()
    active.current.delete(key)
    setItems((current) => {
      const item = current.find((entry) => entry.key === key)
      if (item?.preview) {
        URL.revokeObjectURL(item.preview)
        previews.current.delete(item.preview)
      }
      return current.filter((entry) => entry.key !== key)
    })
  }

  function retry(keys?: string[]) {
    setNote(null)
    const failed = items.filter(
      (item) => item.status === 'failed' && (!keys || keys.includes(item.key)),
    )
    for (const item of failed) {
      if (!item.prepared && item.source) {
        patch(item.key, { status: 'preparing', error: undefined, progress: 0 })
        void prepare(item.key, item.source)
      } else {
        patch(item.key, { status: 'ready', error: undefined, progress: 0 })
      }
    }
  }

  function startQueue() {
    const ready = items.filter((item) => item.status === 'ready' && item.selected)
    if (!ready.length) {
      setNote({ tone: 'error', text: 'Select at least one prepared file to upload.' })
      return
    }
    if (ready.some((item) => !item.alt.trim())) {
      setNote({
        tone: 'error',
        text: 'Add alt text to every selected file before uploading. Describe what is visible, not the filename.',
      })
      return
    }
    setNote(null)
    setStarted(true)
    setClock(Date.now())
  }

  function applyShared() {
    const description = shared.trim()
    if (!description) {
      setNote({ tone: 'error', text: 'Type a shared event description first.' })
      return
    }
    let filled = 0
    setItems((current) =>
      current.map((item) => {
        if (!item.selected || item.status === 'done' || item.alt.trim()) return item
        filled += 1
        return { ...item, alt: description }
      }),
    )
    setNote(
      filled
        ? {
            tone: 'ok',
            text:
              'Filled ' +
              filled +
              ' empty description' +
              (filled === 1 ? '' : 's') +
              '. Edit each one so it matches the photo.',
          }
        : { tone: 'error', text: 'The selected files already have descriptions.' },
    )
  }

  const readyCount = items.filter((item) => item.status === 'ready' && item.selected).length
  const missingAlt = items.filter(
    (item) => item.status === 'ready' && item.selected && !item.alt.trim(),
  ).length
  const failed = items.filter((item) => item.status === 'failed')
  const done = items.filter((item) => item.status === 'done')
  const pausedSeconds = pausedUntil ? Math.max(0, Math.ceil((pausedUntil - clock) / 1000)) : 0
  const canStart = readyCount > 0 && missingAlt === 0 && pausedSeconds === 0
  const overall = items.length
    ? Math.round(
        items.reduce(
          (sum, item) =>
            sum + (item.status === 'done' ? 100 : item.status === 'uploading' ? item.progress : 0),
          0,
        ) / items.length,
      )
    : 0

  return (
    <section className="uploader panel" aria-labelledby="upload-heading">
      <div className="panel-head">
        <h2 id="upload-heading">Upload files</h2>
        <span className="muted">New files start private and consent-pending.</span>
      </div>

      <label
        className={'dropzone' + (dragging ? ' dropzone-active' : '')}
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          addFiles(event.dataTransfer.files)
        }}
      >
        <input
          className="visually-hidden"
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif,application/pdf,video/mp4"
          onChange={(event) => {
            addFiles(event.target.files)
            event.target.value = ''
          }}
        />
        <strong>Choose files</strong> or drag them here
        <span>
          Photos are rotated, resized and converted in your browser. JPEG, PNG, WebP and AVIF.
          PDF and video files up to 4 MB on this screen; larger videos need the native CMS. HEIC
          must be converted first.
        </span>
      </label>

      {note ? (
        <p className={'notice notice-' + note.tone} role={note.tone === 'error' ? 'alert' : 'status'}>
          {note.text}
        </p>
      ) : null}

      {pausedUntil && pausedSeconds > 0 ? (
        <div className="notice notice-error" role="status">
          <p>The server asked the queue to pause. Resuming in {pausedSeconds}s.</p>
          <button
            type="button"
            className="secondary"
            onClick={() => {
              setPausedUntil(0)
              setClock(Date.now())
              setNote({ tone: 'ok', text: 'Queue resumed. Waiting files will retry now.' })
            }}
          >
            Resume now
          </button>
        </div>
      ) : null}

      {items.length ? (
        <>
          <fieldset className="shared-description">
            <legend>Apply one description to selected files</legend>
            <div className="inline-field">
              <label htmlFor="shared-description">Shared event description</label>
              <input
                id="shared-description"
                value={shared}
                onChange={(event) => setShared(event.target.value)}
                maxLength={300}
                placeholder="For example: Students at the 2026 department orientation in the main auditorium"
              />
              <button type="button" className="secondary" onClick={applyShared}>
                Apply to empty descriptions
              </button>
            </div>
            <p className="muted">
              This fills only empty descriptions. Edit each one before uploading; never use a
              filename as alt text.
            </p>
          </fieldset>

          <div className="queue-summary">
            <p aria-live="polite">
              {done.length} of {items.length} uploaded
              {failed.length ? ', ' + failed.length + ' failed' : ''}
              {readyCount ? ', ' + readyCount + ' ready' : ''}
            </p>
            <progress value={overall} max={100} aria-label="Overall upload progress" />
          </div>

          <ul className="queue">
            {items.map((item) => (
              <li key={item.key} className={'queue-item queue-' + item.status}>
                <div className="queue-preview">
                  {item.preview ? (
                    // Local blob preview; next/image cannot optimize a blob URL.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.preview} alt="" width={72} height={72} />
                  ) : (
                    <span aria-hidden="true">{mediaTypeLabel(item.prepared?.type)}</span>
                  )}
                </div>
                <div className="queue-main">
                  <div className="queue-title">
                    <strong>{item.name}</strong>
                    <span className={'queue-status queue-status-' + item.status}>
                      {statusLabels[item.status]}
                    </span>
                    <span className="muted">
                      {formatBytes(item.prepared?.blob.size ?? item.sourceSize)}
                      {item.prepared?.width && item.prepared.height
                        ? ' · ' + item.prepared.width + ' × ' + item.prepared.height
                        : ''}
                    </span>
                  </div>
                  <label className="queue-alt">
                    <span>
                      {item.prepared?.type.startsWith('image/') ? 'Alt text' : 'Description'} for{' '}
                      {item.name}
                    </span>
                    <input
                      value={item.alt}
                      onChange={(event) => patch(item.key, { alt: event.target.value })}
                      maxLength={300}
                      disabled={item.status === 'uploading' || item.status === 'done'}
                      required
                      aria-required="true"
                      placeholder="What is visible in this file?"
                    />
                  </label>
                  {item.status === 'uploading' ? (
                    <progress
                      value={item.progress}
                      max={100}
                      aria-label={'Upload progress for ' + item.name}
                    />
                  ) : null}
                  {item.error ? (
                    <p className="field-error" role="alert">
                      {item.error}
                    </p>
                  ) : null}
                  {item.status === 'done' && item.mediaId ? (
                    <p className="field-ok">
                      {item.duplicate
                        ? 'This file was already saved, so the existing record was reused. '
                        : 'Uploaded. '}
                      <Link prefetch={false} href={'/staff/media/' + item.mediaId}>
                        Edit details
                      </Link>
                    </p>
                  ) : null}
                </div>
                <div className="queue-actions">
                  <label className="select-file">
                    <input
                      type="checkbox"
                      checked={item.selected}
                      disabled={item.status === 'uploading' || item.status === 'done'}
                      onChange={(event) => patch(item.key, { selected: event.target.checked })}
                    />{' '}
                    Include
                  </label>
                  {item.status === 'uploading' ? (
                    <button type="button" className="secondary" onClick={() => remove(item.key)}>
                      Cancel
                    </button>
                  ) : item.status === 'done' ? (
                    <button type="button" className="secondary" onClick={() => remove(item.key)}>
                      Remove
                    </button>
                  ) : (
                    <button type="button" className="secondary" onClick={() => remove(item.key)}>
                      Remove
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <div className="actions">
            <button
              type="button"
              className="primary"
              onClick={startQueue}
              disabled={!canStart}
            >
              Upload {readyCount || 0} file{readyCount === 1 ? '' : 's'}
            </button>
            {failed.length ? (
              <button type="button" className="secondary" onClick={() => retry()}>
                Retry failed ({failed.length})
              </button>
            ) : null}
            {done.length ? (
              onDone ? (
                <button type="button" className="secondary" onClick={onDone}>
                  {doneLabel}
                </button>
              ) : (
                <Link prefetch={false} className="button-link" href={doneHref}>
                  {doneLabel}
                </Link>
              )
            ) : null}
          </div>
          {missingAlt ? (
            <p className="muted upload-hint" role="status">
              {missingAlt === 1
                ? 'Add alt text to the selected file before uploading.'
                : 'Add alt text to ' + missingAlt + ' selected files before uploading.'}{' '}
              Describe what is visible, not the filename.
            </p>
          ) : null}
        </>
      ) : null}
    </section>
  )
}
