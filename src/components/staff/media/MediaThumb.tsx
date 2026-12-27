import type { Media } from '@/payload-types'

import { mediaTypeLabel, staffMediaSrc } from './format'

/** Authenticated preview. The media route checks the session and redirects. */
export function MediaThumb({
  media,
  size = 'thumbnail',
  className,
}: {
  media: Media | null | undefined
  size?: 'thumbnail' | 'card' | 'full'
  className?: string
}) {
  const src = staffMediaSrc(media, size)
  if (!src || !media?.mimeType?.startsWith('image/')) {
    return (
      <span className={'thumb-file ' + (className ?? '')} aria-hidden="true">
        {mediaTypeLabel(media?.mimeType)}
      </span>
    )
  }
  const dimensions =
    size === 'thumbnail' ? media.sizes?.thumbnail : size === 'card' ? media.sizes?.card : null
  return (
    // The browser must send the staff session cookie; the optimized image route
    // cannot authenticate the user and would receive the private-file denial.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      src={src}
      alt=""
      loading="lazy"
      width={dimensions?.width ?? media.width ?? 400}
      height={dimensions?.height ?? media.height ?? 400}
    />
  )
}
