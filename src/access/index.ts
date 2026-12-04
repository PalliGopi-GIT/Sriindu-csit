import type { Access, FieldAccess, Where } from 'payload'

import { canPublish, hasRole, isActive, type AuthUser } from '@/lib/roles'

export const anyone: Access = () => true

export const isAdmin: Access = ({ req }) => hasRole(req.user as AuthUser | null, 'admin')

export const isPublisher: Access = ({ req }) => canPublish(req.user as AuthUser | null)

export const isStaff: Access = ({ req }) => isActive(req.user as AuthUser | null)

export const isAdminOrSelf: Access = ({ req }) => {
  if (!req.user) return false
  const user = req.user as AuthUser
  if (!isActive(user)) return false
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
  return { or: [approvedMedia, { uploadedBy: { equals: user.id } }] }
}

export const updateMedia: Access = ({ req }) => {
  const user = req.user as AuthUser | null
  if (canPublish(user)) return true
  if (!isActive(user)) return false
  const where: Where = {
    and: [{ uploadedBy: { equals: user.id } }, { visibility: { equals: 'private' } }],
  }
  return where
}
