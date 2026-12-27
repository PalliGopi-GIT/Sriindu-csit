import type { Metadata } from 'next'
import Link from 'next/link'

import { LegacyEmpty, LegacyPage } from '@/components/public/legacy/LegacyPage'
import { MediaImage } from '@/components/public/MediaImage'
import { formatDate, humanize } from '@/lib/format'
import { getPublishedAchievements } from '@/server/content'

// Content pages are anonymous and cacheable. Publishing a record calls
// revalidatePath for the exact routes it affects, so a cache entry is
// refreshed on publish instead of being invalidated on every request.
export const revalidate = 60

export const metadata: Metadata = {
  title: 'Achievements',
  description: 'Verified student, faculty and department achievements.',
  alternates: { canonical: '/achievements' },
}

export default async function AchievementsPage() {
  const achievements = await getPublishedAchievements(100)

  return (
    <LegacyPage
      title="Achievements"
      intro="Recognition earned by our students, faculty and department. Only achievements confirmed from an official source are listed."
    >
      {achievements.length === 0 ? (
        <LegacyEmpty>
          No verified achievements have been published yet. Awards, ranks and competition results
          appear only after the department confirms the recipient, event and date.
        </LegacyEmpty>
      ) : (
        <div className="legacy-stack">
          {achievements.map((achievement) => (
            <article
              key={achievement.id}
              id={`achievement-${achievement.slug}`}
              className="objective-box"
            >
              <div className="objective-title">
                <i className="fa-solid fa-trophy" aria-hidden="true" />
                <h2>{achievement.title}</h2>
              </div>
              <div className="objective-content">
                <div className="legacy-meta">
                  <span className="legacy-pill">{humanize(achievement.category)}</span>
                  <time dateTime={achievement.date}>{formatDate(achievement.date, 'long')}</time>
                  <span className="legacy-pill">Verified</span>
                </div>

                {achievement.description ? <p>{achievement.description}</p> : null}

                {achievement.recipients && achievement.recipients.length > 0 ? (
                  <p>
                    <strong>Recipients:</strong>{' '}
                    {achievement.recipients
                      .map((recipient) =>
                        recipient.role ? `${recipient.name} (${recipient.role})` : recipient.name,
                      )
                      .join(', ')}
                  </p>
                ) : null}

                {achievement.media ? (
                  <MediaImage
                    media={achievement.media}
                    alt={achievement.title}
                    className="legacy-cover"
                    sizes="(min-width: 1024px) 896px, 100vw"
                  />
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}

      <p style={{ marginTop: '30px' }}>
        <Link href="/events" className="resource-deck-btn">
          <i className="fa-solid fa-calendar-days" aria-hidden="true" /> Browse department events
        </Link>
      </p>
    </LegacyPage>
  )
}
