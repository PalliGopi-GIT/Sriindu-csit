import type { Metadata } from 'next'
import Link from 'next/link'

import { LegacyEmpty, LegacyPage } from '@/components/public/legacy/LegacyPage'
import { MediaImage } from '@/components/public/MediaImage'
import { formatDateRange, humanize } from '@/lib/format'
import { getPublishedEvents, splitEventsByStart } from '@/server/content'

// Content pages are anonymous and cacheable. Publishing a record calls
// revalidatePath for the exact routes it affects, so a cache entry is
// refreshed on publish instead of being invalidated on every request.
export const revalidate = 60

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
      <article key={event.id} className="calendar-card">
        <div>
          {event.cover ? (
            <MediaImage
              media={event.cover}
              alt={event.title}
              className="legacy-cover"
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              preload={preloadFirst}
            />
          ) : null}
          <div className="calendar-head">
            <i className="fa-solid fa-calendar-check" aria-hidden="true" />
            <h2>{event.title}</h2>
          </div>
          <div className="calendar-content">
            <p className="legacy-meta">
              <time dateTime={event.startDate}>
                {formatDateRange(event.startDate, event.endDate)}
              </time>
              <span className="legacy-pill">{humanize(event.category)}</span>
            </p>
            {event.description ? <p>{event.description}</p> : null}
          </div>
        </div>
        <Link href={`/events/${event.slug}`} className="calendar-btn">
          <i className="fa-solid fa-circle-info" aria-hidden="true" /> Event details
        </Link>
      </article>
    )
  }

  return (
    <LegacyPage
      title="Events & Activities"
      intro="Department events, workshops, fests and academic activities. Published events appear here before they happen."
    >
      <div className="legacy-stack">
        <section aria-labelledby="upcoming">
          <div className="faculty-heading">
            <h2 id="upcoming">Upcoming Events</h2>
          </div>
          {upcoming.length === 0 ? (
            <LegacyEmpty>No upcoming events have been published yet.</LegacyEmpty>
          ) : (
            <div className="calendar-grid">
              {upcoming.map((event, index) => renderEvent(event, index === 0))}
            </div>
          )}
        </section>

        <section aria-labelledby="past">
          <div className="faculty-heading">
            <h2 id="past">Past Events</h2>
          </div>
          {past.length === 0 ? (
            <LegacyEmpty>No past events have been published yet.</LegacyEmpty>
          ) : (
            <div className="calendar-grid">
              {past.map((event, index) => renderEvent(event, upcoming.length === 0 && index === 0))}
            </div>
          )}
        </section>
      </div>
    </LegacyPage>
  )
}
