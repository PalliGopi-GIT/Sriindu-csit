import type { CollectionBeforeChangeHook } from 'payload'

import type { AuthUser } from '@/lib/roles'

export const setCreatedBy: CollectionBeforeChangeHook = ({ data, req, operation }) => {
  if (operation === 'create' && req.user) {
    data.createdBy = (req.user as AuthUser).id
  }
  return data
}
