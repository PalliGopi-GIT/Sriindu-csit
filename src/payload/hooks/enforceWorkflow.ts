import type { CollectionBeforeChangeHook } from 'payload'
import { APIError } from 'payload'

import { canPublish, type AuthUser } from '@/lib/roles'

export const WORKFLOW_STATUSES = [
  'draft',
  'in_review',
  'published',
  'archived',
  'rejected',
] as const

export type WorkflowStatus = (typeof WORKFLOW_STATUSES)[number]

/**
 * Server-side publication guard.
 *
 * Payload's drafts feature keeps the published version live while a new draft
 * revision is edited. This hook makes the role rules explicit and rejects any
 * attempt by an editor or faculty member to publish or archive a document.
 * It runs for Local API calls too, because hooks are not bypassed by
 * `overrideAccess`; authorization therefore holds regardless of the calling UI.
 */
export const enforceWorkflow: CollectionBeforeChangeHook = async ({
  data,
  req,
  originalDoc,
  operation,
}) => {
  const user = req.user as AuthUser | null
  const publisher = canPublish(user)
  const requested = data.workflowStatus as WorkflowStatus | undefined
  const current = (originalDoc?.workflowStatus as WorkflowStatus | undefined) ?? 'draft'

  const wantsPrivilegedStatus = requested === 'published' || requested === 'archived'
  if (
    !publisher &&
    (wantsPrivilegedStatus || (data._status === 'published' && requested !== 'draft'))
  ) {
    throw new APIError('Only a publisher or admin can publish or archive content.', 403)
  }

  if (operation === 'create') {
    const status: WorkflowStatus =
      requested ?? (data._status === 'published' ? 'published' : 'draft')
    data.workflowStatus = status
    data._status = status === 'published' ? 'published' : 'draft'
    if (status === 'published' && !data.publishedAt) {
      data.publishedAt = new Date().toISOString()
    }
    return data
  }

  if (requested) {
    data._status = requested === 'published' ? 'published' : 'draft'
    if (requested === 'published' && !originalDoc?.publishedAt) {
      data.publishedAt = new Date().toISOString()
    }
  } else if (!publisher && current === 'published') {
    // Editing a live document creates a draft revision. The published version
    // stays live until a publisher explicitly approves the new revision.
    data._status = 'draft'
  }

  return data
}
