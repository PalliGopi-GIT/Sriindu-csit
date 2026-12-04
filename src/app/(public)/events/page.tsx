import type { Metadata } from 'next'
import Link from 'next/link'

import { Breadcrumbs } from '@/components/public/Breadcrumbs'
import { EmptyState } from '@/components/public/EmptyState'
import { MediaImage } from '@/components/public/MediaImage'
import { PageHeader } from '@/components/public/PageHeader'
import { formatDateRange, humanize } from '@/lib/format'
import { getPublishedEvents, splitEventsByStart } from '@/server/content'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Events',
  description: 'Upcoming and past events from the CSIT department.',
  alternates: { canonical: '/events' },
}

export default async function EventsPage() {
  const events = await getPublishedEvents(100)
  const { upcoming, past } = splitEventsByStart(events)

  function renderEvent(event: (typeof events)[number], preloadFirst = false) {
    return (
      <li
        key={event.id}
        className="border-line bg-surface overflow-hidden rounded-xl border shadow-[var(--shadow-card)]"
      >
        {event.cover ? (
          <MediaImage
            media={event.cover}
            alt={event.title}
            className="h-44 w-full object-cover"
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            preload={preloadFirst}
          />
        ) : null}
        <div className="p-5">
          <p className="text-ink-muted text-xs font-semibold tracking-wide uppercase">
            {humanize(event.category)}
          </p>
          <h3 className="mt-1 text-lg font-semibold">
            <Link
              href={`/events/${event.slug}`}
              className="text-ink hover:text-brand-700 hover:underline"
            >
              {event.title}
            </Link>
          </h3>
          <p className="text-ink-muted mt-1 text-sm">
            {formatDateRange(event.startDate, event.endDate)}
          </p>
          {event.description ? (
            <p className="text-ink-muted mt-2 line-clamp-3 text-sm">{event.description}</p>
          ) : null}
          <Link
            href={`/events/${event.slug}`}
            className="text-brand-700 mt-3 inline-block text-sm font-semibold underline"
          >
            Event details
          </Link>
        </div>
      </li>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <Breadcrumbs items={[{ href: '/', label: 'Home' }, { label: 'Events' }]} />
      <div className="mt-4">
        <PageHeader
          eyebrow="Department life"
          title="Events and activities"
          intro="Published events appear here before they happen. Drafts stay private until a publisher approves them."
        />
      </div>

      <section aria-labelledby="upcoming" className="mt-10">
        <h2 id="upcoming" className="text-ink text-2xl font-bold">
          Upcoming
        </h2>
        {upcoming.length === 0 ? (
          <EmptyState title="No upcoming events have been published yet." />
        ) : (
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((event, index) => renderEvent(event, index === 0))}
          </ul>
        )}
      </section>

      <section aria-labelledby="past" className="mt-14">
        <h2 id="past" className="text-ink text-2xl font-bold">
          Past events
        </h2>
        {past.length === 0 ? (
          <EmptyState title="No past events have been published yet." />
        ) : (
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {past.map((event, index) => renderEvent(event, upcoming.length === 0 && index === 0))}
          </ul>
        )}
      </section>
    </div>
  )
}
