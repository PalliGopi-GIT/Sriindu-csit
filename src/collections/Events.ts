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

const publicEventWhere = (): Where => ({
  and: [{ _status: { equals: 'published' } }, { workflowStatus: { equals: 'published' } }],
})

const readEvents: Access = ({ req }) => {
  const user = req.user as AuthUser | null
  const publicWhere = publicEventWhere()
  if (!isActive(user)) return publicWhere
  if (canPublish(user)) return true
  if (user.role === 'editor') {
    return { or: [publicWhere, { createdBy: { equals: user.id } }] }
  }
  return publicWhere
}

const updateEvents: Access = ({ req }) => {
  const user = req.user as AuthUser | null
  if (!isActive(user)) return false
  if (canPublish(user)) return true
  if (user.role === 'editor') return { createdBy: { equals: user.id } }
  return false
}

export const Events: CollectionConfig = {
  slug: 'events',
  admin: workflowAdmin('events', {
    useAsTitle: 'title',
    defaultColumns: ['title', 'academicYear', 'startDate', 'workflowStatus', 'updatedAt'],
    group: 'Content',
    description:
      'Create the event, add approved photos with captions and order, then submit it for review. The publisher approves the album and homepage feature.',
  }),
  access: {
    create: ({ req }) => canEditContent(req.user as AuthUser | null),
    read: readEvents,
    readVersions: workflowReadVersions(),
    update: updateEvents,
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
    { name: 'description', type: 'textarea' },
    {
      name: 'academicYear',
      type: 'text',
      required: true,
      index: true,
      admin: { description: 'For example: 2026-27.' },
    },
    {
      name: 'category',
      type: 'select',
      required: true,
      defaultValue: 'other',
      options: [
        { label: 'Academic', value: 'academic' },
        { label: 'Cultural', value: 'cultural' },
        { label: 'Technical', value: 'technical' },
        { label: 'Sports', value: 'sports' },
        { label: 'Other', value: 'other' },
      ],
      index: true,
    },
    { name: 'startDate', type: 'date', required: true, index: true },
    {
      name: 'endDate',
      type: 'date',
      validate: (value, { siblingData }) => {
        const startDate = (siblingData as { startDate?: string | null } | undefined)?.startDate
        if (!value || !startDate) return true
        const end = new Date(value as unknown as string)
        const start = new Date(startDate)
        if (Number.isNaN(end.getTime()) || Number.isNaN(start.getTime())) return true
        return end >= start || 'End date must be on or after the start date.'
      },
    },
    { name: 'cover', type: 'relationship', relationTo: 'media' },
    {
      name: 'gallery',
      type: 'array',
      admin: { description: 'Ordered event album. Every item needs approved media and alt text.' },
      fields: [
        { name: 'image', type: 'relationship', relationTo: 'media', required: true },
        { name: 'caption', type: 'text' },
        { name: 'order', type: 'number', defaultValue: 0 },
      ],
    },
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
    beforeChange: [setCreatedBy, enforceWorkflow, requireApprovedMedia(['cover', 'gallery.image'])],
    afterChange: [auditWorkflowChange, revalidateContent],
    afterDelete: [revalidateDeletedContent],
  },
  timestamps: true,
}
