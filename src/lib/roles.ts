export const ROLES = ['admin', 'publisher', 'editor', 'faculty', 'viewer'] as const

export type Role = (typeof ROLES)[number]

export type AuthUser = {
  id: number | string
  role?: Role
  status?: 'active' | 'disabled'
}

export const roleLabels: Record<Role, string> = {
  admin: 'Technical admin',
  publisher: 'HOD / publisher',
  editor: 'Editor / coordinator',
  faculty: 'Faculty',
  viewer: 'Viewer (read-only)',
}

export function isActive(user: AuthUser | null | undefined): user is AuthUser {
  return Boolean(user && user.status !== 'disabled')
}

export function hasRole(user: AuthUser | null | undefined, ...roles: Role[]): boolean {
  if (!isActive(user)) return false
  return Boolean(user?.role && roles.includes(user.role))
}

export function canPublish(user: AuthUser | null | undefined): boolean {
  return hasRole(user, 'admin', 'publisher')
}

export function canManageUsers(user: AuthUser | null | undefined): boolean {
  return hasRole(user, 'admin')
}

export function canEditContent(user: AuthUser | null | undefined): boolean {
  return hasRole(user, 'admin', 'publisher', 'editor')
}

/**
 * Whether the account may ask Payload for draft state (`draft: true` /
 * `?draft=true`) on a collection. Active admins, publishers and editors may
 * inspect drafts in every workflow collection; collection read access still
 * limits editors to their own rows. Faculty may request draft state only on
 * `faculty`, where their linked profile can be read. Anonymous, disabled,
 * read-only viewer and cross-collection faculty requests fall back to the
 * published main-row projection.
 */
export function canReadDrafts(user: AuthUser | null | undefined, collectionSlug: string): boolean {
  if (canPublish(user)) return true
  if (hasRole(user, 'editor')) return true
  return collectionSlug === 'faculty' && hasRole(user, 'faculty')
}

/**
 * Whether the account may upload media. Every existing role keeps its upload
 * capability; the read-only viewer is explicitly excluded and denied by default.
 */
export function canUploadMedia(user: AuthUser | null | undefined): boolean {
  return hasRole(user, 'admin', 'publisher', 'editor', 'faculty')
}

/**
 * Whether the account may read approved published content. The read-only
 * viewer is granted only this capability; every write capability stays false.
 */
export function canViewContent(user: AuthUser | null | undefined): boolean {
  return hasRole(user, 'admin', 'publisher', 'editor', 'faculty', 'viewer')
}

/** True only for an active account carrying the read-only viewer role. */
export function isReadOnlyViewer(user: AuthUser | null | undefined): boolean {
  return hasRole(user, 'viewer')
}

/**
 * Whether an upload created by this user goes live immediately.
 *
 * An administrator or publisher posting a photo should not have to approve their
 * own upload afterwards. Everyone else's file starts private and consent-pending
 * and waits for review.
 *
 * Video is exempt even for an administrator: the media rules refuse a public
 * video without a poster and a captions note, and generating a poster needs
 * tooling this deployment does not run. Video therefore always lands pending.
 */
export function publishesOnUpload(user: AuthUser | null | undefined, isVideo: boolean): boolean {
  return canPublish(user) && !isVideo
}
