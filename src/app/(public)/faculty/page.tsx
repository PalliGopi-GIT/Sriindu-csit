import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'

import { getPublishedFaculty } from '@/server/content'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Faculty',
  description: 'Published faculty profiles in the CSIT department.',
}

export default async function FacultyPage() {
  const faculty = await getPublishedFaculty()

  function mediaPath(url: string | null | undefined): string | null {
    if (!url) return null
    try {
      const parsed = new URL(url)
      return `${parsed.pathname}${parsed.search}`
    } catch {
      return url
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <nav aria-label="Breadcrumb" className="text-ink-muted text-sm">
        <Link href="/" className="hover:text-brand-700 hover:underline">
          Home
        </Link>{' '}
        <span aria-hidden="true">/</span> Faculty
      </nav>
      <h1 className="mt-3 text-3xl font-bold">Faculty</h1>
      <p className="text-ink-muted mt-2 max-w-2xl">
        Only profiles approved by a publisher appear here. Qualifications are shown only where the
        department has verified them.
      </p>

      {faculty.length === 0 ? (
        <p className="border-line bg-surface text-ink-muted mt-8 rounded-xl border border-dashed p-6 text-sm">
          No published faculty profiles yet.
        </p>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {faculty.map((member) => {
            const photo = member.photo && typeof member.photo === 'object' ? member.photo : null
            const photoSrc = mediaPath(photo?.url)
            return (
              <li
                key={member.id}
                className="border-line bg-surface rounded-xl border p-5 shadow-[var(--shadow-card)]"
              >
                <div className="flex items-start gap-4">
                  {photoSrc ? (
                    <Image
                      src={photoSrc}
                      alt={photo?.alt ?? ''}
                      width={photo?.width ?? 96}
                      height={photo?.height ?? 96}
                      className="size-16 rounded-full object-cover"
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
                    <h2 className="font-semibold">{member.name}</h2>
                    <p className="text-ink-muted text-sm">{member.designation}</p>
                    {member.specialization ? (
                      <p className="text-ink-muted mt-2 text-sm">{member.specialization}</p>
                    ) : null}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
