import type { CollectionConfig } from 'payload'

import { anyone, isAdmin, isPublisher } from '@/access'
import { legacySourceField } from '@/payload/collections/workflow'

export const Subjects: CollectionConfig = {
  slug: 'subjects',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'code', 'program', 'year', 'semester'],
    group: 'Academics',
  },
  access: {
    read: anyone,
    create: isPublisher,
    update: isPublisher,
    delete: isAdmin,
  },
  fields: [
    { name: 'name', type: 'text', required: true, index: true },
    { name: 'code', type: 'text', index: true },
    { name: 'program', type: 'relationship', relationTo: 'programs' },
    { name: 'regulation', type: 'relationship', relationTo: 'regulations' },
    { name: 'year', type: 'number', min: 1, max: 4, index: true },
    {
      name: 'semester',
      type: 'number',
      min: 1,
      max: 8,
      index: true,
      admin: {
        description: 'Use the first semester for combined labels and record the label below.',
      },
    },
    { name: 'semesterLabel', type: 'text' },
    { name: 'credits', type: 'number', min: 0 },
    { name: 'syllabus', type: 'relationship', relationTo: 'media' },
    legacySourceField,
  ],
  timestamps: true,
}
