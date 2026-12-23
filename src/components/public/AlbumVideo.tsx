'use client'

import { useState } from 'react'

import type { Media } from '@/payload-types'
import { mediaAlt, mediaUrl } from '@/lib/media'

type VideoMedia = {
  video: number | Media | null | undefined
  title?: string | null
  caption?: string | null
}

function posterUrl(video: Media | null): string | null {
  const poster = video?.poster
  if (!poster || typeof poster === 'number') return null
  return mediaUrl(poster)
}

/**
 * Poster-first video. The `<video>` element is not rendered at all until the
 * visitor presses play, so a page view costs one poster image and zero video
 * bytes. Controls are still keyboard reachable, and the wrapper accepts a
 * caption and transcript note for screen-reader users.
 */
export function AlbumVideo({ video, title, caption }: VideoMedia) {
  const [playing, setPlaying] = useState(false)
  const media = video && typeof video === 'object' ? video : null
  const src = mediaUrl(media)
  const poster = posterUrl(media)
  const label = title?.trim() || mediaAlt(media, 'Album video')

  if (!src) return null

  return (
    <figure className="legacy-figure">
      {playing ? (
        <video
          className="w-full"
          controls
          autoPlay
          playsInline
          preload="metadata"
          poster={poster ?? undefined}
        >
          <source src={src} type="video/mp4" />
          {media?.captionsNote ? (
            <p>
              Your browser cannot play this video. Captions or a transcript: {media.captionsNote}
            </p>
          ) : null}
        </video>
      ) : (
        <button
          type="button"
          className="group relative block w-full cursor-pointer border-0 bg-transparent p-0"
          onClick={() => setPlaying(true)}
          aria-label={`Play video: ${label}`}
        >
          {poster ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={poster} alt={label} loading="lazy" className="w-full" />
          ) : (
            <span className="flex min-h-40 w-full items-center justify-center border border-dashed">
              Video preview unavailable
            </span>
          )}
          <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-black/60">
              <i className="fa-solid fa-play text-xl text-white" />
            </span>
          </span>
        </button>
      )}
      {caption || media?.captionsNote ? (
        <figcaption>
          {caption ?? ''}
          {media?.captionsNote ? ` Captions: ${media.captionsNote}` : ''}
        </figcaption>
      ) : null}
    </figure>
  )
}
