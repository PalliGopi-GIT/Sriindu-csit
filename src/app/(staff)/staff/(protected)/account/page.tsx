import Link from 'next/link'
import { requireSession } from '@/components/staff/session'
import { Frame } from '@/components/staff/Frame'
import { isReadOnlyViewer, roleLabels } from '@/lib/roles'
export default async function Account() {
  const { user } = await requireSession()
  const viewer = isReadOnlyViewer(user)
  return (
    <Frame user={user} title="My account">
      <h1>My account</h1>
      <section className="panel">
        <h2>{user.name}</h2>
        <dl>
          <dt>Email address</dt>
          <dd>{user.email}</dd>
          <dt>Access</dt>
          <dd>{roleLabels[user.role]}</dd>
        </dl>
        {viewer ? (
          <p className="muted">
            This account is read-only. It can view approved published content through the public
            site and cannot edit content, upload media or use the CMS.
          </p>
        ) : (
          <Link prefetch={false} href="/admin/account">
            Edit profile or change password in the CMS ↗
          </Link>
        )}
      </section>
    </Frame>
  )
}
