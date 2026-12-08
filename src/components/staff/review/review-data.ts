import 'server-only'

import type { CollectionSlug, Payload, Where } from 'payload'

import type { Media, User } from '@/payload-types'
import { WORKFLOW_COLLECTIONS, type WorkflowCollection, type WorkflowStatus } from '@/lib/workflow'
import { resolveStaffNames } from '@/components/staff/staff-names'

export const REVIEW_COLLECTION_LABELS: Record<WorkflowCollection, string> = {
  announcements: 'Announcement',
  faculty: 'Faculty profile',
  staff: 'Staff profile',
  events: 'Event',
  resources: 'Resource',
  'gallery-albums': 'Gallery album',
  facilities: 'Facility',
  'placement-reports': 'Placement report',
  achievements: 'Achievement',
  pages: 'Page',
}

/** The same paths the publication gates check. Keep them in step. */
const REVIEW_MEDIA_PATHS: Record<WorkflowCollection, string[]> = {
  announcements: ['attachment'],
  faculty: ['photo'],
  staff: ['photo'],
  events: ['cover', 'gallery.image'],
  resources: ['file'],
  'gallery-albums': ['cover', 'items.image', 'videos.video'],
  facilities: ['photos.image'],
  'placement-reports': ['sourceDocument'],
  achievements: ['media'],
  pages: ['heroImage'],
}

export const REVIEW_VERIFICATION_FIELDS: Partial<Record<WorkflowCollection, string>> = {
  achievements: 'verificationStatus',
  faculty: 'verificationStatus',
  staff: 'verificationStatus',
  'placement-reports': 'verificationStatus',
  resources: 'verifiedSource',
}

export function reviewVerificationNeeded(
  collection: WorkflowCollection,
  doc: Record<string, unknown>,
): boolean {
  const field = REVIEW_VERIFICATION_FIELDS[collection]
  if (!field) return false
  return field === 'verifiedSource'
    ? doc.verifiedSource !== true
    : doc[field] !== 'verified'
}

function collectIds(value: unknown, ids: Set<number>) {
  if (value === null || value === undefined) return
  if (Array.isArray(value)) {
    for (const item of value) collectIds(item, ids)
    return
  }
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>
    if (typeof record.id === 'number') {
      ids.add(record.id)
      return
    }
    for (const item of Object.values(record)) collectIds(item, ids)
    return
  }
  if (typeof value === 'number' && Number.isInteger(value)) ids.add(value)
}

function collectPath(value: unknown, segments: string[], ids: Set<number>) {
  if (value === null || value === undefined) return
  if (segments.length === 0) {
    collectIds(value, ids)
    return
  }
  if (Array.isArray(value)) {
    for (const item of value) collectPath(item, segments, ids)
    return
  }
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>
    const [head, ...rest] = segments
    if (head in record) collectPath(record[head], rest, ids)
  }
}

export function reviewMediaIds(collection: WorkflowCollection, doc: Record<string, unknown>) {
  const ids = new Set<number>()
  for (const path of REVIEW_MEDIA_PATHS[collection]) {
    collectPath(doc, path.split('.'), ids)
  }
  return [...ids]
}

export async function loadReviewMedia(
  payload: Payload,
  user: User,
  ids: number[],
): Promise<{ byId: Map<number, Media>; pending: Media[] }> {
  if (!ids.length) return { byId: new Map(), pending: [] }
  const result = await payload.find({
    collection: 'media',
    where: { id: { in: ids } },
    limit: ids.length,
    depth: 0,
    pagination: false,
    user,
    overrideAccess: false,
  })
  const byId = new Map((result.docs as Media[]).map((media) => [media.id, media]))
  const pending = [...byId.values()].filter(
    (media) => media.consentStatus !== 'approved' || media.visibility !== 'public',
  )
  return { byId, pending }
}

export type ReviewQueueRow = {
  collection: WorkflowCollection
  id: number
  title: string
  slug: string | null
  status: WorkflowStatus
  updatedAt: string
  submittedAt: string | null
  submitter: string
  mediaPending: number
  mediaMissing: number
  verificationNeeded: boolean
}

