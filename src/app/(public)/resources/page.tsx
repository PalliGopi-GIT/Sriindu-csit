import type { Metadata } from 'next'
import Link from 'next/link'

import { Breadcrumbs } from '@/components/public/Breadcrumbs'
import { EmptyState } from '@/components/public/EmptyState'
import { PageHeader } from '@/components/public/PageHeader'
import { humanize } from '@/lib/format'
import { mediaUrl } from '@/lib/media'
import { getPublishedResources } from '@/server/content'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Resources',
  description: 'Notes, question banks, previous papers and lab manuals for CSIT subjects.',
  alternates: { canonical: '/resources' },
}

const RESOURCE_TYPES = [
  'notes',
  'question_paper',
  'previous_papers',
  'lab_manual',
  'syllabus',
  'timetable',
  'academic_calendar',
  'other',
] as const

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '')
}

export default async function ResourcesPage({ searchParams }: Props) {
  const params = await searchParams
  const year = first(params.year)
  const semester = first(params.semester)
  const type = first(params.type)
  const query = first(params.q).trim().toLowerCase()

  const resources = await getPublishedResources(300)
  const filtered = resources.filter((resource) => {
    if (year && String(resource.year ?? '') !== year) return false
    if (semester && String(resource.semester ?? '') !== semester) return false
    if (type && resource.type !== type) return false
    if (query) {
      const haystack = `${resource.title} ${resource.description ?? ''} ${resource.sourceName ?? ''}`
      if (!haystack.toLowerCase().includes(query)) return false
    }
    return true
  })

  const activeFilters = Boolean(year || semester || type || query)

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <Breadcrumbs items={[{ href: '/', label: 'Home' }, { label: 'Resources' }]} />
      <div className="mt-4">
        <PageHeader
          eyebrow="Academics"
          title="Notes, question banks and lab manuals"
          intro="Every link is published only after the department confirms the source, ownership and a working URL. Expired resources drop out automatically."
        />
      </div>

      <form method="get" className="border-line bg-surface mt-8 rounded-xl border p-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm">
            <span className="text-ink font-semibold">Search</span>
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Subject or title"
              className="border-line mt-1 w-full rounded-lg border px-3 py-2"
            />
          </label>
          <label className="text-sm">
            <span className="text-ink font-semibold">Year</span>
            <select
              name="year"
              defaultValue={year}
              className="border-line mt-1 w-full rounded-lg border bg-white px-3 py-2"
            >
              <option value="">All years</option>
              {[1, 2, 3, 4].map((value) => (
                <option key={value} value={value}>
                  Year {value}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            <span className="text-ink font-semibold">Semester</span>
            <select
              name="semester"
              defaultValue={semester}
              className="border-line mt-1 w-full rounded-lg border bg-white px-3 py-2"
            >
              <option value="">All semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((value) => (
                <option key={value} value={value}>
                  Semester {value}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            <span className="text-ink font-semibold">Type</span>
            <select
              name="type"
              defaultValue={type}
              className="border-line mt-1 w-full rounded-lg border bg-white px-3 py-2"
            >
              <option value="">All types</option>
              {RESOURCE_TYPES.map((value) => (
                <option key={value} value={value}>
                  {humanize(value)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            className="bg-brand-700 hover:bg-brand-800 rounded-lg px-4 py-2 text-sm font-semibold text-white"
          >
            Apply filters
          </button>
          {activeFilters ? (
            <Link href="/resources" className="text-brand-700 text-sm font-semibold underline">
              Clear filters
            </Link>
          ) : null}
          <p className="text-ink-muted text-sm" role="status">
            {filtered.length} resource{filtered.length === 1 ? '' : 's'} shown
          </p>
        </div>
      </form>

      {filtered.length === 0 ? (
        <EmptyState title="No resources match these filters.">
          Try clearing a filter. If the department has not published the resource yet, it remains a
          private draft.
        </EmptyState>
      ) : (
        <ul className="mt-8 grid gap-4 md:grid-cols-2">
          {filtered.map((resource) => {
            const fileUrl = mediaUrl(resource.file)
            const href = fileUrl ?? resource.externalUrl
            const external = Boolean(resource.externalUrl && !fileUrl)
            return (
              <li
                key={resource.id}
                id={`resource-${resource.slug}`}
                className="border-line bg-surface scroll-mt-8 rounded-xl border p-5"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="bg-brand-50 text-brand-700 rounded-full px-2 py-0.5 font-semibold">
                    {humanize(resource.type)}
                  </span>
                  {resource.year ? (
                    <span className="text-ink-muted">Year {resource.year}</span>
                  ) : null}
                  {resource.semester ? (
                    <span className="text-ink-muted">Semester {resource.semester}</span>
                  ) : null}
                </div>
                <h2 className="mt-2 text-lg font-semibold">{resource.title}</h2>
                {resource.description ? (
                  <p className="text-ink-muted mt-1 text-sm">{resource.description}</p>
                ) : null}
                <p className="text-ink-muted mt-2 text-xs">
                  {external
                    ? `External source: ${resource.sourceName ?? 'not stated'}`
                    : 'Hosted by the department'}
                </p>
                {href ? (
                  <a
                    href={href}
                    className="text-brand-700 mt-3 inline-block text-sm font-semibold underline"
                    {...(external ? { target: '_blank', rel: 'noreferrer noopener' } : {})}
                  >
                    {external ? 'Open external resource' : 'Open resource'}
                  </a>
                ) : (
                  <p className="text-ink-muted mt-3 text-sm">File not attached yet.</p>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
