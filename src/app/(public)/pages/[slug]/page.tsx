import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'

import { JsonLd } from '@/components/public/JsonLd'
import { LegacyPage } from '@/components/public/legacy/LegacyPage'
import { MediaImage } from '@/components/public/MediaImage'
import { formatDate } from '@/lib/format'
import { getPageBySlug, getSiteSettings } from '@/server/content'
import { siteUrl } from '@/lib/site-url'

// Content pages are anonymous and cacheable. Publishing a record calls
// revalidatePath for the exact routes it affects, so a cache entry is
// refreshed on publish instead of being invalidated on every request.
export const revalidate = 60

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const page = await getPageBySlug(slug)
  if (!page) return { title: 'Page not found' }
  return {
    title: page.seoTitle ?? page.title,
    description: page.seoDescription ?? page.excerpt ?? undefined,
    alternates: { canonical: `/pages/${page.slug}` },
  }
}

export default async function ContentPage({ params }: Props) {
  const { slug } = await params
  const [page, settings] = await Promise.all([getPageBySlug(slug), getSiteSettings()])
  if (!page) notFound()
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: page.title,
    description: page.excerpt ?? undefined,
    url: `${siteUrl()}/pages/${page.slug}`,
    isPartOf: {
      '@type': 'WebSite',
      name: settings?.departmentName ?? 'CSIT Department',
      url: siteUrl(),
    },
    dateModified: page.updatedAt,
  }

  return (
    <LegacyPage title={page.title} intro={page.excerpt ?? undefined}>
      <JsonLd data={jsonLd} />
      <div className="legacy-stack">
        <article className="objective-box">
          <div className="objective-content">
            <p className="legacy-meta">Last updated {formatDate(page.updatedAt, 'long')}</p>

            {page.heroImage ? (
              <MediaImage
                media={page.heroImage}
                alt={page.title}
                className="legacy-cover"
                sizes="(min-width: 768px) 768px, 100vw"
                preload
              />
            ) : null}

            {page.body ? (
              <div className="legacy-prose">
                <RichText data={page.body} />
              </div>
            ) : null}

            <p>
              <Link href="/objectives" className="resource-deck-btn">
                <i className="fa-solid fa-arrow-left" aria-hidden="true" /> Department overview
              </Link>
            </p>
          </div>
        </article>
      </div>
    </LegacyPage>
  )
}
