import type { Metadata } from 'next'
import Link from 'next/link'

import { EmptyState } from '@/components/public/EmptyState'
import { JsonLd } from '@/components/public/JsonLd'
import { MediaImage } from '@/components/public/MediaImage'
import { formatDate, formatDateRange, humanize } from '@/lib/format'
import {
  getPublishedAnnouncements,
  getPublishedFacilities,
  getPublishedPlacementReports,
  getSiteSettings,
  getUpcomingEvents,
} from '@/server/content'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  alternates: { canonical: '/' },
}

const quickLinks = [
  {
    href: '/announcements',
    title: 'Notices',
    body: 'Approved department announcements and circulars.',
  },
  {
    href: '/faculty',
    title: 'Faculty',
    body: 'Teaching faculty and technical staff profiles.',
  },
  {
    href: '/academics',
    title: 'Academics',
    body: 'Programmes, regulations, subjects and the calendar.',
  },
  {
    href: '/resources',
    title: 'Resources',
    body: 'Notes, question banks, previous papers and lab manuals.',
  },
  {
    href: '/infrastructure',
    title: 'Infrastructure',
    body: 'Laboratories, classrooms, library and seminar halls.',
  },
  {
    href: '/placements',
    title: 'Placements',
    body: 'Verified outcomes and recruiter relationships.',
  },
  {
    href: '/events',
    title: 'Events',
    body: 'Upcoming activities and the department archive.',
  },
  {
    href: '/gallery',
    title: 'Gallery',
    body: 'Approved albums grouped by academic year.',
  },
] as const

