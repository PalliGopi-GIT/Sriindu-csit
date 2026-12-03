import type { Metadata } from 'next'

import { getSiteSettings } from '@/server/content'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Contact the CSIT department.',
}

export default async function ContactPage() {
  const settings = await getSiteSettings()

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold">Contact</h1>
      <p className="mt-2 text-ink-muted">
        Contact details are published only after the department confirms them. Unconfirmed details
        are shown here as pending rather than guessed.
      </p>

      <dl className="mt-8 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
        <div className="grid gap-1 p-5 sm:grid-cols-3">
          <dt className="text-sm font-semibold text-ink">Department</dt>
          <dd className="text-sm text-ink-muted sm:col-span-2">
            {settings?.departmentName ?? 'Computer Science & Information Technology'}
          </dd>
        </div>
        <div className="grid gap-1 p-5 sm:grid-cols-3">
          <dt className="text-sm font-semibold text-ink">College</dt>
          <dd className="text-sm text-ink-muted sm:col-span-2">
            {settings?.collegeName ?? 'Sri Indu College of Engineering & Technology'}
          </dd>
        </div>
        <div className="grid gap-1 p-5 sm:grid-cols-3">
          <dt className="text-sm font-semibold text-ink">Email</dt>
          <dd className="text-sm text-ink-muted sm:col-span-2">
            {settings?.contactEmail ?? 'Pending department confirmation.'}
          </dd>
        </div>
        <div className="grid gap-1 p-5 sm:grid-cols-3">
          <dt className="text-sm font-semibold text-ink">Phone</dt>
          <dd className="text-sm text-ink-muted sm:col-span-2">
            {settings?.contactPhone ?? 'Pending department confirmation.'}
          </dd>
        </div>
        <div className="grid gap-1 p-5 sm:grid-cols-3">
          <dt className="text-sm font-semibold text-ink">Address</dt>
          <dd className="text-sm whitespace-pre-line text-ink-muted sm:col-span-2">
            {settings?.address ?? 'Pending department confirmation.'}
          </dd>
        </div>
      </dl>

    </div>
  )
}
