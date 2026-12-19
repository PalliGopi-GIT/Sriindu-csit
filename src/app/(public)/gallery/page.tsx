import type { Metadata } from 'next'

import { GalleryView } from '@/components/public/legacy/views/GalleryView'

import Link from 'next/link'
import { MediaImage } from '@/components/public/MediaImage'
import { getPublishedGalleryAlbums } from '@/server/content'

// Content pages are anonymous and cacheable. Publishing a record calls
// revalidatePath for the exact routes it affects, so a cache entry is
// refreshed on publish instead of being invalidated on every request.
export const revalidate = 60

export const metadata: Metadata = {
  title: 'Campus Gallery',
  description:
    'Photos and videos from CSIT department events, hackathons, workshops and celebrations.',
  alternates: { canonical: '/gallery' },
}

export default async function GalleryPage() {
  const albums = await getPublishedGalleryAlbums(50, true)
  return (
    <GalleryView>
      {albums.map((album) => {
        const category =
          album.category === 'workshop'
            ? 'workshops'
            : album.category === 'technical'
              ? 'fests'
              : album.category === 'cultural'
                ? 'traditional'
                : 'other'
        return (
          <Link
            key={album.id}
            href={`/gallery/${album.slug}`}
            className="drive-album-card"
            data-category={category}
            data-academic-year={album.academicYear ?? undefined}
          >
            <div className="album-image-box">
              <MediaImage media={album.cover ?? album.items?.[0]?.image} />
              <div className="drive-hover-overlay">
                <i className="fa-solid fa-arrow-up-right-from-square" />
              </div>
            </div>
            <div className="album-card-label">{album.title}</div>
          </Link>
        )
      })}
    </GalleryView>
  )
}
