import { describe, expect, it } from 'vitest'
import { generatePayloadCookie } from 'payload/shared'

import { shouldUseSecureCookies } from '@/lib/secure-cookies'

describe('secure session cookies', () => {
  it('treats Vercel Preview and Production as HTTPS deployments', () => {
    expect(shouldUseSecureCookies({ VERCEL_ENV: 'production' })).toBe(true)
    expect(shouldUseSecureCookies({ VERCEL_ENV: 'preview' })).toBe(true)
  })

  it('leaves local HTTP development usable', () => {
    expect(shouldUseSecureCookies({})).toBe(false)
    expect(shouldUseSecureCookies({ VERCEL_ENV: 'development' })).toBe(false)
    expect(shouldUseSecureCookies({ NEXT_PUBLIC_SITE_URL: 'http://localhost:3000' })).toBe(false)
  })

  it('derives Secure from an HTTPS configured origin', () => {
    expect(shouldUseSecureCookies({ NEXT_PUBLIC_SITE_URL: 'https://csit.example.edu' })).toBe(true)
    expect(shouldUseSecureCookies({ SITE_ORIGIN: 'https://csit.example.edu' })).toBe(true)
    expect(shouldUseSecureCookies({ SITE_ORIGIN: 'http://127.0.0.1:3001' })).toBe(false)
  })

  it('fails closed for malformed origins', () => {
    expect(shouldUseSecureCookies({ NEXT_PUBLIC_SITE_URL: 'not-a-url' })).toBe(false)
    expect(shouldUseSecureCookies({ NEXT_PUBLIC_SITE_URL: 'ftp://csit.example.edu' })).toBe(false)
  })

  it('keeps HttpOnly and SameSite on the generated cookie in both modes', () => {
    const config = (secure: boolean) =>
      ({
        tokenExpiration: 3600,
        cookies: { sameSite: 'Lax', secure },
      }) as unknown as Parameters<typeof generatePayloadCookie>[0]['collectionAuthConfig']

    const secure = generatePayloadCookie({
      collectionAuthConfig: config(true),
      cookiePrefix: 'payload',
      token: 't',
    })
    expect(secure).toContain('Secure=true')
    expect(secure).toContain('HttpOnly=true')
    expect(secure).toContain('SameSite=Lax')

    const local = generatePayloadCookie({
      collectionAuthConfig: config(false),
      cookiePrefix: 'payload',
      token: 't',
    })
    expect(local).not.toContain('Secure')
    expect(local).toContain('HttpOnly=true')
    expect(local).toContain('SameSite=Lax')
  })
})
