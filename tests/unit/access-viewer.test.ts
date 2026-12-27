import type { Access, FieldAccess } from 'payload'
import { describe, expect, it, vi } from 'vitest'

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

import {
  canCreateMedia,
  isAdminOrSelf,
  publicReadMedia,
  staffEmailRead,
  staffEmailUpdate,
  updateMedia,
  updateUser,
} from '@/access'
import { canOpen } from '@/components/staff/manage/catalog'
import { Announcements } from '@/collections/Announcements'
import { AuditLogs } from '@/collections/AuditLogs'
import { Companies } from '@/collections/Companies'
import { Events } from '@/collections/Events'
import { Faculty } from '@/collections/Faculty'
import { Media } from '@/collections/Media'
import { Staff } from '@/collections/Staff'
import { Users } from '@/collections/Users'

const admin = { id: 10, role: 'admin' as const, status: 'active' as const }
const publisher = { id: 11, role: 'publisher' as const, status: 'active' as const }
const editor = { id: 12, role: 'editor' as const, status: 'active' as const }
const faculty = { id: 13, role: 'faculty' as const, status: 'active' as const }
const viewer = { id: 14, role: 'viewer' as const, status: 'active' as const }
const disabledViewer = { id: 15, role: 'viewer' as const, status: 'disabled' as const }

type AccessArgs = Parameters<Access>[0]
type FieldAccessArgs = Parameters<FieldAccess>[0]

async function resolve(
  access: Access | undefined,
  user: unknown,
  extra: Record<string, unknown> = {},
) {
  if (!access) throw new Error('Expected an access function')
  return access({ req: { user }, ...extra } as unknown as AccessArgs)
}

async function resolveField(
  access: FieldAccess | undefined,
  user: unknown,
  extra: Record<string, unknown> = {},
) {
  if (!access) throw new Error('Expected a field access function')
  return access({ req: { user }, ...extra } as unknown as FieldAccessArgs)
}

