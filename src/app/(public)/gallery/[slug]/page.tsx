import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { JsonLd } from '@/components/public/JsonLd'
import { AlbumVideo } from '@/components/public/AlbumVideo'
import { LegacyEmpty, LegacyPage } from '@/components/public/legacy/LegacyPage'
import { MediaImage } from '@/components/public/MediaImage'
import { humanize } from '@/lib/format'
import { getGalleryAlbumBySlug } from '@/server/content'
import { siteUrl } from '@/lib/site-url'

// Content pages are anonymous and cacheable. Publishing a record calls
// revalidatePath for the exact routes it affects, so a cache entry is
// refreshed on publish instead of being invalidated on every request.
export const revalidate = 60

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
  const videos = [...(album.videos ?? [])].sort(
    (left, right) => (left.order ?? 0) - (right.order ?? 0),
  )
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ImageGallery',
    name: album.title,
    description: album.description ?? undefined,
    url: `${siteUrl()}/gallery/${album.slug}`,
    about: album.academicYear ? `Academic year ${album.academicYear}` : undefined,
  }

  const intro = [humanize(album.category), album.academicYear].filter(Boolean).join(' · ')

  return (
    <LegacyPage title={album.title} intro={intro}>
      <JsonLd data={jsonLd} />
      <div className="legacy-stack">
        {album.description ? (
          <div className="objective-box">
            <div className="objective-content">
              <p>{album.description}</p>
            </div>
          </div>
        ) : null}

        {items.length === 0 && videos.length === 0 && !album.externalAlbumUrl ? (
          <LegacyEmpty>
            This album has no published photos yet. Photos appear after a publisher approves them
            and confirms consent.
          </LegacyEmpty>
        ) : null}

        {items.length > 0 ? (
          <div className="legacy-grid">
            {items.map((item) => (
              <figure key={item.id ?? String(item.image)} className="legacy-figure">
                <MediaImage
                  media={item.image}
                  alt={item.caption ?? album.title}
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                />
                {item.caption || item.credit ? (
                  <figcaption>
                    {item.caption ?? ''}
                    {item.credit ? ` Credit: ${item.credit}` : ''}
                  </figcaption>
                ) : null}
              </figure>
            ))}
          </div>
        ) : null}

        {videos.length > 0 ? (
          <section aria-label="Videos in this album">
            <div className="legacy-grid">
              {videos.map((entry) => (
                <AlbumVideo
                  key={entry.id ?? String(entry.video)}
                  video={entry.video}
                  title={entry.title}
                  caption={entry.caption}
                />
              ))}
            </div>
          </section>
        ) : null}

        {album.externalAlbumUrl ? (
          <p>
            <a
              href={album.externalAlbumUrl}
              className="calendar-btn"
              target="_blank"
              rel="noreferrer noopener"
            >
              <i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" /> Open the
              approved external album
            </a>
          </p>
        ) : null}

        <p>
          <Link href="/gallery" className="resource-deck-btn">
            <i className="fa-solid fa-arrow-left" aria-hidden="true" /> All albums
          </Link>
        </p>
      </div>
    </LegacyPage>
  )
}
