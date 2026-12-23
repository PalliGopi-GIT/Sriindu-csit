'use client'

import { useEffect, useId, useState } from 'react'

import { relationOptions, type RelationOption } from './options'

export function RelationField({
  label,
  relation,
  value,
  onChange,
  required,
}: {
  label: string
  relation: string
  value: unknown
  onChange: (value: number | null) => void
  required?: boolean
}) {
  const inputId = useId()
  const [query, setQuery] = useState('')
  const [options, setOptions] = useState<RelationOption[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const selected = typeof value === 'number' && value > 0 ? value : null

  useEffect(() => {
    let active = true
    const timer = setTimeout(async () => {
      setLoading(true)
      try {
        const result = await relationOptions({ relation, query, selected })
        if (!active) return
        if (result.error || !result.options) {
          setError(true)
          setOptions([])
          return
        }
        setOptions(result.options)
        setError(false)
      } catch {
        if (active) {
          setError(true)
          setOptions([])
        }
      } finally {
        if (active) setLoading(false)
      }
    }, 150)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [query, relation, selected])

  return (
    <div className="field">
      <label htmlFor={inputId + '-search'}>Find {label.toLowerCase()}</label>
      <input
        id={inputId + '-search'}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Type a few words"
      />
      <label htmlFor={inputId}>{label}</label>
      <select
        id={inputId}
        value={String(selected ?? '')}
        required={required}
        onChange={(event) => onChange(event.target.value ? Number(event.target.value) : null)}
      >
        <option value="">{loading ? 'Loading records...' : 'Choose a record'}</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.title}
            {option.detail ? ' — ' + option.detail : ''}
          </option>
        ))}
      </select>
      {error ? (
        <p role="alert" className="field-error">
          Could not load available records. Check your permission and try again.
        </p>
      ) : null}
    </div>
  )
}
