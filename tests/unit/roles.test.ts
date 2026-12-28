import { describe, expect, it } from 'vitest'

import {
  canEditContent,
  canManageUsers,
  canPublish,
  canReadDrafts,
  canUploadMedia,
  canViewContent,
  hasRole,
  isActive,
  isReadOnlyViewer,
  publishesOnUpload,
} from '@/lib/roles'

describe('role capabilities', () => {
  const admin = { id: 1, role: 'admin' as const, status: 'active' as const }
  const publisher = { id: 2, role: 'publisher' as const, status: 'active' as const }
  const editor = { id: 3, role: 'editor' as const, status: 'active' as const }
  const faculty = { id: 4, role: 'faculty' as const, status: 'active' as const }
  const viewer = { id: 5, role: 'viewer' as const, status: 'active' as const }

  it('grants publishing only to admin and publisher', () => {
    expect(canPublish(admin)).toBe(true)
    expect(canPublish(publisher)).toBe(true)
    expect(canPublish(editor)).toBe(false)
    expect(canPublish(faculty)).toBe(false)
    expect(canPublish(null)).toBe(false)
  })

  it('grants account management only to admin', () => {
    expect(canManageUsers(admin)).toBe(true)
    expect(canManageUsers(publisher)).toBe(false)
  })

  it('lets admin, publisher and editor create content', () => {
    expect(canEditContent(admin)).toBe(true)
    expect(canEditContent(publisher)).toBe(true)
    expect(canEditContent(editor)).toBe(true)
    expect(canEditContent(faculty)).toBe(false)
  })

  it('denies every capability to a disabled account, even with a valid role', () => {
    const disabledAdmin = { ...admin, status: 'disabled' as const }
    expect(isActive(disabledAdmin)).toBe(false)
    expect(hasRole(disabledAdmin, 'admin')).toBe(false)
    expect(canPublish(disabledAdmin)).toBe(false)
    expect(canManageUsers(disabledAdmin)).toBe(false)
  })

  it('publishes an administrator image on upload but keeps an editor upload pending', () => {
    expect(publishesOnUpload(admin, false)).toBe(true)
    expect(publishesOnUpload(publisher, false)).toBe(true)
    expect(publishesOnUpload(editor, false)).toBe(false)
    expect(publishesOnUpload(faculty, false)).toBe(false)
    expect(publishesOnUpload(null, false)).toBe(false)
  })

  it('never publishes video on upload, because it needs a poster and captions', () => {
    expect(publishesOnUpload(admin, true)).toBe(false)
    expect(publishesOnUpload(publisher, true)).toBe(false)
    expect(publishesOnUpload(editor, true)).toBe(false)
  })

  it('does not publish an upload from a disabled administrator', () => {
    expect(publishesOnUpload({ ...admin, status: 'disabled' as const }, false)).toBe(false)
  })

  it('denies every write capability to the read-only viewer', () => {
    expect(canPublish(viewer)).toBe(false)
    expect(canManageUsers(viewer)).toBe(false)
    expect(canEditContent(viewer)).toBe(false)
    expect(canUploadMedia(viewer)).toBe(false)
    expect(publishesOnUpload(viewer, false)).toBe(false)
  })

  it('grants the viewer read-only content access and no other capability', () => {
    expect(canViewContent(viewer)).toBe(true)
    expect(isReadOnlyViewer(viewer)).toBe(true)
    expect(isReadOnlyViewer(admin)).toBe(false)
    expect(canViewContent({ ...viewer, status: 'disabled' as const })).toBe(false)
    expect(isReadOnlyViewer({ ...viewer, status: 'disabled' as const })).toBe(false)
    expect(canViewContent(null)).toBe(false)
  })

  it('keeps upload rights for the existing four roles', () => {
    expect(canUploadMedia(admin)).toBe(true)
    expect(canUploadMedia(publisher)).toBe(true)
    expect(canUploadMedia(editor)).toBe(true)
    expect(canUploadMedia(faculty)).toBe(true)
    expect(canUploadMedia(null)).toBe(false)
  })

  it('allows draft reads only for the roles and collections that can review them', () => {
    for (const collection of ['announcements', 'faculty', 'staff', 'events']) {
      expect(canReadDrafts(admin, collection), `admin ${collection}`).toBe(true)
      expect(canReadDrafts(publisher, collection), `publisher ${collection}`).toBe(true)
      expect(canReadDrafts(editor, collection), `editor ${collection}`).toBe(true)
      expect(canReadDrafts(viewer, collection), `viewer ${collection}`).toBe(false)
      expect(canReadDrafts(null, collection), `anonymous ${collection}`).toBe(false)
    }
    expect(canReadDrafts(faculty, 'faculty')).toBe(true)
    expect(canReadDrafts(faculty, 'announcements')).toBe(false)
    expect(canReadDrafts(faculty, 'staff')).toBe(false)
    expect(canReadDrafts({ ...admin, status: 'disabled' }, 'announcements')).toBe(false)
    expect(canReadDrafts({ ...editor, status: 'disabled' }, 'faculty')).toBe(false)
    expect(canReadDrafts({ ...faculty, status: 'disabled' }, 'faculty')).toBe(false)
    expect(canReadDrafts({ ...viewer, status: 'disabled' }, 'announcements')).toBe(false)
  })
})
