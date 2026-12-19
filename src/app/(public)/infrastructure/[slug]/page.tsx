import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { JsonLd } from '@/components/public/JsonLd'
import { LegacyPage } from '@/components/public/legacy/LegacyPage'
import { MediaImage } from '@/components/public/MediaImage'
import { formatDate } from '@/lib/format'
import { getFacilityBySlug, getSiteSettings } from '@/server/content'
import { siteUrl } from '@/lib/site-url'

// Content pages are anonymous and cacheable. Publishing a record calls
// revalidatePath for the exact routes it affects, so a cache entry is
// refreshed on publish instead of being invalidated on every request.
export const revalidate = 60

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const facility = await getFacilityBySlug(slug)
  if (!facility) return { title: 'Facility not found' }
  return {
    title: facility.name,
    description: facility.summary ?? `Facility information for ${facility.name}.`,
    alternates: { canonical: `/infrastructure/${facility.slug}` },
  }
}

export default async function FacilityPage({ params }: Props) {
  const { slug } = await params
  const [facility, settings] = await Promise.all([getFacilityBySlug(slug), getSiteSettings()])
  if (!facility) notFound()
  const place = {
    '@context': 'https://schema.org',
    '@type': 'Place',
    name: facility.name,
    description: facility.summary ?? undefined,
    url: `${siteUrl()}/infrastructure/${facility.slug}`,
    containedInPlace: {
      '@type': 'CollegeOrUniversity',
      name: settings?.collegeName ?? 'Sri Indu College of Engineering & Technology',
    },
  }

  return (
    <LegacyPage title={facility.name} intro={facility.summary ?? undefined}>
      <JsonLd data={place} />
      <div className="legacy-stack">
        <article className="objective-box">
          <div className="objective-title">
            <i className="fa-solid fa-building-columns" aria-hidden="true" />
            <h2>Overview</h2>
          </div>
          <div className="objective-content">
            {facility.description ? <p className="legacy-preline">{facility.description}</p> : null}
            <p className="legacy-meta">Last reviewed {formatDate(facility.updatedAt, 'long')}</p>
          </div>
        </article>

        {facility.features && facility.features.length > 0 ? (
          <article className="objective-box">
            <div className="objective-title">
              <i className="fa-solid fa-list-check" aria-hidden="true" />
              <h2>Specifications</h2>
            </div>
            <div className="objective-content">
              <ul>
                {facility.features.map((feature) => (
                  <li key={feature.id ?? feature.feature}>{feature.feature}</li>
                ))}
              </ul>
            </div>
          </article>
        ) : null}

        {facility.photos && facility.photos.length > 0 ? (
          <section className="objective-box" aria-labelledby="photos">
            <div className="objective-title">
              <i className="fa-solid fa-images" aria-hidden="true" />
              <h2 id="photos">Photos</h2>
            </div>
            <div className="objective-content">
              <div className="legacy-grid">
                {facility.photos.map((photo) => (
                  <figure key={photo.id ?? String(photo.image)} className="legacy-figure">
                    <MediaImage
                      media={photo.image}
                      alt={photo.caption ?? facility.name}
                      sizes="(min-width: 640px) 50vw, 100vw"
                    />
                    {photo.caption ? <figcaption>{photo.caption}</figcaption> : null}
                  </figure>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        <p>
          <Link href="/infrastructure/laboratories" className="resource-deck-btn">
            <i className="fa-solid fa-arrow-left" aria-hidden="true" /> All infrastructure
          </Link>
        </p>
      </div>
    </LegacyPage>
  )
}
