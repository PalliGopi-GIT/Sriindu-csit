import type { CollectionConfig, Where } from 'payload'

import { slugField } from '@/fields/slugField'
import {
  requireApprovedMedia,
  workflowAccess,
  workflowAdmin,
  workflowFields,
  workflowHooks,
} from '@/payload/collections/workflow'

const publicFacilityWhere = (): Where => ({
  and: [{ _status: { equals: 'published' } }, { workflowStatus: { equals: 'published' } }],
})

export const Facilities: CollectionConfig = {
  slug: 'facilities',
  admin: workflowAdmin('facilities', {
    useAsTitle: 'name',
    defaultColumns: ['name', 'category', 'workflowStatus', 'displayOrder', 'updatedAt'],
    group: 'Campus',
    description:
      'Labs, classrooms, library and seminar halls. Add approved photos and captions, then submit for review.',
  }),
  access: workflowAccess(publicFacilityWhere),
  versions: { drafts: true, maxPerDoc: 20 },
  fields: [
    { name: 'name', type: 'text', required: true },
    slugField({ source: 'name' }),
    {
      name: 'category',
      type: 'select',
      required: true,
      defaultValue: 'other',
      options: [
        { label: 'Laboratory', value: 'laboratory' },
        { label: 'Classroom', value: 'classroom' },
        { label: 'Library', value: 'library' },
        { label: 'Seminar hall / auditorium', value: 'seminar_hall' },
        { label: 'Other', value: 'other' },
      ],
      index: true,
    },
    { name: 'summary', type: 'textarea' },
    { name: 'description', type: 'textarea' },
    {
      name: 'features',
      type: 'array',
      fields: [{ name: 'feature', type: 'text', required: true }],
    },
    {
      name: 'photos',
      type: 'array',
      fields: [
        { name: 'image', type: 'relationship', relationTo: 'media', required: true },
        { name: 'caption', type: 'text' },
        { name: 'order', type: 'number', defaultValue: 0 },
      ],
    },
    { name: 'displayOrder', type: 'number', defaultValue: 100 },
    ...workflowFields(),
  ],
  hooks: workflowHooks([requireApprovedMedia(['photos.image'])]),
  timestamps: true,
}
