import type { CollectionConfig, Where } from 'payload'

import { slugField } from '@/fields/slugField'
import {
  requireApprovedMedia,
  workflowAccess,
  workflowFields,
  workflowHooks,
} from '@/payload/collections/workflow'

const publicPageWhere = (): Where => ({
  and: [{ _status: { equals: 'published' } }, { workflowStatus: { equals: 'published' } }],
})

export const Pages: CollectionConfig = {
  slug: 'pages',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'section', 'workflowStatus', 'updatedAt'],
    group: 'Content',
  },
  access: workflowAccess(publicPageWhere),
  versions: { drafts: true, maxPerDoc: 30 },
  fields: [
    { name: 'title', type: 'text', required: true },
    slugField({ allowReserved: true }),
    {
      name: 'section',
      type: 'select',
      required: true,
      defaultValue: 'other',
      options: [
        { label: 'About / objectives', value: 'about' },
        { label: 'Academics', value: 'academics' },
        { label: 'Placements', value: 'placements' },
        { label: 'Resources', value: 'resources' },
        { label: 'Contact', value: 'contact' },
        { label: 'Policy', value: 'policy' },
        { label: 'Other', value: 'other' },
      ],
      index: true,
    },
    { name: 'excerpt', type: 'textarea' },
    { name: 'body', type: 'richText' },
    { name: 'heroImage', type: 'relationship', relationTo: 'media' },
    { name: 'seoTitle', type: 'text', maxLength: 70 },
    { name: 'seoDescription', type: 'textarea', maxLength: 180 },
    ...workflowFields(),
  ],
  hooks: workflowHooks([requireApprovedMedia(['heroImage'])]),
  timestamps: true,
}
