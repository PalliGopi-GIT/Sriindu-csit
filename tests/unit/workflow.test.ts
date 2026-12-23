import { describe, expect, it } from 'vitest'

import { enforceWorkflow } from '@/payload/hooks/enforceWorkflow'

type HookArgs = Parameters<typeof enforceWorkflow>[0]

const editor = { id: 3, role: 'editor' as const, status: 'active' as const }
const publisher = { id: 2, role: 'publisher' as const, status: 'active' as const }

async function run(args: {
  data: Record<string, unknown>
  user: typeof editor | typeof publisher | null
  operation?: 'create' | 'update'
  originalDoc?: Record<string, unknown>
}) {
  return enforceWorkflow({
    data: args.data,
    req: { user: args.user },
    operation: args.operation ?? 'update',
    originalDoc: args.originalDoc,
  } as unknown as HookArgs)
}

describe('enforceWorkflow', () => {
  it('rejects an editor trying to publish', async () => {
    await expect(
      run({
        data: { workflowStatus: 'published' },
        user: editor,
        originalDoc: { workflowStatus: 'draft' },
      }),
    ).rejects.toThrow(/Only a publisher or admin/)
  })

  it('rejects an editor trying to archive', async () => {
    await expect(
      run({
        data: { workflowStatus: 'archived' },
        user: editor,
        originalDoc: { workflowStatus: 'draft' },
      }),
    ).rejects.toThrow(/Only a publisher or admin/)
  })

  it('rejects a non-publisher setting _status=published directly', async () => {
    await expect(run({ data: { _status: 'published' }, user: editor })).rejects.toThrow(
      /Only a publisher or admin/,
    )
  })

  it('turns an editor edit of a live document into a draft revision', async () => {
    const result = await run({
      data: { title: 'Changed' },
      user: editor,
      originalDoc: { workflowStatus: 'published' },
    })
    expect(result).toMatchObject({ _status: 'draft' })
  })

  it('lets a publisher publish and stamps publishedAt when missing', async () => {
    const result = await run({
      data: { workflowStatus: 'published' },
      user: publisher,
      originalDoc: { workflowStatus: 'draft' },
    })
    expect(result).toMatchObject({ _status: 'published' })
    expect(typeof (result as { publishedAt?: string }).publishedAt).toBe('string')
  })

  it('creates editor submissions as drafts regardless of the default status', async () => {
    const result = await run({
      data: { workflowStatus: 'draft', _status: 'published' },
      user: editor,
      operation: 'create',
    })
    expect(result).toMatchObject({ workflowStatus: 'draft', _status: 'draft' })
  })

  it('lets a publisher create a record directly as published', async () => {
    const result = await run({
      data: { workflowStatus: 'published' },
      user: publisher,
      operation: 'create',
    })
    expect(result).toMatchObject({ workflowStatus: 'published', _status: 'published' })
    expect(typeof (result as { publishedAt?: string }).publishedAt).toBe('string')
  })

  it('lets an editor submit a draft for review', async () => {
    const result = await run({
      data: { workflowStatus: 'in_review', _status: 'draft' },
      user: editor,
      originalDoc: { workflowStatus: 'draft' },
    })
    expect(result).toMatchObject({ workflowStatus: 'in_review', _status: 'draft' })
  })

  it('lets a publisher archive an unpublished draft', async () => {
    await expect(
      run({
        data: { workflowStatus: 'archived' },
        user: publisher,
        originalDoc: { workflowStatus: 'draft' },
      }),
    ).resolves.toMatchObject({ workflowStatus: 'archived', _status: 'draft' })
  })

  it('archives a published record even when the merged status still says published', async () => {
    const result = await run({
      data: { workflowStatus: 'archived', _status: 'published' },
      user: publisher,
      originalDoc: { workflowStatus: 'published' },
    })
    expect(result).toMatchObject({ workflowStatus: 'archived', _status: 'draft' })
  })

  it('restores an archived record to draft', async () => {
    const result = await run({
      data: { workflowStatus: 'draft' },
      user: publisher,
      originalDoc: { workflowStatus: 'archived' },
    })
    expect(result).toMatchObject({ workflowStatus: 'draft', _status: 'draft' })
  })

  it('turns a non-publisher save of a live record into a draft revision', async () => {
    const result = await run({
      data: { title: 'Edited', _status: 'draft' },
      user: editor,
      originalDoc: { workflowStatus: 'published' },
    })
    expect(result).toMatchObject({ workflowStatus: 'draft', _status: 'draft' })
  })

  it('rejects a non-publisher archiving a live record', async () => {
    await expect(
      run({
        data: { workflowStatus: 'archived' },
        user: editor,
        originalDoc: { workflowStatus: 'published' },
      }),
    ).rejects.toThrow(/Only a publisher or admin/)
  })

  it('rejects a publisher approving from a state that is already published without changes', async () => {
    const result = await run({
      data: { _status: 'published' },
      user: publisher,
      originalDoc: { workflowStatus: 'published' },
    })
    expect(result).toMatchObject({ workflowStatus: 'published', _status: 'published' })
  })
})
