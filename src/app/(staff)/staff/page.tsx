import Link from 'next/link'
import type { Where } from 'payload'
import { requireSession } from '@/components/staff/session'
import { Frame } from '@/components/staff/Frame'
import { WORKFLOW_COLLECTIONS, workflowLabels, type WorkflowCollection } from '@/lib/workflow'
import { canPublish, isReadOnlyViewer } from '@/lib/roles'

const labels: Record<WorkflowCollection, string> = {
  announcements: 'Announcement',
  faculty: 'Faculty profile',
  staff: 'Staff profile',
  events: 'Event',
  resources: 'Resource',
  'gallery-albums': 'Gallery album',
  facilities: 'Facility',
  'placement-reports': 'Placement report',
  achievements: 'Achievement',
  pages: 'Page',
}

function activityLink(
  collection: WorkflowCollection,
  id: number,
  review: boolean,
  ownProfile: boolean,
) {
  if (review) return '/staff/review/' + collection + '/' + id
  if (collection === 'faculty' && ownProfile) return '/staff/profile'
  if (collection === 'gallery-albums') return '/staff/albums/' + id
  if (collection === 'announcements' || collection === 'events')
    return '/staff/' + collection + '/' + id
  return '/staff/manage/' + collection + '/' + id
}

export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>
}) {
  const { payload, user } = await requireSession()
  if (isReadOnlyViewer(user)) {
    return (
      <Frame user={user} title="Dashboard">
        <h1>Read-only viewer</h1>
        <section className="panel">
          <h2>Approved content</h2>
          <p className="muted">
            This account can view approved published content only. It cannot create, edit, upload,
            publish or manage anything.
          </p>
          <div className="actions">
            <Link prefetch={false} href="/">
              Open the public site
            </Link>
            <Link prefetch={false} href="/announcements">
              Announcements
            </Link>
            <Link prefetch={false} href="/faculty">
              Faculty
            </Link>
            <Link prefetch={false} href="/events">
              Events
            </Link>
            <Link prefetch={false} href="/gallery">
              Gallery
            </Link>
          </div>
        </section>
      </Frame>
    )
  }
  const publisher = canPublish(user)
  const faculty = user.role === 'faculty'
  const views = publisher
    ? (['in_review', 'published'] as const)
    : (['rejected', 'draft', 'in_review'] as const)
  const selected = (await searchParams).view
  const view = views.find((v) => v === selected) ?? views[0]
  const titles = {
    in_review: publisher ? 'Waiting for approval' : 'Sent for approval',
    draft: 'My drafts',
    rejected: 'Returned for changes',
    published: 'Recently published',
  }
  const collections: readonly WorkflowCollection[] = faculty ? ['faculty'] : WORKFLOW_COLLECTIONS
  const access = { user, overrideAccess: false, depth: 0 } as const
  const [groups, media] = await Promise.all([
    Promise.all(
      collections.map(async (collection) => {
        const where: Where = { workflowStatus: { equals: view } }
        if (!publisher) where[faculty ? 'user' : 'createdBy'] = { equals: user.id }
        const result = await payload.find({
          collection,
          ...access,
          draft: view !== 'published',
          where,
          limit: 8,
          sort: '-updatedAt',
        })
        return {
          total: result.totalDocs,
          rows: result.docs.map((doc) => ({
            title:
              ('title' in doc ? doc.title : 'name' in doc ? doc.name : doc.academicYear) ||
              labels[collection],
            note: doc.reviewNote,
            updated: doc.updatedAt,
            collection,
            id: doc.id,
          })),
        }
      }),
    ),
    payload.count({
      collection: 'media',
      ...access,
      where: publisher
        ? { consentStatus: { equals: 'pending' } }
        : { uploadedBy: { equals: user.id } },
    }),
  ])
  const rows = groups
    .flatMap((group) => group.rows)
    .sort((a, b) => b.updated.localeCompare(a.updated))
    .slice(0, 8)
  return (
    <Frame user={user} title="Dashboard">
      <h1>{faculty ? 'My workspace' : 'Department workspace'}</h1>
      <div className="summary">
        <div>
          <span>{titles[view]}</span>
          <strong>{groups.reduce((sum, g) => sum + g.total, 0)}</strong>
        </div>
        <Link prefetch={false} href={publisher ? '/staff/media/review' : '/staff/media'}>
          <span>{publisher ? 'Media awaiting consent' : 'My uploads'}</span>
          <strong>{media.totalDocs}</strong>
        </Link>
      </div>
      <section className="panel">
        <div className="panel-head">
          <h2>{faculty ? 'Profile activity' : 'Publishing activity'}</h2>
        </div>
        <nav className="tabs" aria-label="Activity filter">
          {views.map((v) => (
            <Link
              prefetch={false}
              key={v}
              aria-current={v === view ? 'page' : undefined}
              href={'/staff?view=' + v}
            >
              {titles[v]}
            </Link>
          ))}
        </nav>
        {rows.length ? (
          <ul className="records">
            {rows.map((r) => (
              <li key={r.collection + r.id}>
                <div>
                  <small>{labels[r.collection]}</small>
                  <Link
                    prefetch={false}
                    href={activityLink(
                      r.collection,
                      r.id,
                      publisher && view === 'in_review',
                      faculty,
                    )}
                  >
                    {r.title}
                  </Link>
                  {view === 'rejected' && r.note ? <p>{r.note}</p> : null}
                </div>
                <span className="badge">{workflowLabels[view]}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">No items in this view.</p>
        )}
      </section>
      <section className="panel">
        <h2>{faculty ? 'Profile and media' : 'Publishing tools'}</h2>
        <div className="actions">
          {faculty ? (
            <Link prefetch={false} className="button-link" href="/staff/profile">
              Open my profile
            </Link>
          ) : (
            <>
              <Link prefetch={false} href="/staff/albums/new">
                Create album
              </Link>
              {publisher ? (
                <Link prefetch={false} href="/staff/review">
                  Review queue
                </Link>
              ) : null}
              <Link prefetch={false} href="/staff/announcements/new">
                Write notice
              </Link>
            </>
          )}
          <Link prefetch={false} href="/staff/media">
            Upload media
          </Link>
        </div>
      </section>
    </Frame>
  )
}
