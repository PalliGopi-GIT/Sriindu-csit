import { describe, expect, it, vi } from 'vitest'

import { preventReferencedMediaDelete } from '@/payload/hooks/preventReferencedMediaDelete'

type FindArgs = { collection: string; where: Record<string, unknown> }

function makeReq(totalDocs: number) {
  const calls: FindArgs[] = []
  return {
    calls,
    req: {
      payload: {
        find: vi.fn(async (args: FindArgs) => {
          calls.push(args)
          return { totalDocs }
        }),
      },
    },
  }
}

type Hook = (args: { id: number | string; req: unknown }) => Promise<void>

const hook = preventReferencedMediaDelete as unknown as Hook

describe('media delete reference guard', () => {
  it('checks every media relationship in the content model', async () => {
    const { calls, req } = makeReq(0)
    await hook({ id: 7, req })

    const checked = calls.map((call) => `${call.collection}:${Object.keys(call.where)[0]}`)
    expect(checked).toContain('faculty:photo')
    expect(checked).toContain('staff:photo')
    expect(checked).toContain('events:gallery.image')
    expect(checked).toContain('gallery-albums:items.image')
    expect(checked).toContain('gallery-albums:videos.video')
    expect(checked).toContain('media:poster')
  })

  it('refuses deletion when a video poster still points at the media', async () => {
    const { req } = makeReq(1)
    await expect(hook({ id: 7, req })).rejects.toThrow(/still referenced/)
  })

  it('refuses deletion when an album video still points at the media', async () => {
    const payload = {
      find: vi.fn(async (args: FindArgs) =>
        args.collection === 'gallery-albums' && 'videos.video' in args.where
          ? { totalDocs: 1 }
          : { totalDocs: 0 },
      ),
    }
    const req = { payload }
    await expect(hook({ id: 7, req })).rejects.toThrow(/gallery album video/)
  })

  it('allows deletion when nothing references the media', async () => {
    const { req } = makeReq(0)
    await expect(hook({ id: 7, req })).resolves.toBeUndefined()
  })
})
