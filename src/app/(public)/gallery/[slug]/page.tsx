import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Breadcrumbs } from '@/components/public/Breadcrumbs'
import { EmptyState } from '@/components/public/EmptyState'
import { JsonLd } from '@/components/public/JsonLd'
import { MediaImage } from '@/components/public/MediaImage'
import { humanize } from '@/lib/format'
import { getGalleryAlbumBySlug } from '@/server/content'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const album = await getGalleryAlbumBySlug(slug)
  if (!album) return { title: 'Album not found' }
  return {
    title: album.title,
    description: album.description ?? `Photo album: ${album.title}.`,
    alternates: { canonical: `/gallery/${album.slug}` },
  }
}

export default async function GalleryAlbumPage({ params }: Props) {
  const { slug } = await params
  const album = await getGalleryAlbumBySlug(slug)
  if (!album) notFound()

  const items = [...(album.items ?? [])].sort(
    (left, right) => (left.order ?? 0) - (right.order ?? 0),
  )
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ImageGallery',
    name: album.title,
    description: album.description ?? undefined,
    url: `${siteUrl}/gallery/${album.slug}`,
    about: album.academicYear ? `Academic year ${album.academicYear}` : undefined,
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <JsonLd data={jsonLd} />
      <Breadcrumbs
        items={[
          { href: '/', label: 'Home' },
          { href: '/gallery', label: 'Gallery' },
          { label: album.title },
        ]}
      />

      <header className="mt-6">
        <p className="text-brand-700 text-xs font-semibold tracking-wide uppercase">
          {humanize(album.category)}
          {album.academicYear ? ` · ${album.academicYear}` : ''}
        </p>
        <h1 className="mt-2 text-3xl font-bold">{album.title}</h1>
        {album.description ? (
          <p className="text-ink-muted mt-3 max-w-3xl">{album.description}</p>
        ) : null}
      </header>

      {items.length === 0 && !album.externalAlbumUrl ? (
        <EmptyState title="This album has no published photos yet.">
          Photos appear after a publisher approves them and confirms consent.
        </EmptyState>
      ) : null}

      {items.length > 0 ? (
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item.id ?? String(item.image)}>
              <figure className="border-line bg-surface overflow-hidden rounded-xl border">
                <MediaImage
                  media={item.image}
                  alt={item.caption ?? album.title}
                  className="h-64 w-full object-cover"
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                />
                {item.caption || item.credit ? (
                  <figcaption className="p-4 text-sm">
                    {item.caption ? <p className="text-ink">{item.caption}</p> : null}
                    {item.credit ? (
                      <p className="text-ink-muted mt-1 text-xs">Credit: {item.credit}</p>
                    ) : null}
                  </figcaption>
                ) : null}
              </figure>
            </li>
          ))}
        </ul>
      ) : null}

      {album.externalAlbumUrl ? (
        <p className="border-line bg-surface mt-8 rounded-xl border p-5 text-sm">
          <span className="text-ink font-semibold">More photos: </span>
          <a
            href={album.externalAlbumUrl}
            className="text-brand-700 underline"
            target="_blank"
            rel="noreferrer noopener"
          >
            open the approved external album
          </a>
          .
        </p>
      ) : null}

      <p className="mt-10">
        <Link href="/gallery" className="text-brand-700 text-sm font-semibold underline">
          ← All albums
        </Link>
      </p>
    </div>
  )
}
