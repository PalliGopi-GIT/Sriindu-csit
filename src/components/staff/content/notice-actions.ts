'use server'

import { revalidatePath } from 'next/cache'
import type { CollectionSlug } from 'payload'

import { canEditContent, canManageUsers, canPublish } from '@/lib/roles'
import { canTransition, isWorkflowStatus, type WorkflowStatus } from '@/lib/workflow'
import { slugify } from './slug'
import { session } from '../session'

export type ContentResult =
  | { ok: true; id?: number; updatedAt?: string; status?: string; slug?: string; message?: string }
  | { ok: false; error: string; conflict?: boolean }

type Doc = Record<string, unknown> & { id: number; updatedAt: string }

function failure(error: unknown): ContentResult {
  const value = error as { message?: unknown }
  const message =
    typeof value?.message === 'string' && value.message.trim()
      ? value.message
      : 'The operation could not be completed. Try again.'
  return { ok: false, error: message }
}

function text(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

function revalidateNotice(id?: number) {
  revalidatePath('/staff')
  revalidatePath('/staff/announcements')
  revalidatePath('/announcements')
  if (id) {
    revalidatePath('/staff/announcements/' + id)
    revalidatePath('/staff/review/announcements/' + id)
  }
}

async function load(
  collection: string,
  id: number,
  user: Parameters<typeof canEditContent>[0] & object,
  draft: boolean,
  depth = 0,
) {
  const staff = await session()
  if (!staff) return null
  try {
    const doc = await staff.payload.findByID({
      collection: collection as CollectionSlug,
      id,
      user: user as never,
      overrideAccess: false,
      depth,
      draft,
      disableErrors: true,
    })
    return (doc as unknown as Doc) ?? null
  } catch {
    return null
  }
}

type NoticeValues = {
  title: string
  excerpt: string
  body?: string
  publishedAt?: string | null
  expiresAt?: string | null
  pinned: boolean
  priority: number
  attachment?: number | null
}

function noticeData(values: Partial<NoticeValues>) {
  const data: Record<string, unknown> = {}
  if ('title' in values) data.title = text(values.title, 180)
  if ('excerpt' in values) data.excerpt = text(values.excerpt, 600)
  if ('body' in values) {
    // The public page renders `body` as rich text. Store the plain paragraphs
    // as a minimal Lexical document so the public renderer receives real nodes
    // rather than a string it cannot read.
    const paragraphs = String(values.body ?? '')
      .split(/\n{2,}/)
      .map((entry) => entry.trim())
      .filter(Boolean)
    data.body = paragraphs.length
      ? {
          root: {
            type: 'root',
            format: '',
            indent: 0,
            version: 1,
            direction: 'ltr',
            children: paragraphs.map((paragraph) => ({
              type: 'paragraph',
              format: '',
              indent: 0,
              version: 1,
              direction: 'ltr',
              children: [
                {
                  type: 'text',
                  detail: 0,
                  format: 0,
                  mode: 'normal',
                  style: '',
                  text: paragraph,
                  version: 1,
                },
              ],
            })),
          },
        }
      : null
  }
  if ('publishedAt' in values) {
    data.publishedAt = values.publishedAt ? new Date(values.publishedAt).toISOString() : null
  }
  if ('expiresAt' in values) {
    data.expiresAt = values.expiresAt ? new Date(values.expiresAt).toISOString() : null
  }
  if ('pinned' in values) data.pinned = values.pinned === true
  if ('priority' in values) {
    const priority = Number(values.priority)
    data.priority = Number.isFinite(priority) ? Math.trunc(priority) : 0
  }
  if ('attachment' in values) data.attachment = values.attachment ?? null
  return data
}

/** Reject an expiry that is not after the publish date, before the API does. */
function validateDates(data: Record<string, unknown>): string | null {
  const published = data.publishedAt as string | null | undefined
  const expires = data.expiresAt as string | null | undefined
  if (!published || !expires) return null
  if (new Date(expires) <= new Date(published)) {
    return 'The expiry date must be after the publish date.'
  }
  return null
}

export async function createAnnouncement(input: { values: NoticeValues }): Promise<ContentResult> {
  const staff = await session()
  if (!staff) return { ok: false, error: 'Your session has expired. Sign in again.' }
  const { payload, user } = staff
  if (!canEditContent(user)) return { ok: false, error: 'Your role cannot create notices.' }
  const data = noticeData(input.values)
  if (!data.title) return { ok: false, error: 'Add a title for the notice.' }
  if (!data.excerpt) return { ok: false, error: 'Add a short summary for the public list.' }
  const dateError = validateDates(data)
  if (dateError) return { ok: false, error: dateError }

  const slug = slugify(String(data.title))
  if (!slug) return { ok: false, error: 'The title does not produce a usable web address.' }

  try {
    const existing = await payload.find({
      collection: 'announcements',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 0,
      user,
      overrideAccess: false,
    })
    if (existing.totalDocs) {
      return {
        ok: false,
        error: 'A notice with this title already exists. Adjust the title slightly.',
      }
    }
    const created = await payload.create({
      collection: 'announcements',
      draft: true,
      data: { ...data, slug, workflowStatus: 'draft' },
      user,
      overrideAccess: false,
    })
    revalidateNotice(created.id)
    return {
      ok: true,
      id: created.id,
      updatedAt: created.updatedAt,
      slug,
      status: created.workflowStatus,
      message: 'Draft created.',
    }
  } catch (error) {
    return failure(error)
  }
}

export async function saveAnnouncement(input: {
  id: number
  updatedAt?: string
  values: NoticeValues
}): Promise<ContentResult> {
  const staff = await session()
  if (!staff) return { ok: false, error: 'Your session has expired. Sign in again.' }
  const { payload, user } = staff
  if (!canEditContent(user)) return { ok: false, error: 'Your role cannot edit notices.' }
  const current = await load('announcements', input.id, user, true)
  if (!current) return { ok: false, error: 'This notice was not found or you cannot edit it.' }
  if (input.updatedAt && current.updatedAt !== input.updatedAt) {
    return {
      ok: false,
      conflict: true,
      error: 'Another person saved a newer version. Reload the notice before saving.',
    }
  }
  const data = noticeData(input.values)
  if (!data.title) return { ok: false, error: 'Add a title for the notice.' }
  if (!data.excerpt) return { ok: false, error: 'Add a short summary for the public list.' }
  const dateError = validateDates({ ...current, ...data })
  if (dateError) return { ok: false, error: dateError }

  try {
    const updated = await payload.update({
      collection: 'announcements',
      id: input.id,
      data,
      draft: true,
      user,
      overrideAccess: false,
    })
    revalidateNotice(input.id)
    return {
      ok: true,
      id: updated.id,
      updatedAt: updated.updatedAt,
      status: updated.workflowStatus,
      message:
        current.workflowStatus === 'published'
          ? 'Draft revision saved. The public notice is unchanged until a publisher approves it.'
          : 'Draft saved.',
    }
  } catch (error) {
    return failure(error)
  }
}

/**
 * Move a notice through its workflow. Publication goes through the same
 * transition rules the server enforces, with an explicit reason shown to the
 * user when the move is not allowed from the current status.
 */
export async function setAnnouncementStatus(input: {
  id: number
  next: WorkflowStatus
  note?: string
  updatedAt?: string
}): Promise<ContentResult> {
  const staff = await session()
  if (!staff) return { ok: false, error: 'Your session has expired. Sign in again.' }
  const { payload, user } = staff
  if (!canEditContent(user) && !canPublish(user)) {
    return { ok: false, error: 'Your role cannot change a notice status.' }
  }
  const current = await load('announcements', input.id, user, true)
  if (!current) return { ok: false, error: 'This notice was not found or you cannot edit it.' }
  if (input.updatedAt && current.updatedAt !== input.updatedAt) {
    return {
      ok: false,
      conflict: true,
      error: 'The notice changed in another tab. Reload before changing its status.',
    }
  }
  const status = isWorkflowStatus(current.workflowStatus) ? current.workflowStatus : 'draft'
  if (!canTransition(user.role, status, input.next)) {
    return {
      ok: false,
      error:
        'Only a publisher or administrator can ' +
        (input.next === 'published'
          ? 'publish'
          : input.next === 'rejected'
            ? 'return'
            : 'archive') +
        ' this notice.',
    }
  }
  if (input.next === 'rejected') {
    const note = text(input.note, 1000)
    if (note.length < 5) {
      return {
        ok: false,
        error: 'Add a reason of at least five characters for returning this notice.',
      }
    }
  }
  const publish = input.next === 'published'
  const keepLive = publish || input.next === 'archived'
  try {
    const updated = await payload.update({
      collection: 'announcements',
      id: input.id,
      data: {
        workflowStatus: input.next,
        _status: keepLive ? 'published' : 'draft',
        ...(input.next === 'rejected' ? { reviewNote: text(input.note, 1000) } : {}),
        ...(publish || input.next === 'in_review' ? { reviewNote: null } : {}),
      },
      ...(publish || input.next === 'archived' ? {} : { draft: true }),
      user,
      overrideAccess: false,
    })
    revalidateNotice(input.id)
    const messages: Record<string, string> = {
      in_review: 'Sent for approval. A publisher will review it.',
      published: 'Published. The public page now shows the approved version.',
      rejected: 'Returned with your note. The author can correct it and resubmit.',
      archived: 'Archived and removed from the public site.',
    }
    return {
      ok: true,
      id: updated.id,
      updatedAt: updated.updatedAt,
      status: input.next,
      message: messages[input.next] ?? 'Status updated.',
    }
  } catch (error) {
    return failure(error)
  }
}

export async function deleteAnnouncement(input: { id: number }): Promise<ContentResult> {
  const staff = await session()
  if (!staff) return { ok: false, error: 'Your session has expired. Sign in again.' }
  const { payload, user } = staff
  if (!canManageUsers(user)) {
    return { ok: false, error: 'Only a technical administrator can permanently delete a notice.' }
  }
  try {
    await payload.delete({ collection: 'announcements', id: input.id, user, overrideAccess: false })
    revalidateNotice()
    return { ok: true, message: 'Notice permanently deleted.' }
  } catch (error) {
    return failure(error)
  }
}
