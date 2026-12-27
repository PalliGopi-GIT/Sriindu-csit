import type { CollectionBeforeLoginHook, CollectionConfig } from 'payload'
import { APIError } from 'payload'

import { adminOnlyField, isAdmin, isAdminOrSelf, updateUser } from '@/access'
import { isActive, hasRole, roleLabels, ROLES, type AuthUser } from '@/lib/roles'
import { shouldUseSecureCookies } from '@/lib/secure-cookies'

const denyDisabledUser: CollectionBeforeLoginHook = async ({ user }) => {
  if (!isActive(user as AuthUser)) {
    throw new APIError('This account has been disabled. Contact a technical administrator.', 403)
  }
}

export const Users: CollectionConfig = {
  slug: 'users',
  auth: {
    tokenExpiration: 60 * 60 * 8,
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
    cookies: {
      sameSite: 'Lax',
      secure: shouldUseSecureCookies(),
    },
  },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['name', 'email', 'role', 'status', 'updatedAt'],
    group: 'Administration',
  },
  access: {
    admin: ({ req }) =>
      hasRole(req.user as AuthUser | null, 'admin', 'publisher', 'editor', 'faculty'),
    create: isAdmin,
    read: isAdminOrSelf,
    update: updateUser,
    delete: isAdmin,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      admin: { description: 'Full name of the staff member.' },
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'faculty',
      options: ROLES.map((value) => ({ label: roleLabels[value], value })),
      access: {
        create: adminOnlyField,
        update: adminOnlyField,
      },
      admin: {
        description:
          'Admins manage accounts, publishers approve content, editors prepare drafts, faculty edit their own profile.',
      },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'active',
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Disabled', value: 'disabled' },
      ],
      access: {
        create: adminOnlyField,
        update: adminOnlyField,
      },
      admin: { description: 'Disabled accounts cannot sign in, even with an existing session.' },
    },
  ],
  hooks: {
    beforeChange: [
      ({ data, operation, req }) => {
        if (operation === 'create' && !req.user && req.context.provisionStaff !== true) {
          throw new APIError('Staff accounts must be provisioned by an administrator.', 403)
        }
        return data
      },
    ],
    beforeLogin: [denyDisabledUser],
  },
  timestamps: true,
}
