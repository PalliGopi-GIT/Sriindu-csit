import { describe, expect, it } from 'vitest'

import { pathsForCollection } from '@/lib/revalidate-paths'
import {
  availableTransitions,
  canTransition,
  isWorkflowCollection,
  publicPathForWorkflowDoc,
  transitionLabel,
} from '@/lib/workflow'

describe('workflow policy', () => {
  it('lets contributors submit but not publish', () => {
    expect(canTransition('editor', 'draft', 'in_review')).toBe(true)
    expect(canTransition('editor', 'draft', 'published')).toBe(false)
    expect(canTransition('faculty', 'rejected', 'in_review')).toBe(true)
    expect(canTransition('faculty', 'published', 'draft')).toBe(false)
  })

  it('lets publishers approve, return and archive', () => {
    expect(canTransition('publisher', 'in_review', 'published')).toBe(true)
    expect(canTransition('publisher', 'in_review', 'rejected')).toBe(true)
    expect(canTransition('publisher', 'published', 'archived')).toBe(true)
    expect(canTransition('publisher', 'archived', 'draft')).toBe(true)
    expect(canTransition('publisher', 'rejected', 'published')).toBe(false)
  })

  it('exposes only the transitions the role can use', () => {
    expect(availableTransitions('editor', 'draft')).toEqual(['in_review'])
    expect(availableTransitions('publisher', 'in_review')).toEqual([
      'published',
      'rejected',
      'draft',
      'archived',
    ])
    expect(availableTransitions('faculty', 'published')).toEqual([])
  })

  it('labels transitions in staff language', () => {
    expect(transitionLabel('draft', 'in_review')).toBe('Submit for review')
    expect(transitionLabel('in_review', 'published')).toBe('Approve and publish')
    expect(transitionLabel('in_review', 'rejected')).toBe('Return for changes')
    expect(transitionLabel('archived', 'draft')).toBe('Restore to draft')
  })

  it('recognises workflow collections only', () => {
    expect(isWorkflowCollection('announcements')).toBe(true)
    expect(isWorkflowCollection('media')).toBe(false)
    expect(isWorkflowCollection('users')).toBe(false)
  })

  it('maps documents to public paths', () => {
    expect(publicPathForWorkflowDoc('announcements', { slug: 'notice' })).toBe(
      '/announcements/notice',
    )
    expect(publicPathForWorkflowDoc('faculty', { slug: 'person' })).toBe('/faculty/person')
    expect(publicPathForWorkflowDoc('resources', {})).toBe('/resources')
    expect(publicPathForWorkflowDoc('media', {})).toBeNull()
  })
})

describe('revalidation paths', () => {
  it('invalidates the detail page, list, search and sitemap for a notice', () => {
    expect(pathsForCollection('announcements', { slug: 'notice' })).toEqual(
      expect.arrayContaining([
        '/',
        '/announcements',
        '/announcements/notice',
        '/search',
        '/sitemap.xml',
      ]),
    )
  })

  it('invalidates faculty list and profile without touching unrelated pages', () => {
    const paths = pathsForCollection('faculty', { slug: 'person' })
    expect(paths).toEqual(
      expect.arrayContaining(['/faculty', '/faculty/person', '/search', '/sitemap.xml']),
    )
    expect(paths).not.toContain('/events')
  })

  it('refreshes media consumers when an asset changes', () => {
    const paths = pathsForCollection('media', {})
    expect(paths).toEqual(
      expect.arrayContaining([
        '/faculty',
        '/gallery',
        '/events',
        '/infrastructure/laboratories',
        '/infrastructure/library',
        '/infrastructure/classrooms',
        '/infrastructure/seminar-hall',
        '/faculty/[slug]',
      ]),
    )
    // Redirect sources are not cache entries and must not be revalidated.
    expect(paths).not.toContain('/infrastructure')
  })

  it('returns no paths for unknown collections', () => {
    expect(pathsForCollection('users', {})).toEqual([])
  })
})
