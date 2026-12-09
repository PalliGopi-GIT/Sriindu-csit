import 'server-only'
import type { Field, Payload } from 'payload'
import { canPublish, type AuthUser } from '@/lib/roles'
import type { EditorField, ManagedCollection, Values } from './catalog'

const hidden = new Set(['id', '_status', 'createdAt', 'updatedAt', 'createdBy', 'workflowStatus',
  'reviewNote', 'legacySourceId', 'slug', 'publishedAt', 'placementPercentage'])
const accountFields = new Set(['name', 'email', 'role', 'status'])
const publisherFields = new Set(['verificationStatus', 'verifiedSource', 'emailApproved', 'user', 'verified'])
const labels: Record<string, string> = { user: 'Linked faculty account', emailApproved: 'Consent to publish email',
  role: 'Role', verifiedSource: 'Source verified', document: 'Document', joinedOn: 'Joining date', seoTitle: 'Search title',
  seoDescription: 'Search description', sourceDocument: 'Official source document', staffId: 'Staff number' }

function describe(field: Field): EditorField[] {
  if (!('name' in field) || hidden.has(field.name) || field.admin?.readOnly) return []
  const name = field.name
  const title = name.replace(/([a-z])([A-Z])/g, '$1 $2')
  const label = typeof field.label === 'string' ? field.label : labels[name] ?? title.charAt(0).toUpperCase() + title.slice(1).toLowerCase()
  const entry: EditorField = { name, label, type: field.type, required: 'required' in field && field.required }
  if ('defaultValue' in field && ['string', 'number', 'boolean'].includes(typeof field.defaultValue)) entry.initial = field.defaultValue
  if ('min' in field && typeof field.min === 'number') entry.min = field.min
  if ('max' in field && typeof field.max === 'number') entry.max = field.max
  if ('maxLength' in field && typeof field.maxLength === 'number') entry.maxLength = field.maxLength
  if (field.type === 'select') entry.options = field.options.map(option => typeof option === 'string'
    ? { value: option, label: option } : { value: option.value, label: typeof option.label === 'string' ? option.label : option.value })
  if (field.type === 'relationship' && typeof field.relationTo === 'string') entry.relation = field.relationTo
  if (field.type === 'array') entry.fields = field.fields.flatMap(describe)
  return [entry]
}

export function editorFields(payload: Payload, collection: ManagedCollection, user: AuthUser) {
  const fields = payload.collections[collection].config.fields.flatMap(describe).filter(f =>
    (collection !== 'users' || accountFields.has(f.name)) && (canPublish(user) || !publisherFields.has(f.name)))
  if (collection === 'users') fields.push({ name: 'password', type: 'password', label: 'New password' })
  return fields
}

export function initialValues(fields: EditorField[], doc?: Values) {
  return Object.fromEntries(fields.map(f => [f.name, doc?.[f.name] ?? f.initial ?? (f.type === 'array' ? [] : null)]))
}
