import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { LegacyHashRedirect } from '@/components/public/LegacyHashRedirect'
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
  { href: '/about', label: 'About' },
  { href: '/academics', label: 'Academics' },
  { href: '/faculty', label: 'Faculty' },
  { href: '/infrastructure', label: 'Infrastructure' },
  { href: '/placements', label: 'Placements' },
  { href: '/resources', label: 'Resources' },
  { href: '/events', label: 'Events' },
  { href: '/gallery', label: 'Gallery' },
  { href: '/contact', label: 'Contact' },
  { href: '/search', label: 'Search' },
] as const

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" data-scroll-behavior="smooth">
      <body className="flex min-h-screen flex-col">
        <LegacyHashRedirect />
        <a
          href="#main"
          className="bg-brand-600 sr-only rounded-md px-4 py-2 text-white focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
        >
          Skip to main content
        </a>

        <div className="bg-brand-900 text-brand-100 px-4 py-2 text-center text-xs">
          Preview build — content migration is in progress. Figures and records shown here are
          synthetic test data until the department verifies them.
        </div>

        <header className="border-line bg-surface border-b">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4">
            <Link href="/" className="flex items-center gap-3">
              <Image
                src="/logos/srindu-emblem.png"
                alt=""
                width={44}
                height={44}
                className="size-11 rounded-xl"
              />
              <span className="leading-tight">
                <span className="text-ink block text-sm font-semibold">
                  Department of Computer Science &amp; Information Technology
                </span>
                <span className="text-ink-muted block text-xs">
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
                      className="text-ink-muted hover:bg-brand-50 hover:text-brand-700 rounded-md px-3 py-2 transition-colors"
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

        <footer className="border-line bg-brand-900 text-brand-100 mt-16 border-t">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="text-sm font-semibold text-white">CSIT Department</p>
              <p className="text-brand-200 mt-2 text-sm">
                Sri Indu College of Engineering &amp; Technology, Hyderabad.
              </p>
            </div>
            <nav aria-label="Footer">
              <ul className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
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
                  <Link href="/academics" className="hover:text-white hover:underline">
                    Academics
                  </Link>
                </li>
                <li>
                  <Link href="/infrastructure" className="hover:text-white hover:underline">
                    Infrastructure
                  </Link>
                </li>
                <li>
                  <Link href="/placements" className="hover:text-white hover:underline">
                    Placements
                  </Link>
                </li>
                <li>
                  <Link href="/resources" className="hover:text-white hover:underline">
                    Resources
                  </Link>
                </li>
                <li>
                  <Link href="/events" className="hover:text-white hover:underline">
                    Events
                  </Link>
                </li>
                <li>
                  <Link href="/gallery" className="hover:text-white hover:underline">
                    Gallery
                  </Link>
                </li>
                <li>
                  <Link href="/achievements" className="hover:text-white hover:underline">
                    Achievements
                  </Link>
                </li>
                <li>
                  <Link href="/search" className="hover:text-white hover:underline">
                    Search
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-white hover:underline">
                    Contact
                  </Link>
                </li>
                <li>
                  <Link href="/igris" className="hover:text-white hover:underline">
                    IGRIS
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
          <div className="text-brand-300 border-t border-white/10 px-4 py-4 text-center text-xs">
            © {new Date().getFullYear()} Sri Indu College of Engineering &amp; Technology. Draft
            preview; not for public indexing.
          </div>
        </footer>
      </body>
    </html>
  )
}