function titleOf(collection: WorkflowCollection, doc: Record<string, unknown>): string {
  const value = doc.title ?? doc.name ?? doc.academicYear
  return typeof value === 'string' && value.trim()
    ? value
    : REVIEW_COLLECTION_LABELS[collection] + ' #' + String(doc.id)
}

/**
 * One queue across every workflow collection. The submitted time and submitter
 * come from the append-only audit log, not from updatedAt, because a later
 * correction changes updatedAt while the submit decision stays fixed.
 */
export async function loadReviewQueue(
  payload: Payload,
  user: User,
): Promise<ReviewQueueRow[]> {
  const perCollection = await Promise.all(
    WORKFLOW_COLLECTIONS.map(async (collection) => {
      const result = await payload.find({
        collection: collection as CollectionSlug,
        where: { workflowStatus: { equals: 'in_review' } },
        draft: true,
        depth: 0,
        limit: 25,
        sort: '-updatedAt',
        user,
        overrideAccess: false,
      })
      return (result.docs as unknown as Array<Record<string, unknown>>).map((doc) => ({
        collection,
        doc,
      }))
    }),
  )
  const entries = perCollection.flat()
  if (!entries.length) return []

  const pairs: Where[] = entries.map(({ collection, doc }) => {
    const collectionWhere: Where = { collectionSlug: { equals: collection } }
    const documentWhere: Where = { documentId: { equals: String(doc.id) } }
    return { and: [collectionWhere, documentWhere] }
  })
  const audit = await payload.find({
    collection: 'audit-logs',
    where: {
      and: [{ toStatus: { equals: 'in_review' } }, { or: pairs }],
    },
    sort: '-createdAt',
    limit: Math.min(250, pairs.length * 4),
    depth: 0,
    user,
    overrideAccess: false,
  })
  const submitted = new Map<string, { at: string; actor: unknown }>()
  for (const log of audit.docs) {
    const key = log.collectionSlug + ':' + log.documentId
    if (!submitted.has(key)) submitted.set(key, { at: log.createdAt, actor: log.actor })
  }

  const mediaIds = new Set<number>()
  for (const { collection, doc } of entries) {
    for (const id of reviewMediaIds(collection, doc)) mediaIds.add(id)
  }
  const media = await loadReviewMedia(payload, user, [...mediaIds])
  const names = await resolveStaffNames(
    payload,
    [...submitted.values()].map((entry) => entry.actor as number | string | null | undefined),
  )

  return entries
    .map(({ collection, doc }) => {
      const key = collection + ':' + String(doc.id)
      const log = submitted.get(key)
      const ids = reviewMediaIds(collection, doc)
      let mediaPending = 0
      let mediaMissing = 0
      for (const id of ids) {
        const record = media.byId.get(id)
        if (!record) mediaMissing += 1
        else if (record.consentStatus !== 'approved' || record.visibility !== 'public') {
          mediaPending += 1
        }
      }
      const actorId =
        log?.actor && typeof log.actor === 'object'
          ? (log.actor as { id: number | string }).id
          : (log?.actor as number | string | undefined)
      return {
        collection,
        id: doc.id as number,
        title: titleOf(collection, doc),
        slug: typeof doc.slug === 'string' ? doc.slug : null,
        status: (doc.workflowStatus as WorkflowStatus) ?? 'draft',
        updatedAt: String(doc.updatedAt ?? ''),
        submittedAt: log?.at ?? null,
        submitter: (actorId != null && names.get(String(actorId))) || 'Not recorded',
        mediaPending,
        mediaMissing,
        verificationNeeded: reviewVerificationNeeded(collection, doc),
      } satisfies ReviewQueueRow
    })
    .sort((left, right) =>
      (right.submittedAt ?? right.updatedAt).localeCompare(left.submittedAt ?? left.updatedAt),
    )
}

/** The version visitors can currently see, if this item has ever been published. */
export async function loadLiveVersion(
  payload: Payload,
  user: User,
  collection: WorkflowCollection,
  id: number,
): Promise<Record<string, unknown> | null> {
  const live = await payload.findByID({
    collection: collection as CollectionSlug,
    id,
    draft: false,
    depth: 0,
    user,
    overrideAccess: false,
    disableErrors: true,
  })
  const doc = live as unknown as Record<string, unknown> | null
  return doc?._status === 'published' ? doc : null
}
