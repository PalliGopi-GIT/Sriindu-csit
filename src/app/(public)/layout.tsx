import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'

import '@/styles/globals.css'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'CSIT — Sri Indu College of Engineering & Technology',
    template: '%s | CSIT, Sri Indu College of Engineering & Technology',
  },
  description:
    'Department of Computer Science & Information Technology, Sri Indu College of Engineering & Technology, Hyderabad.',
  robots: { index: false, follow: false },
}

const navigation = [
  { href: '/', label: 'Home' },
  { href: '/announcements', label: 'Announcements' },
  { href: '/faculty', label: 'Faculty' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
] as const

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN">
      <body className="flex min-h-screen flex-col">
        <a
          href="#main"
          className="sr-only rounded-md bg-brand-600 px-4 py-2 text-white focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
        >
          Skip to main content
        </a>

        <div className="bg-brand-900 px-4 py-2 text-center text-xs text-brand-100">
          Preview build — content migration is in progress. Figures and records shown here are
          synthetic test data until the department verifies them.
        </div>

        <header className="border-b border-line bg-surface">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4">
            <Link href="/" className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="grid size-11 place-items-center rounded-xl bg-brand-600 font-bold text-white"
              >
                CS
              </span>
              <span className="leading-tight">
                <span className="block text-sm font-semibold text-ink">
                  Department of Computer Science &amp; Information Technology
                </span>
                <span className="block text-xs text-ink-muted">
                  Sri Indu College of Engineering &amp; Technology
                </span>
              </span>
            </Link>

            <nav aria-label="Primary">
              <ul className="flex flex-wrap items-center gap-1 text-sm font-medium">
                {navigation.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="rounded-md px-3 py-2 text-ink-muted transition-colors hover:bg-brand-50 hover:text-brand-700"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </header>

        <main id="main" className="flex-1">
          {children}
        </main>

        <footer className="mt-16 border-t border-line bg-brand-900 text-brand-100">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="text-sm font-semibold text-white">CSIT Department</p>
              <p className="mt-2 text-sm text-brand-200">
                Sri Indu College of Engineering &amp; Technology, Hyderabad.
              </p>
            </div>
            <nav aria-label="Footer">
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/announcements" className="hover:text-white hover:underline">
                    Announcements
                  </Link>
                </li>
                <li>
                  <Link href="/faculty" className="hover:text-white hover:underline">
                    Faculty
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-white hover:underline">
                    Contact
                  </Link>
                </li>
              </ul>
            </nav>
            <div>
              <p className="text-sm font-semibold text-white">Policies</p>
              <ul className="mt-2 space-y-2 text-sm">
                <li>
                  <Link href="/privacy" className="hover:text-white hover:underline">
                    Privacy
                  </Link>
                </li>
                <li>
                  <Link href="/accessibility" className="hover:text-white hover:underline">
                    Accessibility
                  </Link>
                </li>
                <li>
                  <Link href="/admin" className="hover:text-white hover:underline">
                    Staff sign in
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-brand-300">
            © {new Date().getFullYear()} Sri Indu College of Engineering &amp; Technology. Draft
            preview; not for public indexing.
          </div>
        </footer>
      </body>
    </html>
  )
}
