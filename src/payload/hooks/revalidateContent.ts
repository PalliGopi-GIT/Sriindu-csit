import { revalidatePath } from 'next/cache'
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  GlobalAfterChangeHook,
} from 'payload'

import { ALL_DYNAMIC_PATHS, ALL_PUBLIC_PATHS, pathsForCollection } from '@/lib/revalidate-paths'

/**
 * Targeted revalidation after a content change. Public routes are cached (ISR),
 * so this hook is load-bearing: without it a publish only appears after the
 * route's own `revalidate` window expires.
 *
 * Failures outside a Next request (seed scripts, CLI, Local API tests) are
 * ignored rather than breaking the write.
 */
function revalidate(paths: string[]) {
  for (const path of new Set(paths)) {
    try {
      // A dynamic segment only matches with an explicit `type`; Next requires it.
      if (path.includes('[')) {
        revalidatePath(path, 'page')
      } else {
        revalidatePath(path)
      }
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
  // A settings change can swap which view each public route renders, and the
  // dynamic detail routes read the settings too.
  revalidate([...ALL_PUBLIC_PATHS, ...ALL_DYNAMIC_PATHS, '/sitemap.xml'])
  return doc
}
