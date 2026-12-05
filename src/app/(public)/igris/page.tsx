import type { Metadata } from 'next'
import Link from 'next/link'

import { IgrisChat } from '@/components/igris/IgrisChat'
import { Breadcrumbs } from '@/components/public/Breadcrumbs'
import { PageHeader } from '@/components/public/PageHeader'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'IGRIS study assistant',
  description:
    'IGRIS is the CSIT department study assistant, protected by per-client and global usage limits, timeouts and shared token budgets.',
  alternates: { canonical: '/igris' },
}

export default function IgrisPage() {
  const configured =
    Boolean(process.env.TOKENROUTER_API_KEY) && process.env.IGRIS_ENABLED === 'true'

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <Breadcrumbs items={[{ href: '/', label: 'Home' }, { label: 'IGRIS' }]} />
      <div className="mt-4">
        <PageHeader
          eyebrow="Study assistant"
          title="IGRIS"
          intro="IGRIS helps CSIT students understand coursework, prepare for exams and practise questions. It is a study aid, not an official source of department policy."
        />
      </div>

      <div className="mt-8">
        <IgrisChat configured={configured} />
      </div>

      <p className="text-ink-muted mt-6 text-sm">
        IGRIS currently answers from the model’s general knowledge; an approved, cited department
        corpus is a later phase. For official information, use{' '}
        <Link href="/resources" className="text-brand-700 font-semibold underline">
          notes and question papers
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
