import type { Metadata } from 'next'
import Link from 'next/link'

import { Breadcrumbs } from '@/components/public/Breadcrumbs'
import { EmptyState } from '@/components/public/EmptyState'
import { MediaImage } from '@/components/public/MediaImage'
import { PageHeader } from '@/components/public/PageHeader'
import { formatNumber } from '@/lib/format'
import { getPublishedPlacementReports, getVerifiedCompanies } from '@/server/content'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Placements',
  description: 'Verified placement reports and recruiter relationships for the CSIT department.',
  alternates: { canonical: '/placements' },
}

export default async function PlacementsPage() {
  const [reports, companies] = await Promise.all([
    getPublishedPlacementReports(),
    getVerifiedCompanies(),
  ])

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <Breadcrumbs items={[{ href: '/', label: 'Home' }, { label: 'Placements' }]} />
      <div className="mt-4">
        <PageHeader
          eyebrow="Placements"
          title="Placement outcomes and recruiters"
          intro="Figures are shown only from a published report whose cohort, denominator and source document the department has verified. Offers are not counted as unique students."
        />
      </div>

      <section aria-labelledby="reports" className="mt-10">
        <h2 id="reports" className="text-ink text-2xl font-bold">
          Verified placement reports
        </h2>
        {reports.length === 0 ? (
          <EmptyState title="No verified placement report has been published yet.">
            Aggregate claims from the legacy site are intentionally withheld until an official
            cohort, denominator and source document are available.
          </EmptyState>
        ) : (
          <div className="mt-6 space-y-4">
            {reports.map((report) => (
              <article
                key={report.id}
                className="border-line bg-surface rounded-xl border p-6 shadow-[var(--shadow-card)]"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-lg font-semibold">Academic year {report.academicYear}</h3>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                    Verified source on file
                  </span>
                </div>
                <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <dt className="text-ink-muted text-xs font-semibold uppercase">Eligible</dt>
                    <dd className="mt-1 text-xl font-bold">
                      {formatNumber(report.eligibleStudents)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted text-xs font-semibold uppercase">
                      Unique students placed
                    </dt>
                    <dd className="mt-1 text-xl font-bold">
                      {formatNumber(report.placedStudents)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted text-xs font-semibold uppercase">
                      Placement rate
                    </dt>
                    <dd className="mt-1 text-xl font-bold">
                      {typeof report.placementPercentage === 'number'
                        ? `${report.placementPercentage}%`
                        : 'Not derived'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted text-xs font-semibold uppercase">
                      Offers issued
                    </dt>
                    <dd className="mt-1 text-xl font-bold">{formatNumber(report.offersIssued)}</dd>
                  </div>
                </dl>
                {report.highestPackageLpa || report.averagePackageLpa || report.medianPackageLpa ? (
                  <p className="text-ink-muted mt-4 text-sm">
                    {report.highestPackageLpa
                      ? `Highest package: ₹${report.highestPackageLpa} LPA. `
                      : ''}
                    {report.averagePackageLpa ? `Average: ₹${report.averagePackageLpa} LPA. ` : ''}
                    {report.medianPackageLpa ? `Median: ₹${report.medianPackageLpa} LPA.` : ''}
                  </p>
                ) : null}
                {report.sourceNote ? (
                  <p className="text-ink-muted border-line mt-4 border-t pt-3 text-xs">
                    Source: {report.sourceNote}
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="recruiters" className="mt-12">
        <h2 id="recruiters" className="text-ink text-2xl font-bold">
          Verified recruiters
        </h2>
        {companies.length === 0 ? (
          <EmptyState title="No recruiter relationship has been verified yet.">
            Logos from the legacy site are not treated as proof of a current relationship.
          </EmptyState>
        ) : (
          <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {companies.map((company) => (
              <li
                key={company.id}
                className="border-line bg-surface flex flex-col items-start gap-3 rounded-xl border p-4"
              >
                {company.logo ? (
                  <MediaImage
                    media={company.logo}
                    alt={`${company.name} logo`}
                    className="h-12 w-auto object-contain"
                    sizes="120px"
                  />
                ) : null}
                <div>
                  <p className="font-semibold">{company.name}</p>
                  {company.sector ? (
                    <p className="text-ink-muted text-sm">{company.sector}</p>
                  ) : null}
                  {company.website ? (
                    <a
                      href={company.website}
                      className="text-brand-700 mt-1 inline-block text-sm underline"
                      rel="noreferrer noopener"
                      target="_blank"
                    >
                      Website
                    </a>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="guide-heading" id="guide" className="mt-12 scroll-mt-8">
        <h2 id="guide-heading" className="text-ink text-2xl font-bold">
          Placement guide
        </h2>
        <EmptyState title="The placement guide is being reviewed.">
          The legacy guide is imported as a draft. It will be published after the department checks
          every link, claim and date.
        </EmptyState>
        <p className="mt-4 text-sm">
          <Link href="/resources" className="text-brand-700 font-semibold underline">
            Browse academic resources
          </Link>
        </p>
      </section>
    </div>
  )
}
