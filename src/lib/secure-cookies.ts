import { normalizeSiteUrl } from '@/lib/site-url'

/**
 * Whether Payload's session cookie should carry the `Secure` attribute.
 *
 * Payload builds its auth cookie from static collection configuration, so it
 * never inspects the request protocol: behind Vercel's TLS-terminating proxy
 * the cookie would otherwise be issued without `Secure`. This derives the flag
 * only from trusted deployment configuration — Vercel's own environment or an
 * HTTPS site origin — and never from request headers such as
 * `X-Forwarded-Proto`, which a client can supply itself.
 *
 * Local HTTP development stays usable because its origin is http://localhost
 * and `VERCEL_ENV` is unset.
 */
export function shouldUseSecureCookies(
  env: Record<string, string | undefined> = process.env,
): boolean {
  const deployment = env.VERCEL_ENV?.trim().toLowerCase()
  if (deployment === 'production' || deployment === 'preview') return true
  const configured = env.SITE_ORIGIN?.trim() || env.NEXT_PUBLIC_SITE_URL?.trim() || ''
  if (!configured) return false
  return normalizeSiteUrl(configured)?.startsWith('https://') ?? false
}
