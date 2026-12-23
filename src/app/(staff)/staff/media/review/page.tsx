import type { Metadata } from 'next'
import Link from 'next/link'

import { Frame } from '@/components/staff/Frame'
import { requireSession } from '@/components/staff/session'
import { BulkReview, type ReviewItem } from '@/components/staff/media/BulkReview'
import { staffMediaSrc } from '@/components/staff/media/format'
import { resolveStaffNames } from '@/components/staff/staff-names'
import { canPublish } from '@/lib/roles'

export const metadata: Metadata = { title: 'Media review | Staff portal' }

export default async function MediaReview() {
  const { payload, user } = await requireSession()
  if (!canPublish(user)) {
    return (
      <Frame user={user} title="Media review">
        <h1>Media review</h1>
        <section className="panel">
          <h2>Access denied</h2>
          <p>
            Only a publisher or administrator can approve consent and make media public. Your
            uploads stay private and pending until one of them reviews the consent note.
          </p>
          <Link prefetch={false} href="/staff/media">
            Back to the media library
          </Link>
        </section>
      </Frame>
    )
  }

  const result = await payload.find({
    collection: 'media',
    user,
    overrideAccess: false,
    where: { consentStatus: { equals: 'pending' } },
    limit: 60,
    depth: 1,
    sort: 'createdAt',
  })
  const names = await resolveStaffNames(
    payload,
    result.docs.map((media) => media.uploadedBy),
  )
  const items: ReviewItem[] = result.docs.map((media) => {
    const uploader =
      media.uploadedBy && typeof media.uploadedBy === 'object'
        ? media.uploadedBy.id
        : media.uploadedBy
    return {
      id: media.id,
      alt: media.alt,
      consentNotes: media.consentNotes ?? null,
      filename: media.originalFilename ?? media.filename ?? 'Unknown file',
      uploadedBy: (uploader != null && names.get(String(uploader))) || 'Staff member',
      createdAt: media.createdAt,
      filesize: media.filesize ?? null,
      mimeType: media.mimeType ?? null,
      thumb: media.mimeType?.startsWith('image/') ? staffMediaSrc(media, 'thumbnail') : null,
    }
  })

  return (
    <Frame user={user} title="Media review">
      <nav aria-label="Breadcrumb" className="crumb">
        <Link prefetch={false} href="/staff/media">
          Media library
        </Link>{' '}
        / Review
      </nav>
      <h1>Media review</h1>
      <p className="muted">
        {result.totalDocs} file{result.totalDocs === 1 ? '' : 's'} waiting for consent review.
        Approving is a consequential action: it makes the file public wherever an approved record
        references it.
      </p>
      <BulkReview items={items} />
    </Frame>
  )
}
