import type { CollectionConfig, Where } from 'payload'

import { publisherOnlyField } from '@/access'
import { slugField } from '@/fields/slugField'
import {
  requireApprovedMedia,
  requireVerified,
  workflowAccess,
  workflowAdmin,
  workflowFields,
  workflowHooks,
} from '@/payload/collections/workflow'

const publicStaffWhere = (): Where => ({
  and: [{ _status: { equals: 'published' } }, { workflowStatus: { equals: 'published' } }],
})

export const Staff: CollectionConfig = {
  slug: 'staff',
  admin: workflowAdmin('staff', {
    useAsTitle: 'name',
    defaultColumns: ['name', 'designation', 'verificationStatus', 'workflowStatus', 'updatedAt'],
    group: 'People',
    description:
      'Technical and support staff profiles. Verify the record and approve the photo before publishing.',
  }),
  access: workflowAccess(publicStaffWhere),
  versions: { drafts: true, maxPerDoc: 20 },
  fields: [
    { name: 'name', type: 'text', required: true },
    slugField({ source: 'name' }),
    { name: 'designation', type: 'text', required: true },
    { name: 'role', type: 'text' },
    { name: 'staffId', type: 'text', index: true },
    {
      name: 'email',
      type: 'email',
      access: {
        read: ({ req, doc }) =>
          Boolean(req.user) ||
          (doc as { emailApproved?: boolean } | undefined)?.emailApproved === true,
        update: ({ req }) => Boolean(req.user),
      },
      admin: { description: 'Publish only with the staff member’s consent.' },
    },
    {
      name: 'emailApproved',
      type: 'checkbox',
      defaultValue: false,
      access: { create: publisherOnlyField, update: publisherOnlyField },
    },
    { name: 'photo', type: 'relationship', relationTo: 'media' },
    { name: 'displayOrder', type: 'number', defaultValue: 100 },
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
    ...workflowFields(),
  ],
  hooks: workflowHooks([requireVerified(), requireApprovedMedia(['photo'])]),
  timestamps: true,
}
