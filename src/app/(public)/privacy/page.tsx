import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Privacy',
  description: 'Privacy statement for the CSIT department site (draft).',
  alternates: { canonical: '/privacy' },
}

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold">Privacy</h1>
      <p className="mt-2 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
        Draft — this statement is pending department approval and must not be presented as an
        adopted policy.
      </p>

      <h2 className="mt-8 text-xl font-bold">What this preview collects</h2>
      <p className="text-ink-muted mt-2 text-sm">
        This preview build does not include analytics, advertising pixels or third-party trackers.
        Staff accounts are invite-only. Server logs are limited to operational information needed to
        run and secure the site.
      </p>

      <h2 className="mt-8 text-xl font-bold">Media and personal data</h2>
      <p className="text-ink-muted mt-2 text-sm">
        Photographs of identifiable people and staff contact details are published only with
        recorded consent. Draft media is not publicly accessible.
      </p>
    </div>
  )
}
