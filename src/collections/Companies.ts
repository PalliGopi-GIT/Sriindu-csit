import type { Access, CollectionConfig } from 'payload'

import { isActive, type AuthUser } from '@/lib/roles'
import { isAdmin, isPublisher, publisherOnlyField } from '@/access'
import { slugField } from '@/fields/slugField'
import { legacySourceField, validateExternalUrl } from '@/payload/collections/workflow'

const readCompanies: Access = ({ req }) => {
  const user = req.user as AuthUser | null
  if (isActive(user) && user.role !== 'viewer') return true
  return { verified: { equals: true } }
}

export const Companies: CollectionConfig = {
  slug: 'companies',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'sector', 'verified', 'displayOrder'],
    group: 'Placements',
  },
  access: {
    read: readCompanies,
    create: isPublisher,
    update: isPublisher,
    delete: isAdmin,
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    slugField({ source: 'name' }),
    { name: 'sector', type: 'text' },
    { name: 'website', type: 'text', validate: validateExternalUrl },
    { name: 'description', type: 'textarea' },
    {
      name: 'logo',
      type: 'relationship',
      relationTo: 'media',
      admin: { description: 'Approved raster logo. Small SVG brand marks may stay as app assets.' },
    },
    {
      name: 'verified',
      type: 'checkbox',
      defaultValue: false,
      access: { create: publisherOnlyField, update: publisherOnlyField },
      index: true,
      admin: { description: 'Only verified recruiter relationships may be shown publicly.' },
    },
    { name: 'displayOrder', type: 'number', defaultValue: 100 },
    legacySourceField,
  ],
  timestamps: true,
}
