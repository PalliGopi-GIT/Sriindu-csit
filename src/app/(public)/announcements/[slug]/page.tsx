import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { getAnnouncementBySlug } from '@/server/content'

export const dynamic = 'force-dynamic'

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
    robots: { index: false, follow: false },
  }
}

export default async function AnnouncementPage({ params }: Props) {
  const { slug } = await params
  const announcement = await getAnnouncementBySlug(slug)
  if (!announcement) notFound()

  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <nav aria-label="Breadcrumb" className="text-ink-muted text-sm">
        <Link href="/" className="hover:text-brand-700 hover:underline">
          Home
        </Link>{' '}
        <span aria-hidden="true">/</span>{' '}
        <Link href="/announcements" className="hover:text-brand-700 hover:underline">
          Announcements
        </Link>
      </nav>

      <header className="border-line mt-4 border-b pb-6">
        <p className="text-ink-muted text-sm">
          Published{' '}
          <time dateTime={announcement.publishedAt ?? undefined}>
            {formatDate(announcement.publishedAt)}
          </time>
        </p>
        <h1 className="mt-2 text-3xl font-bold">{announcement.title}</h1>
        <p className="text-ink-muted mt-3 text-lg">{announcement.excerpt}</p>
        {announcement.pinned ? (
          <p className="mt-3 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
            Pinned notice
          </p>
        ) : null}
      </header>

      <div className="border-line bg-surface-subtle text-ink-muted mt-6 rounded-xl border border-dashed p-5 text-sm">
        Rich-text body rendering and attachments arrive with the public frontend work package (WP4).
        This page already proves the publish workflow: the notice is only reachable once a publisher
        approves it.
      </div>

      <p className="mt-8">
        <Link href="/announcements" className="text-brand-700 text-sm font-semibold underline">
          ← All announcements
        </Link>
      </p>
    </article>
  )
}
