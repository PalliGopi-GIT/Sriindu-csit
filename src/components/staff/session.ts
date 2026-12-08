import 'server-only'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { isActive } from '@/lib/roles'

export async function session() {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || !isActive(user)) return null
  const current = await payload.findByID({
    collection: 'users',
    id: user.id,
    user,
    overrideAccess: false,
    depth: 0,
    disableErrors: true,
  })
  if (!current || !isActive(current)) return null
  return { payload, user: { ...current, collection: 'users' as const } }
}

export async function requireSession() {
  const staff = await session()
  if (!staff) redirect('/staff/login')
  return staff
}
