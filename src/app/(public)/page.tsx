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
      <section className="from-brand-900 via-brand-800 to-brand-700 bg-gradient-to-br text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-20">
          <p className="text-brand-200 text-sm font-semibold tracking-wide uppercase">
            {settings?.collegeName ?? 'Sri Indu College of Engineering & Technology'}
          </p>
          <h1 className="mt-3 max-w-3xl text-3xl leading-tight font-bold sm:text-4xl">
            {settings?.departmentName ?? 'Department of Computer Science & Information Technology'}
          </h1>
          <p className="text-brand-100 mt-4 max-w-2xl text-base sm:text-lg">
            Announcements, faculty profiles and department information in one place — published by
            staff, without a code change or redeploy.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/announcements"
              className="text-brand-800 hover:bg-brand-50 rounded-lg bg-white px-5 py-3 text-sm font-semibold shadow-sm transition-colors"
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
          <p className="border-line bg-surface text-ink-muted mt-6 rounded-xl border border-dashed p-6 text-sm">
            No published announcements yet. Staff can publish one from the{' '}
            <Link href="/admin" className="text-brand-700 underline">
              admin panel
            </Link>
            .
          </p>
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
    </>
  )
}
