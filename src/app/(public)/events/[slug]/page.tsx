import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Breadcrumbs } from '@/components/public/Breadcrumbs'
import { JsonLd } from '@/components/public/JsonLd'
import { MediaImage } from '@/components/public/MediaImage'
import { formatDateRange, humanize } from '@/lib/format'
import { mediaUrl } from '@/lib/media'
import { getEventBySlug, getSiteSettings } from '@/server/content'

export const dynamic = 'force-dynamic'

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

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  const coverUrl = mediaUrl(event.cover)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.title,
    startDate: event.startDate,
    endDate: event.endDate ?? undefined,
    description: event.description ?? undefined,
    url: `${siteUrl}/events/${event.slug}`,
    image: coverUrl ? `${siteUrl}${coverUrl}` : undefined,
    eventStatus: 'https://schema.org/EventScheduled',
    organizer: {
      '@type': 'CollegeOrUniversity',
      name: settings?.collegeName ?? 'Sri Indu College of Engineering & Technology',
      url: siteUrl,
    },
  }
  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'Events', item: `${siteUrl}/events` },
      {
        '@type': 'ListItem',
        position: 3,
        name: event.title,
        item: `${siteUrl}/events/${event.slug}`,
      },
    ],
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <JsonLd data={jsonLd} />
      <JsonLd data={breadcrumbs} />
      <Breadcrumbs
        items={[
          { href: '/', label: 'Home' },
          { href: '/events', label: 'Events' },
          { label: event.title },
        ]}
      />

      <article className="mt-6">
        <p className="text-brand-700 text-xs font-semibold tracking-wide uppercase">
          {humanize(event.category)} · {event.academicYear}
        </p>
        <h1 className="mt-2 text-3xl font-bold">{event.title}</h1>
        <p className="text-ink-muted mt-2">{formatDateRange(event.startDate, event.endDate)}</p>

        {event.cover ? (
          <MediaImage
            media={event.cover}
            alt={event.title}
            className="border-line mt-6 max-h-[28rem] w-full rounded-2xl border object-cover"
            sizes="(min-width: 896px) 896px, 100vw"
            preload
          />
        ) : null}

        {event.description ? (
          <p className="text-ink-muted mt-6 whitespace-pre-line">{event.description}</p>
        ) : null}

        {event.gallery && event.gallery.length > 0 ? (
          <section aria-labelledby="gallery" className="mt-10">
            <h2 id="gallery" className="text-2xl font-bold">
              Event gallery
            </h2>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2">
              {[...event.gallery]
                .sort((left, right) => (left.order ?? 0) - (right.order ?? 0))
                .map((item) => (
                  <li key={item.id ?? String(item.image)}>
                    <figure>
                      <MediaImage
                        media={item.image}
                        alt={item.caption ?? event.title}
                        className="h-56 w-full rounded-xl object-cover"
                        sizes="(min-width: 640px) 50vw, 100vw"
                      />
                      {item.caption ? (
                        <figcaption className="text-ink-muted mt-2 text-sm">
                          {item.caption}
                        </figcaption>
                      ) : null}
                    </figure>
                  </li>
                ))}
            </ul>
          </section>
        ) : null}

        <p className="mt-10">
          <Link href="/events" className="text-brand-700 text-sm font-semibold underline">
            ← All events
          </Link>
        </p>
      </article>
    </div>
  )
}
