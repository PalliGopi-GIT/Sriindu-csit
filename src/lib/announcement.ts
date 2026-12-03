/**
 * Public visibility rule for time-bound announcements.
 *
 * This mirrors the Payload `read` access query and is kept pure so it can be
 * unit-tested without a database.
 */
export type AnnouncementVisibilityInput = {
  workflowStatus?: string | null
  publishedAt?: string | Date | null
  expiresAt?: string | Date | null
}

export function isAnnouncementPublic(
  doc: AnnouncementVisibilityInput,
  now: Date = new Date(),
): boolean {
  if (doc.workflowStatus !== 'published') return false

  if (doc.publishedAt) {
    const published = new Date(doc.publishedAt)
    if (Number.isNaN(published.getTime()) || published > now) return false
  }

  if (doc.expiresAt) {
    const expires = new Date(doc.expiresAt)
    if (Number.isNaN(expires.getTime()) || expires <= now) return false
  }

  return true
}
