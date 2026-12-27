import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { JsonLd } from '@/components/public/JsonLd'
import { LegacyPage } from '@/components/public/legacy/LegacyPage'
import { MediaImage } from '@/components/public/MediaImage'
import { formatDateRange, humanize } from '@/lib/format'
import { mediaUrl } from '@/lib/media'
import { getEventBySlug, getSiteSettings } from '@/server/content'
import { siteUrl } from '@/lib/site-url'

// Content pages are anonymous and cacheable. Publishing a record calls
// revalidatePath for the exact routes it affects, so a cache entry is
// refreshed on publish instead of being invalidated on every request.
export const revalidate = 60

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const event = await getEventBySlug(slug)
  if (!event) return { title: 'Event not found' }
  const coverUrl = mediaUrl(event.cover)
  return {
    title: event.title,
    description: event.description ?? `Event information for ${event.title}.`,
    alternates: { canonical: `/events/${event.slug}` },
    openGraph: {
      title: event.title,
      description: event.description ?? undefined,
      images: coverUrl ? [coverUrl] : undefined,
    },
  }
}

export default async function EventPage({ params }: Props) {
  const { slug } = await params
  const [event, settings] = await Promise.all([getEventBySlug(slug), getSiteSettings()])
  if (!event) notFound()
  const coverUrl = mediaUrl(event.cover)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.title,
    startDate: event.startDate,
    endDate: event.endDate ?? undefined,
    description: event.description ?? undefined,
    url: `${siteUrl()}/events/${event.slug}`,
    image: coverUrl ? `${siteUrl()}${coverUrl}` : undefined,
    eventStatus: 'https://schema.org/EventScheduled',
    organizer: {
      '@type': 'CollegeOrUniversity',
      name: settings?.collegeName ?? 'Sri Indu College of Engineering & Technology',
      url: siteUrl(),
    },
  }
  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl() },
      { '@type': 'ListItem', position: 2, name: 'Events', item: `${siteUrl()}/events` },
      {
        '@type': 'ListItem',
        position: 3,
        name: event.title,
        item: `${siteUrl()}/events/${event.slug}`,
      },
    ],
  }

  return (
    <LegacyPage
      title={event.title}
      intro={`${formatDateRange(event.startDate, event.endDate)} · ${humanize(event.category)} · ${event.academicYear}`}
    >
      <JsonLd data={jsonLd} />
      <JsonLd data={breadcrumbs} />
      <div className="legacy-stack">
        <article className="objective-box">
          <div className="objective-title">
            <i className="fa-solid fa-calendar-check" aria-hidden="true" />
            <h2>Event details</h2>
          </div>
          <div className="objective-content">
            {event.cover ? (
              <MediaImage
                media={event.cover}
                alt={event.title}
                className="legacy-cover"
                sizes="(min-width: 896px) 896px, 100vw"
                preload
              />
            ) : null}

            {event.description ? <p className="legacy-preline">{event.description}</p> : null}

            <p>
              <Link href="/events" className="resource-deck-btn">
                <i className="fa-solid fa-arrow-left" aria-hidden="true" /> All events
              </Link>
            </p>
          </div>
        </article>

        {event.gallery && event.gallery.length > 0 ? (
          <section className="objective-box" aria-labelledby="gallery">
            <div className="objective-title">
              <i className="fa-solid fa-images" aria-hidden="true" />
              <h2 id="gallery">Event gallery</h2>
            </div>
            <div className="objective-content">
              <div className="legacy-grid">
                {[...event.gallery]
                  .sort((left, right) => (left.order ?? 0) - (right.order ?? 0))
                  .map((item) => (
                    <figure key={item.id ?? String(item.image)} className="legacy-figure">
                      <MediaImage
                        media={item.image}
                        alt={item.caption ?? event.title}
                        sizes="(min-width: 640px) 50vw, 100vw"
                      />
                      {item.caption ? <figcaption>{item.caption}</figcaption> : null}
                    </figure>
                  ))}
              </div>
            </div>
          </section>
        ) : null}
      </div>
    </LegacyPage>
  )
}
