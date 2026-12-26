import type { ReactNode } from 'react'

import { requireSession } from '@/components/staff/session'

/**
 * Authentication gate for every signed-in staff screen.
 *
 * The gate runs here, in the layout above the route's `loading.tsx` Suspense
 * boundary. When it lived only inside each page, Next.js streamed the loading
 * shell with a 200 status before the page's `redirect()` could run, turning an
 * anonymous request into a client-side redirect. `layout.tsx` is rendered
 * before the loading boundary starts streaming, so `requireSession()` still
 * produces a real server-side redirect and the status never becomes 200 for an
 * anonymous request.
 *
 * Role checks stay in the pages: a signed-in viewer must still receive the
 * 200 "Access denied" screen, not a redirect.
 */
export default async function ProtectedStaffLayout({ children }: { children: ReactNode }) {
  await requireSession()
  return children
}
