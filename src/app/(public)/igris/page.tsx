import type { Metadata } from 'next'

import { LegacyIgrisChat } from '@/components/public/legacy/LegacyIgrisChat'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'IGRIS AI Study Assistant',
  description:
    'AI-powered study assistant for B.Tech CSIT students. Get instant answers from lecture notes, lab manuals, and academic materials.',
  alternates: { canonical: '/igris' },
}

type SearchParams = Promise<{
  subject?: string | string[]
  year?: string | string[]
  semester?: string | string[]
}>

function first(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0]
  return value
}

export default async function IgrisPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const configured =
    Boolean(process.env.TOKENROUTER_API_KEY) && process.env.IGRIS_ENABLED === 'true'

  return (
    <LegacyIgrisChat
      configured={configured}
      initialSubject={first(params.subject)}
      initialYear={first(params.year)}
      initialSemester={first(params.semester)}
    />
  )
}
