'use server'

import { canManageUsers } from '@/lib/roles'
import {
  getPublishedAnnouncements,
  getPublishedFaculty,
  getPublishedResources,
  getPublishedStaff,
} from '@/server/content'
import { session } from '../session'

const sources = {
  usePublishedNews: () => getPublishedAnnouncements(1),
  usePublishedFaculty: getPublishedFaculty,
  usePublishedStaff: getPublishedStaff,
  usePublishedResources: () => getPublishedResources(1),
}

const textFields = [
  'collegeName',
  'departmentName',
  'contactEmail',
  'contactPhone',
  'address',
] as const

type TextField = (typeof textFields)[number]

export type SettingsState = {
  message: string
  saved?: boolean
  empty?: boolean
  conflict?: boolean
  version?: string
  stamp?: number
  values?: Partial<Record<TextField, string>> & Partial<Record<keyof typeof sources, boolean>>
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const phonePattern = /^[0-9+()\-\s]{6,30}$/

export async function saveSettings(_: SettingsState, form: FormData): Promise<SettingsState> {
  const staff = await session()
  if (!staff || !canManageUsers(staff.user)) return { message: 'Administrator access is required.' }
  const { payload, user } = staff
  const access = { user, overrideAccess: false } as const
  const stamp = Date.now()
  const values: SettingsState['values'] = Object.fromEntries(
    textFields.map((field) => [field, String(form.get(field) ?? '').trim()]),
  ) as SettingsState['values']
  for (const key of Object.keys(sources) as (keyof typeof sources)[]) {
    values![key] = form.get(key) === 'on'
  }

  if (!values!.collegeName || values!.collegeName.length < 2) {
    return { message: 'Enter the full college name.', values, stamp }
  }
  if (!values!.departmentName || values!.departmentName.length < 2) {
    return { message: 'Enter the full department name.', values, stamp }
  }
  if (values!.contactEmail && !emailPattern.test(values!.contactEmail)) {
    return { message: 'Enter a valid contact email address, or leave it blank.', values, stamp }
  }
  if (values!.contactPhone && !phonePattern.test(values!.contactPhone)) {
    return { message: 'Enter a valid contact phone number, or leave it blank.', values, stamp }
  }
  if ((values!.address ?? '').length > 500) {
    return { message: 'Keep the address under 500 characters.', values, stamp }
  }

  try {
    const current = await payload.findGlobal({ slug: 'site-settings', ...access })
    if (String(current.updatedAt ?? '') !== String(form.get('version') ?? '')) {
      return {
        message:
          'Settings changed in another tab or session. Reload before saving so you do not overwrite the newer values.',
        conflict: true,
        values,
        stamp,
      }
    }

    // Payload treats an empty string as "no change" for text fields. Optional
    // fields must be sent as null so a staff member can clear a value.
    const data: Record<string, string | boolean | null> = { ...values }
    for (const key of ['contactEmail', 'contactPhone', 'address'] as const) {
      if (data[key] === '') data[key] = null
    }
    const empty: string[] = []
    await Promise.all(
      (Object.keys(sources) as (keyof typeof sources)[]).map(async (key) => {
        if (data[key] && !current[key] && !(await sources[key]()).length) {
          empty.push(key.replace('usePublished', ''))
        }
      }),
    )
    if (empty.length && form.get('confirmEmpty') !== 'on') {
      return {
        message:
          'No published records exist for ' +
          empty.sort((left, right) => left.localeCompare(right)).join(', ') +
          '. Enabling these switches will show empty sections.',
        empty: true,
        values,
        stamp,
      }
    }

    const updated = await payload.updateGlobal({
      slug: 'site-settings',
      ...access,
      data: data as never,
    })
    return {
      message: 'Settings saved.',
      saved: true,
      version: String(updated.updatedAt ?? ''),
      values,
      stamp,
    }
  } catch {
    return {
      message: 'Settings could not be saved. Check the fields and try again.',
      values,
      stamp,
    }
  }
}
