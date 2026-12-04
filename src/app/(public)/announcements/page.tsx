import type { Metadata } from 'next'
import Link from 'next/link'

import { getPublishedAnnouncements } from '@/server/content'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Announcements',
  description: 'Published announcements from the CSIT department.',
  alternates: { canonical: '/announcements' },
}

function formatDate(value: string | null | undefined): string {
  if (!value) return 'Recently'
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(value))
}

export default async function AnnouncementsPage() {
  const announcements = await getPublishedAnnouncements(50)

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <nav aria-label="Breadcrumb" className="text-ink-muted text-sm">
        <Link href="/" className="hover:text-brand-700 hover:underline">
          Home
        </Link>{' '}
        <span aria-hidden="true">/</span> Announcements
      </nav>
      <h1 className="mt-3 text-3xl font-bold">Announcements</h1>
      <p className="text-ink-muted mt-2">
        Approved notices only. Expired notices are removed automatically.
      </p>

      {announcements.length === 0 ? (
        <p className="border-line bg-surface text-ink-muted mt-8 rounded-xl border border-dashed p-6 text-sm">
          There are no published announcements at the moment.
        </p>
      ) : (
        <ul className="mt-8 space-y-4">
          {announcements.map((announcement) => (
            <li key={announcement.id}>
              <article className="border-line bg-surface rounded-xl border p-6 shadow-[var(--shadow-card)]">
                <div className="text-ink-muted flex flex-wrap items-center gap-2 text-xs">
                  <time dateTime={announcement.publishedAt ?? undefined}>
                    {formatDate(announcement.publishedAt)}
                  </time>
                  {announcement.pinned ? (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                      Pinned
                    </span>
                  ) : null}
                </div>
                <h2 className="mt-2 text-lg font-semibold">
                  <Link
                    href={`/announcements/${announcement.slug}`}
                    className="hover:text-brand-700 hover:underline"
                  >
                    {announcement.title}
                  </Link>
                </h2>
                <p className="text-ink-muted mt-2 text-sm">{announcement.excerpt}</p>
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
