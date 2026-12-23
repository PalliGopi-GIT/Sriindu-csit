/**
 * Role-boundary probes using synthetic accounts only. Verifies whether a
 * faculty account can see unpublished drafts and whether a disabled account's
 * existing token still authorises API actions.
 */
import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.env.AUDIT_BASE_URL || 'http://localhost:3001'
const PASSWORD = process.env.SEED_PASSWORD
const OUT = path.resolve('docs/audit/final-evidence/auth-boundary.json')

async function login(email, password = PASSWORD) {
  const response = await fetch(`${BASE}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  return { status: response.status, body: await response.json().catch(() => null) }
}

async function api(token, pathname, init = {}) {
  const response = await fetch(`${BASE}${pathname}`, {
    ...init,
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `JWT ${token}` } : {}),
    },
  })
  const text = await response.text()
  let body = null
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    body = text.slice(0, 300)
  }
  return { status: response.status, body }
}

const admin = await login('wp2.admin@example.test')
const adminToken = admin.body.token
const faculty = await login('wp2.faculty@example.test')
const facultyToken = faculty.body.token

const out = {
  generatedAt: new Date().toISOString(),
  facultyDraftRead: {},
  disabledToken: {},
  notes: [],
}

const statuses = async (token) => {
  const response = await api(token, '/api/announcements?limit=100&depth=0&draft=true')
  const docs = response.body?.docs ?? []
  const counts = {}
  for (const doc of docs)
    counts[doc._status ?? 'unknown'] = (counts[doc._status ?? 'unknown'] ?? 0) + 1
  return {
    status: response.status,
    total: response.body?.total,
    counts,
    sampleDraftTitles: docs
      .filter((d) => d._status !== 'published')
      .slice(0, 5)
      .map((d) => d.title),
  }
}
out.facultyDraftRead.faculty = await statuses(facultyToken)
out.facultyDraftRead.admin = await statuses(adminToken)
out.facultyDraftRead.anonymous = await statuses(null)

const others = await api(facultyToken, '/api/users?limit=100&depth=0')
out.facultyDraftRead.usersVisible = {
  status: others.status,
  total: others.body?.total,
  emails: (others.body?.docs ?? []).map((u) => u.email),
}

// Synthetic account lifecycle: create, login, disable, reuse token.
const email = `audit.boundary.${Date.now()}@example.test`
const created = await api(adminToken, '/api/users', {
  method: 'POST',
  body: JSON.stringify({
    name: 'Audit Boundary Account (synthetic)',
    email,
    password: 'Synthetic-boundary-password-1',
    role: 'editor',
    status: 'active',
  }),
})
const id = created.body?.doc?.id
out.disabledToken.created = { status: created.status, id: id ?? null }
if (id) {
  const session = await login(email, 'Synthetic-boundary-password-1')
  const token = session.body.token
  out.disabledToken.login = { status: session.status, tokenIssued: Boolean(token) }
  out.disabledToken.beforeDisable = {
    me: (await api(token, '/api/users/me')).status,
    announcements: (await statuses(token)).status,
  }
  const disable = await api(adminToken, `/api/users/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'disabled' }),
  })
  out.disabledToken.disable = disable.status
  out.disabledToken.afterDisable = {
    me: (await api(token, '/api/users/me')).status,
    announcements: await statuses(token),
    createAlbum: (
      await api(token, '/api/gallery-albums', {
        method: 'POST',
        body: JSON.stringify({
          title: 'Synthetic disabled-token album',
          slug: `audit-disabled-${Date.now()}`,
        }),
      })
    ).status,
    adminPage: (
      await fetch(`${BASE}/admin`, {
        headers: { Authorization: `JWT ${token}` },
        redirect: 'manual',
      })
    ).status,
  }
  out.disabledToken.cleanup = (
    await api(adminToken, `/api/users/${id}`, { method: 'DELETE' })
  ).status
}

fs.writeFileSync(OUT, JSON.stringify(out, null, 2))
console.log(JSON.stringify(out, null, 2))
