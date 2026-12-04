import type { Metadata } from 'next'
import Link from 'next/link'

import { Breadcrumbs } from '@/components/public/Breadcrumbs'
import { EmptyState } from '@/components/public/EmptyState'
import { MediaImage } from '@/components/public/MediaImage'
import { PageHeader } from '@/components/public/PageHeader'
import { humanize } from '@/lib/format'
import { getPublishedGalleryAlbums } from '@/server/content'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Gallery',
  description: 'Approved photo albums from CSIT department events and academic years.',
  alternates: { canonical: '/gallery' },
}

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '')
}

const CATEGORIES = ['academic', 'cultural', 'technical', 'sports', 'workshop', 'other'] as const

export default async function GalleryPage({ searchParams }: Props) {
  const params = await searchParams
  const year = first(params.year)
  const category = first(params.category)

  const albums = await getPublishedGalleryAlbums(100)
  const filtered = albums.filter((album) => {
    if (year && album.academicYear !== year) return false
    if (category && album.category !== category) return false
    return true
  })

  const years = Array.from(
    new Set(
      albums.map((album) => album.academicYear).filter((value): value is string => Boolean(value)),
    ),
  ).sort((left, right) => right.localeCompare(left))

  const grouped = new Map<string, typeof filtered>()
  for (const album of filtered) {
    const key = album.academicYear ?? 'Year not recorded'
    const group = grouped.get(key) ?? []
    group.push(album)
    grouped.set(key, group)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <Breadcrumbs items={[{ href: '/', label: 'Home' }, { label: 'Gallery' }]} />
      <div className="mt-4">
        <PageHeader
          eyebrow="Department memories"
          title="Gallery"
          intro="Albums are grouped by academic year. Only photos approved by a publisher appear here; captions and credits are shown where the department recorded them."
        />
      </div>

      <form method="get" className="border-line bg-surface mt-8 rounded-xl border p-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="text-sm">
            <span className="text-ink font-semibold">Academic year</span>
            <select
              name="year"
              defaultValue={year}
              className="border-line mt-1 w-full rounded-lg border bg-white px-3 py-2"
            >
              <option value="">All years</option>
              {years.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            <span className="text-ink font-semibold">Category</span>
            <select
              name="category"
              defaultValue={category}
              className="border-line mt-1 w-full rounded-lg border bg-white px-3 py-2"
            >
              <option value="">All categories</option>
              {CATEGORIES.map((value) => (
                <option key={value} value={value}>
                  {humanize(value)}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end gap-3">
            <button
              type="submit"
              className="bg-brand-700 hover:bg-brand-800 rounded-lg px-4 py-2 text-sm font-semibold text-white"
            >
              Apply filters
            </button>
            {year || category ? (
              <Link href="/gallery" className="text-brand-700 text-sm font-semibold underline">
                Clear
              </Link>
            ) : null}
          </div>
        </div>
      </form>

      {filtered.length === 0 ? (
        <EmptyState title="No published albums match these filters.">
          Albums appear after a publisher approves the photos and their captions.
        </EmptyState>
      ) : (
        <div className="mt-10 space-y-12">
          {Array.from(grouped.entries()).map(([groupYear, groupAlbums]) => (
            <section key={groupYear} aria-labelledby={`year-${groupYear}`}>
              <h2 id={`year-${groupYear}`} className="text-ink text-2xl font-bold">
                {groupYear}
              </h2>
              <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {groupAlbums.map((album, index) => (
                  <li
                    key={album.id}
                    className="border-line bg-surface overflow-hidden rounded-xl border shadow-[var(--shadow-card)]"
                  >
                    {album.cover ? (
                      <MediaImage
                        media={album.cover}
                        alt={album.title}
                        className="h-48 w-full object-cover"
                        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                        preload={index === 0}
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="bg-surface-subtle text-ink-subtle grid h-48 place-items-center text-sm"
                      >
                        No cover photo
                      </div>
                    )}
                    <div className="p-5">
                      <p className="text-ink-muted text-xs font-semibold tracking-wide uppercase">
                        {humanize(album.category)}
                      </p>
                      <h3 className="mt-1 text-lg font-semibold">
                        <Link
                          href={`/gallery/${album.slug}`}
                          className="text-ink hover:text-brand-700 hover:underline"
                        >
                          {album.title}
                        </Link>
                      </h3>
                      {album.description ? (
                        <p className="text-ink-muted mt-2 line-clamp-3 text-sm">
                          {album.description}
                        </p>
                      ) : null}
                      <Link
                        href={`/gallery/${album.slug}`}
                        className="text-brand-700 mt-3 inline-block text-sm font-semibold underline"
                      >
                        Open album
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
