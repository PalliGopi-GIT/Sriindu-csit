import Link from 'next/link'
import type { ReactNode } from 'react'
import Image from 'next/image'
import type { User } from '@/payload-types'
import {
  canEditContent,
  canManageUsers,
  canPublish,
  isReadOnlyViewer,
  roleLabels,
} from '@/lib/roles'
import { SignOut } from './SignOut'
import { catalog, canOpen, type ManagedCollection } from './manage/catalog'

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
      {/* A same-page skip link must be a native anchor: Next's Link handles the
          click itself and the browser never moves focus to the target. */}
      <a className="skip" href="#workspace">
        Skip to workspace
      </a>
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
          {isReadOnlyViewer(user) ? (
            <Link prefetch={false} href="/">
              View the public site
            </Link>
          ) : (
            <>
              <Link prefetch={false} href="/staff/profile">
                My profile
              </Link>
              <h2>Content</h2>
              <Link prefetch={false} href="/staff/media">
                Media library
              </Link>
            </>
          )}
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
          {!isReadOnlyViewer(user) && (
            <>
              <details className="manage-nav">
                <summary>Manage records</summary>
                {(Object.keys(catalog) as ManagedCollection[])
                  .filter((key) => canOpen(key, user))
                  .map((key) => (
                    <Link prefetch={false} key={key} href={'/staff/manage/' + key}>
                      {catalog[key][0]}
                    </Link>
                  ))}
                {canManageUsers(user) && (
                  <Link prefetch={false} href="/staff/settings">
                    Site settings
                  </Link>
                )}
              </details>
              <Link prefetch={false} href="/admin">
                Open native CMS ↗
              </Link>
            </>
          )}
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
