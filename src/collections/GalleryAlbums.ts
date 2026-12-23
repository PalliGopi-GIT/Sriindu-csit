import type { CollectionConfig, Where } from 'payload'

import { slugField } from '@/fields/slugField'
import {
  requireApprovedMedia,
  validateExternalUrl,
  workflowAccess,
  workflowAdmin,
  workflowFields,
  workflowHooks,
} from '@/payload/collections/workflow'

const publicAlbumWhere = (): Where => ({
  and: [{ _status: { equals: 'published' } }, { workflowStatus: { equals: 'published' } }],
})

export const GalleryAlbums: CollectionConfig = {
  slug: 'gallery-albums',
  admin: workflowAdmin('gallery-albums', {
    useAsTitle: 'title',
    defaultColumns: ['title', 'academicYear', 'category', 'workflowStatus', 'updatedAt'],
    group: 'Memories',
    description:
      'Approved photos only. Set the cover, captions and order, then submit the album for review.',
  }),
  access: workflowAccess(publicAlbumWhere),
  versions: { drafts: true, maxPerDoc: 20 },
  fields: [
    { name: 'title', type: 'text', required: true },
    slugField(),
    {
      name: 'listOnCampusGallery',
      label: 'List on Campus Gallery',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Show this album in the campus gallery after publication.' },
    },
    {
      name: 'academicYear',
      type: 'text',
      index: true,
      admin: {
        description: 'For example: 2026-27. Leave blank only when the source does not state it.',
      },
    },
    {
      name: 'category',
      type: 'select',
      required: true,
      defaultValue: 'other',
      options: [
        { label: 'Academic', value: 'academic' },
        { label: 'Cultural', value: 'cultural' },
        { label: 'Technical', value: 'technical' },
        { label: 'Sports', value: 'sports' },
        { label: 'Workshop', value: 'workshop' },
        { label: 'Other', value: 'other' },
      ],
      index: true,
    },
    { name: 'description', type: 'textarea' },
    { name: 'cover', type: 'relationship', relationTo: 'media' },
    {
      name: 'items',
      type: 'array',
      admin: {
        description: 'Ordered local album. Every image must be approved before publication.',
      },
      fields: [
        { name: 'image', type: 'relationship', relationTo: 'media', required: true },
        { name: 'caption', type: 'text' },
        { name: 'credit', type: 'text' },
        { name: 'order', type: 'number', defaultValue: 0 },
      ],
    },
    {
      name: 'videos',
      type: 'array',
      admin: {
        description:
          'Approved videos in this album. Each needs a poster and a captions note; nothing loads until a visitor presses play.',
      },
      fields: [
        { name: 'video', type: 'relationship', relationTo: 'media', required: true },
        { name: 'title', type: 'text' },
        { name: 'caption', type: 'text' },
        { name: 'order', type: 'number', defaultValue: 0 },
      ],
    },
    {
      name: 'externalAlbumUrl',
      type: 'text',
      validate: validateExternalUrl,
      admin: {
        description:
          'Approved external album. Duplicate links must be merged or documented before publication.',
      },
    },
    { name: 'event', type: 'relationship', relationTo: 'events' },
    ...workflowFields(),
  ],
  hooks: workflowHooks([requireApprovedMedia(['cover', 'items.image', 'videos.video'])]),
  timestamps: true,
}
