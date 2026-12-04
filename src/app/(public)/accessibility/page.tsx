import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Accessibility',
  description: 'Accessibility statement for the CSIT department site (draft).',
  alternates: { canonical: '/accessibility' },
}

export default function AccessibilityPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold">Accessibility</h1>
      <p className="mt-2 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
        Draft — this statement is pending department approval. Automated checks are not proof of
        WCAG 2.2 AA conformance; manual keyboard and screen-reader testing is still required.
      </p>

      <h2 className="mt-8 text-xl font-bold">Current measures</h2>
      <ul className="text-ink-muted mt-3 list-disc space-y-2 pl-5 text-sm">
        <li>One H1 per page and landmark regions for header, navigation, main and footer.</li>
        <li>A visible skip link and visible focus indicators.</li>
        <li>Colour combinations chosen for body-text contrast.</li>
        <li>Reduced-motion preferences are honoured.</li>
        <li>Images require alt text before they can be saved in the CMS.</li>
      </ul>

      <h2 className="mt-8 text-xl font-bold">Known gaps</h2>
      <p className="text-ink-muted mt-2 text-sm">
        The legacy carousels, counters and hero controls still need an accessible rebuild. The
        public frontend work package will address them and record manual test results.
      </p>
    </div>
  )
}
