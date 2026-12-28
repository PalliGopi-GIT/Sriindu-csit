import type { Access, CollectionConfig, Where } from 'payload'

import { adminOnlyField, isAdmin } from '@/access'
import { canEditContent, canPublish, isActive, type AuthUser } from '@/lib/roles'
import {
  guardDraftRead,
  legacySourceField,
  requireApprovedMedia,
  reviewNoteField,
  workflowAdmin,
  workflowReadVersions,
} from '@/payload/collections/workflow'
import { auditWorkflowChange } from '@/payload/hooks/auditWorkflowChange'
import { enforceWorkflow, WORKFLOW_STATUSES } from '@/payload/hooks/enforceWorkflow'
import { revalidateContent, revalidateDeletedContent } from '@/payload/hooks/revalidateContent'
import { setCreatedBy } from '@/payload/hooks/setCreatedBy'

const publicAnnouncementWhere = (): Where => {
  const now = new Date().toISOString()
  return {
    and: [
      { _status: { equals: 'published' } },
      { workflowStatus: { equals: 'published' } },
      {
        or: [{ publishedAt: { exists: false } }, { publishedAt: { less_than_equal: now } }],
      },
      {
        or: [{ expiresAt: { exists: false } }, { expiresAt: { greater_than: now } }],
      },
    ],
  }
}

const readAnnouncements: Access = ({ req }) => {
  const user = req.user as AuthUser | null
  const publicWhere = publicAnnouncementWhere()
  if (!isActive(user)) return publicWhere
  if (canPublish(user)) return true
  if (user.role === 'editor') {
    return { or: [publicWhere, { createdBy: { equals: user.id } }] }
  }
  return publicWhere
}

const updateAnnouncements: Access = ({ req }) => {
  const user = req.user as AuthUser | null
  if (!isActive(user)) return false
  if (canPublish(user)) return true
  if (user.role === 'editor') return { createdBy: { equals: user.id } }
  return false
}

export const Announcements: CollectionConfig = {
  slug: 'announcements',
  admin: workflowAdmin('announcements', {
    useAsTitle: 'title',
    defaultColumns: ['title', 'workflowStatus', 'publishedAt', 'expiresAt', 'updatedAt'],
    group: 'Content',
    description:
      'Draft, then submit for review. A publisher approves it and it appears without a deploy. Expired notices drop out automatically.',
  }),
  access: {
    create: ({ req }) => canEditContent(req.user as AuthUser | null),
    read: readAnnouncements,
    readVersions: workflowReadVersions(),
    update: updateAnnouncements,
    delete: isAdmin,
  },
  versions: {
    drafts: true,
    maxPerDoc: 20,
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { description: 'Stable, lowercase URL slug.' },
    },
    {
      name: 'excerpt',
      type: 'textarea',
      required: true,
      admin: { description: 'Short summary shown in public lists.' },
    },
    { name: 'body', type: 'richText' },
    {
      name: 'publishedAt',
      type: 'date',
      admin: { description: 'Leave blank to publish immediately when approved.' },
    },
    {
      name: 'expiresAt',
      type: 'date',
      validate: (value, { siblingData }) => {
        const publishedAt = (siblingData as { publishedAt?: string | null } | undefined)
          ?.publishedAt
        if (!value || !publishedAt) return true
        const expires = new Date(value as unknown as string)
        const published = new Date(publishedAt)
        if (Number.isNaN(expires.getTime()) || Number.isNaN(published.getTime())) return true
        return expires > published || 'Expiry must be after the publish date.'
      },
      admin: { description: 'Optional. Expired notices drop out of public lists and search.' },
    },
    { name: 'pinned', type: 'checkbox', defaultValue: false, index: true },
    { name: 'priority', type: 'number', defaultValue: 0, index: true },
    { name: 'attachment', type: 'relationship', relationTo: 'media' },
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
    reviewNoteField,
    {
      name: 'createdBy',
      type: 'relationship',
      relationTo: 'users',
      access: { update: adminOnlyField },
      admin: { readOnly: true, position: 'sidebar' },
    },
    legacySourceField,
  ],
  hooks: {
    beforeOperation: [guardDraftRead],
    beforeChange: [setCreatedBy, enforceWorkflow, requireApprovedMedia(['attachment'])],
    afterChange: [auditWorkflowChange, revalidateContent],
    afterDelete: [revalidateDeletedContent],
  },
  timestamps: true,
}
