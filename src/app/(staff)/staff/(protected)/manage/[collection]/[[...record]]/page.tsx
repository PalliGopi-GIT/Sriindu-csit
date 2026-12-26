import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Payload, Where } from 'payload'

import { Frame } from '@/components/staff/Frame'
import { canOpen, catalog, isManaged, type Values } from '@/components/staff/manage/catalog'
import {
  editorFields,
  filterDefinitions,
  initialValues,
  sortOptions,
  type FilterDefinition,
} from '@/components/staff/manage/fields'
import { RecordForm } from '@/components/staff/manage/RecordForm'
import { requireSession } from '@/components/staff/session'
import { resolveStaffNames, resolveStaffOptions } from '@/components/staff/staff-names'
import { canPublish, roleLabels } from '@/lib/roles'
import { isWorkflowStatus, WORKFLOW_COLLECTIONS, workflowLabels } from '@/lib/workflow'

export const metadata: Metadata = { title: 'Manage records | Staff portal' }

type Query = Record<string, string | string[] | undefined>
type Props = {
  params: Promise<{ collection: string; record?: string[] }>
  searchParams: Promise<Query>
}

function one(value: string | string[] | undefined): string {
  return typeof value === 'string' ? value : ''
}

function auditCollectionOptions(): { label: string; value: string }[] {
  const values = new Set<string>([...WORKFLOW_COLLECTIONS, ...Object.keys(catalog), 'media'])
  return [...values]
    .filter((value) => value !== 'audit-logs')
    .map((value) => ({
      label: isManaged(value) ? catalog[value][0] : value.replaceAll('-', ' '),
      value,
    }))
    .sort((left, right) => left.label.localeCompare(right.label))
}

function actionOptions(payload: Payload) {
  const field = payload.collections['audit-logs'].config.fields.find(
    (entry) => 'name' in entry && entry.name === 'action',
  )
  if (!field || field.type !== 'select') return []
  return field.options.map((option) =>
    typeof option === 'string'
      ? { label: option.replaceAll('_', ' '), value: option }
      : {
          label: typeof option.label === 'string' ? option.label : option.value,
          value: option.value,
        },
  )
}

function istBoundary(value: string, end: boolean): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const date = new Date(value + (end ? 'T23:59:59.999+05:30' : 'T00:00:00+05:30'))
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

