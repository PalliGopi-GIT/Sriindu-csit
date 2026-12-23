'use server'

import { revalidatePath } from 'next/cache'
import type { CollectionSlug, Payload } from 'payload'

import { canEditContent, canPublish } from '@/lib/roles'
import type { Media, User } from '@/payload-types'
import { canTransition, isWorkflowCollection, isWorkflowStatus } from '@/lib/workflow'
import { session } from '../session'
import { loadAlbumMedia } from './album-data'
import {
  ALBUM_CATEGORIES,
  idOf,
  type AlbumCategory,
  type AlbumFormValues,
  type AlbumPhoto,
  type AlbumVideoEntry,
} from './album-types'

export type AlbumActionResult =
  | {
      ok: true
      id?: number
      updatedAt?: string
      status?: string
      message?: string
    }
  | { ok: false; error: string; conflict?: boolean }

type Doc = Record<string, unknown> & {
  id: number
  updatedAt: string
  workflowStatus?: string
  publishedAt?: string | null
  title?: string
  slug?: string
}

function failure(error: unknown): AlbumActionResult {
  const value = error as { message?: unknown; status?: unknown }
  const message =
    typeof value?.message === 'string' && value.message.trim()
      ? value.message
      : 'The operation could not be completed. Try again.'
  return { ok: false, error: message }
}

