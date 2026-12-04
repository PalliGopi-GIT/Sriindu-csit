import type { CollectionConfig } from 'payload'

import { anyone, isAdmin, isPublisher } from '@/access'
import { legacySourceField } from '@/payload/collections/workflow'

export const AcademicYears: CollectionConfig = {
  slug: 'academic-years',
  admin: {
    useAsTitle: 'label',
    defaultColumns: ['label', 'startDate', 'endDate', 'isCurrent'],
    group: 'Academics',
  },
  access: {
    read: anyone,
    create: isPublisher,
    update: isPublisher,
    delete: isAdmin,
  },
  fields: [
    {
      name: 'label',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { description: 'Institutional label, for example: 2026-27.' },
    },
    { name: 'startDate', type: 'date', required: true },
    { name: 'endDate', type: 'date', required: true },
    { name: 'isCurrent', type: 'checkbox', defaultValue: false, index: true },
    { name: 'notes', type: 'textarea' },
    legacySourceField,
  ],
  timestamps: true,
}
