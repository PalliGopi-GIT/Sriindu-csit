import type { CollectionBeforeOperationHook } from 'payload'
import { describe, expect, it, vi } from 'vitest'

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

import { Achievements } from '@/collections/Achievements'
import { Announcements } from '@/collections/Announcements'
import { Events } from '@/collections/Events'
import { Facilities } from '@/collections/Facilities'
import { Faculty } from '@/collections/Faculty'
import { GalleryAlbums } from '@/collections/GalleryAlbums'
import { Pages } from '@/collections/Pages'
import { PlacementReports } from '@/collections/PlacementReports'
import { Resources } from '@/collections/Resources'
import { Staff } from '@/collections/Staff'
import { guardDraftRead } from '@/payload/collections/workflow'

const admin = { id: 10, role: 'admin' as const, status: 'active' as const }
const publisher = { id: 11, role: 'publisher' as const, status: 'active' as const }
const editor = { id: 12, role: 'editor' as const, status: 'active' as const }
const faculty = { id: 13, role: 'faculty' as const, status: 'active' as const }
const viewer = { id: 14, role: 'viewer' as const, status: 'active' as const }
const disabledPublisher = { id: 15, role: 'publisher' as const, status: 'disabled' as const }
const disabledFaculty = { id: 16, role: 'faculty' as const, status: 'disabled' as const }

const where = { slug: { equals: 'draft-record' } }
const baseArgs = { draft: true, limit: 5, page: 1, where }

type HookArgs = Parameters<CollectionBeforeOperationHook>[0]

async function invokeGuard(options: {
  user: unknown
  collection?: string
  draft?: unknown
  operation?: string
  overrideAccess?: boolean
  id?: number | string
  where?: unknown
  allowedIds?: Array<number | string>
}) {
  const find = vi.fn(async () => ({
    docs: (options.allowedIds ?? []).map((id) => ({ id })),
  }))
  const args: Record<string, unknown> = {
    ...baseArgs,
    draft: 'draft' in options ? options.draft : true,
  }
  if (options.id !== undefined) args.id = options.id
  if ('where' in options) {
    if (options.where === undefined) delete args.where
    else args.where = options.where
  }
  const result = await guardDraftRead({
    args,
    collection: { slug: options.collection ?? 'announcements' },
    context: {},
    operation: options.operation ?? 'read',
    overrideAccess: options.overrideAccess ?? false,
    req: { user: options.user, payload: { find } },
  } as unknown as HookArgs)
  return { result, find }
}

