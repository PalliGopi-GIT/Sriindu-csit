import type { Metadata } from 'next'
import Link from 'next/link'

import { Frame } from '@/components/staff/Frame'
import { loadPosterOptions } from '@/components/staff/albums/album-data'
import { idOf } from '@/components/staff/albums/album-types'
import { formatDate } from '@/components/staff/media/format'
import { ProfileForm } from '@/components/staff/profile/ProfileForm'
import { loadMyFacultyProfile } from '@/components/staff/profile/profile-actions'
import { requireSession } from '@/components/staff/session'
import { canPublish } from '@/lib/roles'
import { workflowLabels, type WorkflowStatus } from '@/lib/workflow'

export const metadata: Metadata = { title: 'My profile | Staff portal' }

export default async function MyProfile() {
  const { payload, user } = await requireSession()
  const profile = await loadMyFacultyProfile()

  if (!profile) {
    return (
      <Frame user={user} title="My profile">
        <h1>My profile</h1>
        <section className="panel">
          <h2>No profile is linked to this account yet</h2>
          <p>
            A faculty profile appears here once a publisher links it to your staff account. Until
            then you can ask the department office to create one for you.
          </p>
          <p className="muted">
            Your account: {user.name ?? 'Unnamed'} ({user.email ?? 'no email on record'}).
          </p>
          <Link prefetch={false} href="/staff">
            Back to the dashboard
          </Link>
        </section>
      </Frame>
    )
  }

  const photos = await loadPosterOptions(payload, user)
  const status = profile.workflowStatus as WorkflowStatus
  const live = await payload.findByID({
    collection: 'faculty',
    id: profile.id,
    user,
    overrideAccess: false,
    depth: 0,
    draft: false,
    disableErrors: true,
  })
  const published = (live as unknown as { _status?: string | null } | null)?._status === 'published'
  const slug = typeof profile.slug === 'string' ? profile.slug : null

  return (
    <Frame user={user} title="My profile">
      <nav aria-label="Breadcrumb" className="crumb">
        <Link prefetch={false} href="/staff">
          Dashboard
        </Link>{' '}
        / My profile
      </nav>

      <div className="library-head">
        <div>
          <h1>My profile</h1>
          <p className="muted">
            <span className={'badge status-' + status}>{workflowLabels[status]}</span> · Updated{' '}
            {formatDate(profile.updatedAt)}
            {published && slug ? (
              <>
                {' '}
                · Live at{' '}
                <Link prefetch={false} href={'/faculty/' + slug} target="_blank" rel="noreferrer">
                  /faculty/{slug}
                </Link>
              </>
            ) : null}
          </p>
        </div>
      </div>

      {profile.reviewNote ? (
        <p className="notice notice-error">
          <strong>Reviewer note:</strong> {String(profile.reviewNote)}
        </p>
      ) : null}
      {published && status !== 'published' ? (
        <p className="notice">
          Your profile is already live. Saving here creates a draft revision; the public page stays
          unchanged until a publisher approves your changes.
        </p>
      ) : null}
      {status === 'in_review' ? (
        <p className="notice">Waiting for a publisher to review your latest changes.</p>
      ) : null}

      <ProfileForm
        profileId={profile.id}
        updatedAt={profile.updatedAt}
        status={status}
        verificationStatus={String(profile.verificationStatus ?? 'unverified')}
        publisher={canPublish(user)}
        photos={photos}
        initial={{
          name: String(profile.name ?? ''),
          designation: String(profile.designation ?? ''),
          qualifications: String(profile.qualifications ?? ''),
          specialization: String(profile.specialization ?? ''),
          bio: String(profile.bio ?? ''),
          joinedOn: profile.joinedOn ? String(profile.joinedOn).slice(0, 10) : '',
          photo: idOf(profile.photo as number | { id: number } | null | undefined),
        }}
      />
    </Frame>
  )
}
