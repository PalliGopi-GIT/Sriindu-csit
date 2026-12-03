import { describe, expect, it } from 'vitest'

import { canEditContent, canManageUsers, canPublish, hasRole, isActive } from '@/lib/roles'

describe('role capabilities', () => {
  const admin = { id: 1, role: 'admin' as const, status: 'active' as const }
  const publisher = { id: 2, role: 'publisher' as const, status: 'active' as const }
  const editor = { id: 3, role: 'editor' as const, status: 'active' as const }
  const faculty = { id: 4, role: 'faculty' as const, status: 'active' as const }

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
})
