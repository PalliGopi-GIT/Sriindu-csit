import type { CollectionBeforeChangeHook } from 'payload'
import { APIError } from 'payload'

import { canPublish, type AuthUser } from '@/lib/roles'
import { canTransition, isWorkflowStatus, type WorkflowStatus } from '@/lib/workflow'

export { WORKFLOW_STATUSES, type WorkflowStatus } from '@/lib/workflow'

/**
 * Server-side publication guard.
 *
 * Payload's drafts feature keeps the published version live while a new draft
 * revision is edited. This hook makes the role rules explicit and rejects any
 * attempt by an editor or faculty member to publish or archive a document, or
 * to skip a step in the review flow. It runs for Local API calls too, because
 * hooks are not bypassed by `overrideAccess`; authorization therefore holds
 * regardless of the calling UI.
 *
 * `_status` is Payload's save intent (`published` for the Publish button,
 * `draft` for Save Draft). The workflow status is the review state. Honouring
 * both separately keeps the built-in buttons and the custom workflow actions
 * consistent: saving a live document as a draft creates a revision, while
 * publishing it requires a publisher.
 */
export const enforceWorkflow: CollectionBeforeChangeHook = async ({
  data,
  req,
  originalDoc,
  operation,
}) => {
  if (!data) return data
  const user = req.user as AuthUser | null
  const publisher = canPublish(user)
  const system = req.context?.system === true
  const requested = isWorkflowStatus(data.workflowStatus) ? data.workflowStatus : undefined
  const current = isWorkflowStatus(originalDoc?.workflowStatus)
    ? originalDoc.workflowStatus
    : 'draft'
  const explicitPublished = data._status === 'published'
  const explicitDraft = data._status === 'draft'

  if (operation === 'create') {
    // New content always starts as a draft unless a publisher creates it as
    // published. Contributors must save first, then submit it for review.
    // `_status` already carries Payload's draft default here, so the requested
    // workflow status decides the create intent.
    const status: WorkflowStatus = publisher && requested === 'published' ? 'published' : 'draft'
    data.workflowStatus = status
    data._status = status === 'published' ? 'published' : 'draft'
    if (status === 'published' && !data.publishedAt) {
      data.publishedAt = new Date().toISOString()
    }
    return data
  }

  if (requested && requested !== current) {
    if (requested === 'published') {
      if (!publisher && !system) {
        throw new APIError('Only a publisher or admin can publish or archive content.', 403)
      }
      if (!system && !canTransition(user?.role, current, 'published')) {
        throw new APIError(
          `A ${user?.role ?? 'staff member'} cannot move this record from ${current} to published.`,
          403,
        )
      }
      data.workflowStatus = 'published'
      data._status = 'published'
      if (!originalDoc?.publishedAt) data.publishedAt = new Date().toISOString()
      return data
    }

    if (!publisher && !system && requested === 'archived') {
      throw new APIError('Only a publisher or admin can publish or archive content.', 403)
    }
    if (!system && !canTransition(user?.role, current, requested)) {
      throw new APIError(
        `A ${user?.role ?? 'staff member'} cannot move this record from ${current} to ${requested}.`,
        403,
      )
    }
    data.workflowStatus = requested
    data._status = 'draft'
    return data
  }

  if (explicitPublished) {
    if (current === 'published') {
      if (!publisher && !system) {
        // A non-publisher editing a live document creates a draft revision.
        data.workflowStatus = 'draft'
        data._status = 'draft'
        return data
      }
      data.workflowStatus = 'published'
      data._status = 'published'
      return data
    }

    if (!publisher && !system) {
      throw new APIError('Only a publisher or admin can publish or archive content.', 403)
    }
    if (!system && !canTransition(user?.role, current, 'published')) {
      throw new APIError(
        `A ${user?.role ?? 'staff member'} cannot move this record from ${current} to published.`,
        403,
      )
    }
    data.workflowStatus = 'published'
    data._status = 'published'
    if (!originalDoc?.publishedAt) data.publishedAt = new Date().toISOString()
    return data
  }

  if (explicitDraft) {
    // A deliberate draft save. A revision of a live document becomes a draft
    // so it can move through review; the published version stays live.
    data.workflowStatus = current === 'published' ? 'draft' : current
    data._status = 'draft'
    return data
  }

  if (!publisher && current === 'published') {
    // Editing a live document creates a draft revision. The published version
    // stays live until a publisher explicitly approves the new revision.
    data.workflowStatus = 'draft'
    data._status = 'draft'
  }

  return data
}
