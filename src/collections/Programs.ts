import type { CollectionConfig } from 'payload'

import { anyone, isAdmin, isPublisher, publisherOnlyField } from '@/access'
import { slugField } from '@/fields/slugField'
import { legacySourceField } from '@/payload/collections/workflow'

export const Programs: CollectionConfig = {
  slug: 'programs',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'code', 'level', 'verificationStatus', 'updatedAt'],
    group: 'Academics',
  },
  access: {
    read: anyone,
    create: isPublisher,
    update: isPublisher,
    delete: isAdmin,
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    slugField({ source: 'name' }),
    { name: 'code', type: 'text', required: true, index: true },
    {
      name: 'level',
      type: 'select',
      required: true,
      defaultValue: 'ug',
      options: [
        { label: 'Undergraduate', value: 'ug' },
        { label: 'Postgraduate', value: 'pg' },
      ],
    },
    { name: 'durationYears', type: 'number', min: 1, max: 6, defaultValue: 4 },
    { name: 'intake', type: 'number', min: 0 },
    { name: 'description', type: 'textarea' },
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
      admin: { description: 'Only verified programmes may be presented as official.' },
    },
    { name: 'document', type: 'relationship', relationTo: 'media' },
    { name: 'displayOrder', type: 'number', defaultValue: 100 },
    legacySourceField,
  ],
  timestamps: true,
}
