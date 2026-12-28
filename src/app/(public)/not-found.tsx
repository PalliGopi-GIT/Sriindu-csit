import type { Metadata } from 'next'

import { NotFoundContent } from '@/components/public/NotFoundContent'
import { notFoundRobotsMetadata } from '@/lib/indexing'

export const metadata: Metadata = {
  title: 'Page not found',
  description: 'The requested page could not be found on the Department of CSIT website.',
  robots: notFoundRobotsMetadata,
}

export default function NotFound() {
  return <NotFoundContent />
}