describe('viewer role — denied by default', () => {
  it('denies media upload in the collection and the API guard', async () => {
    const create = (Media.access as { create?: Access }).create
    await expect(resolve(create, viewer)).resolves.toBe(false)
    await expect(resolve(canCreateMedia, viewer)).resolves.toBe(false)
    await expect(resolve(canCreateMedia, disabledViewer)).resolves.toBe(false)
    await expect(resolve(create, admin)).resolves.toBe(true)
    await expect(resolve(create, publisher)).resolves.toBe(true)
    await expect(resolve(create, editor)).resolves.toBe(true)
    await expect(resolve(create, faculty)).resolves.toBe(true)
  })

  it('denies every media update and scopes reads to approved public media only', async () => {
    const update = (Media.access as { update?: Access }).update
    await expect(resolve(update, viewer)).resolves.toBe(false)
    await expect(resolve(update, disabledViewer)).resolves.toBe(false)
    await expect(
      resolve(publicReadMedia, viewer, { req: { user: viewer } }).then((value) => value),
    ).resolves.toEqual({
      and: [{ visibility: { equals: 'public' } }, { consentStatus: { equals: 'approved' } }],
    })
    expect(await resolve(updateMedia, editor)).toEqual({
      and: [{ uploadedBy: { equals: editor.id } }, { visibility: { equals: 'private' } }],
    })
  })

  it('denies the admin panel and user management to the viewer', async () => {
    const access = Users.access as {
      admin?: Access
      read?: Access
      update?: Access
      delete?: Access
      create?: Access
    }
    await expect(resolve(access.admin, viewer)).resolves.toBe(false)
    expect(await resolve(access.read, viewer)).toEqual({ id: { equals: viewer.id } })
    await expect(resolve(access.update, viewer)).resolves.toBe(false)
    await expect(resolve(access.create, viewer)).resolves.toBe(false)
    await expect(resolve(access.delete, viewer)).resolves.toBe(false)
    await expect(resolve(access.admin, admin)).resolves.toBe(true)
    await expect(resolve(access.admin, publisher)).resolves.toBe(true)
    await expect(resolve(access.admin, editor)).resolves.toBe(true)
    await expect(resolve(access.admin, faculty)).resolves.toBe(true)
    await expect(resolve(access.admin, disabledViewer)).resolves.toBe(false)
    await expect(resolve(isAdminOrSelf, viewer)).resolves.toEqual({ id: { equals: viewer.id } })
  })

  it('makes the viewer strictly read-only on its own account row', async () => {
    await expect(resolve(updateUser, viewer)).resolves.toBe(false)
    await expect(resolve(updateUser, disabledViewer)).resolves.toBe(false)
    await expect(resolve(updateUser, null)).resolves.toBe(false)
    await expect(resolve(updateUser, admin)).resolves.toBe(true)
    expect(await resolve(updateUser, publisher)).toEqual({ id: { equals: publisher.id } })
    expect(await resolve(updateUser, editor)).toEqual({ id: { equals: editor.id } })
    expect(await resolve(updateUser, faculty)).toEqual({ id: { equals: faculty.id } })
  })

  it('never lets the viewer read a private staff email address', async () => {
    await expect(resolveField(staffEmailRead, viewer, { doc: {} })).resolves.toBe(false)
    await expect(
      resolveField(staffEmailRead, viewer, { doc: { emailApproved: true } }),
    ).resolves.toBe(true)
    await expect(resolveField(staffEmailUpdate, viewer)).resolves.toBe(false)
    await expect(resolveField(staffEmailRead, admin, { doc: {} })).resolves.toBe(true)
    await expect(resolveField(staffEmailRead, faculty, { doc: {} })).resolves.toBe(true)
  })

  it('hides unverified companies from the viewer but keeps them for staff', async () => {
    const read = (Companies.access as { read?: Access }).read
    expect(await resolve(read, viewer)).toEqual({ verified: { equals: true } })
    await expect(resolve(read, publisher)).resolves.toBe(true)
    await expect(resolve(read, editor)).resolves.toBe(true)
  })

  it('gives the viewer no manage screens to open', () => {
    for (const collection of [
      'faculty',
      'staff',
      'achievements',
      'pages',
      'facilities',
      'resources',
      'academic-years',
      'programs',
      'regulations',
      'subjects',
      'companies',
      'placement-reports',
      'users',
      'audit-logs',
    ] as const) {
      expect(canOpen(collection, viewer), collection).toBe(false)
    }
    expect(canOpen('faculty', editor)).toBe(true)
    expect(canOpen('users', admin)).toBe(true)
    expect(canOpen('users', publisher)).toBe(false)
  })

  it('keeps existing role behaviour for content writes unchanged', async () => {
    const announcements = Announcements.access as {
      create?: Access
      update?: Access
      delete?: Access
      read?: Access
    }
    const events = Events.access as { create?: Access; update?: Access }
    const facultyAccess = Faculty.access as { create?: Access; update?: Access; read?: Access }
    const audit = AuditLogs.access as { read?: Access }

    await expect(resolve(announcements.create, viewer)).resolves.toBe(false)
    await expect(resolve(announcements.update, viewer)).resolves.toBe(false)
    await expect(resolve(announcements.delete, viewer)).resolves.toBe(false)
    await expect(resolve(events.create, viewer)).resolves.toBe(false)
    await expect(resolve(events.update, viewer)).resolves.toBe(false)
    await expect(resolve(facultyAccess.create, viewer)).resolves.toBe(false)
    await expect(resolve(facultyAccess.update, viewer)).resolves.toBe(false)
    await expect(resolve(audit.read, viewer)).resolves.toBe(false)

    await expect(resolve(announcements.create, editor)).resolves.toBe(true)
    await expect(resolve(events.create, editor)).resolves.toBe(true)
    await expect(resolve(facultyAccess.create, editor)).resolves.toBe(true)
    expect(await resolve(audit.read, faculty)).toEqual({ actor: { equals: faculty.id } })

    const publicWhere = await resolve(announcements.read, viewer)
    expect(JSON.stringify(publicWhere)).toContain('"equals":"published"')
    const publishedFaculty = await resolve(facultyAccess.read, viewer)
    expect(publishedFaculty).toEqual({ _status: { equals: 'published' } })
  })

  it('refuses the viewer a staff lookup through the Staff collection as well', async () => {
    const access = Staff.access as { read?: Access; create?: Access; update?: Access }
    await expect(resolve(access.create, viewer)).resolves.toBe(false)
    await expect(resolve(access.update, viewer)).resolves.toBe(false)
    expect(await resolve(access.read, viewer)).toEqual({
      and: [{ _status: { equals: 'published' } }, { workflowStatus: { equals: 'published' } }],
    })
  })
})
