import type { Metadata } from 'next'
import Link from 'next/link'

import { Breadcrumbs } from '@/components/public/Breadcrumbs'
import { EmptyState } from '@/components/public/EmptyState'
import { PageHeader } from '@/components/public/PageHeader'
import { formatDate, humanize } from '@/lib/format'
import { mediaUrl } from '@/lib/media'
import {
  getAcademicYears,
  getPrograms,
  getPublishedResources,
  getRegulations,
  getSubjects,
} from '@/server/content'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Academics',
  description:
    'Programmes, regulations, subjects and the academic calendar for the CSIT department.',
  alternates: { canonical: '/academics' },
}

const ROMAN = ['I', 'II', 'III', 'IV']

export default async function AcademicsPage() {
  const [programs, regulations, years, subjects, resources] = await Promise.all([
    getPrograms(),
    getRegulations(),
    getAcademicYears(),
    getSubjects(),
    getPublishedResources(200),
  ])

  const verifiedPrograms = programs.filter((program) => program.verificationStatus === 'verified')
  const calendarResources = resources.filter((resource) => resource.type === 'academic_calendar')
  const currentYear = years.find((year) => year.isCurrent) ?? years[0]

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <Breadcrumbs items={[{ href: '/', label: 'Home' }, { label: 'Academics' }]} />
      <div className="mt-4">
        <PageHeader
          eyebrow="Academics"
          title="Programmes, regulations and resources"
          intro="Official programme and regulation details are shown only after the department verifies them. Unverified records remain drafts in the staff admin."
        />
      </div>

      <section aria-labelledby="programmes" className="mt-12">
        <h2 id="programmes" className="text-ink text-2xl font-bold">
          Programmes
        </h2>
        {verifiedPrograms.length === 0 ? (
          <EmptyState title="Programme details are being verified.">
            The department has not yet approved a public programme record.
          </EmptyState>
        ) : (
          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            {verifiedPrograms.map((program) => {
              const documentUrl = mediaUrl(program.document)
              return (
                <li key={program.id} className="border-line bg-surface rounded-xl border p-5">
                  <h3 className="text-lg font-semibold">{program.name}</h3>
                  <p className="text-ink-muted mt-1 text-sm">
                    {program.code} · {humanize(program.level)} ·{' '}
                    {program.durationYears
                      ? `${program.durationYears} years`
                      : 'Duration not stated'}
                  </p>
                  {program.description ? (
                    <p className="text-ink-muted mt-3 text-sm">{program.description}</p>
                  ) : null}
                  {program.intake ? (
                    <p className="text-ink-muted mt-2 text-sm">
                      Sanctioned intake: {program.intake}
                    </p>
                  ) : null}
                  {documentUrl ? (
                    <a
                      href={documentUrl}
                      className="text-brand-700 mt-3 inline-block text-sm font-semibold underline"
                    >
                      Programme document
                    </a>
                  ) : null}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="regulations" className="mt-12">
        <h2 id="regulations" className="text-ink text-2xl font-bold">
          Regulations
        </h2>
        {regulations.length === 0 ? (
          <EmptyState title="No regulations have been published yet." />
        ) : (
          <div className="border-line bg-surface mt-6 overflow-hidden rounded-xl border">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Published academic regulations</caption>
              <thead className="bg-surface-subtle text-ink">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Code
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Regulation
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Effective from
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Document
                  </th>
                </tr>
              </thead>
              <tbody className="divide-line divide-y">
                {regulations.map((regulation) => {
                  const documentUrl = mediaUrl(regulation.document)
                  return (
                    <tr key={regulation.id}>
                      <td className="px-4 py-3 font-medium">{regulation.code}</td>
                      <td className="text-ink-muted px-4 py-3">{regulation.name}</td>
                      <td className="text-ink-muted px-4 py-3">
                        {regulation.effectiveFrom ?? 'Not stated'}
                      </td>
                      <td className="px-4 py-3">
                        {documentUrl ? (
                          <a href={documentUrl} className="text-brand-700 underline">
                            Open
                          </a>
                        ) : (
                          <span className="text-ink-muted">Not attached</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="calendar" id="calendar" className="mt-12 scroll-mt-8">
        <h2 id="calendar-heading" className="text-ink text-2xl font-bold">
          Academic calendar
        </h2>
        {currentYear ? (
          <p className="text-ink-muted mt-2 text-sm">
            Current academic year: <strong className="text-ink">{currentYear.label}</strong>
            {currentYear.startDate && currentYear.endDate
              ? ` (${formatDate(currentYear.startDate)} – ${formatDate(currentYear.endDate)})`
              : ''}
          </p>
        ) : null}
        {calendarResources.length === 0 ? (
          <EmptyState title="No approved academic calendar has been published yet.">
            The calendar is published only after an official document is verified.
          </EmptyState>
        ) : (
          <ul className="mt-4 space-y-3">
            {calendarResources.map((resource) => {
              const fileUrl = mediaUrl(resource.file)
              const href = fileUrl ?? resource.externalUrl
              return (
                <li key={resource.id} className="border-line bg-surface rounded-lg border p-4">
                  <p className="font-medium">{resource.title}</p>
                  {resource.description ? (
                    <p className="text-ink-muted mt-1 text-sm">{resource.description}</p>
                  ) : null}
                  {href ? (
                    <a
                      href={href}
                      className="text-brand-700 mt-2 inline-block text-sm font-semibold underline"
                    >
                      Open calendar
                    </a>
                  ) : null}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="subjects" className="mt-12">
        <h2 id="subjects" className="text-ink text-2xl font-bold">
          Subjects
        </h2>
        {subjects.length === 0 ? (
          <EmptyState title="No subjects have been published yet." />
        ) : (
          <div className="mt-6 space-y-3">
            {[1, 2, 3, 4].map((year) => {
              const yearSubjects = subjects.filter((subject) => subject.year === year)
              if (yearSubjects.length === 0) return null
              return (
                <details
                  key={year}
                  className="border-line bg-surface rounded-xl border p-4"
                  open={year === 1}
                >
                  <summary className="text-ink cursor-pointer font-semibold">
                    B.Tech {ROMAN[year - 1]} Year
                  </summary>
                  <ul className="mt-4 space-y-3">
                    {yearSubjects.map((subject) => (
                      <li
                        key={subject.id}
                        className="border-line border-t pt-3 first:border-t-0 first:pt-0"
                      >
                        <p className="font-medium">{subject.name}</p>
                        <p className="text-ink-muted text-sm">
                          {subject.code ? `${subject.code} · ` : ''}
                          {subject.semesterLabel ??
                            (subject.semester
                              ? `Semester ${subject.semester}`
                              : 'Semester not stated')}
                          {subject.credits ? ` · ${subject.credits} credits` : ''}
                        </p>
                      </li>
                    ))}
                  </ul>
                </details>
              )
            })}
          </div>
        )}
        <p className="mt-4 text-sm">
          <Link href="/resources" className="text-brand-700 font-semibold underline">
            Browse notes, question banks and lab manuals
          </Link>
        </p>
      </section>
    </div>
  )
}
