import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { JsonLd } from '@/components/public/JsonLd'
import { LegacyPage } from '@/components/public/legacy/LegacyPage'
import { MediaImage } from '@/components/public/MediaImage'
import { formatDate } from '@/lib/format'
import { getFacultyBySlug, getSiteSettings } from '@/server/content'
import { siteUrl } from '@/lib/site-url'

// Content pages are anonymous and cacheable. Publishing a record calls
// revalidatePath for the exact routes it affects, so a cache entry is
// refreshed on publish instead of being invalidated on every request.
export const revalidate = 60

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
  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: member.name,
    jobTitle: member.designation,
    url: `${siteUrl()}/faculty/${member.slug}`,
    worksFor: {
      '@type': 'CollegeOrUniversity',
      name: settings?.collegeName ?? 'Sri Indu College of Engineering & Technology',
    },
  }
  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl() },
      { '@type': 'ListItem', position: 2, name: 'Faculty', item: `${siteUrl()}/faculty` },
      {
        '@type': 'ListItem',
        position: 3,
        name: member.name,
        item: `${siteUrl()}/faculty/${member.slug}`,
      },
    ],
  }

  return (
    <LegacyPage title={member.name} intro={member.designation}>
      <JsonLd data={person} />
      <JsonLd data={breadcrumbs} />
      <div className="legacy-stack">
        <article className="objective-box">
          <div className="objective-title">
            <i className="fa-solid fa-user-tie" aria-hidden="true" />
            <h2>Profile</h2>
          </div>
          <div className="objective-content">
            {member.photo ? (
              <MediaImage
                media={member.photo}
                alt={member.name}
                className="legacy-profile-photo"
                sizes="160px"
                preload
              />
            ) : null}

            {member.qualifications ? (
              <p>
                <strong>Qualifications:</strong> {member.qualifications}
              </p>
            ) : null}
            {member.specialization ? (
              <p>
                <strong>Specialisation:</strong> {member.specialization}
              </p>
            ) : null}
            {member.joinedOn ? (
              <p>
                <strong>Joined:</strong> {formatDate(member.joinedOn, 'long')}
              </p>
            ) : null}
            {member.bio ? <p className="legacy-preline">{member.bio}</p> : null}
            {member.email ? (
              <p>
                <a href={`mailto:${member.email}`} className="resource-deck-btn">
                  <i className="fa-solid fa-envelope" aria-hidden="true" /> {member.email}
                </a>
              </p>
            ) : null}

            <p>
              <Link href="/faculty" className="resource-deck-btn">
                <i className="fa-solid fa-arrow-left" aria-hidden="true" /> All faculty
              </Link>
            </p>
          </div>
        </article>
      </div>
    </LegacyPage>
  )
}
