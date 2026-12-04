import type { Metadata } from 'next'
import Link from 'next/link'

import { Breadcrumbs } from '@/components/public/Breadcrumbs'
import { EmptyState } from '@/components/public/EmptyState'
import { PageHeader } from '@/components/public/PageHeader'
import { getPagesBySection } from '@/server/content'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'About',
  description: 'About the CSIT department at Sri Indu College of Engineering & Technology.',
  alternates: { canonical: '/about' },
}

export default async function AboutPage() {
  const pages = await getPagesBySection('about')

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <Breadcrumbs items={[{ href: '/', label: 'Home' }, { label: 'About' }]} />
      <div className="mt-4">
        <PageHeader
          eyebrow="The department"
          title="About CSIT"
          intro="The Department of Computer Science & Information Technology is part of Sri Indu College of Engineering & Technology, Hyderabad."
        />
      </div>

      <section aria-labelledby="published-pages" className="mt-10">
        <h2 id="published-pages" className="text-xl font-bold">
          Department information
        </h2>
        {pages.length === 0 ? (
          <EmptyState title="Approved department pages are being prepared.">
            Objectives, vision and mission, the HOD message and accreditation details are imported
            as drafts and published only after the department verifies them.
          </EmptyState>
        ) : (
          <ul className="mt-5 space-y-3">
            {pages.map((page) => (
              <li key={page.id}>
                <Link
                  href={`/pages/${page.slug}`}
                  className="border-line bg-surface hover:border-brand-200 block rounded-xl border p-5"
                >
                  <span className="text-ink font-semibold">{page.title}</span>
                  {page.excerpt ? (
                    <span className="text-ink-muted mt-1 block text-sm">{page.excerpt}</span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="verification" className="mt-10">
        <h2 id="verification" className="text-xl font-bold">
          How content is verified
        </h2>
        <ul className="text-ink-muted mt-3 list-disc space-y-2 pl-5 text-sm">
          <li>
            Programmes, regulations and placement figures require an official source document.
          </li>
          <li>Faculty qualifications and contact details are published only after confirmation.</li>
          <li>Accreditation claims show their scope, validity dates and supporting document.</li>
          <li>Unverified records remain private drafts; they are never presented as fact.</li>
        </ul>
      </section>

      <p className="mt-10 text-sm">
        <Link href="/contact" className="text-brand-700 font-semibold underline">
          Contact the department
        </Link>{' '}
        for a correction or a document request.
      </p>
    </div>
  )
}
