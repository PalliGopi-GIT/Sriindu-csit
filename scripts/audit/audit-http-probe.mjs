/**
 * Read-only HTTP, SEO, security-header, session and IGRIS boundary probes.
 * No content is changed except one synthetic lockout account, deleted at the end.
 */
import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.env.AUDIT_BASE_URL || 'http://localhost:3001'
const OUT = path.resolve('docs/audit/final-evidence')
const PASSWORD = process.env.SEED_PASSWORD
const result = {
  generatedAt: new Date().toISOString(),
  base: BASE,
  routes: [],
  igris: {},
  auth: {},
}

const routes = [
  '/',
  '/objectives',
  '/about',
  '/academics',
  '/academics/calendar',
  '/faculty',
  '/faculty/technical-staff',
  '/faculty/publications',
  '/infrastructure',
  '/infrastructure/laboratories',
  '/infrastructure/classrooms',
  '/infrastructure/library',
  '/infrastructure/seminar-hall',
  '/gallery',
  '/placements',
  '/resources',
  '/events',
  '/announcements',
  '/achievements',
  '/igris',
  '/placement-guide',
  '/contact',
  '/privacy',
  '/accessibility',
  '/search?q=csit',
  '/does-not-exist-audit',
  '/admin',
  '/admin/login',
  '/preview/gallery-albums/1',
  '/sitemap.xml',
  '/robots.txt',
]

function pickHeaders(headers) {
  const wanted = [
    'content-type',
    'cache-control',
    'x-robots-tag',
    'content-security-policy',
    'x-content-type-options',
    'referrer-policy',
    'x-frame-options',
    'permissions-policy',
    'strict-transport-security',
    'location',
    'set-cookie',
  ]
  const picked = {}
  for (const key of wanted) {
    const value = headers.get(key)
    if (value) picked[key] = key === 'set-cookie' ? value.replace(/=[^;]+/, '=<redacted>') : value
  }
  return picked
}

for (const route of routes) {
  const response = await fetch(`${BASE}${route}`, { redirect: 'manual' })
  const html = (response.headers.get('content-type') || '').includes('text/html')
    ? await response.text()
    : ''
  const entry = {
    route,
    status: response.status,
    headers: pickHeaders(response.headers),
    finalUrl: response.headers.get('location') || `${BASE}${route}`,
  }
  if (html) {
    entry.title = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim() ?? null
    entry.description =
      html.match(/<meta[^>]+name="description"[^>]+content="([^"]*)"/i)?.[1]?.trim() ?? null
    entry.canonical =
      html.match(/<link[^>]+rel="canonical"[^>]+href="([^"]*)"/i)?.[1]?.trim() ?? null
    entry.robots = html.match(/<meta[^>]+name="robots"[^>]+content="([^"]*)"/i)?.[1] ?? null
    entry.h1Count = (html.match(/<h1[\s>]/gi) || []).length
    entry.jsonLdCount = (html.match(/application\/ld\+json/g) || []).length
    entry.htmlBytes = Buffer.byteLength(html)
    entry.hasSkipLink = /skip to (main|content)/i.test(html)
  }
  result.routes.push(entry)
}

const robots = await fetch(`${BASE}/robots.txt`).then((r) => r.text())
const sitemap = await fetch(`${BASE}/sitemap.xml`).then((r) => r.text())
result.seo = {
  robots,
  sitemapLocCount: (sitemap.match(/<loc>/g) || []).length,
  sitemapAdminLeak: sitemap.includes('/admin') || sitemap.includes('/preview'),
  sitemapDraftLeak: /draft/i.test(sitemap),
  sitemapSample: [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].slice(0, 12).map((m) => m[1]),
}

const origin = BASE
async function igrisProbe(name, init, pathname = '/api/study/chat') {
  const response = await fetch(`${BASE}${pathname}`, init)
  const text = await response.text()
  result.igris[name] = {
    status: response.status,
    headers: pickHeaders(response.headers),
    body: text.slice(0, 400),
  }
}
await igrisProbe('validOriginNoKey', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Origin: origin },
  body: JSON.stringify({ message: 'What is the CSIT department vision?' }),
})
await igrisProbe('wrongOrigin', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
  body: JSON.stringify({ message: 'hello' }),
})
await igrisProbe('wrongContentType', {
  method: 'POST',
  headers: { 'Content-Type': 'text/plain', Origin: origin },
  body: 'hello',
})
await igrisProbe('oversizedBody', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Origin: origin },
  body: JSON.stringify({ message: 'x'.repeat(20_000) }),
})
await igrisProbe('emptyMessage', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Origin: origin },
  body: JSON.stringify({ message: '' }),
})
await igrisProbe('getMethod', { method: 'GET', headers: { Origin: origin } })
await igrisProbe(
  'streamValidOriginNoKey',
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify({ message: 'hello', mode: 'study' }),
  },
  '/api/chat/stream',
)

