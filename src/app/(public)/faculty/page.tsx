import type { Metadata } from 'next'
import Link from 'next/link'

import { Breadcrumbs } from '@/components/public/Breadcrumbs'
import { EmptyState } from '@/components/public/EmptyState'
import { MediaImage } from '@/components/public/MediaImage'
import { PageHeader } from '@/components/public/PageHeader'
import { getPublishedFaculty, getPublishedStaff } from '@/server/content'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Faculty',
  description: 'Published teaching faculty and technical staff profiles in the CSIT department.',
  alternates: { canonical: '/faculty' },
}

export default async function FacultyPage() {
  const [faculty, staff] = await Promise.all([getPublishedFaculty(), getPublishedStaff()])

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <Breadcrumbs items={[{ href: '/', label: 'Home' }, { label: 'Faculty' }]} />
      <div className="mt-4">
        <PageHeader
          eyebrow="People"
          title="Faculty and technical staff"
          intro="Only profiles approved by a publisher appear here. Qualifications and contact details are shown only where the department has verified them."
        />
      </div>

      <section aria-labelledby="teaching-faculty" className="mt-10">
        <h2 id="teaching-faculty" className="text-ink text-2xl font-bold">
          Teaching faculty
        </h2>
        {faculty.length === 0 ? (
          <EmptyState title="No published faculty profiles yet.">
            Profiles appear after a publisher verifies and approves them.
          </EmptyState>
        ) : (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {faculty.map((member) => (
              <li
                key={member.id}
                className="border-line bg-surface rounded-xl border p-5 shadow-[var(--shadow-card)]"
              >
                <div className="flex items-start gap-4">
                  {member.photo ? (
                    <MediaImage
                      media={member.photo}
                      alt={member.name}
                      className="size-16 shrink-0 rounded-full object-cover"
                      sizes="64px"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="bg-brand-100 text-brand-700 grid size-16 shrink-0 place-items-center rounded-full font-semibold"
                    >
                      {member.name
                        .split(' ')
                        .map((part) => part[0])
                        .slice(0, 2)
                        .join('')}
                    </span>
                  )}
                  <div>
                    <h3 className="font-semibold">
                      <Link
                        href={`/faculty/${member.slug}`}
                        className="text-ink hover:text-brand-700 hover:underline"
                      >
                        {member.name}
                      </Link>
                    </h3>
                    <p className="text-ink-muted text-sm">{member.designation}</p>
                    {member.specialization ? (
                      <p className="text-ink-muted mt-2 text-sm">{member.specialization}</p>
                    ) : null}
                    <Link
                      href={`/faculty/${member.slug}`}
                      className="text-brand-700 mt-3 inline-block text-sm font-semibold underline"
                    >
                      View profile
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        aria-labelledby="technical-staff-heading"
        id="technical-staff"
        className="mt-14 scroll-mt-8"
      >
        <h2 id="technical-staff-heading" className="text-ink text-2xl font-bold">
          Technical staff
        </h2>
        {staff.length === 0 ? (
          <EmptyState title="No published technical staff profiles yet." />
        ) : (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {staff.map((member) => (
              <li key={member.id} className="border-line bg-surface rounded-xl border p-5">
                <h3 className="font-semibold">{member.name}</h3>
                <p className="text-ink-muted text-sm">{member.designation}</p>
                {member.role ? <p className="text-ink-muted mt-2 text-sm">{member.role}</p> : null}
                {member.email ? (
                  <a
                    href={`mailto:${member.email}`}
                    className="text-brand-700 mt-2 inline-block text-sm underline"
                  >
                    {member.email}
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        aria-labelledby="faculty-publications"
        id="publications"
        className="mt-14 scroll-mt-8"
      >
        <h2 id="faculty-publications" className="text-ink text-2xl font-bold">
          Faculty publications
        </h2>
        <EmptyState title="Publication records are being verified.">
          The department has not yet approved a public publication list. Records will appear here
          only after the author, venue and year are confirmed from an official source.
        </EmptyState>
      </section>
    </div>
  )
}