export default async function Management({ params, searchParams }: Props) {
  const [{ collection, record }, query, { payload, user }] = await Promise.all([
    params,
    searchParams,
    requireSession(),
  ])
  if (!isManaged(collection) || (record?.length ?? 0) > 1) notFound()
  const [label, titleField, description] = catalog[collection]
  if (!canOpen(collection, user))
    return (
      <Frame user={user} title={label}>
        <h1>Access denied</h1>
      </Frame>
    )
  const access = { user, overrideAccess: false, depth: 0 } as const
  const base = '/staff/manage/' + collection
  const workflow = Boolean(payload.collections[collection].config.versions)
  const audit = collection === 'audit-logs'

  if (record) {
    const key = record[0]
    if (key === 'new' && audit) notFound()
    if (key !== 'new' && !/^[1-9]\d*$/.test(key)) notFound()
    const doc =
      key === 'new'
        ? undefined
        : await payload.findByID({
            collection,
            id: Number(key),
            ...access,
            draft: workflow,
            disableErrors: true,
          })
    if (key !== 'new' && !doc) notFound()
    const data = doc as unknown as Values | undefined
    if (
      !audit &&
      doc &&
      workflow &&
      !canPublish(user) &&
      'createdBy' in doc &&
      doc.createdBy !== user.id
    )
      notFound()

    if (audit) {
      const actor = data?.actor
      const names = await resolveStaffNames(payload, [
        actor as Parameters<typeof resolveStaffNames>[1][number],
      ])
      const actorId =
        actor && typeof actor === 'object' && 'id' in actor
          ? (actor as { id: number | string }).id
          : (actor as number | string | undefined)
      const target = String(data?.collectionSlug ?? '')
      const targetId = Number.parseInt(String(data?.documentId ?? ''), 10)
      const targetHref =
        isManaged(target) && Number.isInteger(targetId) && canOpen(target, user)
          ? '/staff/manage/' + target + '/' + targetId
          : null
      return (
        <Frame user={user} title="Audit entry">
          <nav aria-label="Breadcrumb" className="crumb">
            <Link href={base}>Audit log</Link> / Entry {key}
          </nav>
          <h1>Audit entry</h1>
          <p className="muted">
            Append-only record. No staff member can edit or delete this entry.
          </p>
          <section className="panel" aria-labelledby="audit-detail-heading">
            <h2 id="audit-detail-heading">{String(data?.summary ?? 'Audit entry')}</h2>
            <dl className="technical">
              <dt>Action</dt>
              <dd>{String(data?.action ?? '').replaceAll('_', ' ')}</dd>
              <dt>Collection</dt>
              <dd>{target || 'Not recorded'}</dd>
              <dt>Document</dt>
              <dd>
                {targetHref ? (
                  <Link href={targetHref}>{String(data?.documentId)}</Link>
                ) : (
                  String(data?.documentId ?? 'Not recorded')
                )}
              </dd>
              <dt>Actor</dt>
              <dd>
                {actorId != null && names.get(String(actorId))
                  ? names.get(String(actorId))
                  : 'Not recorded'}
              </dd>
              <dt>From</dt>
              <dd>
                {isWorkflowStatus(data?.fromStatus)
                  ? workflowLabels[data.fromStatus]
                  : String(data?.fromStatus ?? 'Not recorded')}
              </dd>
              <dt>To</dt>
              <dd>
                {isWorkflowStatus(data?.toStatus)
                  ? workflowLabels[data.toStatus]
                  : String(data?.toStatus ?? 'Not recorded')}
              </dd>
              <dt>Recorded</dt>
              <dd>
                {new Date(String(data?.createdAt)).toLocaleString('en-IN', {
                  timeZone: 'Asia/Kolkata',
                })}{' '}
                IST
              </dd>
            </dl>
            <h3>Metadata</h3>
            <pre className="audit-metadata">
              {data?.metadata ? JSON.stringify(data.metadata, null, 2) : 'No metadata recorded.'}
            </pre>
          </section>
        </Frame>
      )
    }

    const fields = editorFields(payload, collection, user)
    return (
      <Frame user={user} title={label}>
        <Link href={base}>Back to {label.toLowerCase()}</Link>
        <h1>{doc ? String(data?.[titleField] || label) : 'New record'}</h1>
        {doc && one(query.saved) === '1' && (
          <p className="notice" role="status">
            Record saved.
          </p>
        )}
        <p className="muted">{description}</p>
        <RecordForm
          key={doc?.updatedAt ?? 'new'}
          collection={collection}
          id={doc?.id}
          updatedAt={doc?.updatedAt}
          status={isWorkflowStatus(data?.workflowStatus) ? data.workflowStatus : undefined}
          role={user.role}
          fields={fields}
          initial={initialValues(fields, data)}
          ownAccount={collection === 'users' && doc?.id === user.id}
        />
      </Frame>
    )
  }

  const q = one(query.q).trim().slice(0, 160)
  const page = Math.max(1, Number.parseInt(one(query.page), 10) || 1)
  const filters: FilterDefinition[] = audit
    ? [
        { name: 'action', label: 'Action', options: actionOptions(payload) },
        { name: 'collectionSlug', label: 'Collection', options: auditCollectionOptions() },
        ...(canPublish(user)
          ? [
              {
                name: 'actor',
                label: 'Actor',
                options: (await resolveStaffOptions(payload)).map((account) => ({
                  label: account.name,
                  value: String(account.id),
                })),
              },
            ]
          : []),
      ]
    : filterDefinitions(payload, collection, user)

  const active: Record<string, string> = {}
  for (const filter of filters) {
    const value = one(query[filter.name])
    if (value && filter.options.some((option) => option.value === value))
      active[filter.name] = value
  }
  const from = audit && /^\d{4}-\d{2}-\d{2}$/.test(one(query.from)) ? one(query.from) : ''
  const to = audit && /^\d{4}-\d{2}-\d{2}$/.test(one(query.to)) ? one(query.to) : ''
  const options = sortOptions(collection, titleField)
  const defaultSort = audit ? '-createdAt' : '-updatedAt'
  const requestedSort = one(query.sort)
  const sort = options.some((option) => option.value === requestedSort)
    ? requestedSort
    : defaultSort

  const parts: Where[] = []
  if (q) parts.push({ [titleField]: { like: q } })
  for (const [name, value] of Object.entries(active)) {
    parts.push({ [name]: { equals: name === 'actor' ? Number(value) : value } })
  }
  if (workflow && !canPublish(user)) parts.push({ createdBy: { equals: user.id } })
  const fromDate = from ? istBoundary(from, false) : null
  const toDate = to ? istBoundary(to, true) : null
  if (fromDate) parts.push({ createdAt: { greater_than_equal: fromDate } })
  if (toDate) parts.push({ createdAt: { less_than_equal: toDate } })
  const where: Where | undefined = parts.length ? { and: parts } : undefined

  const result = await payload.find({
    collection,
    ...access,
    depth: 0,
    draft: workflow,
    where,
    page,
    limit: 25,
    sort,
  })
  const names = audit
    ? await resolveStaffNames(
        payload,
        result.docs.map(
          (item) =>
            (item as unknown as Values).actor as Parameters<typeof resolveStaffNames>[1][number],
        ),
      )
    : new Map<string, string>()

  const state: Record<string, string> = {}
  if (q) state.q = q
  if (sort !== defaultSort) state.sort = sort
  for (const [name, value] of Object.entries(active)) state[name] = value
  if (from) state.from = from
  if (to) state.to = to
  const pageHref = (number: number) =>
    base + '?' + new URLSearchParams({ ...state, page: String(number) }).toString()

  return (
    <Frame user={user} title={label}>
      <div className="library-head">
        <div>
          <h1>{label}</h1>
          <p className="muted">{description}</p>
        </div>
        {!audit && (
          <Link className="button-link" href={base + '/new'}>
            Create record
          </Link>
        )}
      </div>
      <form className="panel manage-filters" method="get" action={base}>
        <label className="field">
          Search
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder={'Search ' + label.toLowerCase()}
          />
        </label>
        {filters.map((filter) => (
          <label className="field" key={filter.name}>
            {filter.label}
            <select name={filter.name} defaultValue={active[filter.name] ?? ''}>
              <option value="">All</option>
              {filter.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        ))}
        {audit ? (
          <>
            <label className="field">
              From
              <input type="date" name="from" defaultValue={from} />
            </label>
            <label className="field">
              To
              <input type="date" name="to" defaultValue={to} />
            </label>
          </>
        ) : null}
        <label className="field">
          Sort
          <select name="sort" defaultValue={sort}>
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <div className="actions">
          <button className="primary">Apply filters</button>
          <Link href={base}>Clear all</Link>
        </div>
      </form>
      <section className="panel" aria-label={label}>
        {result.docs.length ? (
          <ul className="records">
            {result.docs.map((item) => {
              const row = item as unknown as Values
              const title = String(row[titleField] || label)
              const actor =
                row.actor && typeof row.actor === 'object' && 'id' in row.actor
                  ? (row.actor as { id: number | string }).id
                  : (row.actor as number | string | undefined)
              return (
                <li key={item.id}>
                  <div>
                    {audit ? (
                      <>
                        <Link href={base + '/' + item.id}>
                          <strong>{title}</strong>
                        </Link>
                        <p>
                          {String(row.collectionSlug).replaceAll('-', ' ')} ·{' '}
                          {String(row.action).replaceAll('_', ' ')}
                        </p>
                        <p>
                          By{' '}
                          {actor != null && names.get(String(actor))
                            ? names.get(String(actor))
                            : 'Not recorded'}
                        </p>
                        {isWorkflowStatus(row.toStatus) && (
                          <p>
                            {isWorkflowStatus(row.fromStatus)
                              ? workflowLabels[row.fromStatus] + ' → '
                              : ''}
                            {workflowLabels[row.toStatus]}
                          </p>
                        )}
                      </>
                    ) : (
                      <Link href={base + '/' + item.id}>{title}</Link>
                    )}
                    {collection === 'users' && (
                      <p>
                        {roleLabels[String(row.role) as keyof typeof roleLabels] ??
                          String(row.role ?? '')}{' '}
                        · {String(row.status ?? '')}
                      </p>
                    )}
                    <small>
                      {new Date(audit ? item.createdAt : item.updatedAt).toLocaleString('en-IN', {
                        timeZone: 'Asia/Kolkata',
                      })}{' '}
                      IST
                    </small>
                  </div>
                  {isWorkflowStatus(row.workflowStatus) && (
                    <span className="badge">{workflowLabels[row.workflowStatus]}</span>
                  )}
                  {audit && (
                    <span className="badge">{String(row.action).replaceAll('_', ' ')}</span>
                  )}
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="empty">
            {q || Object.keys(active).length || from || to
              ? 'No records match these filters.'
              : 'No records yet.'}
          </p>
        )}
        <nav className="actions" aria-label="Result pages">
          {result.hasPrevPage && <Link href={pageHref(page - 1)}>Previous</Link>}
          <span className="muted">
            Page {result.page} of {Math.max(1, result.totalPages)} · {result.totalDocs} record
            {result.totalDocs === 1 ? '' : 's'}
          </span>
          {result.hasNextPage && <Link href={pageHref(page + 1)}>Next</Link>}
        </nav>
      </section>
    </Frame>
  )
}
