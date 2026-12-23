import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'

import { LegacyPage } from '@/components/public/legacy/LegacyPage'
import { mediaUrl } from '@/lib/media'
import { getAnnouncementBySlug } from '@/server/content'

// Content pages are anonymous and cacheable. Publishing a record calls
// revalidatePath for the exact routes it affects, so a cache entry is
// refreshed on publish instead of being invalidated on every request.
export const revalidate = 60

type Props = {
  params: Promise<{ slug: string }>
}

function formatDate(value: string | null | undefined): string {
  if (!value) return 'Recently'
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(value))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const announcement = await getAnnouncementBySlug(slug)
  if (!announcement) return { title: 'Announcement not found' }
  return {
    title: announcement.title,
    description: announcement.excerpt,
    alternates: { canonical: `/announcements/${announcement.slug}` },
  }
}

export default async function AnnouncementPage({ params }: Props) {
  const { slug } = await params
  const announcement = await getAnnouncementBySlug(slug)
  if (!announcement) notFound()

  const attachmentUrl = mediaUrl(announcement.attachment)

  return (
    <LegacyPage title={announcement.title} intro={announcement.excerpt}>
      <div className="objective-box">
        <div className="objective-title">
          <i className="fa-solid fa-bullhorn" aria-hidden="true" />
          <h2>Notice details</h2>
        </div>
        <div className="objective-content">
          <div className="legacy-meta">
            <time dateTime={announcement.publishedAt ?? undefined}>
              Published {formatDate(announcement.publishedAt)}
            </time>
            {announcement.pinned ? <span className="legacy-pill">Pinned</span> : null}
          </div>

          {announcement.body ? (
            <div className="legacy-prose">
              <RichText data={announcement.body} />
            </div>
          ) : null}

          {attachmentUrl ? (
            <p>
              <a
                className="chip-link notes"
                href={attachmentUrl}
                target="_blank"
                rel="noreferrer noopener"
              >
                <i className="fa-solid fa-paperclip" aria-hidden="true" /> Attachment
              </a>
            </p>
          ) : null}

          <p>
            <Link href="/announcements" className="resource-deck-btn">
              <i className="fa-solid fa-arrow-left" aria-hidden="true" /> All announcements
            </Link>
          </p>
        </div>
      </div>
    </LegacyPage>
  )
}
