'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'

/**
 * Legacy hash links never reach the server, so this allowlisted client map
 * keeps old bookmarks working. Unknown hashes are left alone; no arbitrary
 * redirects are performed.
 */
const LEGACY_ROUTES: Record<string, string> = {
  '': '/',
  objectives: '/objectives',
  'academic-calendar': '/academics/calendar',
  laboratories: '/infrastructure/laboratories',
  classrooms: '/infrastructure/classrooms',
  library: '/infrastructure/library',
  'seminar-hall': '/infrastructure/seminar-hall',
  faculty: '/faculty',
  'technical-staff': '/faculty/technical-staff',
  gallery: '/gallery',
  placements: '/placements',
  notes: '/resources',
  igris: '/igris',
  'placement-guide': '/placement-guide',
  contact: '/contact',
  'faculty-publications': '/faculty/publications',
}

export function LegacyHashRedirect() {
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    if (pathname !== '/') return
    const hash = window.location.hash.replace(/^#\/?/, '').replace(/\/$/, '')
    const target = LEGACY_ROUTES[hash]
    if (!target || target === '/') return
    router.replace(target)
  }, [pathname, router])

  return null
}
