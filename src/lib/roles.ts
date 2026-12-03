export const ROLES = ['admin', 'publisher', 'editor', 'faculty'] as const

export type Role = (typeof ROLES)[number]

export type AuthUser = {
  id: number | string
  role?: Role
  status?: 'active' | 'disabled'
}

export const roleLabels: Record<Role, string> = {
  admin: 'Technical admin',
  publisher: 'HOD / publisher',
  editor: 'Editor / coordinator',
  faculty: 'Faculty',
}

export function isActive(user: AuthUser | null | undefined): user is AuthUser {
  return Boolean(user && user.status !== 'disabled')
}

export function hasRole(user: AuthUser | null | undefined, ...roles: Role[]): boolean {
  if (!isActive(user)) return false
  return Boolean(user?.role && roles.includes(user.role))
}

export function canPublish(user: AuthUser | null | undefined): boolean {
  return hasRole(user, 'admin', 'publisher')
}

export function canManageUsers(user: AuthUser | null | undefined): boolean {
  return hasRole(user, 'admin')
}

export function canEditContent(user: AuthUser | null | undefined): boolean {
  return hasRole(user, 'admin', 'publisher', 'editor')
}
