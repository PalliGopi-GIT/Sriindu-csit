import type { Access, FieldAccess, Where } from 'payload'

import { canPublish, canUploadMedia, hasRole, isActive, type AuthUser } from '@/lib/roles'

export const anyone: Access = () => true

export const isAdmin: Access = ({ req }) => hasRole(req.user as AuthUser | null, 'admin')

export const isPublisher: Access = ({ req }) => canPublish(req.user as AuthUser | null)

export const isStaff: Access = ({ req }) => isActive(req.user as AuthUser | null)

/**
 * Media creation requires an upload-capable role. The read-only viewer is
 * denied by default; this replaces the earlier "any active user" check so a
 * viewer cannot inherit upload rights.
 */
export const canCreateMedia: Access = ({ req }) => canUploadMedia(req.user as AuthUser | null)

export const isAdminOrSelf: Access = ({ req }) => {
  if (!req.user) return false
  const user = req.user as AuthUser
  if (!isActive(user)) return false
  if (user.role === 'admin') return true
  const where: Where = { id: { equals: user.id } }
  return where
}

/**
 * Update guard for staff accounts.
 *
 * The read-only viewer may read its own row (for sign-in and session checks)
 * but must never modify it — not even its own name or email. Admins keep full
 * access; every other active role may update only its own account. A disabled
 * account and an anonymous request are denied outright.
 */
export const updateUser: Access = ({ req }) => {
  if (!req.user) return false
  const user = req.user as AuthUser
  if (!isActive(user)) return false
  if (user.role === 'viewer') return false
  if (user.role === 'admin') return true
  const where: Where = { id: { equals: user.id } }
  return where
}

export const adminOnlyField: FieldAccess = ({ req }) =>
  hasRole(req.user as AuthUser | null, 'admin')

export const staffOnlyField: FieldAccess = ({ req }) => isActive(req.user as AuthUser | null)

export const publisherOnlyField: FieldAccess = ({ req }) => canPublish(req.user as AuthUser | null)

export const publicReadPublished: Access = ({ req }) => {
  const user = req.user as AuthUser | null
  if (isActive(user)) return true
  const where: Where = { _status: { equals: 'published' } }
  return where
}

const approvedMedia: Where = {
  and: [{ visibility: { equals: 'public' } }, { consentStatus: { equals: 'approved' } }],
}

export const publicReadMedia: Access = ({ req }) => {
  const user = req.user as AuthUser | null
  if (canPublish(user)) return true
  if (!isActive(user)) return approvedMedia
  if (user.role === 'viewer') return approvedMedia
  return { or: [approvedMedia, { uploadedBy: { equals: user.id } }] }
}

export const updateMedia: Access = ({ req }) => {
  const user = req.user as AuthUser | null
  if (canPublish(user)) return true
  if (!isActive(user)) return false
  if (user.role === 'viewer') return false
  const where: Where = {
    and: [{ uploadedBy: { equals: user.id } }, { visibility: { equals: 'private' } }],
  }
  return where
}

/**
 * Field-level read guard for addresses that are only published with consent.
 * Any active staff role that already had access keeps it; the read-only viewer
 * is denied and may only see an address when the public consent flag is set.
 */
export const staffEmailRead: FieldAccess = ({ req, doc }) =>
  hasRole(req.user as AuthUser | null, 'admin', 'publisher', 'editor', 'faculty') ||
  (doc as { emailApproved?: boolean } | undefined)?.emailApproved === true

export const staffEmailUpdate: FieldAccess = ({ req }) =>
  hasRole(req.user as AuthUser | null, 'admin', 'publisher', 'editor', 'faculty')
