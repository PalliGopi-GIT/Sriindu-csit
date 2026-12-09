'use server'

import { canManageUsers } from '@/lib/roles'
import { getPublishedAnnouncements, getPublishedFaculty, getPublishedResources, getPublishedStaff } from '@/server/content'
import { session } from '../session'

const sources = {
  usePublishedNews: () => getPublishedAnnouncements(1),
  usePublishedFaculty: getPublishedFaculty,
  usePublishedStaff: getPublishedStaff,
  usePublishedResources: () => getPublishedResources(1),
}

export async function saveSettings(_: { message: string; empty?: boolean; saved?: boolean }, form: FormData) {
  const staff = await session()
  if (!staff || !canManageUsers(staff.user)) return { message: 'Administrator access is required.' }
  const access = { user: staff.user, overrideAccess: false } as const
  try {
    const current = await staff.payload.findGlobal({ slug: 'site-settings', ...access })
    if (String(current.updatedAt ?? '') !== form.get('version')) return { message: 'Settings changed. Reload before saving.' }
    const data: Record<string, string | boolean> = {}
    for (const key of ['collegeName','departmentName','contactEmail','contactPhone','address']) data[key] = String(form.get(key) ?? '').trim()
    const empty: string[] = []
    await Promise.all((Object.keys(sources) as (keyof typeof sources)[]).map(async key => {
      data[key] = form.get(key) === 'on'
      if (data[key] && !current[key] && !(await sources[key]()).length) empty.push(key.replace('usePublished',''))
    }))
    if (empty.length && form.get('confirmEmpty') !== 'on') return { message: 'No published records for ' + empty.join(', ') + '. Enabling these switches will show empty sections.', empty: true }
    const updated = await staff.payload.updateGlobal({ slug: 'site-settings', ...access, data })
    return { message: 'Settings saved.', saved: true, version: updated.updatedAt }
  } catch { return { message: 'Settings could not be saved. Check the fields and try again.' } }
}
