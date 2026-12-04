import type { Metadata } from 'next'
import Link from 'next/link'

import { Breadcrumbs } from '@/components/public/Breadcrumbs'
import { EmptyState } from '@/components/public/EmptyState'
import { PageHeader } from '@/components/public/PageHeader'
import { searchContent } from '@/server/content'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Search',
  description: 'Search published announcements, faculty, events, resources and facilities.',
  alternates: { canonical: '/search' },
}

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '')
}

export default async function SearchPage({ searchParams }: Props) {
  const params = await searchParams
  const query = first(params.q).trim()
  const groups = query.length >= 2 ? await searchContent(query) : []

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <Breadcrumbs items={[{ href: '/', label: 'Home' }, { label: 'Search' }]} />
      <div className="mt-4">
        <PageHeader
          eyebrow="Site search"
          title="Search published content"
          intro="Search covers approved announcements, faculty profiles, events, resources, albums and facilities. Drafts and archived records are never included."
        />
      </div>

      <form method="get" role="search" className="mt-8 flex flex-wrap gap-3">
        <label className="flex-1">
          <span className="sr-only">Search term</span>
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Try a name, subject or event"
            className="border-line w-full rounded-lg border px-4 py-3"
          />
        </label>
        <button
          type="submit"
          className="bg-brand-700 hover:bg-brand-800 rounded-lg px-5 py-3 text-sm font-semibold text-white"
        >
          Search
        </button>
      </form>

      {query.length > 0 && query.length < 2 ? (
        <p className="text-ink-muted mt-6 text-sm">Enter at least two characters.</p>
      ) : null}

      {query.length >= 2 && groups.length === 0 ? (
        <EmptyState title={`No published results for “${query}”.`}>
          Try a shorter term or a different spelling. Content that is still in review is not
          searchable.
        </EmptyState>
      ) : null}

      {groups.length > 0 ? (
        <div className="mt-10 space-y-10">
          <p className="text-ink-muted text-sm" role="status">
            {groups.reduce((total, group) => total + group.items.length, 0)} result
            {groups.reduce((total, group) => total + group.items.length, 0) === 1 ? '' : 's'} for “
            {query}”
          </p>
          {groups.map((group) => (
            <section key={group.label} aria-labelledby={`group-${group.label}`}>
              <h2 id={`group-${group.label}`} className="text-xl font-bold">
                {group.label}
              </h2>
              <ul className="divide-line border-line bg-surface mt-4 divide-y overflow-hidden rounded-xl border">
                {group.items.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className="hover:bg-surface-subtle block p-4">
                      <span className="text-ink font-semibold">{item.title}</span>
                      {item.description ? (
                        <span className="text-ink-muted mt-1 block text-sm">
                          {item.description}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : null}

      <p className="text-ink-muted mt-10 text-sm">
        Looking for a notice?{' '}
        <Link href="/announcements" className="text-brand-700 font-semibold underline">
          Browse all announcements
        </Link>
        .
      </p>
    </div>
  )
}