function text(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

function optional(value: unknown, max: number): string | null {
  const trimmed = text(value, max)
  return trimmed || null
}

function categoryOf(value: unknown): AlbumCategory {
  return ALBUM_CATEGORIES.some((entry) => entry.value === value)
    ? (value as AlbumCategory)
    : 'other'
}

function eventIdOf(value: unknown): number | null {
  const id = idOf(value as number | { id: number } | null)
  return id && Number.isInteger(id) && id > 0 ? id : null
}

function revalidateAlbum(id?: number) {
  revalidatePath('/staff')
  revalidatePath('/staff/albums')
  revalidatePath('/staff/media/review')
  revalidatePath('/gallery')
  if (id) {
    revalidatePath('/staff/albums/' + id)
    revalidatePath('/staff/review/gallery-albums/' + id)
  }
}

function revalidateReview(collection: string, id?: number | string) {
  revalidatePath('/staff')
  revalidatePath('/staff/review')
  if (id !== undefined) revalidatePath('/staff/review/' + collection + '/' + String(id))
}

async function findDoc(
  payload: Payload,
  collection: string,
  id: number,
  user: User,
  draft: boolean,
  depth = 0,
): Promise<Doc | null> {
  try {
    const doc = await payload.findByID({
      collection: collection as CollectionSlug,
      id,
      user,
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

function albumValues(input: Partial<AlbumFormValues>) {
  const values: Record<string, unknown> = {}
  if ('title' in input) values.title = text(input.title, 140)
  if ('description' in input) values.description = optional(input.description, 2000)
  if ('academicYear' in input) values.academicYear = optional(input.academicYear, 20)
  if ('category' in input) values.category = categoryOf(input.category)
  if ('eventId' in input) values.event = eventIdOf(input.eventId)
  if ('listOnCampusGallery' in input)
    values.listOnCampusGallery = input.listOnCampusGallery !== false
  return values
}

export async function createAlbum(input: {
  values: AlbumFormValues
}): Promise<AlbumActionResult & { slug?: string }> {
  const staff = await session()
  if (!staff) return { ok: false, error: 'Your session has expired. Sign in again.' }
  const { payload, user } = staff
  if (!canEditContent(user)) {
    return { ok: false, error: 'Your role cannot create gallery albums.' }
  }
  const values = albumValues(input.values)
  if (!values.title) return { ok: false, error: 'Add a title for the album.' }

  try {
    const created = await payload.create({
      collection: 'gallery-albums',
      draft: true,
      data: {
        ...values,
        // The form starts this on, as the plan requires; the checkbox can turn
        // it off before the draft is created.
        listOnCampusGallery: input.values.listOnCampusGallery !== false,
        workflowStatus: 'draft',
      },
      user,
      overrideAccess: false,
    })
    revalidateAlbum(created.id)
    return {
      ok: true,
      id: created.id,
      updatedAt: created.updatedAt,
      status: created.workflowStatus,
      slug: created.slug,
      message: 'Draft created.',
    }
  } catch (error) {
    return failure(error)
  }
}

export async function saveAlbumDetails(input: {
  id: number
  updatedAt?: string
  values: AlbumFormValues
}): Promise<AlbumActionResult> {
  const staff = await session()
  if (!staff) return { ok: false, error: 'Your session has expired. Sign in again.' }
  const { payload, user } = staff
  if (!canEditContent(user)) {
    return { ok: false, error: 'Your role cannot edit gallery albums.' }
  }
  const current = await findDoc(payload, 'gallery-albums', input.id, user, true)
  if (!current) return { ok: false, error: 'This album was not found or you cannot edit it.' }
  if (input.updatedAt && current.updatedAt !== input.updatedAt) {
    return {
      ok: false,
      conflict: true,
      error: 'Another person saved a newer version. Reload the album before saving.',
    }
  }
  const values = albumValues(input.values)
  if (!values.title) return { ok: false, error: 'Add a title for the album.' }

  try {
    // A published album is never overwritten here: saving with `draft: true`
    // stores a revision while the live version keeps serving visitors.
    const updated = await payload.update({
      collection: 'gallery-albums',
      id: input.id,
      data: values,
      draft: true,
      user,
      overrideAccess: false,
    })
    revalidateAlbum(input.id)
    return {
      ok: true,
      id: updated.id,
      updatedAt: updated.updatedAt,
      status: updated.workflowStatus,
      message:
        current.publishedAt && current.workflowStatus === 'published'
          ? 'Draft revision saved. The public album is unchanged until a publisher approves it.'
          : 'Draft saved.',
    }
  } catch (error) {
    return failure(error)
  }
}

/**
 * Add selected or freshly uploaded media to the album. Images go into the
 * ordered photo array, videos into their own array, and an existing item is
 * never duplicated.
 */
export async function addMediaToAlbum(input: {
  albumId: number
  mediaIds: number[]
}): Promise<AlbumActionResult & { added?: number; skipped?: number }> {
  const staff = await session()
  if (!staff) return { ok: false, error: 'Your session has expired. Sign in again.' }
  const { payload, user } = staff
  if (!canEditContent(user)) {
    return { ok: false, error: 'Your role cannot edit gallery albums.' }
  }
  const ids = [...new Set(input.mediaIds)]
    .filter((id) => Number.isInteger(id) && id > 0)
    .slice(0, 30)
  if (!ids.length) return { ok: false, error: 'Select at least one photo or video.' }

  const current = await findDoc(payload, 'gallery-albums', input.albumId, user, true)
  if (!current) return { ok: false, error: 'This album was not found or you cannot edit it.' }

  const mediaResult = await payload.find({
    collection: 'media',
    where: { id: { in: ids } },
    limit: ids.length,
    depth: 0,
    user,
    overrideAccess: false,
  })
  const mediaById = new Map((mediaResult.docs as Media[]).map((media) => [media.id, media]))
  const photos = [...((current.items as GalleryItems | null | undefined) ?? [])]
  const videos = [...((current.videos as GalleryVideos | null | undefined) ?? [])]
  const existing = new Set<number>([
    ...photos.map((entry) => idOf(entry.image)).filter((id): id is number => id !== null),
    ...videos.map((entry) => idOf(entry.video)).filter((id): id is number => id !== null),
  ])
  let nextPhotoOrder = photos.reduce((max, entry) => Math.max(max, entry.order ?? 0), -1) + 1
  let nextVideoOrder = videos.reduce((max, entry) => Math.max(max, entry.order ?? 0), -1) + 1
  let added = 0
  let skipped = 0

  for (const id of ids) {
    const media = mediaById.get(id)
    if (!media || existing.has(id)) {
      skipped += 1
      continue
    }
    if (media.mimeType?.startsWith('image/')) {
      photos.push({ image: id, order: nextPhotoOrder++, caption: null, credit: null })
      existing.add(id)
      added += 1
    } else if (media.mimeType?.startsWith('video/')) {
      videos.push({ video: id, order: nextVideoOrder++, title: null, caption: null })
      existing.add(id)
      added += 1
    } else {
      skipped += 1
    }
  }
  if (!added) {
    return {
      ok: true,
      added: 0,
      skipped,
      id: input.albumId,
      message: skipped
        ? 'Those files are already in this album or are not photos or videos.'
        : 'Nothing to add.',
    }
  }

  try {
    const updated = await payload.update({
      collection: 'gallery-albums',
      id: input.albumId,
      data: {
        items: photos.map((entry) => ({
          ...(entry.id ? { id: entry.id } : {}),
          image: idOf(entry.image) ?? undefined,
          caption: entry.caption ?? null,
          credit: entry.credit ?? null,
          order: entry.order ?? 0,
        })),
        videos: videos.map((entry) => ({
          ...(entry.id ? { id: entry.id } : {}),
          video: idOf(entry.video) ?? undefined,
          title: entry.title ?? null,
          caption: entry.caption ?? null,
          order: entry.order ?? 0,
        })),
      },
      draft: true,
      user,
      overrideAccess: false,
    })
    revalidateAlbum(input.albumId)
    return {
      ok: true,
      added,
      skipped,
      id: updated.id,
      updatedAt: updated.updatedAt,
      message: added + ' file' + (added === 1 ? '' : 's') + ' added to the album.',
    }
  } catch (error) {
    return failure(error)
  }
}

export async function removeAlbumItem(input: {
  albumId: number
  kind: 'photo' | 'video'
  mediaId: number
  updatedAt?: string
}): Promise<AlbumActionResult> {
  const staff = await session()
  if (!staff) return { ok: false, error: 'Your session has expired. Sign in again.' }
  const { payload, user } = staff
  if (!canEditContent(user)) {
    return { ok: false, error: 'Your role cannot edit gallery albums.' }
  }
  const current = await findDoc(payload, 'gallery-albums', input.albumId, user, true)
  if (!current) return { ok: false, error: 'This album was not found or you cannot edit it.' }
  if (input.updatedAt && current.updatedAt !== input.updatedAt) {
    return {
      ok: false,
      conflict: true,
      error: 'Another person saved a newer version. Reload before removing an item.',
    }
  }
  const photos = ((current.items as GalleryItems | null | undefined) ?? []).filter(
    (entry) => idOf(entry.image) !== input.mediaId,
  )
  const videos = ((current.videos as GalleryVideos | null | undefined) ?? []).filter(
    (entry) => idOf(entry.video) !== input.mediaId,
  )
  const cover = idOf(current.cover as number | { id: number } | null | undefined)
  try {
    const updated = await payload.update({
      collection: 'gallery-albums',
      id: input.albumId,
      data: {
        items: photos.map((entry, index) => ({
          ...(entry.id ? { id: entry.id } : {}),
          image: idOf(entry.image) ?? undefined,
          caption: entry.caption ?? null,
          credit: entry.credit ?? null,
          order: index,
        })),
        videos: videos.map((entry, index) => ({
          ...(entry.id ? { id: entry.id } : {}),
          video: idOf(entry.video) ?? undefined,
          title: entry.title ?? null,
          caption: entry.caption ?? null,
          order: index,
        })),
        ...(cover === input.mediaId ? { cover: null } : {}),
      },
      draft: true,
      user,
      overrideAccess: false,
    })
    revalidateAlbum(input.albumId)
    return {
      ok: true,
      id: updated.id,
      updatedAt: updated.updatedAt,
      message:
        'Removed from this album. The file stays in the media library and any other records that use it are unchanged.',
    }
  } catch (error) {
    return failure(error)
  }
}

export async function saveAlbumArrangement(input: {
  id: number
  updatedAt?: string
  cover: number | null
  photos: Array<Pick<AlbumPhoto, 'itemId' | 'mediaId' | 'caption' | 'credit' | 'order'>>
  videos: Array<Pick<AlbumVideoEntry, 'itemId' | 'mediaId' | 'title' | 'caption' | 'order'>>
  media: Array<{
    id: number
    alt?: string
    consentNotes?: string
    captionsNote?: string
    posterId?: number | null
  }>
}): Promise<AlbumActionResult & { mediaFailures?: Array<{ id: number; error: string }> }> {
  const staff = await session()
  if (!staff) return { ok: false, error: 'Your session has expired. Sign in again.' }
  const { payload, user } = staff
  if (!canEditContent(user)) {
    return { ok: false, error: 'Your role cannot edit gallery albums.' }
  }
  const current = await findDoc(payload, 'gallery-albums', input.id, user, true)
  if (!current) return { ok: false, error: 'This album was not found or you cannot edit it.' }
  if (input.updatedAt && current.updatedAt !== input.updatedAt) {
    return {
      ok: false,
      conflict: true,
      error: 'Another person saved a newer version. Reload the album before saving.',
    }
  }

  const ids = new Set<number>()
  for (const photo of input.photos) ids.add(photo.mediaId)
  for (const video of input.videos) ids.add(video.mediaId)
  const found = await payload.find({
    collection: 'media',
    where: { id: { in: [...ids] } },
    limit: ids.size || 1,
    depth: 0,
    user,
    overrideAccess: false,
  })
  const mediaById = new Map((found.docs as Media[]).map((media) => [media.id, media]))
  for (const photo of input.photos) {
    if (!mediaById.get(photo.mediaId)?.mimeType?.startsWith('image/')) {
      return { ok: false, error: 'One of the photos is not an image file. Reload and try again.' }
    }
  }
  for (const video of input.videos) {
    if (!mediaById.get(video.mediaId)?.mimeType?.startsWith('video/')) {
      return { ok: false, error: 'One of the videos is not a video file. Reload and try again.' }
    }
  }
  if (input.cover !== null && !input.photos.some((photo) => photo.mediaId === input.cover)) {
    return { ok: false, error: 'The cover must be one of the photos in this album.' }
  }

  const mediaFailures: Array<{ id: number; error: string }> = []
  for (const change of input.media) {
    try {
      const data: Record<string, unknown> = {}
      if (change.alt !== undefined) {
        const alt = text(change.alt, 300)
        if (!alt) {
          mediaFailures.push({ id: change.id, error: 'Alt text cannot be empty.' })
          continue
        }
        data.alt = alt
      }
      if (change.consentNotes !== undefined) data.consentNotes = optional(change.consentNotes, 1000)
      if (change.captionsNote !== undefined) data.captionsNote = optional(change.captionsNote, 500)
      if (change.posterId !== undefined) data.poster = change.posterId ?? null
      if (!Object.keys(data).length) continue
      await payload.update({
        collection: 'media',
        id: change.id,
        data: data as Partial<Media>,
        user,
        overrideAccess: false,
      })
    } catch (error) {
      const value = error as { message?: string }
      mediaFailures.push({
        id: change.id,
        error: value?.message?.trim() || 'This file could not be updated.',
      })
    }
  }

  try {
    const updated = await payload.update({
      collection: 'gallery-albums',
      id: input.id,
      data: {
        cover: input.cover,
        items: input.photos.map((photo, index) => ({
          ...(photo.itemId ? { id: photo.itemId } : {}),
          image: photo.mediaId,
          caption: optional(photo.caption, 300),
          credit: optional(photo.credit, 200),
          order: index,
        })),
        videos: input.videos.map((video, index) => ({
          ...(video.itemId ? { id: video.itemId } : {}),
          video: video.mediaId,
          title: optional(video.title, 200),
          caption: optional(video.caption, 300),
          order: index,
        })),
      },
      draft: true,
      user,
      overrideAccess: false,
    })
    revalidateAlbum(input.id)
    return {
      ok: true,
      id: updated.id,
      updatedAt: updated.updatedAt,
      message: mediaFailures.length
        ? 'Arrangement saved, but some file details could not be updated.'
        : 'Arrangement saved.',
      mediaFailures,
    }
  } catch (error) {
    return failure(error)
  }
}

export async function submitAlbum(input: {
  id: number
  updatedAt?: string
}): Promise<AlbumActionResult> {
  const staff = await session()
  if (!staff) return { ok: false, error: 'Your session has expired. Sign in again.' }
  const { payload, user } = staff
  if (!canEditContent(user)) {
    return { ok: false, error: 'Your role cannot submit gallery albums.' }
  }
  const current = await findDoc(payload, 'gallery-albums', input.id, user, true, 1)
  if (!current) return { ok: false, error: 'This album was not found or you cannot edit it.' }
  if (input.updatedAt && current.updatedAt !== input.updatedAt) {
    return {
      ok: false,
      conflict: true,
      error: 'Another person saved a newer version. Reload before submitting.',
    }
  }
  if (current.workflowStatus === 'published') {
    return {
      ok: false,
      error: 'Save your changes as a draft revision first, then submit the revision for review.',
    }
  }
  if (current.workflowStatus === 'in_review') {
    return {
      ok: true,
      id: current.id,
      status: 'in_review',
      updatedAt: current.updatedAt,
      message: 'This album is already waiting for a publisher.',
    }
  }

  const bundle = await loadAlbumMedia(payload, user, {
    title: String(current.title ?? ''),
    items: current.items as never,
    videos: current.videos as never,
    cover: current.cover as never,
    externalAlbumUrl: (current.externalAlbumUrl as string | null) ?? null,
  })
  if (!bundle.readiness.canSubmit) {
    return {
      ok: false,
      error:
        'Fix these before submitting: ' +
        bundle.readiness.blocking.map((issue) => issue.message).join(' '),
    }
  }

  try {
    const updated = await payload.update({
      collection: 'gallery-albums',
      id: input.id,
      data: { workflowStatus: 'in_review', reviewNote: null },
      draft: true,
      user,
      overrideAccess: false,
    })
    revalidateAlbum(input.id)
    return {
      ok: true,
      id: updated.id,
      updatedAt: updated.updatedAt,
      status: 'in_review',
      message: 'Submitted for review. The publisher will see the latest draft.',
    }
  } catch (error) {
    return failure(error)
  }
}

/**
 * Fields that belong to the workflow itself, not to the content being
 * published. Everything else on the latest draft is copied across when a
 * publisher approves a revision, so a changed title, body, date or array is
 * published exactly as the reviewer saw it.
 */
const PUBLISH_SYSTEM_FIELDS = new Set([
  'id',
  'createdAt',
  'updatedAt',
  '_status',
  'workflowStatus',
  'reviewNote',
  'publishedAt',
  'createdBy',
  'legacySourceId',
])

const VERIFICATION_FIELDS: Record<string, string> = {
  achievements: 'verificationStatus',
  faculty: 'verificationStatus',
  staff: 'verificationStatus',
  'placement-reports': 'verificationStatus',
  resources: 'verifiedSource',
}

function verificationNeeded(collection: string, doc: Doc): boolean {
  const field = VERIFICATION_FIELDS[collection]
  if (!field) return false
  return field === 'verifiedSource' ? doc.verifiedSource !== true : doc[field] !== 'verified'
}

export async function publishContent(input: {
  collection: string
  id: number
  updatedAt?: string
  markVerified?: boolean
}): Promise<AlbumActionResult> {
  const staff = await session()
  if (!staff) return { ok: false, error: 'Your session has expired. Sign in again.' }
  const { payload, user } = staff
  if (!canPublish(user)) {
    return { ok: false, error: 'Only a publisher or administrator can publish content.' }
  }
  if (!isWorkflowCollection(input.collection)) {
    return { ok: false, error: 'This content type cannot be published from the review queue.' }
  }
  const current = await findDoc(payload, input.collection, input.id, user, true, 0)
  if (!current) return { ok: false, error: 'This item was not found or you cannot review it.' }
  if (input.updatedAt && current.updatedAt !== input.updatedAt) {
    return {
      ok: false,
      conflict: true,
      error: 'The submitter saved a newer version. Reload before publishing.',
    }
  }
  const status = isWorkflowStatus(current.workflowStatus) ? current.workflowStatus : 'draft'
  if (!canTransition(user.role, status, 'published')) {
    return {
      ok: false,
      error: 'This item is not waiting for publication. Reload the queue.',
    }
  }

  if (verificationNeeded(input.collection, current) && !input.markVerified) {
    return {
      ok: false,
      error:
        'This item still needs its source verified. Confirm the verification before publishing, or return it to the submitter.',
    }
  }

  if (input.collection === 'gallery-albums') {
    const bundle = await loadAlbumMedia(payload, user, {
      title: String(current.title ?? ''),
      items: current.items as never,
      videos: current.videos as never,
      cover: current.cover as never,
      externalAlbumUrl: (current.externalAlbumUrl as string | null) ?? null,
    })
    if (!bundle.readiness.canPublish) {
      return {
        ok: false,
        error:
          'The album is not ready: ' +
          bundle.readiness.issues.map((issue) => issue.message).join(' '),
      }
    }
  }

  // `current` is the latest draft. Publishing replaces the live document with
  // that draft, so every content field must travel with the status change.
  const data: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(current)) {
    if (!PUBLISH_SYSTEM_FIELDS.has(key)) data[key] = value
  }
  data.workflowStatus = 'published'
  data._status = 'published'
  data.reviewNote = null
  const verificationField = VERIFICATION_FIELDS[input.collection]
  if (verificationField && input.markVerified) {
    data[verificationField] = verificationField === 'verifiedSource' ? true : 'verified'
  }

  try {
    const updated = (await payload.update({
      collection: input.collection as CollectionSlug,
      id: input.id,
      data: data as never,
      user,
      overrideAccess: false,
    })) as unknown as Doc
    revalidateReview(input.collection, input.id)
    if (input.collection === 'gallery-albums') {
      const slug = (updated as { slug?: string }).slug
      revalidatePath('/gallery')
      if (slug) revalidatePath('/gallery/' + slug)
    }
    return {
      ok: true,
      id: updated.id,
      updatedAt: updated.updatedAt,
      status: 'published',
      message: 'Published. The public page now shows the approved version.',
    }
  } catch (error) {
    return failure(error)
  }
}

export async function returnContent(input: {
  collection: string
  id: number
  note: string
  updatedAt?: string
}): Promise<AlbumActionResult> {
  const staff = await session()
  if (!staff) return { ok: false, error: 'Your session has expired. Sign in again.' }
  const { payload, user } = staff
  if (!canPublish(user)) {
    return { ok: false, error: 'Only a publisher or administrator can return content.' }
  }
  if (!isWorkflowCollection(input.collection)) {
    return { ok: false, error: 'This content type cannot be reviewed here.' }
  }
  const note = text(input.note, 1000)
  if (note.length < 5) {
    return { ok: false, error: 'Add a reason of at least five characters for returning this item.' }
  }
  const current = await findDoc(payload, input.collection, input.id, user, true)
  if (!current) return { ok: false, error: 'This item was not found or you cannot review it.' }
  if (input.updatedAt && current.updatedAt !== input.updatedAt) {
    return {
      ok: false,
      conflict: true,
      error: 'The submitter saved a newer version. Reload before returning it.',
    }
  }
  const status = isWorkflowStatus(current.workflowStatus) ? current.workflowStatus : 'draft'
  if (!canTransition(user.role, status, 'rejected')) {
    return { ok: false, error: 'This item is not waiting for review. Reload the queue.' }
  }

  try {
    const updated = (await payload.update({
      collection: input.collection as CollectionSlug,
      id: input.id,
      data: { workflowStatus: 'rejected', reviewNote: note, _status: 'draft' } as never,
      draft: true,
      user,
      overrideAccess: false,
    })) as unknown as Doc
    revalidateReview(input.collection, input.id)
    return {
      ok: true,
      id: updated.id,
      updatedAt: updated.updatedAt,
      status: 'rejected',
      message: 'Returned with your note. The submitter can correct it and resubmit.',
    }
  } catch (error) {
    return failure(error)
  }
}

export async function archiveAlbum(input: {
  id: number
  updatedAt?: string
}): Promise<AlbumActionResult> {
  const staff = await session()
  if (!staff) return { ok: false, error: 'Your session has expired. Sign in again.' }
  const { payload, user } = staff
  if (!canPublish(user)) {
    return { ok: false, error: 'Only a publisher or administrator can archive an album.' }
  }
  const current = await findDoc(payload, 'gallery-albums', input.id, user, true, 1)
  if (!current) return { ok: false, error: 'This album was not found.' }
  if (input.updatedAt && current.updatedAt !== input.updatedAt) {
    return {
      ok: false,
      conflict: true,
      error: 'The album changed in another tab. Reload before archiving.',
    }
  }
  if (current.workflowStatus !== 'published') {
    return { ok: false, error: 'Only a published album can be archived.' }
  }
  try {
    const updated = await payload.update({
      collection: 'gallery-albums',
      id: input.id,
      data: { workflowStatus: 'archived', _status: 'draft' },
      user,
      overrideAccess: false,
    })
    revalidateAlbum(input.id)
    const slug = current.slug
    if (slug) revalidatePath('/gallery/' + slug)
    return {
      ok: true,
      id: updated.id,
      updatedAt: updated.updatedAt,
      status: 'archived',
      message: 'Archived and removed from the public gallery. You can restore it as a draft.',
    }
  } catch (error) {
    return failure(error)
  }
}

export async function restoreAlbum(input: {
  id: number
  updatedAt?: string
}): Promise<AlbumActionResult> {
  const staff = await session()
  if (!staff) return { ok: false, error: 'Your session has expired. Sign in again.' }
  const { payload, user } = staff
  if (!canPublish(user)) {
    return { ok: false, error: 'Only a publisher or administrator can restore an album.' }
  }
  const current = await findDoc(payload, 'gallery-albums', input.id, user, true)
  if (!current) return { ok: false, error: 'This album was not found.' }
  if (input.updatedAt && current.updatedAt !== input.updatedAt) {
    return {
      ok: false,
      conflict: true,
      error: 'The album changed in another tab. Reload before restoring.',
    }
  }
  if (current.workflowStatus !== 'archived') {
    return { ok: false, error: 'Only an archived album can be restored.' }
  }
  try {
    const updated = await payload.update({
      collection: 'gallery-albums',
      id: input.id,
      data: { workflowStatus: 'draft', _status: 'draft' },
      draft: true,
      user,
      overrideAccess: false,
    })
    revalidateAlbum(input.id)
    return {
      ok: true,
      id: updated.id,
      updatedAt: updated.updatedAt,
      status: 'draft',
      message: 'Restored as a draft. It is still hidden until it is submitted and published again.',
    }
  } catch (error) {
    return failure(error)
  }
}

type GalleryItems = Array<{
  id?: string | null
  image: number | { id: number }
  caption?: string | null
  credit?: string | null
  order?: number | null
}>

type GalleryVideos = Array<{
  id?: string | null
  video: number | { id: number }
  title?: string | null
  caption?: string | null
  order?: number | null
}>
