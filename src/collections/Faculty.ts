import { APIError } from 'payload'
import type { Access, CollectionConfig, Where } from 'payload'

import {
  adminOnlyField,
  isAdmin,
  publisherOnlyField,
  staffEmailRead,
  staffEmailUpdate,
} from '@/access'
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

const readFaculty: Access = ({ req }) => {
  const user = req.user as AuthUser | null
  if (!isActive(user)) {
    const where: Where = { _status: { equals: 'published' } }
    return where
  }
  if (canPublish(user)) return true
  const where: Where = {
    or: [{ _status: { equals: 'published' } }, { createdBy: { equals: user.id } }],
  }
  if (user.role === 'editor') return where
  if (user.role === 'faculty') {
    const own: Where = {
      or: [{ _status: { equals: 'published' } }, { user: { equals: user.id } }],
    }
    return own
  }
  if (user.role === 'viewer') {
    const where: Where = { _status: { equals: 'published' } }
    return where
  }
  return false
}

const updateFaculty: Access = ({ req }) => {
  const user = req.user as AuthUser | null
  if (!isActive(user)) return false
  if (canPublish(user)) return true
  if (user.role === 'editor') {
    const where: Where = { createdBy: { equals: user.id } }
    return where
  }
  if (user.role === 'faculty') {
    const where: Where = { user: { equals: user.id } }
    return where
  }
  return false
}

export const Faculty: CollectionConfig = {
  slug: 'faculty',
  admin: workflowAdmin('faculty', {
    useAsTitle: 'name',
    defaultColumns: ['name', 'designation', 'workflowStatus', 'verificationStatus', 'updatedAt'],
    group: 'People',
    description:
      'Faculty can edit their own profile and submit it for review. A publisher verifies qualifications and approves publication.',
  }),
  access: {
    create: ({ req }) => canEditContent(req.user as AuthUser | null),
    read: readFaculty,
    readVersions: workflowReadVersions(),
    update: updateFaculty,
    delete: isAdmin,
  },
  versions: {
    drafts: true,
    maxPerDoc: 20,
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { description: 'Lowercase URL slug, for example: p-manasa.' },
    },
    { name: 'designation', type: 'text', required: true },
    {
      name: 'qualifications',
      type: 'text',
      admin: { description: 'Record only qualifications that have been verified.' },
    },
    { name: 'specialization', type: 'text' },
    { name: 'bio', type: 'textarea' },
    {
      name: 'joinedOn',
      type: 'date',
      admin: {
        description: 'Day the staff member joined, when stated by an official source.',
        date: { pickerAppearance: 'dayOnly' },
      },
    },
    {
      name: 'email',
      type: 'email',
      access: {
        read: staffEmailRead,
        update: staffEmailUpdate,
      },
      admin: { description: 'Publish only with the staff member’s consent.' },
    },
    {
      name: 'emailApproved',
      type: 'checkbox',
      defaultValue: false,
      access: { create: publisherOnlyField, update: publisherOnlyField },
      admin: { description: 'Tick only when the address may be shown publicly.' },
    },
    { name: 'photo', type: 'relationship', relationTo: 'media' },
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      unique: true,
      access: { create: publisherOnlyField, update: publisherOnlyField },
      admin: { description: 'Optional staff login that owns this profile.' },
    },
    {
      name: 'verificationStatus',
      type: 'select',
      required: true,
      defaultValue: 'unverified',
      access: { create: publisherOnlyField, update: publisherOnlyField },
      options: [
        { label: 'Verified source on file', value: 'verified' },
        { label: 'Pending verification', value: 'pending' },
        { label: 'Unverified', value: 'unverified' },
      ],
      index: true,
    },
    {
      name: 'displayOrder',
      type: 'number',
      defaultValue: 100,
      admin: { description: 'Lower numbers appear first.' },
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
  ],
  hooks: {
    beforeOperation: [guardDraftRead],
    beforeChange: [
      setCreatedBy,
      enforceWorkflow,
      requireApprovedMedia(['photo']),
      ({ data, originalDoc }) => {
        if (
          data._status === 'published' &&
          (data.verificationStatus ?? originalDoc?.verificationStatus) !== 'verified'
        ) {
          throw new APIError('Verify the faculty record before publishing.', 400)
        }
        return data
      },
    ],
    afterChange: [auditWorkflowChange, revalidateContent],
    afterDelete: [revalidateDeletedContent],
  },
  timestamps: true,
}
