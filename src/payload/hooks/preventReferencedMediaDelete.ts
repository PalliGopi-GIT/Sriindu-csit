import type { CollectionBeforeDeleteHook } from 'payload'
import { APIError } from 'payload'

const RELATIONSHIP_CHECKS = [
  { collection: 'faculty', field: 'photo', label: 'faculty profile' },
  { collection: 'announcements', field: 'attachment', label: 'announcement' },
  { collection: 'events', field: 'cover', label: 'event cover' },
] as const

/**
 * Media may not be permanently deleted while a published or draft record still
 * references it. This is a small first line of defence; the media pipeline in
 * WP3 will add a full reference inventory.
 */
export const preventReferencedMediaDelete: CollectionBeforeDeleteHook = async ({ id, req }) => {
  for (const check of RELATIONSHIP_CHECKS) {
    const result = await req.payload.find({
      collection: check.collection,
      where: { [check.field]: { equals: id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
      req,
    })

    if (result.totalDocs > 0) {
      throw new APIError(
        `Media is still referenced by a ${check.label}. Remove that reference before deleting the file.`,
        400,
      )
    }
  }

  const galleryResult = await req.payload.find({
    collection: 'events',
    where: { 'gallery.image': { equals: id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  })

  if (galleryResult.totalDocs > 0) {
    throw new APIError(
      'Media is still referenced by an event gallery. Remove that reference before deleting the file.',
      400,
    )
  }
}
