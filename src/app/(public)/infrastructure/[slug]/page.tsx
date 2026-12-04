import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Breadcrumbs } from '@/components/public/Breadcrumbs'
import { JsonLd } from '@/components/public/JsonLd'
import { MediaImage } from '@/components/public/MediaImage'
import { formatDate } from '@/lib/format'
import { getFacilityBySlug, getSiteSettings } from '@/server/content'

export const dynamic = 'force-dynamic'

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

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  const place = {
    '@context': 'https://schema.org',
    '@type': 'Place',
    name: facility.name,
    description: facility.summary ?? undefined,
    url: `${siteUrl}/infrastructure/${facility.slug}`,
    containedInPlace: {
      '@type': 'CollegeOrUniversity',
      name: settings?.collegeName ?? 'Sri Indu College of Engineering & Technology',
    },
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <JsonLd data={place} />
      <Breadcrumbs
        items={[
          { href: '/', label: 'Home' },
          { href: '/infrastructure', label: 'Infrastructure' },
          { label: facility.name },
        ]}
      />

      <header className="mt-6">
        <h1 className="text-3xl font-bold">{facility.name}</h1>
        {facility.summary ? (
          <p className="text-ink-muted mt-3 max-w-3xl">{facility.summary}</p>
        ) : null}
        <p className="text-ink-muted mt-2 text-sm">
          Last reviewed {formatDate(facility.updatedAt, 'long')}
        </p>
      </header>

      {facility.description ? (
        <section aria-labelledby="description" className="mt-8">
          <h2 id="description" className="text-xl font-bold">
            Overview
          </h2>
          <p className="text-ink-muted mt-2 whitespace-pre-line">{facility.description}</p>
        </section>
      ) : null}

      {facility.features && facility.features.length > 0 ? (
        <section aria-labelledby="features" className="mt-8">
          <h2 id="features" className="text-xl font-bold">
            Specifications
          </h2>
          <ul className="text-ink-muted mt-3 list-disc space-y-2 pl-5 text-sm">
            {facility.features.map((feature) => (
              <li key={feature.id ?? feature.feature}>{feature.feature}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {facility.photos && facility.photos.length > 0 ? (
        <section aria-labelledby="photos" className="mt-10">
          <h2 id="photos" className="text-xl font-bold">
            Photos
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {facility.photos.map((photo) => (
              <li key={photo.id ?? String(photo.image)}>
                <figure>
                  <MediaImage
                    media={photo.image}
                    alt={photo.caption ?? facility.name}
                    className="h-56 w-full rounded-xl object-cover"
                    sizes="(min-width: 640px) 50vw, 100vw"
                  />
                  {photo.caption ? (
                    <figcaption className="text-ink-muted mt-2 text-sm">{photo.caption}</figcaption>
                  ) : null}
                </figure>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="mt-10">
        <Link href="/infrastructure" className="text-brand-700 text-sm font-semibold underline">
          ← All infrastructure
        </Link>
      </p>
    </div>
  )
}
