'use client'

import { startTransition, useActionState } from 'react'
import type { SiteSetting } from '@/payload-types'
import { saveSettings } from './settings'

export function SettingsForm({ settings }: { settings: SiteSetting }) {
  const [result, action, pending] = useActionState(saveSettings, { message: '' })
  return <form className="panel manage-fields" onSubmit={event => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    startTransition(() => action(form))
  }}>
    <input type="hidden" name="version" value={result.version ?? settings.updatedAt ?? ''} />
    {(['collegeName','departmentName','contactEmail','contactPhone','address'] as const).map((key, i) =>
      <label className="field" key={key}>{['College name','Department name','Contact email','Contact phone','Address'][i]}
        <input defaultValue={settings[key] ?? ''} name={key} required={i<2} type={key === 'contactEmail' ? 'email' : 'text'} /></label>)}
    <fieldset><legend>Show published records on the public website</legend>
      {(['News','Faculty','Staff','Resources'] as const).map(name => <label className="check-field" key={name}>
        <input type="checkbox" defaultChecked={Boolean(settings['usePublished'+name as keyof SiteSetting])} name={'usePublished'+name} />{name}</label>)}</fieldset>
    {result.message && <p role={result.saved ? 'status' : 'alert'}>{result.message}</p>}
    {result.empty && <label><input type="checkbox" name="confirmEmpty" required />Enable the empty sections</label>}
    <button type="submit" className="primary" disabled={pending}>Save settings</button>
  </form>
}
