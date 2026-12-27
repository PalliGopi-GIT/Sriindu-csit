import { describe, expect, it } from 'vitest'

import { assertValidSlug, isReservedSlug, isValidSlug, slugify } from '@/lib/slug'

describe('slugify', () => {
  it('normalises names to lowercase hyphenated slugs', () => {
    expect(slugify('Dr. P. Manasa Reddy')).toBe('dr-p-manasa-reddy')
    expect(slugify('  Traditional   Day  ')).toBe('traditional-day')
    expect(slugify('Café & Co.')).toBe('cafe-co')
  })

  it('produces an empty string when nothing survives', () => {
    expect(slugify('!!!')).toBe('')
  })
})

describe('isValidSlug', () => {
  it('accepts lowercase words separated by single hyphens', () => {
    expect(isValidSlug('p-manasa')).toBe(true)
    expect(isValidSlug('2026-27')).toBe(true)
  })

  it('rejects uppercase, spaces, leading/trailing and repeated hyphens', () => {
    for (const value of ['P-Manasa', 'p manasa', '-p', 'p-', 'p--manasa', 'a']) {
      expect(isValidSlug(value)).toBe(false)
    }
  })
})

describe('reserved slugs', () => {
  it('protects application routes', () => {
    expect(isReservedSlug('admin')).toBe(true)
    expect(isReservedSlug('faculty')).toBe(true)
    expect(isReservedSlug('p-manasa')).toBe(false)
  })

  it('throws for invalid and reserved slugs', () => {
    expect(() => assertValidSlug('admin')).toThrow(/reserved/)
    expect(() => assertValidSlug('Not A Slug')).toThrow(/lowercase/)
  })
})
