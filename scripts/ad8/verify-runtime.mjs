/**
 * AD-8 production-readiness verification against a running production build.
 *
 * Covers what the unit and E2E suites cannot see from the outside: response
 * cache policy and private-content isolation, one H1 per page, responsive image
 * delivery, security headers, canonical origin agreement, and sitemap accuracy.
 *
 * Run: SMOKE_BASE=http://127.0.0.1:3495 node scripts/ad8/verify-runtime.mjs
 */
const base = process.env.SMOKE_BASE ?? 'http://127.0.0.1:3495'

let failures = 0
const results = []

function check(name, ok, detail = '') {
  results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`)
  if (!ok) failures += 1
}

async function get(path) {
  return fetch(base + path, { redirect: 'manual' })
}

/* -------------------------------------------------------------------------- */
/* 1. Public pages: cacheable, one H1, real canonical                          */
/* -------------------------------------------------------------------------- */
const publicPages = [
  '/',
  '/objectives',
  '/faculty',
  '/gallery',
  '/contact',
  '/resources',
  '/placements',
  '/events',
  '/announcements',
]

let canonicals = new Set()
for (const path of publicPages) {
  const response = await get(path)
  const html = response.status === 200 ? await response.text() : ''
  const h1 = (html.match(/<h1[\s>]/gi) || []).length
  const cache = response.headers.get('cache-control') ?? ''
  check(`${path} returns 200`, response.status === 200, String(response.status))
  check(`${path} has exactly one h1`, h1 === 1, `h1=${h1}`)
  check(
    `${path} is publicly cacheable`,
    cache.includes('public') && cache.includes('s-maxage'),
    cache,
  )
  const canonical = /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1]
  if (canonical) canonicals.add(new URL(canonical).origin)
  check(`${path} has a canonical link`, Boolean(canonical), canonical ?? 'missing')
}

/* Every canonical must share one origin, or the site contradicts itself. */
check('canonical origin is consistent', canonicals.size === 1, [...canonicals].join(', '))

/* -------------------------------------------------------------------------- */
/* 2. Private content is never shared-cacheable                               */
/* -------------------------------------------------------------------------- */
const privatePages = [
  '/staff',
  '/staff/login',
  '/staff/announcements',
  '/staff/media',
  '/admin',
  '/preview/announcements/1',
]
for (const path of privatePages) {
  const response = await get(path)
  const cache = response.headers.get('cache-control') ?? ''
  const robots = response.headers.get('x-robots-tag') ?? ''
  check(`${path} is private`, cache.includes('no-store'), cache || 'no cache-control')
  check(`${path} is noindex`, robots.includes('noindex'), robots || 'no x-robots-tag')
  // A private page must never leak a public cache directive.
  check(`${path} never public-cacheable`, !cache.includes('s-maxage'), cache)
}

/* API responses likewise. */
for (const path of ['/api/users/me', '/api/announcements']) {
  const response = await get(path)
  const cache = response.headers.get('cache-control') ?? ''
  check(`${path} is no-store`, cache.includes('no-store'), cache || 'no cache-control')
}

/* -------------------------------------------------------------------------- */
/* 3. Security headers                                                        */
/* -------------------------------------------------------------------------- */
{
  const response = await get('/')
  const csp = response.headers.get('content-security-policy') ?? ''
  check('CSP present', csp.length > 0)
  check("CSP sets default-src 'self'", csp.includes("default-src 'self'"), csp)
  check('CSP blocks objects', csp.includes("object-src 'none'"))
  check('CSP blocks framing', csp.includes("frame-ancestors 'none'"))
  check(
    'X-Content-Type-Options nosniff',
    response.headers.get('x-content-type-options') === 'nosniff',
  )
  check('X-Frame-Options DENY', response.headers.get('x-frame-options') === 'DENY')
  check('Referrer-Policy set', Boolean(response.headers.get('referrer-policy')))
  check('Permissions-Policy set', Boolean(response.headers.get('permissions-policy')))
}

/* -------------------------------------------------------------------------- */
/* 4. Responsive image delivery                                               */
/* -------------------------------------------------------------------------- */
{
  const html = await (await get('/')).text()
  const imgs = [...html.matchAll(/<img[^>]*>/g)].map((m) => m[0])
  const withSrcset = imgs.filter((tag) => /srcset=/i.test(tag))
  const withDims = imgs.filter((tag) => /width="?\d+/i.test(tag) && /height="?\d+/i.test(tag))
  check('home images use srcset', withSrcset.length > 0, `${withSrcset.length}/${imgs.length}`)
  check('home images declare dimensions', withDims.length > 0, `${withDims.length}/${imgs.length}`)
  // The full-resolution archive must no longer be the default source.
  const hero = imgs.find((tag) => /hero-slide/.test(tag)) ?? ''
  check('hero uses an optimized variant', /media-optimized/.test(hero), hero.slice(0, 90))

  const variant = /src="(\/media-optimized\/[^"]+)"/.exec(hero)?.[1]
  if (variant) {
    const response = await get(variant)
    check('optimized variant is served', response.status === 200, variant)
    const type = response.headers.get('content-type') ?? ''
    check('variant is sent as an image', type.startsWith('image/'), type)
    const bytes = Number(response.headers.get('content-length') ?? 0)
    if (bytes)
      check('hero variant under 200 KB', bytes < 200 * 1024, `${Math.round(bytes / 1024)} KB`)
  }
}

/* -------------------------------------------------------------------------- */
/* 5. Hero motion preference (no new controls, appearance unchanged)          */
/* -------------------------------------------------------------------------- */
{
  const html = await (await get('/')).text()
  check('no unapproved hero pause control', !html.includes('heroPause'))
}

/* -------------------------------------------------------------------------- */
/* 6. Sitemap and robots                                                      */
/* -------------------------------------------------------------------------- */
{
  const sitemap = await get('/sitemap.xml')
  const robots = await get('/robots.txt')
  check('/sitemap.xml responds', sitemap.status === 200, String(sitemap.status))
  check('/robots.txt responds', robots.status === 200, String(robots.status))
  const robotsText = await robots.text()
  // Robots and per-page metadata share one flag. While the owner has not
  // approved a domain, "Disallow: /" is the correct, intended answer; once
  // indexing is on, admin and api must still be excluded.
  const indexingOn = process.env.ALLOW_INDEXING === 'true'
  if (indexingOn) {
    check(
      'robots allows the public site',
      /Allow:\s*\//i.test(robotsText),
      robotsText.trim().slice(0, 80),
    )
    check(
      'robots disallows admin',
      /Disallow:\s*\/admin/i.test(robotsText),
      robotsText.trim().slice(0, 80),
    )
  } else {
    check(
      'robots blocks crawling before domain approval',
      /Disallow:\s*\//i.test(robotsText),
      robotsText.trim().slice(0, 80),
    )
    const pageHtml = await (await get('/')).text()
    check('pages send noindex while indexing is off', /name="robots"[^>]*noindex/i.test(pageHtml))
  }

  const xml = await sitemap.text()
  // Redirect sources must not be submitted.
  for (const bad of ['/about<', '/academics<', '/infrastructure<']) {
    check(`sitemap omits redirect ${bad.replace('<', '')}`, !xml.includes(bad))
  }
}

/* -------------------------------------------------------------------------- */
/* 7. Cross-cache isolation: staff session must not bleed into public HTML     */
/* -------------------------------------------------------------------------- */
{
  // Fetch a staff page and a public page in the same connection pool; the
  // public response must not contain staff-only markup or a session cookie.
  await get('/staff/login')
  const publicResponse = await get('/')
  const cookies = publicResponse.headers.get('set-cookie') ?? ''
  const html = await publicResponse.text()
  check('public page sets no session cookie', cookies.length === 0, cookies.slice(0, 40))
  check('public page has no staff shell', !/staff-only|Staff dashboard/i.test(html))
}

/* -------------------------------------------------------------------------- */

console.log(results.join('\n'))
console.log(failures === 0 ? '\nVERIFY PASSED' : `\nVERIFY FAILED (${failures})`)
process.exit(failures === 0 ? 0 : 1)
