import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Breadcrumbs } from '@/components/public/Breadcrumbs'
import { JsonLd } from '@/components/public/JsonLd'
import { MediaImage } from '@/components/public/MediaImage'
import { formatDate } from '@/lib/format'
import { getFacultyBySlug, getSiteSettings } from '@/server/content'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const member = await getFacultyBySlug(slug)
  if (!member) return { title: 'Faculty profile not found' }
  const description = [member.designation, member.specialization].filter(Boolean).join(' · ')
  return {
    title: member.name,
    description: description || `Faculty profile for ${member.name}.`,
    alternates: { canonical: `/faculty/${member.slug}` },
    openGraph: { title: member.name, description },
  }
}

export default async function FacultyProfilePage({ params }: Props) {
  const { slug } = await params
  const [member, settings] = await Promise.all([getFacultyBySlug(slug), getSiteSettings()])
  if (!member) notFound()

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: member.name,
    jobTitle: member.designation,
    url: `${siteUrl}/faculty/${member.slug}`,
    worksFor: {
      '@type': 'CollegeOrUniversity',
      name: settings?.collegeName ?? 'Sri Indu College of Engineering & Technology',
    },
  }
  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'Faculty', item: `${siteUrl}/faculty` },
      {
        '@type': 'ListItem',
        position: 3,
        name: member.name,
        item: `${siteUrl}/faculty/${member.slug}`,
      },
    ],
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <JsonLd data={person} />
      <JsonLd data={breadcrumbs} />
      <Breadcrumbs
        items={[
          { href: '/', label: 'Home' },
          { href: '/faculty', label: 'Faculty' },
          { label: member.name },
        ]}
      />

      <article className="mt-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          {member.photo ? (
            <MediaImage
              media={member.photo}
              alt={member.name}
              className="border-line size-32 rounded-2xl border object-cover"
              sizes="128px"
              preload
            />
          ) : (
            <span
              aria-hidden="true"
              className="bg-brand-100 text-brand-700 grid size-32 shrink-0 place-items-center rounded-2xl text-3xl font-semibold"
            >
              {member.name
                .split(' ')
                .map((part) => part[0])
                .slice(0, 2)
                .join('')}
            </span>
          )}
          <div>
            <h1 className="text-3xl font-bold">{member.name}</h1>
            <p className="text-ink-muted mt-1 text-lg">{member.designation}</p>
            {member.qualifications ? (
              <p className="text-ink-muted mt-2 text-sm">
                <span className="text-ink font-semibold">Qualifications:</span>{' '}
                {member.qualifications}
              </p>
            ) : null}
            {member.joinedOn ? (
              <p className="text-ink-muted mt-1 text-sm">
                <span className="text-ink font-semibold">Joined:</span>{' '}
                {formatDate(member.joinedOn, 'long')}
              </p>
            ) : null}
          </div>
        </div>

        {member.specialization ? (
          <section aria-labelledby="specialization" className="mt-10">
            <h2 id="specialization" className="text-xl font-bold">
              Specialisation
            </h2>
            <p className="text-ink-muted mt-2">{member.specialization}</p>
          </section>
        ) : null}

        {member.bio ? (
          <section aria-labelledby="biography" className="mt-8">
            <h2 id="biography" className="text-xl font-bold">
              Biography
            </h2>
            <p className="text-ink-muted mt-2 whitespace-pre-line">{member.bio}</p>
          </section>
        ) : null}

        {member.email ? (
          <section aria-labelledby="contact" className="mt-8">
            <h2 id="contact" className="text-xl font-bold">
              Contact
            </h2>
            <p className="mt-2 text-sm">
              <a href={`mailto:${member.email}`} className="text-brand-700 underline">
                {member.email}
              </a>
            </p>
          </section>
        ) : null}

        <p className="mt-10">
          <Link href="/faculty" className="text-brand-700 text-sm font-semibold underline">
            ← All faculty
          </Link>
        </p>
      </article>
    </div>
  )
}
