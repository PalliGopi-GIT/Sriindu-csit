'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { canTransition, workflowLabels, type WorkflowStatus } from '@/lib/workflow'
import type { Role } from '@/lib/roles'
import { useUnsavedWarning } from '../albums/use-unsaved-warning'
import type { EditorField, ManagedCollection, Values } from './catalog'
import { saveRecord } from './actions'
import { RelationField } from './RelationField'
import { RichTextField } from './RichTextField'

function Control({
  field,
  value,
  change,
}: {
  field: EditorField
  value: unknown
  change: (v: unknown) => void
}) {
  const { label, required } = field
  if (field.type === 'relationship' && field.relation)
    return (
      <RelationField
        label={label}
        relation={field.relation}
        required={required}
        value={value}
        onChange={change}
      />
    )
  if (field.type === 'richText')
    return <RichTextField label={label} value={value} onChange={change} />
  if (field.type === 'array') {
    const rows = (value ?? []) as Values[]
    return (
      <fieldset className="panel">
        <legend>{label}</legend>
        {rows.map((row, i) => (
          <fieldset key={String(row.id ?? i)}>
            <legend>Item {i + 1}</legend>
            {field.fields?.map((child) => (
              <Control
                key={child.name}
                field={child}
                value={row[child.name]}
                change={(v) =>
                  change(rows.map((r, n) => (n === i ? { ...r, [child.name]: v } : r)))
                }
              />
            ))}
            <button type="button" onClick={() => change(rows.filter((_, n) => n !== i))}>
              Remove item {i + 1}
            </button>
          </fieldset>
        ))}
        <button
          type="button"
          onClick={() =>
            change([
              ...rows,
              Object.fromEntries((field.fields ?? []).map((f) => [f.name, f.initial ?? null])),
            ])
          }
        >
          Add item
        </button>
      </fieldset>
    )
  }
  if (field.type === 'checkbox')
    return (
      <label className="check-field">
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(e) => change(e.target.checked)}
        />
        {label}
      </label>
    )
  let input
  if (field.type === 'select')
    input = (
      <select
        value={String(value ?? '')}
        onChange={(e) => change(e.target.value)}
        required={required}
      >
        <option value="">Choose an option</option>
        {field.options?.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    )
  else if (field.type === 'textarea')
    input = (
      <textarea
        value={String(value ?? '')}
        required={required}
        maxLength={field.maxLength}
        onChange={(e) => change(e.target.value)}
      />
    )
  else
    input = (
      <input
        type={field.type}
        required={required}
        min={field.min}
        max={field.max}
        maxLength={field.maxLength}
        step={field.type === 'number' ? 'any' : undefined}
        autoComplete={field.type === 'password' ? 'new-password' : undefined}
        value={field.type === 'date' ? String(value ?? '').slice(0, 10) : String(value ?? '')}
        onChange={(e) =>
          change(
            field.type === 'number'
              ? e.target.value === ''
                ? null
                : e.target.valueAsNumber
              : e.target.value || null,
          )
        }
      />
    )
  return (
    <label className="field">
      {label}
      {input}
    </label>
  )
}

export function RecordForm({
  fields,
  collection,
  initial,
  id,
  updatedAt,
  status,
  role,
  ownAccount,
}: {
  fields: EditorField[]
  collection: ManagedCollection
  initial: Values
  id?: number
  updatedAt?: string
  status?: WorkflowStatus
  role: Role
  ownAccount: boolean
}) {
  const router = useRouter()
  const [edits, setEdits] = useState<Values>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const dirty = Object.keys(edits).length > 0
  useUnsavedWarning(dirty)
  const base = '/staff/manage/' + collection
  async function submit(next?: WorkflowStatus, remove = false) {
    if (
      busy ||
      ((remove || next === 'archived') &&
        !window.confirm(remove ? 'Permanently delete this record?' : 'Archive this record?'))
    )
      return
    setBusy(true)
    setError('')
    try {
      const values = id ? edits : { ...initial, ...edits }
      const result = await saveRecord({ collection, id, updatedAt, values, next, remove })
      if (result.error) {
        setError(result.error)
        return
      }
      setEdits({})
      if (result.removed) router.push(base)
      else router.replace(base + '/' + result.id + '?saved=1')
      router.refresh()
    } catch {
      setError('Could not save. Your edits are still here. Check your connection and retry.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault()
        void submit()
      }}
    >
      {status && <p className="badge">{workflowLabels[status]}</p>}
      {error && <p role="alert">{error}</p>}
      <fieldset disabled={busy} className="manage-fields">
        <legend>Record details</legend>
        {fields.map((field) => (
          <Control
            key={field.name}
            field={{ ...field, required: field.required || (field.type === 'password' && !id) }}
            value={Object.hasOwn(edits, field.name) ? edits[field.name] : initial[field.name]}
            change={(v) => setEdits((e) => ({ ...e, [field.name]: v }))}
          />
        ))}
        {collection === 'users' && (
          <dl>
            <dt>Faculty</dt>
            <dd>Edit a linked profile and upload files.</dd>
            <dt>Editor / coordinator</dt>
            <dd>Prepare content and send it for review.</dd>
            <dt>HOD / publisher</dt>
            <dd>Verify content, approve media and publish.</dd>
            <dt>Technical admin</dt>
            <dd>Manage accounts, settings and permanent removal.</dd>
          </dl>
        )}
      </fieldset>
      <div className="actions">
        <button className="primary" disabled={busy} type="submit">
          {id ? (status ? 'Save draft' : 'Save changes') : 'Create record'}
        </button>
        {id &&
          status &&
          (['in_review', 'archived', 'draft'] as const)
            .filter(
              (next) =>
                next !== status &&
                canTransition(role, status, next) &&
                (next !== 'draft' || status === 'archived'),
            )
            .map((next) => (
              <button
                key={next}
                type="button"
                disabled={busy || dirty}
                onClick={() => void submit(next)}
              >
                {next === 'draft'
                  ? 'Restore to draft'
                  : next === 'archived'
                    ? 'Archive'
                    : 'Send for approval'}
              </button>
            ))}
        {status === 'in_review' && (role === 'admin' || role === 'publisher') && (
          <Link href={'/staff/review/' + collection + '/' + id}>Review and publish</Link>
        )}
        {id && role === 'admin' && !ownAccount && (
          <button
            type="button"
            disabled={busy || dirty}
            onClick={() => void submit(undefined, true)}
          >
            Permanently delete
          </button>
        )}
      </div>
    </form>
  )
}
