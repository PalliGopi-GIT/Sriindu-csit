import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Frame } from '@/components/staff/Frame'
import { requireSession } from '@/components/staff/session'
import { canOpen, catalog, isManaged, type Values } from '@/components/staff/manage/catalog'
import { editorFields, initialValues } from '@/components/staff/manage/fields'
import { RecordForm } from '@/components/staff/manage/RecordForm'
import { canPublish } from '@/lib/roles'
import { isWorkflowStatus, workflowLabels } from '@/lib/workflow'

type Props = {
  params: Promise<{ collection: string; record?: string[] }>
  searchParams: Promise<{ q?: string; page?: string; saved?: string }>
}
export default async function Management({ params, searchParams }: Props) {
  const [{ collection, record }, query, { payload, user }] = await Promise.all([params, searchParams, requireSession()])
  if (!isManaged(collection) || (record?.length ?? 0) > 1) notFound()
  const [label, titleField, description] = catalog[collection]
  if (!canOpen(collection, user)) return <Frame user={user} title={label}><h1>Access denied</h1></Frame>
  const access = { user, overrideAccess: false, depth: 0 } as const
  const base = '/staff/manage/' + collection
  const workflow = Boolean(payload.collections[collection].config.versions)
  const audit = collection === 'audit-logs'
  if (record) {
    const key = record[0]
    if (audit || (key !== 'new' && !/^[1-9]\d*$/.test(key))) notFound()
    const doc = key === 'new' ? undefined : await payload.findByID({ collection, id: Number(key), ...access, draft: workflow, disableErrors: true })
    if (key !== 'new' && !doc) notFound()
    if (doc && workflow && !canPublish(user) && 'createdBy' in doc && doc.createdBy !== user.id) notFound()
    const fields = editorFields(payload, collection, user)
    const data = doc as unknown as Values | undefined
    return <Frame user={user} title={label}>
      <Link href={base}>Back to {label.toLowerCase()}</Link>
      <h1>{doc ? String(data?.[titleField] || label) : 'New record'}</h1>
      {doc && query.saved === '1' && <p className="notice" role="status">Record saved.</p>}
      <p className="muted">{description}</p>
      <RecordForm key={doc?.updatedAt ?? 'new'} collection={collection} id={doc?.id} updatedAt={doc?.updatedAt}
        status={isWorkflowStatus(data?.workflowStatus) ? data.workflowStatus : undefined} role={user.role}
        fields={fields} initial={initialValues(fields, data)} ownAccount={collection === 'users' && doc?.id === user.id} />
    </Frame>
  }
  const q = query.q?.trim().slice(0,160) || ''
  const page = Math.max(1, Number.parseInt(query.page ?? '1', 10) || 1)
  const where = { ...(q && { [titleField]: { like: q } }),
    ...(workflow && !canPublish(user) && { createdBy: { equals: user.id } }) }
  const result = await payload.find({ collection, ...access, depth: audit ? 1 : 0, draft: workflow, where, page, limit: 25, sort: audit ? '-createdAt' : '-updatedAt' })
  const link = (n: number) => base + '?' + new URLSearchParams({ q, page: String(n) })
  return <Frame user={user} title={label}>
    <div className="library-head"><div><h1>{label}</h1><p className="muted">{description}</p></div>
      {!audit && <Link className="button-link" href={base + '/new'}>Create record</Link>}</div>
    <form className="panel actions"><label className="field">Search<input type="search" name="q" defaultValue={q} /></label><button>Search records</button></form>
    <section className="panel" aria-label={label}>
      {result.docs.length ? <ul className="records">{result.docs.map(item => {
        const row = item as unknown as Values
        const title = String(row[titleField] || label)
        return <li key={item.id}><div>{audit ? <strong>{title}</strong> : <Link href={base + '/' + item.id}>{title}</Link>}
          {audit && <><p>{String(row.collectionSlug)} · {String(row.action).replaceAll('_', ' ')}</p>
            {row.actor && typeof row.actor === 'object' && 'name' in row.actor ? <p>By {String(row.actor.name)}</p> : null}
            {isWorkflowStatus(row.toStatus) && <p>{isWorkflowStatus(row.fromStatus) ? workflowLabels[row.fromStatus] + ' → ' : ''}{workflowLabels[row.toStatus]}</p>}</>}
          <small>{new Date(audit ? item.createdAt : item.updatedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST</small></div>
          {isWorkflowStatus(row.workflowStatus) && <span className="badge">{workflowLabels[row.workflowStatus]}</span>}</li>
      })}</ul> : <p className="empty">No matching records.</p>}
      <nav className="actions" aria-label="Result pages">{result.hasPrevPage && <Link href={link(page-1)}>Previous</Link>}
        {result.hasNextPage && <Link href={link(page+1)}>Next</Link>}</nav>
    </section>
  </Frame>
}
