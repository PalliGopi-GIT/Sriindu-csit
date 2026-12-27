import type { Metadata } from 'next'

import { LegacyCard, LegacyPage } from '@/components/public/legacy/LegacyPage'

export const metadata: Metadata = {
  title: 'Accessibility',
  description: 'Accessibility statement for the CSIT department site (draft).',
  alternates: { canonical: '/accessibility' },
}

export default function AccessibilityPage() {
  return (
    <LegacyPage
      title="Accessibility"
      intro="The department aims to meet WCAG 2.2 AA. This statement is a draft pending department approval."
    >
      <div className="legacy-stack">
        <LegacyCard icon="fa-solid fa-universal-access" title="Current measures">
          <ul>
            <li>One H1 per page and landmark regions for header, navigation, main and footer.</li>
            <li>A visible skip link and visible focus indicators.</li>
            <li>Colour combinations chosen for body-text contrast.</li>
            <li>
              Carousels and sliders have keyboard-operable previous/next controls; the homepage hero
              also pauses while hovered.
            </li>
            <li>Reduced-motion preferences are honoured.</li>
            <li>Images require alt text before they can be saved in the CMS.</li>
          </ul>
        </LegacyCard>

        <LegacyCard icon="fa-solid fa-clipboard-check" title="Known gaps">
          <p>
            Manual screen-reader verification and a full keyboard audit are still pending. Automated
            checks are not proof of WCAG 2.2 AA conformance, so this page will be updated when those
            manual passes are complete.
          </p>
        </LegacyCard>
      </div>
    </LegacyPage>
  )
}
