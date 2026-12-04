import type { Metadata } from 'next'
import Link from 'next/link'

import { Breadcrumbs } from '@/components/public/Breadcrumbs'
import { EmptyState } from '@/components/public/EmptyState'
import { MediaImage } from '@/components/public/MediaImage'
import { PageHeader } from '@/components/public/PageHeader'
import { getPublishedFacilities } from '@/server/content'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Infrastructure',
  description: 'Laboratories, classrooms, library and seminar halls in the CSIT department.',
  alternates: { canonical: '/infrastructure' },
}

const sections = [
  { category: 'laboratory', id: 'laboratories', title: 'Laboratories' },
  { category: 'classroom', id: 'classrooms', title: 'Classrooms' },
  { category: 'library', id: 'library', title: 'Library' },
  { category: 'seminar_hall', id: 'seminar-hall', title: 'Seminar halls and auditorium' },
  { category: 'other', id: 'other-facilities', title: 'Other facilities' },
] as const

export default async function InfrastructurePage() {
  const facilities = await getPublishedFacilities()

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <Breadcrumbs items={[{ href: '/', label: 'Home' }, { label: 'Infrastructure' }]} />
      <div className="mt-4">
        <PageHeader
          eyebrow="Campus"
          title="Department infrastructure"
          intro="Laboratory, classroom, library and seminar-hall details are published after the department verifies the description and photos."
        />
      </div>

      {facilities.length === 0 ? (
        <EmptyState title="Facility details are being verified.">
          No facility record has been approved for publication yet.
        </EmptyState>
      ) : (
        <div className="mt-10 space-y-14">
          {sections.map((section) => {
            const items = facilities.filter((facility) => facility.category === section.category)
            if (items.length === 0) return null
            return (
              <section
                key={section.id}
                id={section.id}
                aria-labelledby={`${section.id}-heading`}
                className="scroll-mt-8"
              >
                <h2 id={`${section.id}-heading`} className="text-ink text-2xl font-bold">
                  {section.title}
                </h2>
                <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((facility, index) => {
                    const cover = facility.photos?.[0]?.image
                    return (
                      <li
                        key={facility.id}
                        className="border-line bg-surface overflow-hidden rounded-xl border shadow-[var(--shadow-card)]"
                      >
                        {cover ? (
                          <MediaImage
                            media={cover}
                            alt={facility.photos?.[0]?.caption ?? facility.name}
                            className="h-44 w-full object-cover"
                            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                            preload={index === 0}
                          />
                        ) : null}
                        <div className="p-5">
                          <h3 className="text-lg font-semibold">
                            <Link
                              href={`/infrastructure/${facility.slug}`}
                              className="text-ink hover:text-brand-700 hover:underline"
                            >
                              {facility.name}
                            </Link>
                          </h3>
                          {facility.summary ? (
                            <p className="text-ink-muted mt-2 line-clamp-3 text-sm">
                              {facility.summary}
                            </p>
                          ) : null}
                          <Link
                            href={`/infrastructure/${facility.slug}`}
                            className="text-brand-700 mt-3 inline-block text-sm font-semibold underline"
                          >
                            View facility
                          </Link>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
