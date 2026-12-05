import type { CollectionConfig, Where } from 'payload'

import { publisherOnlyField } from '@/access'
import {
  derivePlacementPercentage,
  requireApprovedMedia,
  requireVerified,
  workflowAccess,
  workflowAdmin,
  workflowFields,
  workflowHooks,
} from '@/payload/collections/workflow'

const publicReportWhere = (): Where => ({
  and: [
    { _status: { equals: 'published' } },
    { workflowStatus: { equals: 'published' } },
    { verificationStatus: { equals: 'verified' } },
  ],
})

export const PlacementReports: CollectionConfig = {
  slug: 'placement-reports',
  admin: workflowAdmin('placement-reports', {
    useAsTitle: 'academicYear',
    defaultColumns: [
      'academicYear',
      'eligibleStudents',
      'placedStudents',
      'placementPercentage',
      'verificationStatus',
      'workflowStatus',
    ],
    group: 'Placements',
    description:
      'Official year-wise figures only. Percentages are derived from the counts; verify the source document before publishing.',
  }),
  access: workflowAccess(publicReportWhere),
  versions: { drafts: true, maxPerDoc: 20 },
  fields: [
    {
      name: 'academicYear',
      type: 'text',
      required: true,
      index: true,
      admin: {
        description: 'The cohort this report describes. Never infer it from the page year.',
      },
    },
    { name: 'eligibleStudents', type: 'number', min: 0, required: true },
    {
      name: 'placedStudents',
      type: 'number',
      min: 0,
      required: true,
      validate: (
        value: number | null | undefined,
        { siblingData }: { siblingData: Record<string, unknown> },
      ) => {
        const eligible = siblingData.eligibleStudents
        if (typeof value !== 'number' || typeof eligible !== 'number') return true
        return value <= eligible || 'Placed students cannot exceed the eligible cohort.'
      },
      admin: { description: 'Count unique students, not offers.' },
    },
    { name: 'offersIssued', type: 'number', min: 0 },
    {
      name: 'placementPercentage',
      type: 'number',
      admin: { readOnly: true, description: 'Derived from the two counts above.' },
    },
    { name: 'highestPackageLpa', type: 'number', min: 0 },
    { name: 'averagePackageLpa', type: 'number', min: 0 },
    { name: 'medianPackageLpa', type: 'number', min: 0 },
    { name: 'sourceDocument', type: 'relationship', relationTo: 'media' },
    {
      name: 'sourceNote',
      type: 'textarea',
      admin: { description: 'Which official document, office and date confirms these figures?' },
    },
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
    },
    ...workflowFields(),
  ],
  hooks: workflowHooks([
    derivePlacementPercentage,
    requireVerified(),
    requireApprovedMedia(['sourceDocument']),
  ]),
  timestamps: true,
}
