import { createHash, randomUUID } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import type { CollectionBeforeValidateHook, CollectionConfig } from 'payload'
import { APIError } from 'payload'

import { isAdmin, isStaff, publicReadMedia, publisherOnlyField, updateMedia } from '@/access'
import { preventReferencedMediaDelete } from '@/payload/hooks/preventReferencedMediaDelete'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'application/pdf',
])

const normaliseUpload: CollectionBeforeValidateHook = ({ data, req }) => {
  if (!req.file || !data) return data

  if (!ALLOWED_MIME_TYPES.has(req.file.mimetype)) {
    throw new APIError(
      'Unsupported file type. Upload JPEG, PNG, WebP, AVIF or PDF. SVG and HTML uploads are not accepted.',
      400,
    )
  }

  if (req.file.size > MAX_UPLOAD_BYTES) {
    throw new APIError('File is larger than the 5 MB upload limit.', 400)
  }

  data.originalFilename = req.context.originalFilename ?? req.file.name
  if (req.file.data) {
    data.checksum = createHash('sha256').update(req.file.data).digest('hex')
  }

  return data
}

export const Media: CollectionConfig = {
  slug: 'media',
  admin: {
    useAsTitle: 'filename',
    defaultColumns: ['filename', 'alt', 'consentStatus', 'visibility', 'updatedAt'],
    group: 'Content',
  },
  upload: {
    staticDir: path.resolve(dirname, '../../media'),
    mimeTypes: [...ALLOWED_MIME_TYPES],
    imageSizes: [
      { name: 'thumbnail', width: 400, height: 400, position: 'centre' },
      { name: 'card', width: 800 },
      { name: 'hero', width: 1600 },
    ],
    adminThumbnail: 'thumbnail',
    focalPoint: true,
  },
  access: {
    read: publicReadMedia,
    create: isStaff,
    update: updateMedia,
    delete: isAdmin,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
      admin: { description: 'Describe the image for screen-reader users. Required.' },
    },
    { name: 'caption', type: 'text' },
    { name: 'credit', type: 'text' },
    {
      name: 'consentStatus',
      access: { create: publisherOnlyField, update: publisherOnlyField },
      type: 'select',
      required: true,
      defaultValue: 'pending',
      options: [
        { label: 'Approved', value: 'approved' },
        { label: 'Pending', value: 'pending' },
        { label: 'Denied', value: 'denied' },
      ],
      index: true,
      admin: { description: 'Only approved media may be published.' },
    },
    {
      name: 'visibility',
      access: { create: publisherOnlyField, update: publisherOnlyField },
      type: 'select',
      required: true,
      defaultValue: 'private',
      options: [
        { label: 'Public', value: 'public' },
        { label: 'Private', value: 'private' },
      ],
      index: true,
    },
    { name: 'academicYear', type: 'text', admin: { description: 'For example: 2026-27.' } },
    { name: 'originalFilename', type: 'text', admin: { readOnly: true } },
    { name: 'checksum', type: 'text', admin: { readOnly: true } },
    {
      name: 'uploadedBy',
      type: 'relationship',
      relationTo: 'users',
      access: { update: () => false },
      admin: { readOnly: true },
    },
  ],
  hooks: {
    beforeOperation: [
      ({ req, operation }) => {
        if (req.file && ['create', 'update', 'updateByID'].includes(operation)) {
          req.context.originalFilename = req.file.name
          req.file.name = randomUUID() + path.extname(req.file.name).toLowerCase()
        }
      },
    ],
    beforeValidate: [normaliseUpload],
    beforeChange: [
      ({ data, req, operation }) => {
        if (operation === 'create' && req.user) {
          data.uploadedBy = (req.user as { id: number | string }).id
        }
        return data
      },
    ],
    beforeDelete: [preventReferencedMediaDelete],
  },
  timestamps: true,
}
