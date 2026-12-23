'use server'

import type { Field, Where } from 'payload'
import { canManageUsers } from '@/lib/roles'
import { slugify } from '@/lib/slug'
import { canTransition, isWorkflowStatus, type WorkflowStatus } from '@/lib/workflow'
import { session } from '../session'
import { canOpen, catalog, isManaged, type ManagedCollection, type Values } from './catalog'
import { editorFields } from './fields'

function relationPaths(fields: Field[], target: ManagedCollection, prefix = ''): string[] {
  return fields.flatMap((field) => {
    if (!('name' in field)) return []
    const path = prefix + field.name
    if (field.type === 'relationship' && field.relationTo === target) return [path]
    return field.type === 'array' || field.type === 'group'
      ? relationPaths(field.fields, target, path + '.')
      : []
  })
}

type Request = {
  collection: string
  id?: number
  updatedAt?: string
  values?: Values
  next?: WorkflowStatus
  remove?: boolean
}
export async function saveRecord(
  input: Request,
): Promise<{ error?: string; id?: number; removed?: boolean }> {
  const staff = await session()
  const collection = input.collection
  if (
    !staff ||
    !isManaged(collection) ||
    !canOpen(collection, staff.user) ||
    collection === 'audit-logs'
  ) {
    return { error: 'You do not have permission to change this record.' }
  }
  const { user, payload } = staff
  const access = { user, overrideAccess: false, depth: 0 } as const
  const workflow = Boolean(payload.collections[collection].config.versions)
  try {
    const current =
      input.id === undefined
        ? null
        : await payload.findByID({ ...access, collection, id: input.id, draft: workflow })
    if (current && current.updatedAt !== input.updatedAt)
      return { error: 'This record has changed. Reload to review the latest version.' }
    if (input.remove) {
      if (!current || !canManageUsers(user) || (collection === 'users' && user.id === current.id))
        return { error: 'This record cannot be removed.' }
      for (const source of payload.config.collections) {
        if (source.slug.startsWith('payload-')) continue
        const paths = relationPaths(source.fields, collection)
        if (!paths.length) continue
        const where: Where = { or: paths.map((path) => ({ [path]: { equals: current.id } })) }
        const reads = [payload.find({ collection: source.slug, ...access, limit: 1, where })]
        if (source.versions)
          reads.push(
            payload.find({ collection: source.slug, ...access, draft: true, limit: 1, where }),
          )
        if ((await Promise.all(reads)).some((result) => result.totalDocs > 0))
          return {
            error:
              'Another record still refers to this item. Keep it until the reference is resolved.',
          }
      }
      await payload.delete({ ...access, collection, id: current.id })
      return { removed: true }
    }
    if (input.next) {
      // Publishing runs only through the review screen, where the verification
      // and approved-media gates are enforced. This action only moves drafts
      // through the non-public states.
      if (
        !current ||
        !workflow ||
        !('workflowStatus' in current) ||
        !isWorkflowStatus(input.next) ||
        !canTransition(user.role, current.workflowStatus, input.next) ||
        input.next === 'rejected' ||
        input.next === 'published'
      ) {
        return { error: 'This workflow change is unavailable.' }
      }
      const draft = input.next !== 'archived'
      const data: Values = { workflowStatus: input.next, _status: draft ? 'draft' : 'published' }
      const result = await payload.update({ collection, ...access, id: current.id, draft, data })
      return { id: result.id }
    }
    const fields = editorFields(payload, collection, user)
    const data: Values = {}
    for (const field of fields) {
      if (!input.values || !Object.hasOwn(input.values, field.name)) continue
      const value = input.values[field.name]
      if (field.type === 'password' && !value) continue
      data[field.name] = value
    }
    if (collection === 'users' && !current && !data.password)
      return { error: 'Set an initial password for this account.' }
    // The slug is a stable URL segment that staff do not type. Every managed
    // collection that owns one gets it from its title field before validation.
    const hasSlug = payload.collections[collection].config.fields.some(
      (field) => 'name' in field && field.name === 'slug',
    )
    if (!current && hasSlug && !data.slug) {
      const source = String(data[catalog[collection][1]] ?? data.name ?? data.title ?? '')
      const derived = slugify(source)
      if (!derived) return { error: 'Add enough of a title to create the public address.' }
      data.slug = derived
    }
    if (current) {
      await payload.update({ collection, ...access, id: current.id, draft: workflow, data })
      return { id: current.id }
    }
    const result = await payload.create({
      ...access,
      collection,
      draft: workflow,
      data: data as never,
    })
    return { id: result.id }
  } catch (failure) {
    const error = failure as {
      name?: string
      status?: number
      data?: { errors?: { path?: string }[] }
    }
    const field = error.data?.errors?.[0]?.path
    if (error.name === 'ValidationError' && field && /^[a-zA-Z.0-9]+$/.test(field))
      return { error: 'Check the value for ' + field + '.' }
    return {
      error:
        error.status === 403
          ? 'You do not have permission to change this record.'
          : 'The change could not be saved. Check required fields, duplicate names and publication requirements.',
    }
  }
}
