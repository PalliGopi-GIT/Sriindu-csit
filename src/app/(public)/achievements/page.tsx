import type { Metadata } from 'next'
import Link from 'next/link'

import { Breadcrumbs } from '@/components/public/Breadcrumbs'
import { EmptyState } from '@/components/public/EmptyState'
import { MediaImage } from '@/components/public/MediaImage'
import { PageHeader } from '@/components/public/PageHeader'
import { formatDate, humanize } from '@/lib/format'
import { getPublishedAchievements } from '@/server/content'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Achievements',
  description: 'Verified student, faculty and department achievements.',
  alternates: { canonical: '/achievements' },
}

export default async function AchievementsPage() {
  const achievements = await getPublishedAchievements(100)

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <Breadcrumbs items={[{ href: '/', label: 'Home' }, { label: 'Achievements' }]} />
      <div className="mt-4">
        <PageHeader
          eyebrow="Recognition"
          title="Achievements"
          intro="Only achievements confirmed from an official source are listed. Unverified claims stay as private drafts until the department checks them."
        />
      </div>

      {achievements.length === 0 ? (
        <EmptyState title="No verified achievements have been published yet.">
          Awards, ranks and competition results appear only after the department confirms the
          recipient, event and date.
        </EmptyState>
      ) : (
        <ul className="mt-10 space-y-5">
          {achievements.map((achievement) => (
            <li key={achievement.id} id={`achievement-${achievement.slug}`} className="scroll-mt-8">
              <article className="border-line bg-surface rounded-xl border p-6 shadow-[var(--shadow-card)]">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="bg-brand-50 text-brand-700 rounded-full px-2 py-0.5 font-semibold">
                    {humanize(achievement.category)}
                  </span>
                  <time dateTime={achievement.date} className="text-ink-muted">
                    {formatDate(achievement.date, 'long')}
                  </time>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-800">
                    Verified
                  </span>
                </div>
                <h2 className="mt-2 text-lg font-semibold">{achievement.title}</h2>
                {achievement.description ? (
                  <p className="text-ink-muted mt-2 text-sm">{achievement.description}</p>
                ) : null}
                {achievement.recipients && achievement.recipients.length > 0 ? (
                  <p className="text-ink-muted mt-3 text-sm">
                    <span className="text-ink font-semibold">Recipients:</span>{' '}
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
                    className="border-line mt-4 max-h-96 w-full rounded-xl border object-cover"
                    sizes="(min-width: 1024px) 896px, 100vw"
                  />
                ) : null}
              </article>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-10 text-sm">
        <Link href="/events" className="text-brand-700 font-semibold underline">
          Browse department events
        </Link>
      </p>
    </div>
  )
}
