export const ALBUM_CATEGORIES = [
  { value: 'academic', label: 'Academic' },
  { value: 'cultural', label: 'Cultural' },
  { value: 'technical', label: 'Technical' },
  { value: 'sports', label: 'Sports' },
  { value: 'workshop', label: 'Workshop' },
  { value: 'other', label: 'Other' },
] as const

export type AlbumCategory = (typeof ALBUM_CATEGORIES)[number]['value']

export const categoryLabels: Record<AlbumCategory, string> = {
  academic: 'Academic',
  cultural: 'Cultural',
  technical: 'Technical',
  sports: 'Sports',
  workshop: 'Workshop',
  other: 'Other',
}

export type AlbumStatus = 'draft' | 'in_review' | 'published' | 'archived' | 'rejected'

export type AlbumPhoto = {
  itemId: string | null
  mediaId: number
  alt: string
  caption: string
  credit: string
  order: number
  consentNotes: string
  consentStatus: 'approved' | 'pending' | 'denied'
  visibility: 'public' | 'private'
  mimeType: string | null
  thumb: string | null
  width: number | null
  height: number | null
  canEditMedia: boolean
}

export type AlbumVideoEntry = {
  itemId: string | null
  mediaId: number
  title: string
  caption: string
  order: number
  alt: string
  captionsNote: string
  consentNotes: string
  posterId: number | null
  posterThumb: string | null
  posterApproved: boolean
  consentStatus: 'approved' | 'pending' | 'denied'
  visibility: 'public' | 'private'
  mimeType: string | null
  canEditMedia: boolean
}

export type AlbumIssueTone = 'blocking' | 'consent'

export type AlbumIssue = {
  tone: AlbumIssueTone
  message: string
  href?: string
}

export type AlbumReadiness = {
  issues: AlbumIssue[]
  blocking: AlbumIssue[]
  consent: AlbumIssue[]
  canSubmit: boolean
  canPublish: boolean
  pendingMedia: number
}

export type AlbumFormValues = {
  title: string
  description: string
  academicYear: string
  category: AlbumCategory
  eventId: number | null
  listOnCampusGallery: boolean
}

export type MediaOption = {
  id: number
  alt: string
  mimeType: string | null
  consentStatus: 'approved' | 'pending' | 'denied'
  visibility: 'public' | 'private'
  thumb: string | null
}

/** Relationship values arrive either as ids or as populated documents. */
export function idOf(
  value: number | string | { id: number | string } | null | undefined,
): number | null {
  if (value === null || value === undefined) return null
  if (typeof value === 'number') return value
  if (typeof value === 'string') {
    const parsed = Number(value)
    return Number.isInteger(parsed) ? parsed : null
  }
  if (typeof value === 'object' && value.id !== undefined) return idOf(value.id)
  return null
}

/**
 * Everything that stops an album from being submitted, and everything that
 * still needs publisher consent before it can go public. The server action
 * re-runs the same checks; this copy only drives the screen.
 */
export function albumReadiness(input: {
  title: string
  externalAlbumUrl: string
  photos: AlbumPhoto[]
  videos: AlbumVideoEntry[]
  coverId: number | null
}): AlbumReadiness {
  const issues: AlbumIssue[] = []
  const title = input.title.trim()
  if (!title) {
    issues.push({ tone: 'blocking', message: 'Add a title on the details step.' })
  }
  if (!input.photos.length && !input.videos.length && !input.externalAlbumUrl.trim()) {
    issues.push({
      tone: 'blocking',
      message: 'Add at least one photo, video or approved external album.',
    })
  }
  if (input.photos.length && !input.coverId) {
    issues.push({
      tone: 'blocking',
      message: 'Choose a cover photo on the arrange step.',
    })
  }
  let pending = 0
  let denied = 0
  for (const photo of input.photos) {
    if (!photo.alt.trim()) {
      issues.push({
        tone: 'blocking',
        message: `Photo ${photo.order + 1} needs alt text before publication.`,
      })
    }
    if (photo.consentStatus === 'pending' || photo.visibility !== 'public') pending += 1
    if (photo.consentStatus === 'denied') denied += 1
  }
  for (const video of input.videos) {
    if (!video.captionsNote.trim()) {
      issues.push({
        tone: 'blocking',
        message: `Video ${video.order + 1} needs a captions note.`,
      })
    }
    if (!video.posterApproved) {
      issues.push({
        tone: 'blocking',
        message: `Video ${video.order + 1} needs an approved, public poster image.`,
      })
    }
    if (video.consentStatus === 'pending' || video.visibility !== 'public') pending += 1
    if (video.consentStatus === 'denied') denied += 1
  }
  if (pending) {
    issues.push({
      tone: 'consent',
      message: `${pending} file${pending === 1 ? '' : 's'} still need consent approval before publication.`,
      href: '/staff/media/review',
    })
  }
  if (denied) {
    issues.push({
      tone: 'blocking',
      message: `${denied} file${denied === 1 ? ' has' : 's have'} denied consent and must be removed or replaced.`,
    })
  }
  const blocking = issues.filter((issue) => issue.tone === 'blocking')
  const consent = issues.filter((issue) => issue.tone === 'consent')
  return {
    issues,
    blocking,
    consent,
    canSubmit: blocking.length === 0,
    canPublish: blocking.length === 0 && consent.length === 0,
    pendingMedia: pending,
  }
}
