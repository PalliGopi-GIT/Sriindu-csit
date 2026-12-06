import type { Metadata } from 'next'

import { LegacyCard, LegacyPage } from '@/components/public/legacy/LegacyPage'

export const metadata: Metadata = {
  title: 'Privacy',
  description: 'Privacy statement for the CSIT department site (draft).',
  alternates: { canonical: '/privacy' },
}

export default function PrivacyPage() {
  return (
    <LegacyPage
      title="Privacy"
      intro="How this website handles information. This statement is a draft pending department approval."
    >
      <div className="legacy-stack">
        <LegacyCard icon="fa-solid fa-shield-halved" title="What this site collects">
          <p>
            This site does not include analytics, advertising pixels or third-party trackers. Staff
            accounts are invite-only. Server logs are limited to the operational information needed
            to run and secure the site.
          </p>
        </LegacyCard>

        <LegacyCard icon="fa-solid fa-camera" title="Media and personal data">
          <p>
            Photographs of identifiable people and staff contact details are published only with
            recorded consent. Draft media is not publicly accessible.
          </p>
        </LegacyCard>

        <LegacyCard icon="fa-solid fa-robot" title="IGRIS study assistant">
          <p>
            IGRIS sends the question you type to the configured model provider so it can answer.
            Conversations are not stored as public content, and the assistant never receives access
            to staff-only records.
          </p>
        </LegacyCard>

        <LegacyCard icon="fa-solid fa-envelope" title="Questions">
          <p>
            Privacy questions can be raised with the department office through the details on the
            contact page.
          </p>
        </LegacyCard>
      </div>
    </LegacyPage>
  )
}
