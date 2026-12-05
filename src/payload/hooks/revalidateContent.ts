import { revalidatePath } from 'next/cache'
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  GlobalAfterChangeHook,
} from 'payload'

import { ALL_PUBLIC_PATHS, pathsForCollection } from '@/lib/revalidate-paths'

/**
 * Targeted revalidation after a content change. Public routes are currently
 * dynamic, so this is cheap and mainly keeps the sitemap and any future ISR or
 * full-route cache honest. Failures outside a Next request (seed scripts, Local
 * API tests) are ignored rather than breaking the write.
 */
function revalidate(paths: string[]) {
  for (const path of new Set(paths)) {
    try {
      revalidatePath(path)
    } catch {
      // Outside a Next request (seed, CLI or integration test); nothing to do.
    }
  }
}

export const revalidateContent: CollectionAfterChangeHook = ({ collection, doc }) => {
  revalidate(pathsForCollection(collection.slug, doc as Record<string, unknown>))
  return doc
}

export const revalidateDeletedContent: CollectionAfterDeleteHook = ({ collection, doc }) => {
  revalidate(pathsForCollection(collection.slug, doc as Record<string, unknown>))
  return doc
}

export const revalidateMedia: CollectionAfterChangeHook = ({ doc }) => {
  revalidate(pathsForCollection('media', doc as Record<string, unknown>))
  return doc
}

export const revalidateDeletedMedia: CollectionAfterDeleteHook = ({ doc }) => {
  revalidate(pathsForCollection('media', doc as Record<string, unknown>))
  return doc
}

export const revalidateSiteSettings: GlobalAfterChangeHook = ({ doc }) => {
  revalidate(ALL_PUBLIC_PATHS)
  return doc
}
