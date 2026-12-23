import type {
  Access,
  CollectionBeforeChangeHook,
  CollectionConfig,
  Field,
  GeneratePreviewURL,
  Where,
} from 'payload'
import { APIError } from 'payload'

import { adminOnlyField, isAdmin } from '@/access'
import { canEditContent, canPublish, isActive, type AuthUser } from '@/lib/roles'
import { auditWorkflowChange } from '@/payload/hooks/auditWorkflowChange'
import { enforceWorkflow, WORKFLOW_STATUSES } from '@/payload/hooks/enforceWorkflow'
import { revalidateContent, revalidateDeletedContent } from '@/payload/hooks/revalidateContent'
import { setCreatedBy } from '@/payload/hooks/setCreatedBy'

/**
 * Read access shared by workflow collections: anonymous visitors only see the
 * public projection; editors additionally see their own drafts; publishers see
 * everything. The public projection is supplied by each collection because the
 * date and verification rules differ.
 */
export function workflowRead(publicWhere: () => Where): Access {
  return ({ req }) => {
    const user = req.user as AuthUser | null
    const where = publicWhere()
    if (!isActive(user)) return where
    if (canPublish(user)) return true
    if (user.role === 'editor') {
      return { or: [where, { createdBy: { equals: user.id } }] }
    }
    return where
  }
}

export function workflowUpdate(): Access {
  return ({ req }) => {
    const user = req.user as AuthUser | null
    if (!isActive(user)) return false
    if (canPublish(user)) return true
    if (user.role === 'editor') {
      const where: Where = { createdBy: { equals: user.id } }
      return where
    }
    return false
  }
}

/**
 * Version endpoints (`/api/<collection>/versions` and `/versions/<id>`) use
 * Payload's `readVersions` access, which defaults to letting any authenticated
 * user read every document's history. Draft revisions and reviewer notes are
 * not public: only active admins and publishers may inspect history; editors
 * and faculty use the document endpoints, which apply per-document access.
 */
export function workflowReadVersions(): Access {
  return ({ req }) => canPublish(req.user as AuthUser | null)
}

export function workflowAccess(publicWhere: () => Where): CollectionConfig['access'] {
  return {
    create: ({ req }) => canEditContent(req.user as AuthUser | null),
    read: workflowRead(publicWhere),
    readVersions: workflowReadVersions(),
    update: workflowUpdate(),
    delete: isAdmin,
  }
}

/** Shared reviewer note. Required when a publisher returns an item for changes. */
export const reviewNoteField: Field = {
  name: 'reviewNote',
  type: 'textarea',
  admin: {
    position: 'sidebar',
    description:
      'Reviewer feedback or the reason an item was returned for changes. Visible to staff only.',
  },
}

/** Fields every publishable record carries, including migration provenance. */
export function workflowFields(): Field[] {
  return [
    {
      name: 'workflowStatus',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      options: WORKFLOW_STATUSES.map((value) => ({ label: value.replace('_', ' '), value })),
      index: true,
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Changed with the workflow actions above, not by typing a status.',
      },
    },
    {
      name: 'publishedAt',
      type: 'date',
      admin: { readOnly: true, position: 'sidebar' },
    },
    reviewNoteField,
    {
      name: 'createdBy',
      type: 'relationship',
      relationTo: 'users',
      access: { update: adminOnlyField },
      admin: { readOnly: true, position: 'sidebar' },
    },
    legacySourceField,
  ]
}

/** Add the shared workflow panel and staff preview to a collection's admin config. */
export function workflowAdmin(
  collection: string,
  admin: NonNullable<CollectionConfig['admin']> = {},
): NonNullable<CollectionConfig['admin']> {
  const preview: GeneratePreviewURL = (doc) => {
    const id = doc?.id
    return id ? `/preview/${collection}/${String(id)}` : null
  }

  return {
    ...admin,
    components: {
      ...admin.components,
      edit: {
        ...admin.components?.edit,
        beforeDocumentControls: [
          ...(admin.components?.edit?.beforeDocumentControls ?? []),
          '/components/admin/WorkflowActions#WorkflowActions',
        ],
      },
    },
    preview: admin.preview ?? preview,
  }
}

