'use client'

import { useEffect, useId, useState } from 'react'

const titles: Record<string, string> = { media: 'alt', programs: 'name', regulations: 'code', subjects: 'name', users: 'name' }
export function RelationField({ label, relation, value, onChange, required }: {
  label: string; relation: string; value: unknown; onChange: (value: number | null) => void; required?: boolean
}) {
  const inputId = useId()
  const [query, setQuery] = useState('')
  const [options, setOptions] = useState<{ id: number; title: string }[]>([])
  const [error, setError] = useState(false)
  const title = titles[relation]
  useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ limit: '30', depth: '0', sort: title, ['select['+title+']']: 'true' })
        if (query) params.set('where['+title+'][like]', query)
        const base = '/api/' + relation
        const get = async (url: string) => {
          const res = await fetch(url, { signal: controller.signal, cache: 'no-store' })
          if (!res.ok) throw new Error('Lookup failed')
          return res.json()
        }
        const { docs } = await get(base + '?' + params)
        if (value && !docs.some((d: { id: number }) => d.id === value)) {
          const current = await get(base + '/' + value + '?depth=0&select['+title+']=true')
          docs.unshift(current)
        }
        if (!controller.signal.aborted) {
          setOptions(docs.map((d: Record<string, unknown>) => ({ id: Number(d.id), title: String(d[title] || 'Unnamed record') })))
          setError(false)
        }
      } catch { if (!controller.signal.aborted) setError(true) }
    }, 150)
    return () => { clearTimeout(timer); controller.abort() }
  }, [query, relation, title, value])
  return <div className="field"><label htmlFor={inputId + '-search'}>Find {label.toLowerCase()}</label>
    <input id={inputId+'-search'} type="search" value={query} onChange={e => setQuery(e.target.value)} />
    <label htmlFor={inputId}>{label}</label><select id={inputId} value={String(value ?? '')} required={required} onChange={e => onChange(e.target.value ? Number(e.target.value) : null)}>
      <option value="">Choose a record</option>{options.map(o => <option key={o.id} value={o.id}>{o.title}</option>)}</select>
    {error && <p role="alert">Could not load available records.</p>}</div>
}
