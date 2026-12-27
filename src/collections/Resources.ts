import type { CollectionBeforeChangeHook, CollectionConfig, Where } from 'payload'
import { APIError } from 'payload'

import { publisherOnlyField } from '@/access'
import { slugField } from '@/fields/slugField'
import {
  requireApprovedMedia,
  validateExternalUrl,
  workflowAccess,
  workflowAdmin,
  workflowFields,
  workflowHooks,
} from '@/payload/collections/workflow'

const publicResourceWhere = (): Where => {
  const now = new Date().toISOString()
  return {
    and: [
      { _status: { equals: 'published' } },
      { workflowStatus: { equals: 'published' } },
      { verifiedSource: { equals: true } },
      { or: [{ publishedAt: { exists: false } }, { publishedAt: { less_than_equal: now } }] },
      { or: [{ expiresAt: { exists: false } }, { expiresAt: { greater_than: now } }] },
    ],
  }
}

const requireVerifiedSource: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  if (!data) return data
  if (data._status !== 'published' && data.workflowStatus !== 'published') return data
  const verified = data.verifiedSource ?? originalDoc?.verifiedSource
  if (verified !== true) {
    throw new APIError('Confirm that the source is verified before publishing this resource.', 400)
  }
  return data
}

export const Resources: CollectionConfig = {
  slug: 'resources',
  admin: workflowAdmin('resources', {
    useAsTitle: 'title',
    defaultColumns: ['title', 'type', 'year', 'semester', 'workflowStatus', 'updatedAt'],
    group: 'Academics',
    description:
      'Upload an approved PDF or link a verified external source. Publishers confirm the source before it appears publicly.',
  }),
  access: workflowAccess(publicResourceWhere),
  versions: { drafts: true, maxPerDoc: 20 },
  fields: [
    { name: 'title', type: 'text', required: true },
    slugField(),
    {
      name: 'type',
      type: 'select',
      required: true,
      defaultValue: 'notes',
      options: [
        { label: 'Notes', value: 'notes' },
        { label: 'Question bank', value: 'question_paper' },
        { label: 'Previous question papers', value: 'previous_papers' },
        { label: 'Lab manual', value: 'lab_manual' },
        { label: 'Syllabus', value: 'syllabus' },
        { label: 'Timetable', value: 'timetable' },
        { label: 'Academic calendar', value: 'academic_calendar' },
        { label: 'Other', value: 'other' },
      ],
      index: true,
    },
    { name: 'program', type: 'relationship', relationTo: 'programs' },
    { name: 'regulation', type: 'relationship', relationTo: 'regulations' },
    { name: 'subject', type: 'relationship', relationTo: 'subjects' },
    { name: 'year', type: 'number', min: 1, max: 4, index: true },
    { name: 'semester', type: 'number', min: 1, max: 8, index: true },
    { name: 'academicYear', type: 'text', index: true },
    { name: 'description', type: 'textarea' },
    {
      name: 'file',
      type: 'relationship',
      relationTo: 'media',
      admin: {
        description: 'Approved PDF or image. Leave blank when linking to an external resource.',
      },
    },
    {
      name: 'externalUrl',
      type: 'text',
      validate: validateExternalUrl,
      admin: { description: 'Only for sources whose ownership and permission have been verified.' },
    },
    { name: 'sourceName', type: 'text' },
    {
      name: 'verifiedSource',
      type: 'checkbox',
      defaultValue: false,
      access: { create: publisherOnlyField, update: publisherOnlyField },
      index: true,
      admin: {
        description: 'Required before publishing. Confirm ownership, permission and a live URL.',
      },
    },
    {
      name: 'expiresAt',
      type: 'date',
      validate: (value, { siblingData }) => {
        const publishedAt = (siblingData as { publishedAt?: string | null } | undefined)
          ?.publishedAt
        if (!value || !publishedAt) return true
        const expires = new Date(value as unknown as string)
        const published = new Date(publishedAt)
        if (Number.isNaN(expires.getTime()) || Number.isNaN(published.getTime())) return true
        return expires > published || 'Expiry must be after the publish date.'
      },
      admin: { description: 'Optional. Expired resources drop out of public lists and search.' },
    },
    ...workflowFields(),
  ],
  hooks: workflowHooks([requireApprovedMedia(['file']), requireVerifiedSource]),
  timestamps: true,
}
