import Link from 'next/link'

import { getPublishedAnnouncements, getSiteSettings } from '@/server/content'

export const dynamic = 'force-dynamic'

const quickLinks = [
  { href: '/announcements', title: 'Notices', body: 'Department announcements and circulars.' },
  { href: '/faculty', title: 'Faculty', body: 'Teaching staff and their specialisations.' },
  { href: '/about', title: 'About CSIT', body: 'Department overview and facilities.' },
  { href: '/contact', title: 'Contact', body: 'Reach the department office.' },
] as const

function formatDate(value: string | null | undefined): string {
  if (!value) return 'Recently'
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(value))
}

export default async function HomePage() {
  const [settings, announcements] = await Promise.all([
    getSiteSettings(),
    getPublishedAnnouncements(4),
  ])

  return (
    <>
      <section className="bg-gradient-to-br from-brand-900 via-brand-800 to-brand-700 text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-20">
          <p className="text-sm font-semibold tracking-wide text-brand-200 uppercase">
            {settings?.collegeName ?? 'Sri Indu College of Engineering & Technology'}
          </p>
          <h1 className="mt-3 max-w-3xl text-3xl leading-tight font-bold sm:text-4xl">
            {settings?.departmentName ??
              'Department of Computer Science & Information Technology'}
          </h1>
          <p className="mt-4 max-w-2xl text-base text-brand-100 sm:text-lg">
            Announcements, faculty profiles and department information in one place — published by
            staff, without a code change or redeploy.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/announcements"
              className="rounded-lg bg-white px-5 py-3 text-sm font-semibold text-brand-800 shadow-sm transition-colors hover:bg-brand-50"
            >
              Latest announcements
            </Link>
            <Link
              href="/faculty"
              className="rounded-lg border border-white/30 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              Faculty directory
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="quick-links" className="mx-auto max-w-6xl px-4 py-14">
        <h2 id="quick-links" className="text-xl font-bold text-ink">
          Quick links
        </h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickLinks.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="block h-full rounded-xl border border-line bg-surface p-5 shadow-[var(--shadow-card)] transition-transform hover:-translate-y-0.5"
              >
                <span className="font-semibold text-brand-700">{link.title}</span>
                <span className="mt-2 block text-sm text-ink-muted">{link.body}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="notices" className="mx-auto max-w-6xl px-4 pb-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="notices" className="text-xl font-bold text-ink">
              Latest announcements
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Only approved, unexpired notices are shown. Drafts stay private.
            </p>
          </div>
          <Link href="/announcements" className="text-sm font-semibold text-brand-700 underline">
            View all announcements
          </Link>
        </div>

        {announcements.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed border-line bg-surface p-6 text-sm text-ink-muted">
            No published announcements yet. Staff can publish one from the{' '}
            <Link href="/admin" className="text-brand-700 underline">
              admin panel
            </Link>
            .
          </p>
        ) : (
          <ul className="mt-6 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {announcements.map((announcement) => (
              <li key={announcement.id}>
                <article className="p-5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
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
                  <p className="mt-1 line-clamp-2 text-sm text-ink-muted">
                    {announcement.excerpt}
                  </p>
                </article>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
