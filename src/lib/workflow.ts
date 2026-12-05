import type { Role } from '@/lib/roles'

/**
 * Client-safe workflow policy. The server hook and the admin UI both import
 * this module, so the allowed transitions are identical in the API and in the
 * buttons a staff member sees.
 */
export const WORKFLOW_STATUSES = [
  'draft',
  'in_review',
  'published',
  'archived',
  'rejected',
] as const

export type WorkflowStatus = (typeof WORKFLOW_STATUSES)[number]

export const workflowLabels: Record<WorkflowStatus, string> = {
  draft: 'Draft',
  in_review: 'In review',
  published: 'Published',
  archived: 'Archived',
  rejected: 'Returned for changes',
}

export const WORKFLOW_COLLECTIONS = [
  'announcements',
  'faculty',
  'staff',
  'events',
  'resources',
  'gallery-albums',
  'facilities',
  'placement-reports',
  'achievements',
  'pages',
] as const

export type WorkflowCollection = (typeof WORKFLOW_COLLECTIONS)[number]

const PUBLISHER_TRANSITIONS: Record<WorkflowStatus, WorkflowStatus[]> = {
  draft: ['in_review', 'published', 'archived'],
  in_review: ['published', 'rejected', 'draft', 'archived'],
  published: ['archived', 'draft'],
  archived: ['draft'],
  rejected: ['draft', 'in_review', 'archived'],
}

const CONTRIBUTOR_TRANSITIONS: Record<WorkflowStatus, WorkflowStatus[]> = {
  draft: ['in_review'],
  in_review: ['draft'],
  published: [],
  archived: [],
  rejected: ['draft', 'in_review'],
}

export function isWorkflowStatus(value: unknown): value is WorkflowStatus {
  return typeof value === 'string' && (WORKFLOW_STATUSES as readonly string[]).includes(value)
}

export function isWorkflowCollection(value: string): value is WorkflowCollection {
  return (WORKFLOW_COLLECTIONS as readonly string[]).includes(value)
}

export function canTransition(
  role: Role | undefined,
  from: WorkflowStatus,
  to: WorkflowStatus,
): boolean {
  if (from === to) return true
  if (role === 'admin' || role === 'publisher') return PUBLISHER_TRANSITIONS[from].includes(to)
  if (role === 'editor' || role === 'faculty') return CONTRIBUTOR_TRANSITIONS[from].includes(to)
  return false
}

export function availableTransitions(
  role: Role | undefined,
  from: WorkflowStatus,
): WorkflowStatus[] {
  if (role === 'admin' || role === 'publisher') {
    return PUBLISHER_TRANSITIONS[from].filter((status) => status !== from)
  }
  if (role === 'editor' || role === 'faculty') {
    return CONTRIBUTOR_TRANSITIONS[from].filter((status) => status !== from)
  }
  return []
}

export function transitionLabel(from: WorkflowStatus, to: WorkflowStatus): string {
  if (to === 'in_review') return 'Submit for review'
  if (to === 'published') return 'Approve and publish'
  if (to === 'rejected') return 'Return for changes'
  if (to === 'archived') return 'Archive'
  if (to === 'draft') {
    if (from === 'published') return 'Unpublish to draft'
    if (from === 'archived') return 'Restore to draft'
    return 'Move to draft'
  }
  return `Move to ${workflowLabels[to]}`
}

/** The public route for a published document, when one exists. */
export function publicPathForWorkflowDoc(
  collection: string,
  doc: Record<string, unknown>,
): string | null {
  const slug = typeof doc.slug === 'string' ? doc.slug : null
  switch (collection) {
    case 'announcements':
      return slug ? `/announcements/${slug}` : '/announcements'
    case 'faculty':
      return slug ? `/faculty/${slug}` : '/faculty'
    case 'staff':
      return '/faculty#technical-staff'
    case 'events':
      return slug ? `/events/${slug}` : '/events'
    case 'gallery-albums':
      return slug ? `/gallery/${slug}` : '/gallery'
    case 'facilities':
      return slug ? `/infrastructure/${slug}` : '/infrastructure'
    case 'resources':
      return '/resources'
    case 'placement-reports':
      return '/placements'
    case 'achievements':
      return '/achievements'
    case 'pages':
      return slug ? `/pages/${slug}` : '/about'
    default:
      return null
  }
}
