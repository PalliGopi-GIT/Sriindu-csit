import type { Media } from '@/payload-types'

/** Same-origin URL for a media document or one of its generated variants. */
export function staffMediaSrc(
  media: Media | null | undefined,
  size: 'thumbnail' | 'card' | 'full' = 'thumbnail',
): string | null {
  if (!media) return null
  const variant =
    size === 'thumbnail' ? media.sizes?.thumbnail : size === 'card' ? media.sizes?.card : null
  const raw = variant?.url ?? media.url
  if (!raw) return null
  try {
    const parsed = new URL(raw)
    return parsed.pathname + parsed.search
  } catch {
    return raw
  }
}

/** Remove the retry token added to the stored original filename. */
export function displayFilename(name: string | null | undefined): string {
  if (!name) return 'Untitled file'
  return name.replace(/~[a-z0-9]{8,32}(?=\.[^.]+$|$)/i, '')
}

export function formatBytes(bytes: number | null | undefined): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) return 'Unknown size'
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return 'Unknown date'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Unknown date'
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeZone: 'Asia/Kolkata',
  }).format(date)
}

export function mediaTypeLabel(mime: string | null | undefined): string {
  if (!mime) return 'File'
  if (mime.startsWith('image/')) return 'Image'
  if (mime.startsWith('video/')) return 'Video'
  if (mime === 'application/pdf') return 'PDF'
  return 'File'
}
