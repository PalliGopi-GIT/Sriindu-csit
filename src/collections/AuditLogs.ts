import type { CollectionConfig } from 'payload'

import { isAdmin } from '@/access'

export const AuditLogs: CollectionConfig = {
  slug: 'audit-logs',
  admin: {
    useAsTitle: 'summary',
    defaultColumns: ['action', 'collectionSlug', 'summary', 'createdAt'],
    group: 'Administration',
  },
  access: {
    read: isAdmin,
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    {
      name: 'action',
      type: 'select',
      required: true,
      options: [
        { label: 'Published', value: 'published' },
        { label: 'Archived', value: 'archived' },
        { label: 'Workflow changed', value: 'workflow_changed' },
        { label: 'Account changed', value: 'account_changed' },
        { label: 'Media deleted', value: 'media_deleted' },
      ],
      index: true,
    },
    { name: 'collectionSlug', type: 'text', required: true, index: true },
    { name: 'documentId', type: 'text', required: true },
    { name: 'actor', type: 'relationship', relationTo: 'users' },
    { name: 'fromStatus', type: 'text' },
    { name: 'toStatus', type: 'text' },
    { name: 'summary', type: 'textarea', required: true },
    { name: 'metadata', type: 'json' },
  ],
  timestamps: true,
}
