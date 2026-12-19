import type { Metadata } from 'next'
import Link from 'next/link'

import { LegacyEmpty, LegacyPage } from '@/components/public/legacy/LegacyPage'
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
  const total = groups.reduce((count, group) => count + group.items.length, 0)

  return (
    <LegacyPage
      title="Search"
      intro="Search approved announcements, faculty profiles, events, resources, albums and facilities. Drafts and archived records are never included."
    >
      <form method="get" role="search" className="legacy-search-row">
        <div className="notes-search-box">
          <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Try a name, subject or event"
            className="notes-search-input"
            aria-label="Search term"
          />
        </div>
        <button type="submit" className="calendar-btn">
          <i className="fa-solid fa-magnifying-glass" aria-hidden="true" /> Search
        </button>
      </form>

      {query.length > 0 && query.length < 2 ? (
        <p className="legacy-meta">Enter at least two characters.</p>
      ) : null}

      {query.length >= 2 && groups.length === 0 ? (
        <LegacyEmpty>
          No published results for &ldquo;{query}&rdquo;. Try a shorter term or a different
          spelling. Content that is still in review is not searchable.
        </LegacyEmpty>
      ) : null}

      {groups.length > 0 ? (
        <div className="legacy-stack">
          <p className="legacy-meta" role="status">
            {total} result{total === 1 ? '' : 's'} for &ldquo;{query}&rdquo;
          </p>
          {groups.map((group) => (
            <section
              key={group.label}
              className="objective-box"
              aria-labelledby={`group-${group.label}`}
            >
              <div className="objective-title">
                <i className="fa-solid fa-folder-open" aria-hidden="true" />
                <h2 id={`group-${group.label}`}>{group.label}</h2>
              </div>
              <div className="objective-content">
                <ul className="legacy-results">
                  {group.items.map((item) => (
                    <li key={item.href}>
                      <Link href={item.href}>
                        <span className="legacy-result-title">{item.title}</span>
                        {item.description ? (
                          <span className="legacy-result-desc">{item.description}</span>
                        ) : null}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          ))}
        </div>
      ) : null}

      <p style={{ marginTop: '30px' }}>
        <Link href="/announcements" className="resource-deck-btn">
          <i className="fa-solid fa-bullhorn" aria-hidden="true" /> Browse all announcements
        </Link>
      </p>
    </LegacyPage>
  )
}
