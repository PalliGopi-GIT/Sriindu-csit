'use server'

import { revalidatePath } from 'next/cache'

import { canPublish, isReadOnlyViewer } from '@/lib/roles'
import { canTransition, isWorkflowStatus, type WorkflowStatus } from '@/lib/workflow'
import { session } from '../session'

export type ProfileResult =
  | { ok: true; id?: number; updatedAt?: string; status?: string; message?: string }
  | { ok: false; error: string; conflict?: boolean }

type FacultyDoc = Record<string, unknown> & { id: number; updatedAt: string }

function failure(error: unknown): ProfileResult {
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

export type ProfileValues = {
  name: string
  designation: string
  qualifications: string
  specialization: string
  bio: string
  joinedOn: string
  photo: number | null
}

/** The profile owned by the signed-in user, if a publisher has linked one. */
export async function loadMyFacultyProfile(): Promise<FacultyDoc | null> {
  const staff = await session()
  if (!staff) return null
  const { payload, user } = staff
  if (isReadOnlyViewer(user)) return null
  try {
    const found = await payload.find({
      collection: 'faculty',
      where: { user: { equals: user.id } },
      limit: 1,
      depth: 0,
      draft: true,
      user,
      overrideAccess: false,
    })
    return (found.docs[0] as unknown as FacultyDoc) ?? null
  } catch {
    return null
  }
}

function revalidateProfile(id?: number) {
  revalidatePath('/staff')
  revalidatePath('/staff/profile')
  revalidatePath('/faculty')
  if (id) {
    revalidatePath('/staff/review/faculty/' + id)
    revalidatePath('/staff/profile?status=' + String(id))
  }
}

export async function saveMyProfile(input: {
  id: number
  updatedAt?: string
  values: ProfileValues
}): Promise<ProfileResult> {
  const staff = await session()
  if (!staff) return { ok: false, error: 'Your session has expired. Sign in again.' }
  const { payload, user } = staff
  if (isReadOnlyViewer(user)) {
    return { ok: false, error: 'Your role cannot edit profiles.' }
  }

  let current: FacultyDoc | null = null
  try {
    current = (await payload.findByID({
      collection: 'faculty',
      id: input.id,
      user,
      overrideAccess: false,
      depth: 0,
      draft: true,
      disableErrors: true,
    })) as unknown as FacultyDoc | null
  } catch {
    current = null
  }
  if (!current) return { ok: false, error: 'This profile was not found or you cannot edit it.' }

  // A profile may only be edited by the account it is linked to. A publisher
  // editing someone else's profile goes through the native CMS or AD-5 screens.
  const owner = current.user
  const ownerId = owner && typeof owner === 'object' ? (owner as { id: number | string }).id : owner
  if (String(ownerId ?? '') !== String(user.id)) {
    return { ok: false, error: 'This profile belongs to another staff member.' }
  }

  if (input.updatedAt && current.updatedAt !== input.updatedAt) {
    return {
      ok: false,
      conflict: true,
      error: 'Another person saved a newer version. Reload your profile before saving.',
    }
  }

  const values = input.values
  if (!text(values.name, 160)) return { ok: false, error: 'Your name is required.' }
  if (!text(values.designation, 160)) return { ok: false, error: 'Your designation is required.' }

  // Only fields the staff member owns are written. Verification status, the
  // email approval flag and the account link stay with a publisher.
  const data = {
    name: text(values.name, 160),
    designation: text(values.designation, 160),
    qualifications: text(values.qualifications, 300) || null,
    specialization: text(values.specialization, 300) || null,
    bio: text(values.bio, 2000) || null,
    joinedOn: values.joinedOn ? new Date(values.joinedOn).toISOString() : null,
    photo: values.photo ?? null,
  }

  try {
    const updated = await payload.update({
      collection: 'faculty',
      id: input.id,
      data,
      draft: true,
      user,
      overrideAccess: false,
    })
    revalidateProfile(input.id)
    return {
      ok: true,
      id: updated.id,
      updatedAt: updated.updatedAt,
      status: updated.workflowStatus,
      message:
        current.workflowStatus === 'published'
          ? 'Draft revision saved. The public profile is unchanged until a publisher approves it.'
          : 'Profile draft saved.',
    }
  } catch (error) {
    return failure(error)
  }
}

export async function submitMyProfile(input: {
  id: number
  updatedAt?: string
}): Promise<ProfileResult> {
  const staff = await session()
  if (!staff) return { ok: false, error: 'Your session has expired. Sign in again.' }
  const { payload, user } = staff
  if (isReadOnlyViewer(user)) {
    return { ok: false, error: 'Your role cannot submit profiles.' }
  }

  let current: FacultyDoc | null = null
  try {
    current = (await payload.findByID({
      collection: 'faculty',
      id: input.id,
      user,
      overrideAccess: false,
      depth: 0,
      draft: true,
      disableErrors: true,
    })) as unknown as FacultyDoc | null
  } catch {
    current = null
  }
  if (!current) return { ok: false, error: 'This profile was not found.' }
  const owner = current.user
  const ownerId = owner && typeof owner === 'object' ? (owner as { id: number | string }).id : owner
  if (String(ownerId ?? '') !== String(user.id)) {
    return { ok: false, error: 'This profile belongs to another staff member.' }
  }
  if (input.updatedAt && current.updatedAt !== input.updatedAt) {
    return {
      ok: false,
      conflict: true,
      error: 'Another person saved a newer version. Reload your profile before submitting.',
    }
  }
  const status = isWorkflowStatus(current.workflowStatus) ? current.workflowStatus : 'draft'
  if (status === 'published') {
    return {
      ok: false,
      error: 'Save your change as a draft revision first, then send the revision for approval.',
    }
  }
  if (status === 'in_review') {
    return {
      ok: true,
      id: current.id,
      updatedAt: current.updatedAt,
      status,
      message: 'Your profile is already waiting for a publisher.',
    }
  }
  if (!canTransition(user.role, status, 'in_review')) {
    return { ok: false, error: 'Your role cannot submit this profile.' }
  }
  try {
    const updated = await payload.update({
      collection: 'faculty',
      id: input.id,
      data: { workflowStatus: 'in_review', reviewNote: null },
      draft: true,
      user,
      overrideAccess: false,
    })
    revalidateProfile(input.id)
    return {
      ok: true,
      id: updated.id,
      updatedAt: updated.updatedAt,
      status: 'in_review',
      message: 'Sent for approval. A publisher will check and publish it.',
    }
  } catch (error) {
    return failure(error)
  }
}

/** Publishers may verify and publish a faculty profile from the portal. */
export async function publishMyProfile(input: {
  id: number
  updatedAt?: string
  markVerified?: boolean
}): Promise<ProfileResult> {
  const staff = await session()
  if (!staff) return { ok: false, error: 'Your session has expired. Sign in again.' }
  const { payload, user } = staff
  if (!canPublish(user)) {
    return { ok: false, error: 'Only a publisher or administrator can publish a profile.' }
  }
  let current: FacultyDoc | null = null
  try {
    current = (await payload.findByID({
      collection: 'faculty',
      id: input.id,
      user,
      overrideAccess: false,
      depth: 0,
      draft: true,
      disableErrors: true,
    })) as unknown as FacultyDoc | null
  } catch {
    current = null
  }
  if (!current) return { ok: false, error: 'This profile was not found.' }
  if (input.updatedAt && current.updatedAt !== input.updatedAt) {
    return {
      ok: false,
      conflict: true,
      error: 'The profile changed in another tab. Reload before publishing.',
    }
  }
  if (current.verificationStatus !== 'verified' && !input.markVerified) {
    return {
      ok: false,
      error:
        'Confirm that the qualifications and designation are verified before publishing this profile.',
    }
  }
  const data: Record<string, unknown> = {
    workflowStatus: 'published',
    _status: 'published',
    reviewNote: null,
  }
  if (input.markVerified) data.verificationStatus = 'verified'
  try {
    const updated = await payload.update({
      collection: 'faculty',
      id: input.id,
      data,
      user,
      overrideAccess: false,
    })
    revalidateProfile(input.id)
    return {
      ok: true,
      id: updated.id,
      updatedAt: updated.updatedAt,
      status: 'published',
      message: 'Published. The public faculty page now shows the approved profile.',
    }
  } catch (error) {
    return failure(error)
  }
}

export type { WorkflowStatus }
