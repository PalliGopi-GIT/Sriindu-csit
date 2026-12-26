import type { Metadata } from 'next'
import Link from 'next/link'

import { Frame } from '@/components/staff/Frame'
import { NoticeForm } from '@/components/staff/content/NoticeForm'
import { toLocalInput } from '@/components/staff/content/date-input'
import { requireSession } from '@/components/staff/session'
import { canEditContent, canPublish } from '@/lib/roles'

export const metadata: Metadata = { title: 'Create notice | Staff portal' }

export default async function NewNotice() {
  const { user } = await requireSession()
  if (!canEditContent(user) && !canPublish(user)) {
    return (
      <Frame user={user} title="Create notice">
        <h1>Create notice</h1>
        <section className="panel">
          <h2>Access denied</h2>
          <p>Only an editor, publisher or administrator can create notices.</p>
          <Link prefetch={false} href="/staff">
            Back to the dashboard
          </Link>
        </section>
      </Frame>
    )
  }

  return (
    <Frame user={user} title="Create notice">
      <nav aria-label="Breadcrumb" className="crumb">
        <Link prefetch={false} href="/staff/announcements">
          Notices
        </Link>{' '}
        / New
      </nav>
      <div className="library-head">
        <div>
          <h1>Create a notice</h1>
          <p className="muted">
            Save a draft first. Adding the full text and asking for approval comes next.
          </p>
        </div>
      </div>
      <NoticeForm
        mode="create"
        initial={{
          title: '',
          excerpt: '',
          body: '',
          publishedAt: toLocalInput(null),
          expiresAt: toLocalInput(null),
          pinned: false,
          priority: 0,
        }}
      />
    </Frame>
  )
}
