import {
  canEditContent,
  canManageUsers,
  canPublish,
  isActive,
  isReadOnlyViewer,
  type AuthUser,
} from '@/lib/roles'

export const catalog = {
  faculty: [
    'Faculty directory',
    'name',
    'Published profiles have individual pages. The faculty switch controls the original directory.',
  ],
  staff: [
    'Technical staff',
    'name',
    'The staff switch controls the technical staff list on the faculty page.',
  ],
  achievements: [
    'Achievements',
    'title',
    'Verified, published achievements appear on the achievements page.',
  ],
  pages: ['Department pages', 'title', 'Published pages have shareable addresses under /pages.'],
  facilities: [
    'Facilities',
    'name',
    'Published facilities have detail pages. The four original infrastructure pages are maintained separately.',
  ],
  resources: [
    'Academic resources',
    'title',
    'The resources switch controls the original resource lists. Verification and publication dates apply.',
  ],
  'academic-years': ['Academic years', 'label', 'Reference data for staff and public API readers.'],
  programs: ['Programs', 'name', 'Program reference data is available through the public API.'],
  regulations: [
    'Regulations',
    'code',
    'Regulation reference data is available through the public API.',
  ],
  subjects: ['Subjects', 'name', 'Subject reference data is available through the public API.'],
  companies: [
    'Companies',
    'name',
    'Verified companies are available through the public API. The original placements page is maintained separately.',
  ],
  'placement-reports': [
    'Placement reports',
    'academicYear',
    'Verified, published reports are available through the API. The original placements page is maintained separately.',
  ],
  users: [
    'Staff accounts',
    'name',
    'Administrators create named staff accounts and manage access.',
  ],
  'audit-logs': ['Audit log', 'summary', 'Publishing decisions and other recorded actions.'],
} as const

export type ManagedCollection = keyof typeof catalog
export function isManaged(value: string): value is ManagedCollection {
  return Object.hasOwn(catalog, value)
}

export function canOpen(collection: ManagedCollection, user: AuthUser) {
  if (isReadOnlyViewer(user)) return false
  if (collection === 'users') return canManageUsers(user)
  if (collection === 'audit-logs') return isActive(user)
  if (collection === 'staff') return canPublish(user)
  if (
    [
      'academic-years',
      'programs',
      'regulations',
      'subjects',
      'companies',
      'placement-reports',
    ].includes(collection)
  )
    return canPublish(user)
  return canEditContent(user)
}

export type Values = Record<string, unknown>
export type EditorField = {
  name: string
  label: string
  type: string
  required?: boolean
  min?: number
  max?: number
  maxLength?: number
  options?: { label: string; value: string }[]
  relation?: string
  fields?: EditorField[]
  initial?: unknown
}