// ---------------------------------------------------------------- auth checks
async function login(body, headers = {}) {
  return fetch(`${BASE}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
}

const adminLogin = await login({ email: 'wp2.admin@example.test', password: PASSWORD })
result.auth.login = {
  status: adminLogin.status,
  headers: pickHeaders(adminLogin.headers),
}
const adminToken = (await adminLogin.json()).token

// Logout invalidates the token server-side.
const logout = await fetch(`${BASE}/api/users/logout`, {
  method: 'POST',
  headers: { Authorization: `JWT ${adminToken}` },
})
const afterLogout = await fetch(`${BASE}/api/users/me`, {
  headers: { Authorization: `JWT ${adminToken}` },
})
result.auth.logout = { status: logout.status, meAfterLogout: afterLogout.status }

// Create a synthetic account to verify lockout and password policy, then delete it.
const login2 = await login({ email: 'wp2.admin@example.test', password: PASSWORD })
const token = (await login2.json()).token
const email = `audit.lockout.${Date.now()}@example.test`
const created = await fetch(`${BASE}/api/users`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `JWT ${token}` },
  body: JSON.stringify({
    name: 'Audit Lockout Account (synthetic)',
    email,
    password: 'Synthetic-lockout-password-1',
    role: 'editor',
    status: 'active',
  }),
})
const createdBody = await created.json()
const id = createdBody?.doc?.id
result.auth.lockout = { createStatus: created.status, id: id ?? null, attempts: [] }
if (id) {
  for (let attempt = 1; attempt <= 6; attempt += 1) {
    const response = await login({ email, password: `wrong-password-${attempt}` })
    const body = await response.json().catch(() => ({}))
    result.auth.lockout.attempts.push({
      attempt,
      status: response.status,
      message: body?.errors?.[0]?.message ?? body?.message ?? null,
    })
  }
  const correctWhileLocked = await login({ email, password: 'Synthetic-lockout-password-1' })
  const lockedBody = await correctWhileLocked.json().catch(() => ({}))
  result.auth.lockout.correctWhileLocked = {
    status: correctWhileLocked.status,
    message: lockedBody?.errors?.[0]?.message ?? lockedBody?.message ?? null,
  }
  const cleanup = await fetch(`${BASE}/api/users/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `JWT ${token}` },
  })
  result.auth.lockout.cleanup = cleanup.status
}

// Public signup must be refused.
const signup = await fetch(`${BASE}/api/users`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'Anonymous Signup (synthetic)',
    email: `audit.signup.${Date.now()}@example.test`,
    password: 'Synthetic-signup-password-1',
    role: 'faculty',
    status: 'active',
  }),
})
result.auth.anonymousSignup = {
  status: signup.status,
  message: (await signup.text()).slice(0, 300),
}

fs.writeFileSync(path.join(OUT, 'http-probe.json'), JSON.stringify(result, null, 2))
console.log(
  JSON.stringify(
    {
      routes: result.routes.map(
        (r) => `${r.status} ${r.route} h1=${r.h1Count ?? '-'} jsonld=${r.jsonLdCount ?? '-'}`,
      ),
      redirects: result.routes
        .filter((r) => r.status >= 300 && r.status < 400)
        .map((r) => `${r.route} -> ${r.headers.location}`),
      seo: {
        sitemapLocCount: result.seo.sitemapLocCount,
        adminLeak: result.seo.sitemapAdminLeak,
        robots: result.seo.robots.slice(0, 160),
      },
      igris: Object.fromEntries(
        Object.entries(result.igris).map(([k, v]) => [k, `${v.status} ${v.body.slice(0, 90)}`]),
      ),
      auth: result.auth,
    },
    null,
    2,
  ),
)
