import type { CollectionAfterChangeHook } from 'payload'

import type { AuthUser } from '@/lib/roles'

const AUDITED_TRANSITIONS = new Set(['published', 'archived', 'in_review', 'rejected'])

/**
 * Append-only audit trail for workflow transitions. Draft saves are ignored to
 * keep the log small; publish/archive/submit/reject decisions are recorded.
 */
export const auditWorkflowChange: CollectionAfterChangeHook = async ({
  collection,
  doc,
  previousDoc,
  req,
}) => {
  const from = (previousDoc?.workflowStatus as string | undefined) ?? 'new'
  const to = doc.workflowStatus as string | undefined

  if (!to || from === to || !AUDITED_TRANSITIONS.has(to)) return doc

  const user = req.user as AuthUser | null
  const actor = user && typeof user.id === 'number' ? { actor: user.id } : {}

  await req.payload.create({
    collection: 'audit-logs',
    data: {
      action:
        to === 'published'
          ? 'published'
          : to === 'archived'
            ? 'archived'
            : 'workflow_changed',
      collectionSlug: collection.slug,
      documentId: String(doc.id),
      ...actor,
      fromStatus: from,
      toStatus: to,
      summary: `${collection.slug} ${doc.id}: ${from} -> ${to}`,
    },
    overrideAccess: true,
    req,
  })

  return doc
}
