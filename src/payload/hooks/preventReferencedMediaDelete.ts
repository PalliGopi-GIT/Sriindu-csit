import type { CollectionBeforeDeleteHook } from 'payload'
import { APIError } from 'payload'

const RELATIONSHIP_CHECKS = [
  { collection: 'faculty', field: 'photo', label: 'faculty profile' },
  { collection: 'staff', field: 'photo', label: 'staff profile' },
  { collection: 'announcements', field: 'attachment', label: 'announcement' },
  { collection: 'events', field: 'cover', label: 'event cover' },
  { collection: 'events', field: 'gallery.image', label: 'event gallery' },
  { collection: 'resources', field: 'file', label: 'academic resource' },
  { collection: 'gallery-albums', field: 'cover', label: 'gallery album cover' },
  { collection: 'gallery-albums', field: 'items.image', label: 'gallery album' },
  { collection: 'gallery-albums', field: 'videos.video', label: 'gallery album video' },
  { collection: 'media', field: 'poster', label: 'video poster' },
  { collection: 'facilities', field: 'photos.image', label: 'facility' },
  { collection: 'achievements', field: 'media', label: 'achievement' },
  { collection: 'pages', field: 'heroImage', label: 'page' },
  { collection: 'programs', field: 'document', label: 'programme' },
  { collection: 'regulations', field: 'document', label: 'regulation' },
  { collection: 'subjects', field: 'syllabus', label: 'subject' },
  { collection: 'placement-reports', field: 'sourceDocument', label: 'placement report' },
  { collection: 'companies', field: 'logo', label: 'company' },
] as const

/**
 * Media may not be permanently deleted while a published or draft record still
 * references it. The check covers every media relationship in the content
 * model, including arrays, so a reference can never silently become a broken
 * public record.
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
        `Media is still referenced by a ${check.label}. Remove or replace the reference first.`,
        409,
      )
    }
  }
}
