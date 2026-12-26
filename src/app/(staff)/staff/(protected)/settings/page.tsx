import { Frame } from '@/components/staff/Frame'
import { SettingsForm } from '@/components/staff/manage/SettingsForm'
import { requireSession } from '@/components/staff/session'
import { canManageUsers } from '@/lib/roles'

export default async function SettingsPage() {
  const { payload, user } = await requireSession()
  if (!canManageUsers(user))
    return (
      <Frame user={user} title="Site settings">
        <h1>Access denied</h1>
      </Frame>
    )
  const settings = await payload.findGlobal({
    slug: 'site-settings',
    user,
    overrideAccess: false,
    depth: 0,
  })
  return (
    <Frame user={user} title="Site settings">
      <h1>Site settings</h1>
      <SettingsForm settings={settings} />
    </Frame>
  )
}
