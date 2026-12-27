'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition, type FormEvent } from 'react'

import { saveMedia } from '../actions'

export type MediaEditorValue = {
  id: number
  alt: string
  caption: string | null
  credit: string | null
  copyright: string | null
  consentNotes: string | null
  academicYear: string | null
  visibility: 'public' | 'private'
  consentStatus: 'approved' | 'pending' | 'denied'
  mimeType: string | null
  durationSeconds: number | null
  captionsNote: string | null
  posterId: number | null
  updatedAt: string
}

export function MediaEditor({
  media,
  canPublish,
  posterOptions,
}: {
  media: MediaEditorValue
  canPublish: boolean
  posterOptions: Array<{ id: number; alt: string }>
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState<{ tone: 'ok' | 'error' | 'conflict'; text: string } | null>(
    null,
  )
  const isVideo = media.mimeType === 'video/mp4'

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setMessage(null)
    startTransition(async () => {
      const result = await saveMedia({
        id: media.id,
        updatedAt: media.updatedAt,
        data: {
          alt: form.get('alt'),
          caption: form.get('caption'),
          credit: form.get('credit'),
          copyright: form.get('copyright'),
          consentNotes: form.get('consentNotes'),
          academicYear: form.get('academicYear'),
          durationSeconds: form.get('durationSeconds'),
          captionsNote: form.get('captionsNote'),
          poster: form.get('poster'),
          ...(canPublish
            ? {
                consentStatus: form.get('consentStatus'),
                visibility: form.get('visibility'),
              }
            : {}),
        },
      })
      if (result.ok) {
        setMessage({ tone: 'ok', text: result.message ?? 'File details saved.' })
        router.refresh()
      } else {
        setMessage({
          tone: result.conflict ? 'conflict' : 'error',
          text: result.error,
        })
      }
    })
  }

  return (
    <form className="media-editor" onSubmit={submit}>
      <div className="editor-grid">
        <label className="field field-wide">
          <span>Alt text (required)</span>
          <textarea
            name="alt"
            defaultValue={media.alt}
            rows={2}
            maxLength={300}
            required
            aria-describedby="alt-help"
          />
          <small id="alt-help">
            Describe what is visible for someone who cannot see the file. Do not repeat the
            filename or write &quot;image of&quot;.
          </small>
        </label>
        <label className="field">
          <span>Caption</span>
          <input name="caption" defaultValue={media.caption ?? ''} maxLength={300} />
        </label>
        <label className="field">
          <span>Credit</span>
          <input name="credit" defaultValue={media.credit ?? ''} maxLength={200} />
        </label>
        <label className="field">
          <span>Copyright or permission</span>
          <input name="copyright" defaultValue={media.copyright ?? ''} maxLength={200} />
        </label>
        <label className="field">
          <span>Academic year</span>
          <input
            name="academicYear"
            defaultValue={media.academicYear ?? ''}
            maxLength={20}
            placeholder="2026-27"
          />
        </label>
        <label className="field field-wide">
          <span>Consent notes</span>
          <textarea
            name="consentNotes"
            defaultValue={media.consentNotes ?? ''}
            rows={3}
            maxLength={1000}
            placeholder="Who consented, for what, and where is the record kept?"
          />
        </label>

        {isVideo ? (
          <>
            <label className="field">
              <span>Running time (seconds)</span>
              <input
                name="durationSeconds"
                type="number"
                min={0}
                step={1}
                defaultValue={media.durationSeconds ?? ''}
              />
            </label>
            <label className="field field-wide">
              <span>Captions or transcript note</span>
              <input
                name="captionsNote"
                defaultValue={media.captionsNote ?? ''}
                maxLength={500}
                placeholder="Where captions or a transcript are available"
              />
            </label>
            <label className="field field-wide">
              <span>Poster image (required before a video can be public)</span>
              <select name="poster" defaultValue={media.posterId ?? ''}>
                <option value="">No poster selected</option>
                {posterOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.alt}
                  </option>
                ))}
              </select>
            </label>
          </>
        ) : null}

        {canPublish ? (
          <fieldset className="field field-wide publisher-fields">
            <legend>Publisher review</legend>
            <label className="field">
              <span>Consent</span>
              <select name="consentStatus" defaultValue={media.consentStatus}>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="denied">Denied</option>
              </select>
            </label>
            <label className="field">
              <span>Visibility</span>
              <select name="visibility" defaultValue={media.visibility}>
                <option value="private">Private</option>
                <option value="public">Public</option>
              </select>
            </label>
            <p className="muted">
              Public delivery requires both approved consent and public visibility. Video also
              needs an approved poster and a captions note.
            </p>
          </fieldset>
        ) : (
          <p className="field field-wide muted">
            Consent and visibility are controlled by a publisher or administrator. Your edits are
            saved as a private draft of the file details until then.
          </p>
        )}
      </div>

      {message ? (
        <p
          className={'notice notice-' + (message.tone === 'ok' ? 'ok' : 'error')}
          role={message.tone === 'ok' ? 'status' : 'alert'}
        >
          {message.text}{' '}
          {message.tone === 'conflict' ? (
            <button type="button" className="secondary" onClick={() => window.location.reload()}>
              Reload the latest version
            </button>
          ) : null}
        </p>
      ) : null}

      <div className="actions">
        <button type="submit" className="primary" disabled={pending}>
          {pending ? 'Saving…' : 'Save file details'}
        </button>
      </div>
    </form>
  )
}
