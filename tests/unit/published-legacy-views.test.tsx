import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import Home from '@/app/(public)/page'
import Faculty from '@/app/(public)/faculty/page'
import Staff from '@/app/(public)/faculty/technical-staff/page'
import Resources from '@/app/(public)/resources/page'

const source = vi.hoisted(() => ({
  getSiteSettings: vi.fn(),
  getPublishedAnnouncements: vi.fn(async () => [{ id: 1, title: 'Reviewed notice' }]),
  getPublishedFaculty: vi.fn(async () => [
    {
      id: 2,
      name: 'Reviewed faculty',
      slug: 'reviewed',
      designation: 'Assistant Professor',
      email: 'private@example.test',
      emailApproved: false,
    },
  ]),
  getPublishedStaff: vi.fn(async () => [
    { id: 3, name: 'Reviewed technician', designation: 'Technician' },
  ]),
  getPublishedResources: vi.fn(async () => [
    {
      id: 4,
      title: 'Reviewed notes',
      semester: 8,
      externalUrl: 'https://example.test/document',
      type: 'notes',
    },
  ]),
}))
vi.mock('@/server/content', () => source)

it('keeps the restored views until their individual content sources are selected', async () => {
  source.getSiteSettings.mockResolvedValue({})
  const home = renderToStaticMarkup(await Home())
  expect(home).toContain('Admissions Open')
  expect(home).not.toContain('Reviewed notice')
  expect(source.getPublishedAnnouncements).not.toHaveBeenCalled()
})

it('uses approved projections inside the original controls and respects email consent', async () => {
  source.getSiteSettings.mockResolvedValue({
    usePublishedNews: true,
    usePublishedFaculty: true,
    usePublishedStaff: true,
    usePublishedResources: true,
  })
  const home = renderToStaticMarkup(await Home())
  expect(home).toContain('news-item active">Reviewed notice')
  expect(home).not.toContain('Admissions Open')
  const faculty = renderToStaticMarkup(await Faculty())
  expect(faculty).toContain('Reviewed faculty')
  expect(faculty).not.toContain('private@example.test')
  expect(renderToStaticMarkup(await Staff())).toContain('Reviewed technician')
  const notes = renderToStaticMarkup(await Resources())
  expect(notes).toContain('published-sem-8')
  expect(notes).toContain('data-igris-subject="Reviewed notes"')
  expect(notes).toContain('https://example.test/document')
})
