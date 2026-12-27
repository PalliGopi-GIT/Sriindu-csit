import type { Access } from 'payload'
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
import { workflowReadVersions } from '@/payload/collections/workflow'

const admin = { id: 10, role: 'admin' as const, status: 'active' as const }
const publisher = { id: 11, role: 'publisher' as const, status: 'active' as const }
const editor = { id: 12, role: 'editor' as const, status: 'active' as const }
const faculty = { id: 13, role: 'faculty' as const, status: 'active' as const }
const disabledPublisher = { id: 14, role: 'publisher' as const, status: 'disabled' as const }

type AccessArgs = Parameters<Access>[0]

async function resolve(access: Access, user: unknown): Promise<unknown> {
  return access({ req: { user } } as unknown as AccessArgs)
}

describe('version history access', () => {
  const readVersions = workflowReadVersions()

  it('allows only active admins and publishers to read version history', async () => {
    await expect(resolve(readVersions, admin)).resolves.toBe(true)
    await expect(resolve(readVersions, publisher)).resolves.toBe(true)
    await expect(resolve(readVersions, editor)).resolves.toBe(false)
    await expect(resolve(readVersions, faculty)).resolves.toBe(false)
    await expect(resolve(readVersions, disabledPublisher)).resolves.toBe(false)
    await expect(resolve(readVersions, null)).resolves.toBe(false)
  })

  it('is explicitly wired on every versioned workflow collection', async () => {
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
      const access = collection.access as { readVersions?: Access } | undefined
      expect(access?.readVersions, `${slug} readVersions`).toBeTypeOf('function')
      await expect(resolve(access!.readVersions!, null), `${slug} anonymous`).resolves.toBe(false)
      await expect(resolve(access!.readVersions!, editor), `${slug} editor`).resolves.toBe(false)
      await expect(resolve(access!.readVersions!, publisher), `${slug} publisher`).resolves.toBe(
        true,
      )
      await expect(resolve(access!.readVersions!, admin), `${slug} admin`).resolves.toBe(true)
    }
  })
})
