import type { Payload } from 'payload'

import type { User } from '@/payload-types'

/**
 * Every media relationship in the content model. Kept beside the delete guard's
 * list so "used in" answers the same question the guard enforces.
 */
const CHECKS = [
  { collection: 'faculty', field: 'photo', label: 'Faculty profile' },
  { collection: 'staff', field: 'photo', label: 'Staff profile' },
  { collection: 'announcements', field: 'attachment', label: 'Announcement' },
  { collection: 'events', field: 'cover', label: 'Event cover' },
  { collection: 'events', field: 'gallery.image', label: 'Event gallery' },
  { collection: 'resources', field: 'file', label: 'Academic resource' },
  { collection: 'gallery-albums', field: 'cover', label: 'Gallery album cover' },
  { collection: 'gallery-albums', field: 'items.image', label: 'Gallery album' },
  { collection: 'facilities', field: 'photos.image', label: 'Facility' },
  { collection: 'achievements', field: 'media', label: 'Achievement' },
  { collection: 'pages', field: 'heroImage', label: 'Page' },
  { collection: 'programs', field: 'document', label: 'Programme' },
  { collection: 'regulations', field: 'document', label: 'Regulation' },
  { collection: 'subjects', field: 'syllabus', label: 'Subject' },
  { collection: 'placement-reports', field: 'sourceDocument', label: 'Placement report' },
  { collection: 'companies', field: 'logo', label: 'Company' },
] as const

export type MediaReference = {
  collection: string
  id: number | string
  title: string
  label: string
}

type Finder = (args: Record<string, unknown>) => Promise<{
  docs: Array<Record<string, unknown>>
}>

function idsAt(value: unknown, path: string[]): Array<number | string> {
  if (value === null || value === undefined) return []
  if (!path.length) {
    if (typeof value === 'number' || typeof value === 'string') return [value]
    if (typeof value === 'object' && 'id' in value) {
      const id = (value as { id: unknown }).id
      if (typeof id === 'number' || typeof id === 'string') return [id]
    }
    return []
  }
  const [head, ...rest] = path
  if (Array.isArray(value)) return value.flatMap((entry) => idsAt(entry, path))
  if (typeof value === 'object') return idsAt((value as Record<string, unknown>)[head], rest)
  return []
}

function titleOf(doc: Record<string, unknown>): string {
  for (const key of ['title', 'name', 'slug', 'academicYear']) {
    const value = doc[key]
    if (typeof value === 'string' && value.trim()) return value
  }
  return 'Untitled record'
}

export async function findMediaReferences(
  payload: Payload,
  user: User,
  ids: Array<number | string>,
): Promise<Map<string, MediaReference[]>> {
  const references = new Map<string, MediaReference[]>()
  if (!ids.length) return references
  const find = payload.find.bind(payload) as unknown as Finder
  for (const check of CHECKS) {
    const result = await find({
      collection: check.collection,
      where: { [check.field]: { in: ids } },
      limit: 100,
      depth: 0,
      user,
      overrideAccess: false,
    })
    for (const doc of result.docs) {
      const id = doc.id
      if (typeof id !== 'number' && typeof id !== 'string') continue
      const title = titleOf(doc)
      for (const mediaId of idsAt(doc, check.field.split('.'))) {
        const key = String(mediaId)
        const list = references.get(key) ?? []
        if (!list.some((entry) => entry.collection === check.collection && entry.id === id)) {
          list.push({ collection: check.collection, id, title, label: check.label })
          references.set(key, list)
        }
      }
    }
  }
  return references
}
