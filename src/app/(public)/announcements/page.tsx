import type { Metadata } from 'next'
import Link from 'next/link'

import { LegacyEmpty, LegacyPage } from '@/components/public/legacy/LegacyPage'
import { getPublishedAnnouncements } from '@/server/content'

// Content pages are anonymous and cacheable. Publishing a record calls
// revalidatePath for the exact routes it affects, so a cache entry is
// refreshed on publish instead of being invalidated on every request.
export const revalidate = 60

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
    <LegacyPage
      title="Announcements"
      intro="Approved notices from the Department of Computer Science and Information Technology. Expired notices are removed automatically."
    >
      {announcements.length === 0 ? (
        <LegacyEmpty>There are no published announcements at the moment.</LegacyEmpty>
      ) : (
        <div className="legacy-stack">
          {announcements.map((announcement) => (
            <article key={announcement.id} className="objective-box">
              <div className="objective-title">
                <i className="fa-solid fa-bullhorn" aria-hidden="true" />
                <h2>
                  <Link href={`/announcements/${announcement.slug}`} className="legacy-title-link">
                    {announcement.title}
                  </Link>
                </h2>
              </div>
              <div className="objective-content">
                <p>{announcement.excerpt}</p>
                <div className="legacy-meta">
                  <time dateTime={announcement.publishedAt ?? undefined}>
                    {formatDate(announcement.publishedAt)}
                  </time>
                  {announcement.pinned ? <span className="legacy-pill">Pinned</span> : null}
                </div>
                <Link href={`/announcements/${announcement.slug}`} className="resource-deck-btn">
                  Read notice <i className="fa-solid fa-arrow-right" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </LegacyPage>
  )
}