describe('guardDraftRead', () => {
  it('downgrades anonymous, disabled and read-only viewer draft reads to the main row', async () => {
    for (const user of [null, undefined, viewer, disabledPublisher, disabledFaculty]) {
      const { result, find } = await invokeGuard({ user })
      expect(result, String(user)).toMatchObject({ draft: false, limit: 5, page: 1, where })
      expect(find, String(user)).not.toHaveBeenCalled()
    }
  })

  it('downgrades non-boolean truthy draft flags too', async () => {
    const { result, find } = await invokeGuard({ user: null, draft: 'true' })
    expect(result).toMatchObject({ draft: false })
    expect(find).not.toHaveBeenCalled()
  })

  it('leaves normal published reads untouched', async () => {
    await expect(
      invokeGuard({ user: null, draft: false }).then(({ result }) => result),
    ).resolves.toBeUndefined()
    await expect(
      invokeGuard({ user: viewer, draft: undefined }).then(({ result }) => result),
    ).resolves.toBeUndefined()
  })

  it('keeps publisher and admin draft reads without an extra main-table query', async () => {
    for (const user of [admin, publisher]) {
      for (const collection of ['announcements', 'events', 'faculty', 'staff']) {
        const { result, find } = await invokeGuard({ user, collection })
        expect(result, `${user.role} ${collection}`).toBeUndefined()
        expect(find, `${user.role} ${collection}`).not.toHaveBeenCalled()
      }
    }
  })

  it('scopes editor draft list reads to parent rows readable in normal mode', async () => {
    const { result, find } = await invokeGuard({ user: editor, allowedIds: [5, 6] })
    expect(result).toMatchObject({
      draft: true,
      limit: 5,
      page: 1,
      where: { and: [where, { id: { in: [5, 6] } }] },
    })
    expect(find).toHaveBeenCalledTimes(1)
    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'announcements',
        depth: 0,
        limit: 0,
        overrideAccess: false,
        pagination: false,
        select: { id: true },
        user: editor,
      }),
    )
    expect((find.mock.calls[0] as unknown as [{ where?: unknown }])[0].where).toBeUndefined()
  })

  it('keeps draft read access without a where clause when the editor supplied none', async () => {
    const { result } = await invokeGuard({ user: editor, where: undefined, allowedIds: [5] })
    expect(result).toMatchObject({ draft: true, where: { id: { in: [5] } } })
  })

  it('downgrades an editor draft list when no parent row is readable', async () => {
    const { result, find } = await invokeGuard({ user: editor, allowedIds: [] })
    expect(result).toMatchObject({ draft: false, where })
    expect(find).toHaveBeenCalledTimes(1)
  })

  it('keeps editor detail draft access only for a readable parent row', async () => {
    const allowed = await invokeGuard({ user: editor, id: 5, allowedIds: [5] })
    expect(allowed.result).toBeUndefined()
    expect(allowed.find).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'announcements',
        limit: 1,
        overrideAccess: false,
        where: { id: { equals: 5 } },
        user: editor,
      }),
    )

    const hidden = await invokeGuard({ user: editor, id: 7, allowedIds: [] })
    expect(hidden.result).toMatchObject({ draft: false, id: 7 })
  })

  it('keeps faculty drafts on the faculty collection and hides other collections', async () => {
    const own = await invokeGuard({ user: faculty, collection: 'faculty', id: 9, allowedIds: [9] })
    expect(own.result).toBeUndefined()
    expect(own.find).toHaveBeenCalledTimes(1)

    const other = await invokeGuard({ user: faculty, collection: 'faculty', allowedIds: [9, 10] })
    expect(other.result).toMatchObject({
      draft: true,
      where: { and: [where, { id: { in: [9, 10] } }] },
    })

    for (const collection of ['announcements', 'events', 'staff', 'resources', 'pages']) {
      const downgraded = await invokeGuard({ user: faculty, collection })
      expect(downgraded.result, collection).toMatchObject({ draft: false })
      expect(downgraded.find, collection).not.toHaveBeenCalled()
    }
  })

  it('does not interfere with trusted overrideAccess reads or non-read operations', async () => {
    const trusted = await invokeGuard({ user: null, overrideAccess: true })
    expect(trusted.result).toBeUndefined()
    expect(trusted.find).not.toHaveBeenCalled()

    for (const operation of ['create', 'update', 'delete']) {
      const { result, find } = await invokeGuard({ user: null, operation })
      expect(result, operation).toBeUndefined()
      expect(find, operation).not.toHaveBeenCalled()
    }
  })

  it('is wired on every drafted workflow collection', async () => {
    const collections = [
      ['achievements', Achievements],
      ['announcements', Announcements],
      ['events', Events],
      ['facilities', Facilities],
      ['faculty', Faculty],
      ['gallery-albums', GalleryAlbums],
      ['pages', Pages],
      ['placement-reports', PlacementReports],
      ['resources', Resources],
      ['staff', Staff],
    ] as const

    for (const [slug, collection] of collections) {
      const versions = collection.versions as { drafts?: boolean } | undefined
      expect(versions?.drafts, `${slug} drafts`).toBeTruthy()
      const hooks = collection.hooks?.beforeOperation ?? []
      expect(hooks.includes(guardDraftRead), `${slug} guard hook`).toBe(true)

      let args: Record<string, unknown> = { ...baseArgs }
      for (const hook of hooks) {
        const result = await (hook as CollectionBeforeOperationHook)({
          args,
          collection: { slug },
          context: {},
          operation: 'read',
          overrideAccess: false,
          req: { user: null, payload: { find: vi.fn() } },
        } as unknown as HookArgs)
        if (result !== undefined) args = result as Record<string, unknown>
      }
      expect(args.draft, `${slug} anonymous draft`).toBe(false)
      expect(args.where, `${slug} where preserved`).toEqual(where)
      expect(args.limit, `${slug} limit preserved`).toBe(5)
    }
  })
})
