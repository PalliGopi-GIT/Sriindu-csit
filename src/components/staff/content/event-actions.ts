'use server'

import { revalidatePath } from 'next/cache'

import { canEditContent, canPublish } from '@/lib/roles'
import { canTransition, isWorkflowStatus, type WorkflowStatus } from '@/lib/workflow'
import { slugify } from './slug'
import { session } from '../session'

export type EventResult =
  | { ok: true; id?: number; updatedAt?: string; status?: string; slug?: string; message?: string }
  | { ok: false; error: string; conflict?: boolean }

type Doc = Record<string, unknown> & { id: number; updatedAt: string }

function failure(error: unknown): EventResult {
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

export type EventValues = {
  title: string
  description: string
  academicYear: string
  category: 'academic' | 'cultural' | 'technical' | 'sports' | 'other'
  startDate: string
  endDate: string | null
  cover: number | null
}

const CATEGORIES = ['academic', 'cultural', 'technical', 'sports', 'other'] as const

function eventData(values: Partial<EventValues>) {
  const data: Record<string, unknown> = {}
  if ('title' in values) data.title = text(values.title, 180)
  if ('description' in values) data.description = text(values.description, 2000) || null
  if ('academicYear' in values) data.academicYear = text(values.academicYear, 20)
  if ('category' in values) {
    data.category = CATEGORIES.includes(values.category as never) ? values.category : 'other'
  }
  if ('startDate' in values) {
    data.startDate = values.startDate ? new Date(values.startDate).toISOString() : null
  }
  if ('endDate' in values) {
    data.endDate = values.endDate ? new Date(values.endDate).toISOString() : null
  }
  if ('cover' in values) data.cover = values.cover ?? null
  return data
}

function validate(data: Record<string, unknown>): string | null {
  if (!data.title) return 'Add a title for the event.'
  if (!data.academicYear) return 'Choose the academic year for this event.'
  if (!data.startDate) return 'Add the date the event starts.'
  const start = data.startDate as string
  const end = data.endDate as string | null | undefined
  if (end && new Date(end) < new Date(start)) {
    return 'The end date must be on or after the start date.'
  }
  return null
}

function revalidateEvent(id?: number) {
  revalidatePath('/staff')
  revalidatePath('/staff/events')
  revalidatePath('/events')
  if (id) {
    revalidatePath('/staff/events/' + id)
    revalidatePath('/staff/review/events/' + id)
  }
}

export async function createEvent(input: { values: EventValues }): Promise<EventResult> {
  const staff = await session()
  if (!staff) return { ok: false, error: 'Your session has expired. Sign in again.' }
  const { payload, user } = staff
  if (!canEditContent(user)) return { ok: false, error: 'Your role cannot create events.' }
  const data = eventData(input.values)
  const problem = validate(data)
  if (problem) return { ok: false, error: problem }
  const slug = slugify(String(data.title))
  if (!slug) return { ok: false, error: 'The title does not produce a usable web address.' }

  try {
    const clash = await payload.find({
      collection: 'events',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 0,
      user,
      overrideAccess: false,
    })
    if (clash.totalDocs) {
      return {
        ok: false,
        error: 'An event with this title already exists. Adjust the title slightly.',
      }
    }
    const created = await payload.create({
      collection: 'events',
      draft: true,
      data: { ...data, slug, workflowStatus: 'draft' },
      user,
      overrideAccess: false,
    })
    revalidateEvent(created.id)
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

export async function saveEvent(input: {
  id: number
  updatedAt?: string
  values: EventValues
}): Promise<EventResult> {
  const staff = await session()
  if (!staff) return { ok: false, error: 'Your session has expired. Sign in again.' }
  const { payload, user } = staff
  if (!canEditContent(user)) return { ok: false, error: 'Your role cannot edit events.' }
  let current: Doc | null = null
  try {
    current = (await payload.findByID({
      collection: 'events',
      id: input.id,
      user,
      overrideAccess: false,
      depth: 0,
      draft: true,
      disableErrors: true,
    })) as unknown as Doc | null
  } catch {
    current = null
  }
  if (!current) return { ok: false, error: 'This event was not found or you cannot edit it.' }
  if (input.updatedAt && current.updatedAt !== input.updatedAt) {
    return {
      ok: false,
      conflict: true,
      error: 'Another person saved a newer version. Reload the event before saving.',
    }
  }
  const data = eventData(input.values)
  const problem = validate(data)
  if (problem) return { ok: false, error: problem }
  try {
    const updated = await payload.update({
      collection: 'events',
      id: input.id,
      data,
      draft: true,
      user,
      overrideAccess: false,
    })
    revalidateEvent(input.id)
    return {
      ok: true,
      id: updated.id,
      updatedAt: updated.updatedAt,
      status: updated.workflowStatus,
      message:
        current.workflowStatus === 'published'
          ? 'Draft revision saved. The public event is unchanged until a publisher approves it.'
          : 'Draft saved.',
    }
  } catch (error) {
    return failure(error)
  }
}

export async function setEventStatus(input: {
  id: number
  next: WorkflowStatus
  note?: string
  updatedAt?: string
}): Promise<EventResult> {
  const staff = await session()
  if (!staff) return { ok: false, error: 'Your session has expired. Sign in again.' }
  const { payload, user } = staff
  if (!canEditContent(user) && !canPublish(user)) {
    return { ok: false, error: 'Your role cannot change an event status.' }
  }
  let current: Doc | null = null
  try {
    current = (await payload.findByID({
      collection: 'events',
      id: input.id,
      user,
      overrideAccess: false,
      depth: 0,
      draft: true,
      disableErrors: true,
    })) as unknown as Doc | null
  } catch {
    current = null
  }
  if (!current) return { ok: false, error: 'This event was not found or you cannot edit it.' }
  if (input.updatedAt && current.updatedAt !== input.updatedAt) {
    return {
      ok: false,
      conflict: true,
      error: 'The event changed in another tab. Reload before changing its status.',
    }
  }
  const status = isWorkflowStatus(current.workflowStatus) ? current.workflowStatus : 'draft'
  if (!canTransition(user.role, status, input.next)) {
    return { ok: false, error: 'Only a publisher or administrator can make that change.' }
  }
  const publish = input.next === 'published'
  try {
    const updated = (await payload.update({
      collection: 'events',
      id: input.id,
      data: {
        workflowStatus: input.next,
        _status: publish || input.next === 'archived' ? 'published' : 'draft',
        ...(input.next === 'rejected' ? { reviewNote: text(input.note, 1000) } : {}),
        ...(publish || input.next === 'in_review' ? { reviewNote: null } : {}),
      },
      ...(publish || input.next === 'archived' ? {} : { draft: true }),
      user,
      overrideAccess: false,
    })) as unknown as Doc
    revalidateEvent(input.id)
    return {
      ok: true,
      id: updated.id,
      updatedAt: updated.updatedAt,
      status: input.next,
      message:
        input.next === 'published'
          ? 'Published. The public events page now shows the approved version.'
          : input.next === 'in_review'
            ? 'Sent for approval. A publisher will review it.'
            : input.next === 'archived'
              ? 'Archived and removed from the public site.'
              : 'Returned with your note.',
    }
  } catch (error) {
    return failure(error)
  }
}
