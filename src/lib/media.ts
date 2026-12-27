import type { Media } from '@/payload-types'

/** Resolve a Payload media relationship to a same-origin path for next/image. */
export function mediaUrl(media: number | Media | null | undefined): string | null {
  if (!media || typeof media === 'number') return null
  if (!media.url) return null
  try {
    const parsed = new URL(media.url)
    return `${parsed.pathname}${parsed.search}`
  } catch {
    return media.url
  }
}

export function mediaAlt(media: number | Media | null | undefined, fallback = ''): string {
  if (!media || typeof media === 'number') return fallback
  return media.alt?.trim() || fallback
}

export function mediaDimensions(
  media: number | Media | null | undefined,
): { width: number; height: number } | null {
  if (!media || typeof media === 'number') return null
  if (!media.width || !media.height) return null
  return { width: media.width, height: media.height }
}
