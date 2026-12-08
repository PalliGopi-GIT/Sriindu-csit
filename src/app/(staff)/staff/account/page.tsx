import Link from 'next/link'
import { requireSession } from '@/components/staff/session'
import { Frame } from '@/components/staff/Frame'
import { roleLabels } from '@/lib/roles'
export default async function Account() {
  const { user } = await requireSession()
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
        <Link prefetch={false} href="/admin/account">
          Edit profile or change password in the CMS ↗
        </Link>
      </section>
    </Frame>
  )
}
