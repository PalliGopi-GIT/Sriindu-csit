import { afterEach, describe, expect, it, vi } from 'vitest'

import { absoluteUrl, normalizeSiteUrl, resolveSiteOrigin, siteUrl } from '@/lib/site-url'

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('site URL', () => {
  it('normalizes a valid http(s) origin and base path', () => {
    expect(normalizeSiteUrl('https://example.edu/')).toBe('https://example.edu')
    expect(normalizeSiteUrl('https://example.edu/csit/')).toBe('https://example.edu/csit')
    expect(normalizeSiteUrl(' http://localhost:3000/csit/// ')).toBe('http://localhost:3000/csit')
  })

  it('rejects ambiguous or unsafe values', () => {
    expect(normalizeSiteUrl('')).toBeNull()
    expect(normalizeSiteUrl('example.edu')).toBeNull()
    expect(normalizeSiteUrl('ftp://example.edu')).toBeNull()
    expect(normalizeSiteUrl('javascript:alert(1)')).toBeNull()
    expect(normalizeSiteUrl('https://user:pass@example.edu')).toBeNull()
    expect(normalizeSiteUrl('https://example.edu/?next=1')).toBeNull()
    expect(normalizeSiteUrl('https://example.edu/#section')).toBeNull()
  })

  it('falls back to localhost only when NEXT_PUBLIC_SITE_URL is unset', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '')
    expect(siteUrl()).toBe('http://localhost:3000')
  })

  it('uses and normalizes NEXT_PUBLIC_SITE_URL when configured', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://csit.example.edu/')
    expect(siteUrl()).toBe('https://csit.example.edu')
    expect(absoluteUrl('faculty')).toBe('https://csit.example.edu/faculty')
    expect(absoluteUrl('/faculty')).toBe('https://csit.example.edu/faculty')
    expect(absoluteUrl('/')).toBe('https://csit.example.edu')
  })

  it('fails closed when the configured origin is malformed', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'not-a-url')
    expect(() => siteUrl()).toThrow(/NEXT_PUBLIC_SITE_URL/)
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'ftp://example.edu')
    expect(() => siteUrl()).toThrow(/NEXT_PUBLIC_SITE_URL/)
  })

  it('validates the optional server origin override', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://csit.example.edu/')
    vi.stubEnv('SITE_ORIGIN', '')
    expect(resolveSiteOrigin()).toBe('https://csit.example.edu')
    expect(resolveSiteOrigin('http://127.0.0.1:3001/')).toBe('http://127.0.0.1:3001')
    expect(() => resolveSiteOrigin('ftp://example.edu')).toThrow(/SITE_ORIGIN/)
  })
})
