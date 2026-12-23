import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Frame } from '@/components/staff/Frame'
import { NoticeForm } from '@/components/staff/content/NoticeForm'
import { toLocalInput } from '@/components/staff/content/date-input'
import { formatDate } from '@/components/staff/media/format'
import { requireSession } from '@/components/staff/session'
import { canEditContent, canPublish } from '@/lib/roles'
import { workflowLabels, type WorkflowStatus } from '@/lib/workflow'

export const metadata: Metadata = { title: 'Edit notice | Staff portal' }

type Props = { params: Promise<{ id: string }> }

export default async function EditNotice({ params }: Props) {
  const { payload, user } = await requireSession()
  if (!canEditContent(user) && !canPublish(user)) notFound()
  const { id } = await params
  const noticeId = Number.parseInt(id, 10)
  if (!Number.isInteger(noticeId) || noticeId <= 0) notFound()

  let notice
  try {
    notice = await payload.findByID({
      collection: 'announcements',
      id: noticeId,
      user,
      overrideAccess: false,
      depth: 0,
      draft: true,
    })
  } catch {
    notFound()
  }

  const live = await payload.findByID({
    collection: 'announcements',
    id: noticeId,
    user,
    overrideAccess: false,
    depth: 0,
    draft: false,
    disableErrors: true,
  })
  const publishedBefore =
    (live as unknown as { _status?: string | null } | null)?._status === 'published'
  const status = notice.workflowStatus as WorkflowStatus
  const bodyText = (() => {
    // The stored body is a Lexical document. Flatten it back to paragraphs for
    // editing, which is exactly what the form writes back on save.
    const body = notice.body as unknown as {
      root?: { children?: Array<{ children?: Array<{ text?: string }> }> }
    } | null
    const paragraphs = body?.root?.children ?? []
    return paragraphs
      .map((node) => (node.children ?? []).map((child) => child.text ?? '').join(''))
      .filter(Boolean)
      .join('\n\n')
  })()

  return (
    <Frame user={user} title={'Notice: ' + notice.title}>
      <nav aria-label="Breadcrumb" className="crumb">
        <Link prefetch={false} href="/staff/announcements">
          Notices
        </Link>{' '}
        / {notice.title}
      </nav>

      <div className="library-head">
        <div>
          <h1>{notice.title}</h1>
          <p className="muted">
            <span className={'badge status-' + status}>{workflowLabels[status]}</span> · Updated{' '}
            {formatDate(notice.updatedAt)}
            {publishedBefore && notice.slug ? (
              <>
                {' '}
                · Live at{' '}
                <Link
                  prefetch={false}
                  href={'/announcements/' + notice.slug}
                  target="_blank"
                  rel="noreferrer"
                >
                  /announcements/{notice.slug}
                </Link>
              </>
            ) : null}
          </p>
        </div>
      </div>

      {notice.reviewNote ? (
        <p className="notice notice-error">
          <strong>Reviewer note:</strong> {notice.reviewNote}
        </p>
      ) : null}
      {publishedBefore && status !== 'published' ? (
        <p className="notice">
          This notice is already live. Saving here creates a draft revision; the public notice stays
          unchanged until a publisher approves the revision.
        </p>
      ) : null}

      <NoticeForm
        mode="edit"
        publisher={canPublish(user)}
        noticeId={noticeId}
        updatedAt={notice.updatedAt}
        slug={notice.slug ?? undefined}
        status={status}
        initial={{
          title: notice.title,
          excerpt: notice.excerpt,
          body: bodyText,
          publishedAt: toLocalInput(notice.publishedAt ?? null),
          expiresAt: toLocalInput(notice.expiresAt ?? null),
          pinned: Boolean(notice.pinned),
          priority: notice.priority ?? 0,
        }}
      />
    </Frame>
  )
}
