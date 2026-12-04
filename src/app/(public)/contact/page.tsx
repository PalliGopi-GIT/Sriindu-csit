import type { Metadata } from 'next'

import { getSiteSettings } from '@/server/content'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Contact the CSIT department.',
  alternates: { canonical: '/contact' },
}

export default async function ContactPage() {
  const settings = await getSiteSettings()

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold">Contact</h1>
      <p className="text-ink-muted mt-2">
        Contact details are published only after the department confirms them. Unconfirmed details
        are shown here as pending rather than guessed.
      </p>

      <dl className="divide-line border-line bg-surface mt-8 divide-y overflow-hidden rounded-xl border">
        <div className="grid gap-1 p-5 sm:grid-cols-3">
          <dt className="text-ink text-sm font-semibold">Department</dt>
          <dd className="text-ink-muted text-sm sm:col-span-2">
            {settings?.departmentName ?? 'Computer Science & Information Technology'}
          </dd>
        </div>
        <div className="grid gap-1 p-5 sm:grid-cols-3">
          <dt className="text-ink text-sm font-semibold">College</dt>
          <dd className="text-ink-muted text-sm sm:col-span-2">
            {settings?.collegeName ?? 'Sri Indu College of Engineering & Technology'}
          </dd>
        </div>
        <div className="grid gap-1 p-5 sm:grid-cols-3">
          <dt className="text-ink text-sm font-semibold">Email</dt>
          <dd className="text-ink-muted text-sm sm:col-span-2">
            {settings?.contactEmail ?? 'Pending department confirmation.'}
          </dd>
        </div>
        <div className="grid gap-1 p-5 sm:grid-cols-3">
          <dt className="text-ink text-sm font-semibold">Phone</dt>
          <dd className="text-ink-muted text-sm sm:col-span-2">
            {settings?.contactPhone ?? 'Pending department confirmation.'}
          </dd>
        </div>
        <div className="grid gap-1 p-5 sm:grid-cols-3">
          <dt className="text-ink text-sm font-semibold">Address</dt>
          <dd className="text-ink-muted text-sm whitespace-pre-line sm:col-span-2">
            {settings?.address ?? 'Pending department confirmation.'}
          </dd>
        </div>
      </dl>
    </div>
  )
}
