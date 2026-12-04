import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'About',
  description: 'About the CSIT department at Sri Indu College of Engineering & Technology.',
}

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold">About the department</h1>
      <p className="text-ink-muted mt-4">
        The Department of Computer Science &amp; Information Technology is part of Sri Indu College
        of Engineering &amp; Technology, Hyderabad.
      </p>

      <div className="border-line bg-surface mt-8 rounded-xl border border-dashed p-6">
        <h2 className="font-semibold">Content migration notice</h2>
        <p className="text-ink-muted mt-2 text-sm">
          Programmes, regulations, laboratories, library details, the HOD message and verified
          accreditation information will be migrated from the legacy site as drafts, reviewed by the
          department, and only then published. Nothing on this page is a verified institutional
          claim yet.
        </p>
      </div>

      <h2 className="mt-10 text-xl font-bold">What this build already proves</h2>
      <ul className="text-ink-muted mt-3 list-disc space-y-2 pl-5 text-sm">
        <li>Public pages are server-rendered and read only published content.</li>
        <li>Staff publish announcements and faculty profiles without a deploy.</li>
        <li>
          Drafts, expiry and approval state are enforced by the database, not by hiding buttons.
        </li>
      </ul>
    </div>
  )
}
