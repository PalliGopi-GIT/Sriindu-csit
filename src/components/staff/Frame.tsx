import Link from 'next/link'
import type { ReactNode } from 'react'
import Image from 'next/image'
import type { User } from '@/payload-types'
import { canEditContent, canManageUsers, canPublish, roleLabels } from '@/lib/roles'
import { SignOut } from './SignOut'

export function Frame({
  user,
  title,
  children,
}: {
  user: User
  title: string
  children: ReactNode
}) {
  return (
    <div className="frame">
      <Link prefetch={false} className="skip" href="#workspace">
        Skip to workspace
      </Link>
      <header className="mast">
        <Link prefetch={false} className="wordmark" href="/staff">
          <Image src="/staff/emblem.webp" width={38} height={38} alt="" unoptimized />
          <span>
            Sri Indu CSIT <small>Staff portal</small>
          </span>
        </Link>
        <span className="identity">
          {user.name} <small>{roleLabels[user.role]}</small>
        </span>
        <SignOut />
      </header>
      <details open className="side">
        <summary>Workspace menu</summary>
        <nav aria-label="Workspace">
          <Link prefetch={false} href="/staff">
            Dashboard
          </Link>
          <Link prefetch={false} href="/staff/account">
            My account
          </Link>
          <Link prefetch={false} href="/staff/profile">
            My profile
          </Link>
          <h2>Content</h2>
          <Link prefetch={false} href="/staff/media">
            Media library
          </Link>
          {canPublish(user) && (
            <>
              <Link prefetch={false} href="/staff/review">
                Review queue
              </Link>
              <Link prefetch={false} href="/staff/media/review">
                Review media
              </Link>
            </>
          )}
          {canEditContent(user) && (
            <>
              <Link prefetch={false} href="/staff/albums">
                Gallery albums
              </Link>
              <Link prefetch={false} href="/staff/announcements">
                Notices
              </Link>
              <Link prefetch={false} href="/staff/events">
                Events
              </Link>
            </>
          )}
          {canManageUsers(user) && (
            <>
              <Link prefetch={false} href="/admin/collections/users">
                Staff accounts
              </Link>
              <Link prefetch={false} href="/admin/globals/site-settings">
                Site settings
              </Link>
              <Link prefetch={false} href="/admin/collections/audit-logs">
                Audit log
              </Link>
            </>
          )}
          <Link prefetch={false} href="/admin">
            Open native CMS ↗
          </Link>
        </nav>
      </details>
      <main id="workspace" className="desk" tabIndex={-1}>
        <nav aria-label="Breadcrumb" className="crumb">
          <Link prefetch={false} href="/staff">
            Staff portal
          </Link>{' '}
          / {title}
        </nav>
        {children}
      </main>
    </div>
  )
}
