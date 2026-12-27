import type { Metadata } from 'next'

import { HomeView } from '@/components/public/legacy/views/HomeView'

import { getPublishedAnnouncements, getSiteSettings } from '@/server/content'

// Content pages are anonymous and cacheable. Publishing a record calls
// revalidatePath for the exact routes it affects, so a cache entry is
// refreshed on publish instead of being invalidated on every request.
export const revalidate = 60

export const metadata: Metadata = {
  alternates: { canonical: '/' },
}

export default async function HomePage() {
  const settings = await getSiteSettings()
  if (!settings?.usePublishedNews) return <HomeView />
  const notices = await getPublishedAnnouncements(6)
  return (
    <HomeView
      slots={[
        notices.map((notice, index) => (
          <span key={notice.id} className={index ? 'news-item' : 'news-item active'}>
            {notice.title}
          </span>
        )),
      ]}
    />
  )
}
