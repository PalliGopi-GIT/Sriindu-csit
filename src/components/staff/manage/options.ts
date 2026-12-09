'use server'

import type { CollectionSlug, Where } from 'payload'

import { canPublish } from '@/lib/roles'
import { session } from '../session'
import { resolveStaffOptions } from '../staff-names'

export type RelationOption = { id: number; title: string; detail?: string }

/**
 * Relationship lookups run on the server with the signed-in user's access.
 * The browser never queries a collection endpoint directly, so a picker cannot
 * become a side door around collection access.
 */
const TITLE_FIELDS: Record<string, string> = {
  media: 'alt',
  programs: 'name',
  regulations: 'code',
  subjects: 'name',
}

function queryValue(input: string | undefined): string {
  return (input ?? '').trim().slice(0, 80)
}

export async function relationOptions(input: {
  relation: string
  query?: string
  selected?: number | null
}): Promise<{ options?: RelationOption[]; error?: string }> {
  const staff = await session()
  if (!staff) return { error: 'Sign in again to search for records.' }
  const { payload, user } = staff
  const relation = input.relation
  const query = queryValue(input.query)
  const selected =
    typeof input.selected === 'number' && Number.isInteger(input.selected) && input.selected > 0
      ? input.selected
      : null

  if (relation === 'users') {
    // Publishers may link a profile to an account, but the users collection is
    // admin-or-self. This projection is limited to name and email and is only
    // reachable after the same role check the field itself uses.
    if (!canPublish(user)) return { error: 'You cannot search staff accounts.' }
    const accounts = await resolveStaffOptions(payload, { activeOnly: true })
    const needle = query.toLowerCase()
    return {
      options: accounts
        .filter(
          (account) =>
            !needle ||
            account.name.toLowerCase().includes(needle) ||
            (account.email ?? '').toLowerCase().includes(needle),
        )
        .slice(0, 30)
        .map((account) => ({
          id: account.id,
          title: account.name,
          detail: account.email ?? undefined,
        })),
    }
  }

  const titleField = TITLE_FIELDS[relation]
  if (!titleField || !Object.hasOwn(payload.collections, relation)) {
    return { error: 'This relationship cannot be searched.' }
  }

  const access = { user, overrideAccess: false, depth: 0 } as const
  const where: Where | undefined = query
    ? { [titleField]: { like: query } }
    : undefined
  try {
    const result = await payload.find({
      collection: relation as CollectionSlug,
      where,
      limit: 30,
      sort: titleField,
      select: { [titleField]: true },
      ...access,
    })
    const docs = result.docs as unknown as Array<Record<string, unknown>>
    if (selected && !docs.some((doc) => Number(doc.id) === selected)) {
      const current = await payload.findByID({
        collection: relation as CollectionSlug,
        id: selected,
        select: { [titleField]: true },
        disableErrors: true,
        ...access,
      })
      if (current) docs.unshift(current as unknown as Record<string, unknown>)
    }
    return {
      options: docs.map((doc) => ({
        id: Number(doc.id),
        title: String(doc[titleField] || 'Untitled record'),
      })),
    }
  } catch {
    return { error: 'Could not load available records.' }
  }
}
