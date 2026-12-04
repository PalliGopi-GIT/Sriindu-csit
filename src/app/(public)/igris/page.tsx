import type { Metadata } from 'next'
import Link from 'next/link'

import { Breadcrumbs } from '@/components/public/Breadcrumbs'
import { PageHeader } from '@/components/public/PageHeader'

export const metadata: Metadata = {
  title: 'IGRIS study assistant',
  description:
    'IGRIS is the CSIT department study assistant. The protected release is not enabled in this preview.',
  alternates: { canonical: '/igris' },
}

export default function IgrisPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <Breadcrumbs items={[{ href: '/', label: 'Home' }, { label: 'IGRIS' }]} />
      <div className="mt-4">
        <PageHeader
          eyebrow="Study assistant"
          title="IGRIS"
          intro="IGRIS is the department’s study assistant. The legacy prototype is being rebuilt behind authentication, rate limits and a spending cap before it is offered publicly."
        />
      </div>

      <div className="border-line bg-surface mt-8 rounded-xl border p-6">
        <h2 className="text-lg font-semibold">Not enabled in this preview</h2>
        <p className="text-ink-muted mt-2 text-sm">
          The public site works fully without IGRIS. Chat is deliberately switched off until the
          protected endpoint, approved study corpus and usage limits are tested. No question is sent
          to a model from this page.
        </p>
      </div>

      <h2 className="mt-10 text-xl font-bold">What the protected release must provide</h2>
      <ul className="text-ink-muted mt-3 list-disc space-y-2 pl-5 text-sm">
        <li>Answers grounded in an approved, versioned department corpus with visible sources.</li>
        <li>Per-client and global usage limits, timeouts and a provider spending cap.</li>
        <li>A clear note that answers can be wrong, plus a fallback when the provider is down.</li>
        <li>No access to private staff data, drafts or admin actions.</li>
      </ul>

      <p className="mt-8 text-sm">
        In the meantime,{' '}
        <Link href="/resources" className="text-brand-700 font-semibold underline">
          browse notes and question papers
        </Link>{' '}
        or{' '}
        <Link href="/faculty" className="text-brand-700 font-semibold underline">
          contact a faculty member
        </Link>
        .
      </p>
    </div>
  )
}
