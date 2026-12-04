import type { CollectionConfig } from 'payload'

import { anyone, isAdmin, isPublisher } from '@/access'
import { legacySourceField } from '@/payload/collections/workflow'

export const Regulations: CollectionConfig = {
  slug: 'regulations',
  admin: {
    useAsTitle: 'code',
    defaultColumns: ['code', 'name', 'program', 'effectiveFrom'],
    group: 'Academics',
  },
  access: {
    read: anyone,
    create: isPublisher,
    update: isPublisher,
    delete: isAdmin,
  },
  fields: [
    { name: 'code', type: 'text', required: true, unique: true, index: true },
    { name: 'name', type: 'text', required: true },
    { name: 'program', type: 'relationship', relationTo: 'programs' },
    {
      name: 'effectiveFrom',
      type: 'text',
      admin: { description: 'Academic year the regulation took effect, for example: 2022-23.' },
    },
    { name: 'description', type: 'textarea' },
    { name: 'document', type: 'relationship', relationTo: 'media' },
    legacySourceField,
  ],
  timestamps: true,
}
