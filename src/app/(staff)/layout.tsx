import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import './portal.css'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Staff portal | Sri Indu CSIT',
  robots: { index: false, follow: false, nocache: true },
}

export default function StaffLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN">
      <body className="staff-portal">{children}</body>
    </html>
  )
}
