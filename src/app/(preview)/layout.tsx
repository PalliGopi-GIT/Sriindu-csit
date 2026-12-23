import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import '@/styles/globals.css'

export const metadata: Metadata = {
  title: 'Staff preview',
  robots: { index: false, follow: false, nocache: true },
}

export default function PreviewLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-surface text-ink min-h-screen antialiased">{children}</body>
    </html>
  )
}