export const legacySourceField: Field = {
  name: 'legacySourceId',
  type: 'text',
  unique: true,
  index: true,
  access: { create: () => false, update: () => false },
  admin: {
    readOnly: true,
    position: 'sidebar',
    description: 'Stable source identifier for an idempotent legacy import.',
  },
}

export function workflowHooks(
  extraBeforeChange: CollectionBeforeChangeHook[] = [],
): CollectionConfig['hooks'] {
  return {
    beforeChange: [setCreatedBy, enforceWorkflow, ...extraBeforeChange],
    afterChange: [auditWorkflowChange, revalidateContent],
    afterDelete: [revalidateDeletedContent],
  }
}

function collectIds(value: unknown, ids: Set<number | string>) {
  if (value === null || value === undefined) return
  if (Array.isArray(value)) {
    for (const item of value) collectIds(item, ids)
    return
  }
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>
    if ('id' in record && (typeof record.id === 'number' || typeof record.id === 'string')) {
      ids.add(record.id)
      return
    }
    for (const item of Object.values(record)) collectIds(item, ids)
    return
  }
  if (typeof value === 'number' || typeof value === 'string') ids.add(value)
}

function collectPath(value: unknown, segments: string[], ids: Set<number | string>) {
  if (value === null || value === undefined) return
  if (segments.length === 0) {
    collectIds(value, ids)
    return
  }
  if (Array.isArray(value)) {
    for (const item of value) collectPath(item, segments, ids)
    return
  }
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>
    const [head, ...rest] = segments
    if (head in record) collectPath(record[head], rest, ids)
  }
}

/**
 * Publication gate for media references. A record may only become public when
 * every referenced image or document is approved for public use. This closes
 * the gap where a record could be published while still pointing at a private
 * or consent-pending upload.
 */
export function requireApprovedMedia(paths: string[]): CollectionBeforeChangeHook {
  return async ({ data, req }) => {
    if (!data) return data
    if (data._status !== 'published' && data.workflowStatus !== 'published') return data

    const ids = new Set<number | string>()
    for (const path of paths) collectPath(data, path.split('.'), ids)
    if (ids.size === 0) return data

    const result = await req.payload.find({
      collection: 'media',
      where: { id: { in: [...ids] } },
      limit: ids.size,
      depth: 0,
      overrideAccess: true,
      req,
    })
    const byId = new Map(result.docs.map((doc) => [String(doc.id), doc]))

    for (const id of ids) {
      const media = byId.get(String(id))
      if (!media) throw new APIError(`Referenced media ${id} was not found.`, 400)
      if (media.consentStatus !== 'approved' || media.visibility !== 'public') {
        throw new APIError(
          `Media ${id} must be approved and public before this record can be published.`,
          400,
        )
      }
    }

    return data
  }
}

/** Blocks publication until a verification field says an official source exists. */
export function requireVerified(field = 'verificationStatus'): CollectionBeforeChangeHook {
  return ({ data, originalDoc }) => {
    if (!data) return data
    if (data._status !== 'published' && data.workflowStatus !== 'published') return data
    const status = data[field] ?? originalDoc?.[field]
    if (status !== 'verified') {
      throw new APIError(`Set ${field} to "verified" before publishing this record.`, 400)
    }
    return data
  }
}

/** Placement percentages are derived, never typed by an editor. */
export const derivePlacementPercentage: CollectionBeforeChangeHook = ({ data }) => {
  if (!data) return data
  const eligible = Number(data.eligibleStudents)
  const placed = Number(data.placedStudents)
  if (Number.isFinite(eligible) && Number.isFinite(placed) && eligible > 0) {
    data.placementPercentage = Math.round((placed / eligible) * 1000) / 10
  }
  return data
}

/** Accept only http(s) links; reject javascript:, data: and relative values. */
export function validateExternalUrl(value: unknown): true | string {
  if (value === null || value === undefined || value === '') return true
  if (typeof value !== 'string') return 'Enter a valid URL.'
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      return 'Only http and https links are allowed.'
    }
    return true
  } catch {
    return 'Enter a complete URL, including https://.'
  }
}
