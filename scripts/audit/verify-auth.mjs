import { chromium } from '@playwright/test'
import 'dotenv/config'

const base = 'http://localhost:3000'
const origin = new URL(base).origin
const password = process.env.SEED_PASSWORD
const browser = await chromium.launch()

const results = []
const record = (name, ok, detail = '') => {
  results.push({ name, ok, detail })
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' :: ' + detail : ''))
}

async function ctxFor(role) {
  const ctx = await browser.newContext({ baseURL: base, extraHTTPHeaders: { Origin: origin } })
  const login = await ctx.request.post('/api/users/login', {
    data: { email: `wp2.${role}@example.test`, password },
  })
  record(`${role} can log in`, login.status() === 200, 'status ' + login.status())
  return ctx
}

const anon = await browser.newContext({ baseURL: base, extraHTTPHeaders: { Origin: origin } })

// 1. Authentication session.
const admin = await ctxFor('admin')
const me = await (await admin.request.get('/api/users/me')).json()
record('admin session identifies role=admin', me?.user?.role === 'admin')

const cookies = await admin.cookies()
const sessionCookie = cookies.find((c) => /payload|token|session/i.test(c.name))
record(
  'session cookie is httpOnly',
  Boolean(sessionCookie?.httpOnly),
  sessionCookie?.name ?? 'none',
)
record(
  'session cookie is sameSite-protected',
  Boolean(sessionCookie?.sameSite && sessionCookie.sameSite !== 'None'),
  sessionCookie?.sameSite,
)

const logout = await admin.request.post('/api/users/logout')
record('logout succeeds', logout.status() === 200, 'status ' + logout.status())
const afterBody = await (await admin.request.get('/api/users/me')).json()
record('session cleared after logout', !afterBody?.user)

// 2. Bad credentials.
const bad = await anon.request.post('/api/users/login', {
  data: { email: 'wp2.admin@example.test', password: 'wrong-password-123!' },
})
record('wrong password rejected', bad.status() >= 400, 'status ' + bad.status())
const unknown = await anon.request.post('/api/users/login', {
  data: { email: 'nobody@example.test', password },
})
record('unknown account rejected', unknown.status() >= 400, 'status ' + unknown.status())

// 3. Anonymous access. Payload renders the admin shell client-side, so the
//    page must be inspected after hydration: a login form and zero records.
const anonPage = await anon.newPage()
for (const path of ['/admin', '/admin/collections/announcements', '/admin/collections/users']) {
  const resp = await anonPage.goto(path)
  await anonPage.waitForTimeout(3500)
  const passwordFields = await anonPage.locator('input[type=password]').count()
  const rows = await anonPage.locator('table tbody tr, .cell-wrap').count()
  const createButtons = await anonPage.getByRole('link', { name: /create new/i }).count()
  const body = (await anonPage.textContent('body')) ?? ''
  const leaks = ['wp2.admin@example.test', 'wp2.editor@example.test'].filter((m) =>
    body.includes(m),
  )
  record(
    `anonymous ${path} shows login with no records`,
    Boolean(resp) && passwordFields > 0 && rows === 0 && createButtons === 0 && leaks.length === 0,
    `status=${resp?.status()} login=${passwordFields} rows=${rows} create=${createButtons} leaks=${leaks.length}`,
  )
}
await anonPage.close()

record(
  'anonymous cannot read draft announcements',
  ((await (await anon.request.get('/api/announcements?where[_status][equals]=draft')).json())
    ?.totalDocs ?? 0) === 0,
)
record('anonymous cannot list users', (await anon.request.get('/api/users')).status() === 403)
record(
  'anonymous cannot read audit log',
  (await anon.request.get('/api/audit-logs')).status() === 403,
)

// 4. Role separation.
const editor = await ctxFor('editor')
const publisher = await ctxFor('publisher')
const faculty = await ctxFor('faculty')

const slug = 'auth-probe-' + crypto.randomUUID()
const created = await editor.request.post('/api/announcements?draft=true', {
  data: { title: 'Auth probe', slug, excerpt: 'Permission probe.', workflowStatus: 'draft' },
})
record('editor can create a draft', created.status() === 201, 'status ' + created.status())
const id = (await created.json())?.doc?.id

