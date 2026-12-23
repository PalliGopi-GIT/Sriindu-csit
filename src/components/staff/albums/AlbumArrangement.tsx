'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { saveAlbumArrangement } from './album-actions'
import type { AlbumPhoto, AlbumVideoEntry, MediaOption } from './album-types'
import { useUnsavedWarning } from './use-unsaved-warning'

function labelFor(photo: AlbumPhoto, index: number): string {
  return photo.caption || photo.alt || 'photo ' + (index + 1)
}

export function AlbumArrangement({
  albumId,
  updatedAt,
  photos: initialPhotos,
  videos: initialVideos,
  initialCoverId,
  posterOptions,
  publishedBefore,
}: {
  albumId: number
  updatedAt: string
  photos: AlbumPhoto[]
  videos: AlbumVideoEntry[]
  initialCoverId: number | null
  posterOptions: MediaOption[]
  publishedBefore: boolean
}) {
  const router = useRouter()
  const [photos, setPhotos] = useState(initialPhotos)
  const [videos, setVideos] = useState(initialVideos)
  const [cover, setCover] = useState<number | null>(initialCoverId)
  const [currentUpdatedAt, setCurrentUpdatedAt] = useState(updatedAt)
  const [dirty, setDirty] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [mediaFailures, setMediaFailures] = useState<Array<{ id: number; error: string }>>([])

  useUnsavedWarning(dirty)

  function patchPhoto(index: number, patch: Partial<AlbumPhoto>) {
    setPhotos((current) =>
      current.map((photo, position) => (position === index ? { ...photo, ...patch } : photo)),
    )
    setDirty(true)
    setNotice(null)
  }

  function patchVideo(index: number, patch: Partial<AlbumVideoEntry>) {
    setVideos((current) =>
      current.map((video, position) => (position === index ? { ...video, ...patch } : video)),
    )
    setDirty(true)
    setNotice(null)
  }

  function move<T>(list: T[], index: number, direction: -1 | 1): T[] {
    const next = [...list]
    const target = index + direction
    if (target < 0 || target >= next.length) return list
    ;[next[index], next[target]] = [next[target], next[index]]
    return next
  }

  function removePhoto(index: number) {
    const mediaId = photos[index]?.mediaId
    setPhotos((current) => current.filter((_, position) => position !== index))
    if (mediaId && cover === mediaId) setCover(null)
    setDirty(true)
    setNotice(null)
  }

  function removeVideo(index: number) {
    setVideos((current) => current.filter((_, position) => position !== index))
    setDirty(true)
    setNotice(null)
  }

  async function save() {
    setPending(true)
    setError(null)
    setNotice(null)
    setMediaFailures([])
    try {
      const media: Array<{
        id: number
        alt?: string
        consentNotes?: string
        captionsNote?: string
        posterId?: number | null
      }> = []
      for (const photo of photos) {
        if (!photo.canEditMedia) continue
        media.push({
          id: photo.mediaId,
          alt: photo.alt,
          consentNotes: photo.consentNotes,
        })
      }
      for (const video of videos) {
        if (!video.canEditMedia) continue
        media.push({
          id: video.mediaId,
          alt: video.alt,
          consentNotes: video.consentNotes,
          captionsNote: video.captionsNote,
          posterId: video.posterId,
        })
      }

      const result = await saveAlbumArrangement({
        id: albumId,
        updatedAt: currentUpdatedAt,
        cover,
        photos: photos.map((photo, index) => ({
          itemId: photo.itemId,
          mediaId: photo.mediaId,
          caption: photo.caption,
          credit: photo.credit,
          order: index,
        })),
        videos: videos.map((video, index) => ({
          itemId: video.itemId,
          mediaId: video.mediaId,
          title: video.title,
          caption: video.caption,
          order: index,
        })),
        media,
      })
      if (!result.ok) {
        setError(result.error)
        return
      }
      setMediaFailures(result.mediaFailures ?? [])
      if (result.updatedAt) setCurrentUpdatedAt(result.updatedAt)
      setDirty(false)
      setNotice(result.message ?? 'Arrangement saved.')
      router.refresh()
    } finally {
      setPending(false)
    }
  }

  const hasMedia = photos.length > 0 || videos.length > 0

  return (
    <section className="panel" aria-labelledby="arrange-heading">
      <div className="panel-head">
        <h2 id="arrange-heading">3. Arrange photos and videos</h2>
        {dirty ? <span className="badge badge-pending">Unsaved changes</span> : null}
      </div>
      <p className="muted">
        Order, cover, captions and credits belong to this album. Alt text and consent notes belong
        to the shared file, so changing them affects every record that uses it. Removing an item
        here never deletes the file from the media library.
      </p>
      {publishedBefore ? (
        <p className="notice">
          This album is already published. Saving creates a draft revision; the live album stays
          unchanged until a publisher approves the revision.
        </p>
      ) : null}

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
      {mediaFailures.length ? (
        <div className="notice notice-error" role="alert">
          <p>These file changes were rejected and remain unsaved:</p>
          <ul>
            {mediaFailures.map((failure) => (
              <li key={failure.id}>
                File {failure.id}: {failure.error}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {!hasMedia ? (
        <p className="empty">
          No photos or videos yet. Go back to step 2 and upload or choose some.
        </p>
      ) : null}

      {photos.length ? (
        <section aria-labelledby="photos-heading">
          <h3 id="photos-heading">Photos ({photos.length})</h3>
          <ol className="arrange-list">
            {photos.map((photo, index) => (
              <li key={photo.mediaId} className="arrange-item">
                <div className="arrange-thumb">
                  {photo.thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photo.thumb}
                      alt={photo.alt}
                      loading="lazy"
                      width={160}
                      height={120}
                    />
                  ) : (
                    <span aria-hidden="true">Image</span>
                  )}
                </div>
                <div className="arrange-fields">
                  <div className="arrange-title">
                    <strong>{labelFor(photo, index)}</strong>
                    <span className={'badge badge-' + photo.consentStatus}>
                      {photo.consentStatus === 'approved'
                        ? 'Consent approved'
                        : photo.consentStatus === 'denied'
                          ? 'Consent denied'
                          : 'Consent pending'}
                    </span>
                  </div>

                  <label className="check-field">
                    <input
                      type="radio"
                      name="album-cover"
                      checked={cover === photo.mediaId}
                      onChange={() => {
                        setCover(photo.mediaId)
                        setDirty(true)
                        setNotice(null)
                      }}
                    />
                    <span>Use this photo as the cover</span>
                  </label>

                  <div className="editor-grid">
                    <label className="field">
                      <span>Caption</span>
                      <input
                        value={photo.caption}
                        maxLength={300}
                        onChange={(event) => patchPhoto(index, { caption: event.target.value })}
                      />
                    </label>
                    <label className="field">
                      <span>Credit</span>
                      <input
                        value={photo.credit}
                        maxLength={200}
                        onChange={(event) => patchPhoto(index, { credit: event.target.value })}
                      />
                    </label>
                    {photo.canEditMedia ? (
                      <>
                        <label className="field field-wide">
                          <span>Alt text (shared file)</span>
                          <input
                            value={photo.alt}
                            maxLength={300}
                            required
                            onChange={(event) => patchPhoto(index, { alt: event.target.value })}
                          />
                          <small>Describe what is visible. Required before publication.</small>
                        </label>
                        <label className="field field-wide">
                          <span>Consent note (shared file)</span>
                          <input
                            value={photo.consentNotes}
                            maxLength={1000}
                            onChange={(event) =>
                              patchPhoto(index, { consentNotes: event.target.value })
                            }
                          />
                          <small>Who consented, to what, and where the record is kept.</small>
                        </label>
                      </>
                    ) : (
                      <>
                        <p className="muted field-wide">
                          Alt text: {photo.alt || 'Missing'}. Consent note:{' '}
                          {photo.consentNotes || 'None recorded'}.
                        </p>
                        <p className="field-wide">
                          <Link prefetch={false} href={'/staff/media/' + photo.mediaId}>
                            Edit this shared file in the media library
                          </Link>
                        </p>
                      </>
                    )}
                  </div>
                </div>
                <div className="arrange-actions">
                  <button
                    type="button"
                    className="secondary"
                    disabled={index === 0}
                    aria-label={'Move up ' + labelFor(photo, index)}
                    onClick={() => {
                      setPhotos((current) => move(current, index, -1))
                      setDirty(true)
                    }}
                  >
                    Move up
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    disabled={index === photos.length - 1}
                    aria-label={'Move down ' + labelFor(photo, index)}
                    onClick={() => {
                      setPhotos((current) => move(current, index, 1))
                      setDirty(true)
                    }}
                  >
                    Move down
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    aria-label={'Remove ' + labelFor(photo, index)}
                    onClick={() => removePhoto(index)}
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {videos.length ? (
        <section aria-labelledby="videos-heading">
          <h3 id="videos-heading">Videos ({videos.length})</h3>
          <ol className="arrange-list">
            {videos.map((video, index) => (
              <li key={video.mediaId} className="arrange-item">
                <div className="arrange-thumb">
                  {video.posterThumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={video.posterThumb}
                      alt={video.title || video.alt || 'Video poster'}
                      loading="lazy"
                      width={160}
                      height={120}
                    />
                  ) : (
                    <span aria-hidden="true">Video</span>
                  )}
                </div>
                <div className="arrange-fields">
                  <div className="arrange-title">
                    <strong>{video.title || video.alt || 'Video ' + (index + 1)}</strong>
                    <span className={'badge badge-' + video.consentStatus}>
                      {video.consentStatus === 'approved' ? 'Consent approved' : 'Consent pending'}
                    </span>
                    {!video.posterApproved ? (
                      <span className="badge badge-pending">Poster needs approval</span>
                    ) : null}
                  </div>
                  <div className="editor-grid">
                    <label className="field">
                      <span>Title</span>
                      <input
                        value={video.title}
                        maxLength={200}
                        onChange={(event) => patchVideo(index, { title: event.target.value })}
                      />
                    </label>
                    <label className="field">
                      <span>Poster image</span>
                      <select
                        value={video.posterId ?? ''}
                        onChange={(event) =>
                          patchVideo(index, {
                            posterId: event.target.value ? Number(event.target.value) : null,
                          })
                        }
                      >
                        <option value="">Choose an approved poster</option>
                        {posterOptions.map((option) => (
                          <option key={option.id} value={option.id}>
                            {option.alt}
                          </option>
                        ))}
                      </select>
                      <small>Only approved, public images can be a poster.</small>
                    </label>
                    <label className="field field-wide">
                      <span>Caption</span>
                      <input
                        value={video.caption}
                        maxLength={300}
                        onChange={(event) => patchVideo(index, { caption: event.target.value })}
                      />
                    </label>
                    {video.canEditMedia ? (
                      <>
                        <label className="field field-wide">
                          <span>Alt text (shared file)</span>
                          <input
                            value={video.alt}
                            maxLength={300}
                            onChange={(event) => patchVideo(index, { alt: event.target.value })}
                          />
                        </label>
                        <label className="field field-wide">
                          <span>Captions note (shared file)</span>
                          <input
                            value={video.captionsNote}
                            maxLength={500}
                            onChange={(event) =>
                              patchVideo(index, { captionsNote: event.target.value })
                            }
                          />
                          <small>
                            Where captions or a transcript can be obtained. Required before
                            publication.
                          </small>
                        </label>
                        <label className="field field-wide">
                          <span>Consent note (shared file)</span>
                          <input
                            value={video.consentNotes}
                            maxLength={1000}
                            onChange={(event) =>
                              patchVideo(index, { consentNotes: event.target.value })
                            }
                          />
                        </label>
                      </>
                    ) : (
                      <p className="muted field-wide">
                        Captions note: {video.captionsNote || 'Missing'}.
                      </p>
                    )}
                  </div>
                </div>
                <div className="arrange-actions">
                  <button
                    type="button"
                    className="secondary"
                    disabled={index === 0}
                    onClick={() => {
                      setVideos((current) => move(current, index, -1))
                      setDirty(true)
                    }}
                  >
                    Move up
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    disabled={index === videos.length - 1}
                    onClick={() => {
                      setVideos((current) => move(current, index, 1))
                      setDirty(true)
                    }}
                  >
                    Move down
                  </button>
                  <button type="button" className="secondary" onClick={() => removeVideo(index)}>
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <div className="actions">
        <button type="button" className="primary" onClick={save} disabled={pending}>
          {pending ? 'Saving...' : 'Save arrangement'}
        </button>
        <Link
          prefetch={false}
          className="button-link"
          href={'/staff/albums/' + albumId + '?step=4'}
        >
          Continue to preview
        </Link>
      </div>
    </section>
  )
}
