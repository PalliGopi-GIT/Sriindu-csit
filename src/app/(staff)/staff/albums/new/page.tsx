import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { Frame } from '@/components/staff/Frame'
import { AlbumDetailsForm } from '@/components/staff/albums/AlbumDetailsForm'
import { requireSession } from '@/components/staff/session'
import { canEditContent } from '@/lib/roles'

export const metadata: Metadata = { title: 'Create album | Staff portal' }

export default async function NewAlbum() {
  const { payload, user } = await requireSession()
  if (!canEditContent(user)) redirect('/staff/albums')
  const events = await payload.find({
    collection: 'events',
    user,
    overrideAccess: false,
    depth: 0,
    limit: 100,
    sort: '-startDate',
  })

  return (
    <Frame user={user} title="Create album">
      <nav aria-label="Breadcrumb" className="crumb">
        <Link prefetch={false} href="/staff/albums">
          Gallery albums
        </Link>{' '}
        / New
      </nav>
      <h1>Create a gallery album</h1>
      <p className="muted">
        Step 1 saves a private draft. The album stays hidden until a publisher approves it, even if
        the Campus Gallery switch is on.
      </p>
      <AlbumDetailsForm
        mode="create"
        initial={{
          title: '',
          description: '',
          academicYear: '',
          category: 'other',
          eventId: null,
          listOnCampusGallery: true,
        }}
        events={events.docs.map((event) => ({
          id: event.id,
          title: event.title,
          startDate: event.startDate,
        }))}
      />
      <p>
        <Link prefetch={false} href="/staff/albums">
          Back to the album list
        </Link>
      </p>
    </Frame>
  )
}
