'use client'

import { startTransition, useActionState } from 'react'
import type { SiteSetting } from '@/payload-types'
import { saveSettings } from './settings'

export function SettingsForm({ settings }: { settings: SiteSetting }) {
  const [result, action, pending] = useActionState(saveSettings, { message: '' })
  const values = result.values
  return (
    <form
      className="panel manage-fields"
      key={result.stamp ?? 'initial'}
      onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        startTransition(() => action(form))
      }}
    >
      <input type="hidden" name="version" value={result.version ?? settings.updatedAt ?? ''} />
      {(['collegeName', 'departmentName', 'contactEmail', 'contactPhone', 'address'] as const).map(
        (key, i) => (
          <label className="field" key={key}>
            {['College name', 'Department name', 'Contact email', 'Contact phone', 'Address'][i]}
            <input
              defaultValue={values?.[key] ?? settings[key] ?? ''}
              name={key}
              required={i < 2}
              type={key === 'contactEmail' ? 'email' : 'text'}
            />
          </label>
        ),
      )}
      <fieldset>
        <legend>Show published records on the public website</legend>
        {(['News', 'Faculty', 'Staff', 'Resources'] as const).map((name) => (
          <label className="check-field" key={name}>
            <input
              defaultChecked={
                values
                  ? Boolean(values[('usePublished' + name) as keyof typeof values])
                  : Boolean(settings[('usePublished' + name) as keyof SiteSetting])
              }
              name={'usePublished' + name}
              type="checkbox"
            />
            {name}
          </label>
        ))}
      </fieldset>
      {result.message && <p role={result.saved ? 'status' : 'alert'}>{result.message}</p>}
      {result.conflict ? (
        <div className="actions">
          <button type="button" onClick={() => window.location.reload()}>
            Reload settings
          </button>
        </div>
      ) : null}
      {result.empty && (
        <label className="check-field">
          <input type="checkbox" name="confirmEmpty" required />I understand the empty sections and
          want to enable these switches
        </label>
      )}
      <button type="submit" className="primary" disabled={pending}>
        {pending ? 'Saving...' : 'Save settings'}
      </button>
    </form>
  )
}
