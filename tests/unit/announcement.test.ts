import { describe, expect, it } from 'vitest'

import { isAnnouncementPublic } from '@/lib/announcement'

const now = new Date('2026-12-03T10:00:00.000Z')

describe('isAnnouncementPublic', () => {
  it('accepts a published, unexpired notice', () => {
    expect(
      isAnnouncementPublic(
        {
          workflowStatus: 'published',
          publishedAt: '2026-12-01T00:00:00.000Z',
          expiresAt: '2027-01-01T00:00:00.000Z',
        },
        now,
      ),
    ).toBe(true)
  })

  it('rejects drafts, archived and rejected records', () => {
    for (const status of ['draft', 'in_review', 'archived', 'rejected']) {
      expect(isAnnouncementPublic({ workflowStatus: status }, now)).toBe(false)
    }
  })

  it('rejects notices published in the future', () => {
    expect(
      isAnnouncementPublic(
        { workflowStatus: 'published', publishedAt: '2026-12-04T00:00:00.000Z' },
        now,
      ),
    ).toBe(false)
  })

  it('rejects expired notices, including exactly at expiry', () => {
    expect(
      isAnnouncementPublic(
        {
          workflowStatus: 'published',
          publishedAt: '2026-11-01T00:00:00.000Z',
          expiresAt: '2026-12-03T10:00:00.000Z',
        },
        now,
      ),
    ).toBe(false)
  })

  it('rejects unparseable dates instead of failing open', () => {
    expect(
      isAnnouncementPublic(
        { workflowStatus: 'published', publishedAt: 'not-a-date' },
        now,
      ),
    ).toBe(false)
  })
})