if (id) {
  const editorPublish = await editor.request.patch(`/api/announcements/${id}?draft=true`, {
    data: { workflowStatus: 'in_review' },
  })
  record(
    'editor can submit for review',
    editorPublish.status() === 200,
    'status ' + editorPublish.status(),
  )

  const editorDirectPublish = await editor.request.patch(`/api/announcements/${id}`, {
    data: { workflowStatus: 'published', _status: 'published' },
  })
  record(
    'editor cannot publish',
    editorDirectPublish.status() >= 400,
    'status ' + editorDirectPublish.status(),
  )

  const publisherPublish = await publisher.request.patch(`/api/announcements/${id}`, {
    data: { workflowStatus: 'published', _status: 'published' },
  })
  record(
    'publisher can publish',
    publisherPublish.status() === 200,
    'status ' + publisherPublish.status(),
  )
  record(
    'published notice is public',
    ((await (await anon.request.get(`/api/announcements?where[slug][equals]=${slug}`)).json())
      ?.totalDocs ?? 0) === 1,
  )

  const editorArchive = await editor.request.patch(`/api/announcements/${id}`, {
    data: { workflowStatus: 'archived' },
  })
  record(
    'editor cannot archive a published notice',
    editorArchive.status() >= 400,
    'status ' + editorArchive.status(),
  )

  const archived = await publisher.request.patch(`/api/announcements/${id}`, {
    data: { workflowStatus: 'archived' },
  })
  record('publisher can archive', archived.status() === 200, 'status ' + archived.status())
  record(
    'archived notice is hidden from public',
    ((await (await anon.request.get(`/api/announcements?where[slug][equals]=${slug}`)).json())
      ?.totalDocs ?? 0) === 0,
  )
}

record(
  'editor cannot create accounts',
  (
    await editor.request.post('/api/users', {
      data: {
        email: `probe.${crypto.randomUUID()}@example.test`,
        name: 'Probe',
        password,
        role: 'admin',
        status: 'active',
      },
    })
  ).status() >= 400,
)
const editorUsers = (await (await editor.request.get('/api/users?limit=20')).json())?.docs ?? []
record(
  'editor cannot enumerate other accounts',
  editorUsers.filter((u) => u.email !== 'wp2.editor@example.test').length === 0,
  'visible=' + editorUsers.length,
)
record(
  'faculty cannot create arbitrary faculty records',
  (
    await faculty.request.post('/api/faculty', {
      data: {
        name: 'Probe Faculty',
        slug: 'probe-faculty-' + crypto.randomUUID(),
        workflowStatus: 'draft',
      },
    })
  ).status() >= 400,
)
const editorAudit =
  (await (await editor.request.get('/api/audit-logs?limit=100')).json())?.docs ?? []
record(
  'editor audit log is scoped to own actions',
  editorAudit.every(
    (l) => !l.actor || typeof l.actor !== 'object' || l.actor.email === 'wp2.editor@example.test',
  ),
  'entries=' + editorAudit.length,
)

// 5. Dashboard access with a live session per role.
for (const role of ['admin', 'publisher', 'editor']) {
  const ctx = await ctxFor(role)
  const page = await ctx.newPage()
  await page.goto('/admin')
  await page.waitForTimeout(1500)
  const body = (await page.textContent('body')) ?? ''
  const dashboard = /dashboard|collections|media|users|announcements/i.test(body)
  const loginForm = (await page.locator('input[type=password]').count()) > 0
  record(`${role} reaches the admin dashboard`, dashboard && !loginForm, 'loginForm=' + loginForm)
  await page.close()
  await ctx.close()
}

// Cleanup.
if (id) {
  const cleanup = await browser.newContext({ baseURL: base, extraHTTPHeaders: { Origin: origin } })
  await cleanup.request.post('/api/users/login', {
    data: { email: 'wp2.admin@example.test', password },
  })
  await cleanup.request.delete(`/api/announcements/${id}`)
  await cleanup.close()
}

await Promise.all([anon.close(), editor.close(), publisher.close(), faculty.close(), admin.close()])
await browser.close()

const failed = results.filter((r) => !r.ok)
console.log(`\nSUMMARY: ${results.length - failed.length}/${results.length} passed`)
if (failed.length) {
  console.log('FAILURES:')
  for (const f of failed) console.log(' -', f.name, f.detail)
  process.exitCode = 1
}
