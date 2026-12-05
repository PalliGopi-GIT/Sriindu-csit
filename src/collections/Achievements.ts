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

const publicAchievementWhere = (): Where => ({
  and: [
    { _status: { equals: 'published' } },
    { workflowStatus: { equals: 'published' } },
    { verificationStatus: { equals: 'verified' } },
  ],
})

export const Achievements: CollectionConfig = {
  slug: 'achievements',
  admin: workflowAdmin('achievements', {
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', 'date', 'verificationStatus', 'workflowStatus'],
    group: 'Content',
    description:
      'Awards and verified achievements only. Attach an approved image and a source before submitting.',
  }),
  access: workflowAccess(publicAchievementWhere),
  versions: { drafts: true, maxPerDoc: 20 },
  fields: [
    { name: 'title', type: 'text', required: true },
    slugField(),
    {
      name: 'category',
      type: 'select',
      required: true,
      defaultValue: 'department',
      options: [
        { label: 'Student', value: 'student' },
        { label: 'Faculty', value: 'faculty' },
        { label: 'Department', value: 'department' },
      ],
      index: true,
    },
    { name: 'date', type: 'date', required: true, index: true },
    { name: 'description', type: 'textarea' },
    {
      name: 'recipients',
      type: 'array',
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'role', type: 'text' },
      ],
    },
    { name: 'media', type: 'relationship', relationTo: 'media' },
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
  hooks: workflowHooks([requireVerified(), requireApprovedMedia(['media'])]),
  timestamps: true,
}
