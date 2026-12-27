import Image from 'next/image'

import type { Media } from '@/payload-types'
import { mediaAlt, mediaDimensions, mediaUrl } from '@/lib/media'

export function MediaImage({
  media,
  alt,
  className,
  sizes = '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw',
  preload = false,
}: {
  media: number | Media | null | undefined
  alt?: string
  className?: string
  sizes?: string
  preload?: boolean
}) {
  const src = mediaUrl(media)
  if (!src) return null
  const dimensions = mediaDimensions(media) ?? { width: 1200, height: 800 }
  return (
    <Image
      src={src}
      alt={alt ?? mediaAlt(media)}
      width={dimensions.width}
      height={dimensions.height}
      sizes={sizes}
      preload={preload}
      className={className}
    />
  )
}