export default async function HomePage() {
  const [settings, announcements, upcoming, facilities, reports] = await Promise.all([
    getSiteSettings(),
    getPublishedAnnouncements(4),
    getUpcomingEvents(3),
    getPublishedFacilities(),
    getPublishedPlacementReports(),
  ])

  const featuredFacilities = facilities.slice(0, 3)
  const latestReport = reports[0]

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  const organization = {
    '@context': 'https://schema.org',
    '@type': 'CollegeOrUniversity',
    name: settings?.collegeName ?? 'Sri Indu College of Engineering & Technology',
    department: {
      '@type': 'Organization',
      name: settings?.departmentName ?? 'Department of Computer Science & Information Technology',
    },
    url: siteUrl,
    ...(settings?.contactEmail ? { email: settings.contactEmail } : {}),
    ...(settings?.contactPhone ? { telephone: settings.contactPhone } : {}),
  }
  const website = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: settings?.departmentName ?? 'CSIT Department',
    url: siteUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${siteUrl}/search?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  }

  return (
    <>
      <JsonLd data={organization} />
      <JsonLd data={website} />
      <section className="from-brand-900 via-brand-800 to-brand-700 bg-gradient-to-br text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-20">
          <p className="text-brand-200 text-sm font-semibold tracking-wide uppercase">
            {settings?.collegeName ?? 'Sri Indu College of Engineering & Technology'}
          </p>
          <h1 className="mt-3 max-w-3xl text-3xl leading-tight font-bold sm:text-4xl">
            {settings?.departmentName ?? 'Department of Computer Science & Information Technology'}
          </h1>
          <p className="text-brand-100 mt-4 max-w-2xl text-base sm:text-lg">
            Notices, faculty profiles, academic resources and department memories in one place.
            Published by staff, without a code change or redeploy.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/announcements"
              className="text-brand-800 hover:bg-brand-50 rounded-lg bg-white px-5 py-3 text-sm font-semibold shadow-sm transition-colors"
            >
              Latest announcements
            </Link>
            <Link
              href="/academics"
              className="rounded-lg border border-white/30 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              Academics
            </Link>
            <Link
              href="/search"
              className="rounded-lg border border-white/30 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              Search the site
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="quick-links" className="mx-auto max-w-6xl px-4 py-14">
        <h2 id="quick-links" className="text-ink text-xl font-bold">
          Quick links
        </h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickLinks.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="border-line bg-surface block h-full rounded-xl border p-5 shadow-[var(--shadow-card)] transition-transform hover:-translate-y-0.5"
              >
                <span className="text-brand-700 font-semibold">{link.title}</span>
                <span className="text-ink-muted mt-2 block text-sm">{link.body}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="notices" className="mx-auto max-w-6xl px-4 pb-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="notices" className="text-ink text-xl font-bold">
              Latest announcements
            </h2>
            <p className="text-ink-muted mt-1 text-sm">
              Only approved, unexpired notices are shown. Drafts stay private.
            </p>
          </div>
          <Link href="/announcements" className="text-brand-700 text-sm font-semibold underline">
            View all announcements
          </Link>
        </div>

        {announcements.length === 0 ? (
          <EmptyState title="No published announcements yet.">
            Staff can publish one from the{' '}
            <Link href="/admin" className="text-brand-700 underline">
              admin panel
            </Link>
            .
          </EmptyState>
        ) : (
          <ul className="divide-line border-line bg-surface mt-6 divide-y overflow-hidden rounded-xl border">
            {announcements.map((announcement) => (
              <li key={announcement.id}>
                <article className="p-5">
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
                  <h3 className="mt-2 text-base font-semibold">
                    <Link
                      href={`/announcements/${announcement.slug}`}
                      className="text-ink hover:text-brand-700 hover:underline"
                    >
                      {announcement.title}
                    </Link>
                  </h3>
                  <p className="text-ink-muted mt-1 line-clamp-2 text-sm">{announcement.excerpt}</p>
                </article>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="events" className="bg-surface border-line border-y">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="events" className="text-ink text-xl font-bold">
                Upcoming events
              </h2>
              <p className="text-ink-muted mt-1 text-sm">
                Published activities with confirmed dates.
              </p>
            </div>
            <Link href="/events" className="text-brand-700 text-sm font-semibold underline">
              All events
            </Link>
          </div>

          {upcoming.length === 0 ? (
            <EmptyState title="No upcoming events have been published yet." />
          ) : (
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {upcoming.map((event) => (
                <li key={event.id}>
                  <Link
                    href={`/events/${event.slug}`}
                    className="border-line bg-body block h-full rounded-xl border p-5"
                  >
                    <p className="text-brand-700 text-xs font-semibold tracking-wide uppercase">
                      {humanize(event.category)}
                    </p>
                    <p className="text-ink mt-2 font-semibold">{event.title}</p>
                    <p className="text-ink-muted mt-1 text-sm">
                      {formatDateRange(event.startDate, event.endDate)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section aria-labelledby="highlights" className="mx-auto max-w-6xl px-4 py-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="highlights" className="text-ink text-xl font-bold">
              Department highlights
            </h2>
            <p className="text-ink-muted mt-1 text-sm">
              Verified figures and approved facilities only.
            </p>
          </div>
          <Link href="/achievements" className="text-brand-700 text-sm font-semibold underline">
            Achievements
          </Link>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-3">
          {latestReport ? (
            <article className="border-line bg-surface rounded-xl border p-5 shadow-[var(--shadow-card)]">
              <p className="text-ink-muted text-xs font-semibold uppercase">
                Placements · {latestReport.academicYear}
              </p>
              <p className="text-ink mt-2 text-3xl font-bold">
                {typeof latestReport.placementPercentage === 'number'
                  ? `${latestReport.placementPercentage}%`
                  : 'Not derived'}
              </p>
              <p className="text-ink-muted mt-1 text-sm">
                {latestReport.placedStudents} unique students placed out of{' '}
                {latestReport.eligibleStudents} eligible. Derived from the published report.
              </p>
              <Link
                href="/placements"
                className="text-brand-700 mt-3 inline-block text-sm font-semibold underline"
              >
                Read the report
              </Link>
            </article>
          ) : (
            <article className="border-line bg-surface rounded-xl border p-5">
              <p className="text-ink-muted text-xs font-semibold uppercase">Placements</p>
              <p className="text-ink-muted mt-2 text-sm">
                No verified placement report has been published. Aggregate claims from the legacy
                site are withheld until a cohort and source document are confirmed.
              </p>
            </article>
          )}

          {featuredFacilities.map((facility, index) => {
            const cover = facility.photos?.[0]?.image
            return (
              <article
                key={facility.id}
                className="border-line bg-surface overflow-hidden rounded-xl border"
              >
                {cover ? (
                  <MediaImage
                    media={cover}
                    alt={facility.photos?.[0]?.caption ?? facility.name}
                    className="h-36 w-full object-cover"
                    sizes="(min-width: 1024px) 33vw, 100vw"
                    preload={index === 0}
                  />
                ) : null}
                <div className="p-5">
                  <p className="text-ink-muted text-xs font-semibold uppercase">
                    {humanize(facility.category)}
                  </p>
                  <h3 className="text-ink mt-1 font-semibold">
                    <Link
                      href={`/infrastructure/${facility.slug}`}
                      className="hover:text-brand-700 hover:underline"
                    >
                      {facility.name}
                    </Link>
                  </h3>
                  {facility.summary ? (
                    <p className="text-ink-muted mt-2 line-clamp-2 text-sm">{facility.summary}</p>
                  ) : null}
                </div>
              </article>
            )
          })}
        </div>
      </section>
    </>
  )
}
