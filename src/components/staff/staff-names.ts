import type { Payload } from 'payload'

type RelationshipRef =
  | number
  | string
  | { id: number | string; name?: string | null }
  | null
  | undefined

/**
 * Resolve submitter names for staff review screens.
 *
 * The users collection is deliberately admin-or-self, so a publisher's normal
 * relationship population stops at the user id. Reviewers still need to know
 * who submitted a file or record, so this server-only projection reads the
 * display name with override access and returns nothing else: no email, role,
 * session or account state.
 */
export async function resolveStaffNames(
  payload: Payload,
  refs: RelationshipRef[],
): Promise<Map<string, string>> {
  const names = new Map<string, string>()
  const missing: string[] = []

  for (const ref of refs) {
    if (ref && typeof ref === 'object') {
      if (ref.name) names.set(String(ref.id), ref.name)
      else missing.push(String(ref.id))
    } else if (typeof ref === 'number' || typeof ref === 'string') {
      missing.push(String(ref))
    }
  }

  const ids = [...new Set(missing)]
  if (!ids.length) return names

  const result = await payload.find({
    collection: 'users',
    where: { id: { in: ids } },
    limit: ids.length,
    depth: 0,
    pagination: false,
    overrideAccess: true,
    select: { name: true },
  })

  for (const doc of result.docs as Array<{ id: number | string; name?: string | null }>) {
    names.set(String(doc.id), doc.name?.trim() || 'Staff member')
  }
  return names
}
