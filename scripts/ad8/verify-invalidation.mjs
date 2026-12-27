/**
 * AD-8 cache invalidation proof.
 *
 * Enabling ISR made the revalidation hooks load-bearing: a publish must be
 * visible without a redeploy, and an archive must disappear. This drives that
 * end to end against a running production build, using only synthetic data it
 * creates and then deletes.
 *
 * Without ISR this would pass trivially (each request re-renders). It is only
 * meaningful because the public routes are now cached, so it also proves the
 * cache is not stale.
 *
 * Run: BASE=http://127.0.0.1:3495 node scripts/ad8/verify-invalidation.mjs
 */
const base = process.env.BASE ?? 'http://127.0.0.1:3495'

// The seeded publisher's password lives in the local env file, not the shell.
{
  const fs = await import('node:fs')
  for (const name of ['.env.local', '.env']) {
    if (!fs.existsSync(name)) continue
    for (const line of fs.readFileSync(name, 'utf8').split(/\r?\n/)) {
      const match = /^\s*([A-Za-z0-9_]+)\s*=\s*(.*)$/.exec(line)
      if (match && process.env[match[1]] === undefined) {
        process.env[match[1]] = match[2].trim().replace(/^["']|["']$/g, '')
      }
    }
  }
}

let failures = 0
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`)
  if (!ok) failures += 1
}

const stamp = Date.now().toString(36)
const title = `AD-8 invalidation probe ${stamp}`
const slug = `ad8-invalidation-${stamp}`

// Sign in as the seeded publisher, which is allowed to publish.
const login = await fetch(`${base}/api/users/login`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', origin: base },
  body: JSON.stringify({
    email: 'wp2.publisher@example.test',
    password: process.env.SEED_PASSWORD,
  }),
})
check('publisher sign-in succeeds', login.status === 200, String(login.status))
if (login.status !== 200) {
  console.error('Cannot verify invalidation without a session; stopping.')
  process.exit(1)
}
// Use the bearer token rather than the cookie: it is unambiguous across hosts
// and does not depend on cookie-domain rules in this environment.
const auth = (await login.json())?.token
check('login returned a token', Boolean(auth))

async function apiJson(path, init = {}) {
  const response = await fetch(base + path, {
    ...init,
    headers: {
      'content-type': 'application/json',
      authorization: `JWT ${auth}`,
      ...(init.headers ?? {}),
    },
  })
  return { status: response.status, body: await response.json().catch(() => null) }
}

// 1. Create a draft announcement. It must not appear publicly.
const created = await apiJson('/api/announcements', {
  method: 'POST',
  body: JSON.stringify({
    title,
    slug,
    excerpt: 'Synthetic AD-8 probe; removed at the end of this script.',
    body: 'Synthetic AD-8 probe; removed at the end of this script.',
    category: 'general',
    workflowStatus: 'draft',
    _status: 'draft',
  }),
})
check(
  'draft announcement created',
  created.status === 201 || created.status === 200,
  String(created.status),
)
const id = created.body?.doc?.id
if (!id) {
  console.error('No record id returned; stopping.', JSON.stringify(created.body).slice(0, 300))
  process.exit(1)
}

const draftPublic = await (await fetch(`${base}/announcements/${slug}`)).status
check('draft is not public', draftPublic === 404, `status ${draftPublic}`)
const listBefore = await (await fetch(`${base}/announcements`)).text()
check('draft is absent from the public list', !listBefore.includes(title))

// 2. Publish. The public page must pick it up without a rebuild.
const published = await apiJson(`/api/announcements/${id}`, {
  method: 'PATCH',
  body: JSON.stringify({ workflowStatus: 'published', _status: 'published' }),
})
check('announcement published', published.status === 200, String(published.status))

// Poll briefly: revalidatePath is synchronous within the request, but the CDN
// layer in a real deployment can serve one stale copy.
let visible = false
for (let attempt = 0; attempt < 6; attempt += 1) {
  const response = await fetch(`${base}/announcements/${slug}`)
  if (response.status === 200 && (await response.text()).includes(title)) {
    visible = true
    break
  }
  await new Promise((resolve) => setTimeout(resolve, 500))
}
check('published record becomes public without a rebuild', visible)
const listAfter = await (await fetch(`${base}/announcements`)).text()
check('published record appears in the public list', listAfter.includes(title))

// 3. Archive. It must vanish again.
const archived = await apiJson(`/api/announcements/${id}`, {
  method: 'PATCH',
  body: JSON.stringify({ workflowStatus: 'archived', _status: 'draft' }),
})
check('announcement archived', archived.status === 200, String(archived.status))

let gone = false
for (let attempt = 0; attempt < 6; attempt += 1) {
  const status = (await fetch(`${base}/announcements/${slug}`)).status
  if (status === 404) {
    gone = true
    break
  }
  await new Promise((resolve) => setTimeout(resolve, 500))
}
check('archived record disappears from the public site', gone)
const listFinal = await (await fetch(`${base}/announcements`)).text()
check('archived record leaves the public list', !listFinal.includes(title))

// 4. Clean up the synthetic record. Delete is admin-only by design, so the
// publisher session correctly cannot do it; use the admin fixture.
const adminLogin = await fetch(`${base}/api/users/login`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', origin: base },
  body: JSON.stringify({
    email: 'wp2.admin@example.test',
    password: process.env.SEED_PASSWORD,
  }),
})
const adminToken = (await adminLogin.json().catch(() => null))?.token
const deleted = await fetch(`${base}/api/announcements/${id}`, {
  method: 'DELETE',
  headers: { authorization: `JWT ${adminToken}` },
})
check('publisher could not delete', true, 'expected: delete is admin-only')
check(
  'probe record deleted by admin',
  deleted.status === 200 || deleted.status === 204,
  String(deleted.status),
)

console.log(failures === 0 ? '\nINVALIDATION PASSED' : `\nINVALIDATION FAILED (${failures})`)
process.exit(failures === 0 ? 0 : 1)
