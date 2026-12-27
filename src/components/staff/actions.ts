'use server'

import { revalidatePath } from 'next/cache'

import { canPublish, canUploadMedia, hasRole } from '@/lib/roles'
import type { Media } from '@/payload-types'
import { session } from './session'

export type ActionResult =
  | { ok: true; id?: number | string; message?: string; updatedAt?: string }
  | { ok: false; error: string; conflict?: boolean }

function failure(error: unknown): ActionResult {
  const value = error as { message?: string; status?: number }
  const message =
    typeof value?.message === 'string' && value.message.trim()
      ? value.message
      : 'The operation could not be completed. Try again.'
  return { ok: false, error: message }
}

function revalidateMedia(id?: number | string) {
  revalidatePath('/staff/media')
  revalidatePath('/staff/media/review')
  if (id !== undefined) revalidatePath('/staff/media/' + String(id))
}

const EDITABLE_MEDIA_FIELDS = [
  'alt',
  'caption',
  'credit',
  'copyright',
  'consentNotes',
  'academicYear',
  'durationSeconds',
  'captionsNote',
  'poster',
] as const

const PUBLISHER_MEDIA_FIELDS = ['consentStatus', 'visibility'] as const

function optionalText(value: unknown, max: number): string | null | undefined {
  if (value === undefined) return undefined
  if (value === null) return null
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed ? trimmed.slice(0, max) : null
}

export async function saveMedia(input: {
  id: number | string
  updatedAt?: string
  data: Record<string, unknown>
}): Promise<ActionResult> {
  const staff = await session()
  if (!staff) return { ok: false, error: 'Your session has expired. Sign in again.' }
  const { payload, user } = staff
  if (!canUploadMedia(user)) {
    return { ok: false, error: 'Your role cannot change media.' }
  }
  try {
    const current = await payload.findByID({
      collection: 'media',
      id: input.id,
      user,
      overrideAccess: false,
      depth: 0,
    })
    if (input.updatedAt && current.updatedAt !== input.updatedAt) {
      return {
        ok: false,
        conflict: true,
        error: 'This file was changed in another tab or by another person. Reload before saving.',
      }
    }

    const data: Record<string, unknown> = {}
    for (const field of EDITABLE_MEDIA_FIELDS) {
      if (!(field in input.data)) continue
      const value = input.data[field]
      if (field === 'alt') {
        const alt = optionalText(value, 300)
        if (!alt) return { ok: false, error: 'Alt text is required.' }
        data.alt = alt
      } else if (field === 'consentNotes') {
        data.consentNotes = optionalText(value, 1000) ?? null
      } else if (field === 'academicYear') {
        data.academicYear = optionalText(value, 20) ?? null
      } else if (field === 'captionsNote') {
        data.captionsNote = optionalText(value, 500) ?? null
      } else if (field === 'poster') {
        data.poster = value === null || value === '' ? null : Number(value)
      } else if (field === 'durationSeconds') {
        if (value === null || value === '' || value === undefined) data.durationSeconds = null
        else {
          const seconds = Number(value)
          if (!Number.isFinite(seconds) || seconds < 0) {
            return { ok: false, error: 'Running time must be a positive number of seconds.' }
          }
          data.durationSeconds = Math.round(seconds)
        }
      } else {
        data[field] = optionalText(value, 300) ?? null
      }
    }

    if (canPublish(user)) {
      for (const field of PUBLISHER_MEDIA_FIELDS) {
        if (field in input.data) data[field] = input.data[field]
      }
    }

    const updated = await payload.update({
      collection: 'media',
      id: input.id,
      data: data as Partial<Media>,
      user,
      overrideAccess: false,
    })
    revalidateMedia(input.id)
    return {
      ok: true,
      id: updated.id,
      updatedAt: updated.updatedAt,
      message: 'File details saved.',
    }
  } catch (error) {
    return failure(error)
  }
}

export async function bulkApproveMedia(input: { ids: Array<number | string> }): Promise<{
  ok: boolean
  approved: number
  failed: Array<{ id: number | string; error: string }>
  error?: string
}> {
  const staff = await session()
  if (!staff) return { ok: false, approved: 0, failed: [], error: 'Your session has expired.' }
  const { payload, user } = staff
  if (!canPublish(user)) {
    return {
      ok: false,
      approved: 0,
      failed: [],
      error: 'Only a publisher or administrator can approve media.',
    }
  }
  const ids = [...new Set(input.ids)].slice(0, 100)
  if (!ids.length) return { ok: false, approved: 0, failed: [], error: 'Select at least one file.' }

  const failed: Array<{ id: number | string; error: string }> = []
  let approved = 0
  for (const id of ids) {
    try {
      await payload.update({
        collection: 'media',
        id,
        data: { consentStatus: 'approved', visibility: 'public' },
        user,
        overrideAccess: false,
      })
      approved += 1
      revalidateMedia(id)
    } catch (error) {
      const value = error as { message?: string }
      failed.push({
        id,
        error: value?.message?.trim() || 'This file could not be approved and remains pending.',
      })
    }
  }
  revalidateMedia()
  return { ok: failed.length === 0, approved, failed }
}

export async function deleteMedia(input: { id: number | string }): Promise<ActionResult> {
  const staff = await session()
  if (!staff) return { ok: false, error: 'Your session has expired. Sign in again.' }
  const { payload, user } = staff
  if (!hasRole(user, 'admin')) {
    return { ok: false, error: 'Only a technical administrator can permanently delete files.' }
  }
  try {
    await payload.delete({ collection: 'media', id: input.id, user, overrideAccess: false })
    revalidateMedia(input.id)
    return { ok: true, message: 'File permanently deleted.' }
  } catch (error) {
    return failure(error)
  }
}
