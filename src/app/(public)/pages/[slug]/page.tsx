import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Breadcrumbs } from '@/components/public/Breadcrumbs'
import { JsonLd } from '@/components/public/JsonLd'
import { MediaImage } from '@/components/public/MediaImage'
import { RichTextBlock } from '@/components/public/RichTextBlock'
import { formatDate } from '@/lib/format'
import { getPageBySlug, getSiteSettings } from '@/server/content'

export const dynamic = 'force-dynamic'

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

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: page.title,
    description: page.excerpt ?? undefined,
    url: `${siteUrl}/pages/${page.slug}`,
    isPartOf: {
      '@type': 'WebSite',
      name: settings?.departmentName ?? 'CSIT Department',
      url: siteUrl,
    },
    dateModified: page.updatedAt,
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <JsonLd data={jsonLd} />
      <Breadcrumbs items={[{ href: '/', label: 'Home' }, { label: page.title }]} />

      <article className="mt-6">
        <h1 className="text-3xl font-bold">{page.title}</h1>
        {page.excerpt ? <p className="text-ink-muted mt-3 text-lg">{page.excerpt}</p> : null}
        <p className="text-ink-muted mt-2 text-sm">
          Last updated {formatDate(page.updatedAt, 'long')}
        </p>

        {page.heroImage ? (
          <MediaImage
            media={page.heroImage}
            alt={page.title}
            className="border-line mt-6 max-h-96 w-full rounded-2xl border object-cover"
            sizes="(min-width: 768px) 768px, 100vw"
            preload
          />
        ) : null}

        <div className="mt-8">
          <RichTextBlock data={page.body} />
        </div>

        <p className="mt-10">
          <Link href="/about" className="text-brand-700 text-sm font-semibold underline">
            ← About the department
          </Link>
        </p>
      </article>
    </div>
  )
}
