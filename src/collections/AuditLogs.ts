import type { Access, CollectionConfig } from 'payload'

import { canPublish, hasRole, isActive, type AuthUser } from '@/lib/roles'

const readAuditLogs: Access = ({ req }) => {
  const user = req.user as AuthUser | null
  if (!isActive(user)) return false
  if (hasRole(user, 'admin')) return true
  if (canPublish(user)) return true
  if (user.role === 'editor' || user.role === 'faculty') {
    return { actor: { equals: user.id } }
  }
  return false
}

export const AuditLogs: CollectionConfig = {
  slug: 'audit-logs',
  admin: {
    useAsTitle: 'summary',
    defaultColumns: ['action', 'collectionSlug', 'summary', 'actor', 'createdAt'],
    group: 'Administration',
    description:
      'Append-only record of publish, archive, submit and reject decisions. Publishers see every entry; editors and faculty see their own actions.',
  },
  access: {
    read: readAuditLogs,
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
