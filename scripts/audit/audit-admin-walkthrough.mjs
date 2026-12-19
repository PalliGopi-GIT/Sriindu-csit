/**
 * Audit evidence collector for the admin portal and public staff entry.
 *
 * Read-only against existing fixtures, with one exception: it creates a
 * clearly-labelled synthetic draft album as the editor, proves that the editor
 * cannot publish it, and deletes it again as the admin. No existing record or
 * media object is modified.
 *
 * Usage: node scripts/audit/audit-admin-walkthrough.mjs
 * Requires the app on http://localhost:3001 and SEED_PASSWORD in .env.
 */
import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from '@playwright/test'

const BASE = process.env.AUDIT_BASE_URL || 'http://localhost:3001'
const OUT = path.resolve('docs/audit/final-evidence')
const SHOTS = path.join(OUT, 'screenshots')
const PASSWORD = process.env.SEED_PASSWORD

if (!PASSWORD) throw new Error('SEED_PASSWORD is required')

fs.mkdirSync(SHOTS, { recursive: true })

const result = {
  generatedAt: new Date().toISOString(),
  base: BASE,
  login: {},
  anonymous: {},
  roles: {},
  permissionProbes: {},
  publicEntry: {},
  gallery: {},
  consoleProblems: [],
}

const accounts = {
  admin: 'wp2.admin@example.test',
  publisher: 'wp2.publisher@example.test',
  editor: 'wp2.editor@example.test',
  faculty: 'wp2.faculty@example.test',
}

async function apiLogin(email) {
  const response = await fetch(`${BASE}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: PASSWORD }),
  })
  const body = await response.json().catch(() => null)
  if (!response.ok) throw new Error(`login failed for ${email}: ${response.status}`)
  return body.token
}

async function api(token, pathname, init = {}) {
  const response = await fetch(`${BASE}${pathname}`, {
    ...init,
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `JWT ${token}` } : {}),
      ...(init.headers || {}),
    },
  })
  const text = await response.text()
  let body = null
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    body = text.slice(0, 200)
  }
  return { status: response.status, body }
}

async function shot(page, name, { fullPage = false } = {}) {
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage })
}

function attachProblemLogger(page, label) {
  page.on('console', (message) => {
    if (message.type() === 'error') {
      result.consoleProblems.push({
        page: label,
        kind: 'console',
        text: message.text().slice(0, 300),
      })
    }
  })
  page.on('requestfailed', (request) => {
    const failure = request.failure()?.errorText || ''
    if (failure.includes('ERR_ABORTED')) return
    result.consoleProblems.push({
      page: label,
      kind: 'requestfailed',
      text: `${request.url().slice(0, 200)} ${failure}`.slice(0, 300),
    })
  })
}

async function loginThroughUi(page, email, label) {
  await page.goto(`${BASE}/admin/login`, { waitUntil: 'domcontentloaded' })
  await page.locator('input[name=email]').waitFor({ state: 'visible', timeout: 120000 })
  await page.locator('input[name=email]').fill(email)
  await page.locator('input[name=password]').fill(PASSWORD)
  await page.locator('button[type=submit]').click()
  await page.waitForURL((url) => !url.pathname.includes('/admin/login'), { timeout: 120000 })
  await page.waitForLoadState('networkidle').catch(() => {})
  attachProblemLogger(page, label)
  return page.url()
}

async function sidebarItems(page) {
  return page
    .locator('nav a, aside a')
    .evaluateAll((nodes) =>
      nodes.map((node) => (node.textContent || '').replace(/\s+/g, ' ').trim()).filter(Boolean),
    )
    .catch(() => [])
}

async function workflowButtons(page) {
  return page
    .locator('.csit-workflow button, .csit-workflow a')
    .evaluateAll((nodes) =>
      nodes.map((node) => ({
        tag: node.tagName.toLowerCase(),
        text: (node.textContent || '').replace(/\s+/g, ' ').trim(),
        disabled: node.hasAttribute('disabled'),
        href: node.getAttribute('href'),
      })),
    )
    .catch(() => [])
}

const browser = await chromium.launch()
const NAV_TIMEOUT = 180_000

async function pageFor(context) {
  const page = await context.newPage()
  page.setDefaultTimeout(NAV_TIMEOUT)
  page.setDefaultNavigationTimeout(NAV_TIMEOUT)
  return page
}

try {
  // ---------------------------------------------------------------- anonymous
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await pageFor(context)
    attachProblemLogger(page, 'anonymous-admin')
    await page.goto(`${BASE}/admin`, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    result.anonymous.adminRequest = {
      finalUrl: page.url(),
      heading: await page
        .locator('h1')
        .first()
        .textContent()
        .catch(() => null),
    }
    await shot(page, '01-anonymous-admin-redirect')

    await page.goto(`${BASE}/preview/gallery-albums/1`, { waitUntil: 'domcontentloaded' })
    result.anonymous.previewRequest = {
      finalUrl: page.url(),
      bodyText: (
        await page
          .locator('body')
          .innerText()
          .catch(() => '')
      ).slice(0, 300),
    }
    await shot(page, '02-anonymous-preview-redirect')
    await context.close()
  }

  // -------------------------------------------------------------------- login
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await pageFor(context)
    attachProblemLogger(page, 'login')
    await page.goto(`${BASE}/admin/login`, { waitUntil: 'domcontentloaded' })
    await page.locator('input[name=email]').waitFor({ state: 'visible', timeout: 120000 })
    result.login.fields = await page
      .locator('form input, form button, form a')
      .evaluateAll((nodes) =>
        nodes.map((node) => ({
          tag: node.tagName.toLowerCase(),
          type: node.getAttribute('type'),
          name: node.getAttribute('name'),
          text: (node.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80),
          ariaLabel: node.getAttribute('aria-label'),
          href: node.getAttribute('href'),
        })),
      )
    result.login.bodyText = (await page.locator('body').innerText()).slice(0, 1200)
    await shot(page, '03-login-desktop')

    const mobile = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    })
    const mobilePage = await pageFor(mobile)
    await mobilePage.goto(`${BASE}/admin/login`, { waitUntil: 'domcontentloaded' })
    await mobilePage.locator('input[name=email]').waitFor({ state: 'visible', timeout: 120000 })
    await shot(mobilePage, '04-login-mobile')
    await mobile.close()

    // Empty submit: rely on native validation, capture the state.
    await page.locator('button[type=submit]').click()
    await page.waitForTimeout(500)
    result.login.emptySubmit = {
      url: page.url(),
      invalidFields: await page
        .locator('input:invalid')
        .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('name'))),
    }

    // Wrong password.
    await page.locator('input[name=email]').fill(accounts.admin)
    await page.locator('input[name=password]').fill('definitely-not-the-password')
    await page.locator('button[type=submit]').click()
    await page.waitForTimeout(2500)
    result.login.invalid = {
      url: page.url(),
      errorText: (await page.locator('body').innerText()).slice(0, 800),
    }
    await shot(page, '05-login-invalid-credentials')
    await context.close()
  }

  // ------------------------------------------------------------------- roles
  const roleContexts = {}

  for (const [role, email] of Object.entries(accounts)) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await pageFor(context)
    const entry = { email, url: await loginThroughUi(page, email, role) }
    await page.goto(`${BASE}/admin`, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    entry.dashboardUrl = page.url()
    entry.sidebar = await sidebarItems(page)
    entry.dashboardText = (await page.locator('body').innerText()).slice(0, 1500)
    await shot(page, `10-${role}-dashboard`)

    // Collection list and edit views for the gallery album workflow.
    await page.goto(`${BASE}/admin/collections/gallery-albums`, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    entry.galleryListUrl = page.url()
    entry.galleryListText = (await page.locator('body').innerText()).slice(0, 1500)
    await shot(page, `11-${role}-gallery-list`)

    const firstEdit = page.locator('a[href*="/admin/collections/gallery-albums/"]').first()
    if (await firstEdit.count()) {
      await firstEdit.click()
      await page.waitForLoadState('domcontentloaded')
      await page.waitForTimeout(1500)
      entry.albumEditUrl = page.url()
      entry.workflowButtons = await workflowButtons(page)
      entry.workflowText = await page
        .locator('.csit-workflow')
        .innerText()
        .catch(() => null)
      await shot(page, `12-${role}-album-edit`, { fullPage: true })
      const panel = page.locator('.csit-workflow')
      if (await panel.count())
        await panel.screenshot({ path: path.join(SHOTS, `13-${role}-workflow-panel.png`) })
    }

    if (role === 'admin') {
      for (const [label, url] of [
        ['media-list', '/admin/collections/media'],
        ['users-list', '/admin/collections/users'],
        ['audit-logs', '/admin/collections/audit-logs'],
        ['announcements-list', '/admin/collections/announcements'],
        ['site-settings', '/admin/globals/site-settings'],
      ]) {
        await page.goto(`${BASE}${url}`, { waitUntil: 'domcontentloaded' })
        await page.waitForTimeout(1200)
        await shot(page, `14-admin-${label}`)
      }
    }

    roleContexts[role] = { context, page }
    result.roles[role] = entry
  }

  // -------------------------------------------------------- permission probes
  const tokens = {
    admin: await apiLogin(accounts.admin),
    publisher: await apiLogin(accounts.publisher),
    editor: await apiLogin(accounts.editor),
    faculty: await apiLogin(accounts.faculty),
  }

  const counts = {}
  for (const [role, token] of Object.entries(tokens)) {
    counts[role] = {}
    for (const collection of [
      'users',
      'announcements',
      'gallery-albums',
      'media',
      'faculty',
      'audit-logs',
    ]) {
      const response = await api(token, `/api/${collection}?limit=200&depth=0`)
      counts[role][collection] = {
        status: response.status,
        total: response.body?.totalDocs ?? null,
        ids: (response.body?.docs || []).map((doc) => doc.id),
      }
    }
  }
  result.permissionProbes.counts = counts

  const anonymousCounts = {}
  for (const collection of ['announcements', 'gallery-albums', 'faculty']) {
    const response = await api(null, `/api/${collection}?limit=200&depth=0`)
    anonymousCounts[collection] = {
      status: response.status,
      total: response.body?.totalDocs ?? null,
    }
  }
  result.permissionProbes.anonymous = anonymousCounts

  // Faculty cannot create a gallery album.
  const facultyCreate = await api(tokens.faculty, '/api/gallery-albums', {
    method: 'POST',
    body: JSON.stringify({ title: 'AUDIT faculty attempt (synthetic)' }),
  })
  result.permissionProbes.facultyCreateAlbum = {
    status: facultyCreate.status,
    message: facultyCreate.body?.errors?.[0]?.message ?? null,
  }

  // Editor can create a draft, cannot publish it, admin cleans up.
  const editorCreate = await api(tokens.editor, '/api/gallery-albums', {
    method: 'POST',
    body: JSON.stringify({
      title: 'AUDIT temporary draft (synthetic, safe to delete)',
      category: 'other',
      academicYear: '2026-27',
    }),
  })
  const createdId = editorCreate.body?.doc?.id
  result.permissionProbes.editorCreateAlbum = {
    status: editorCreate.status,
    id: createdId ?? null,
    workflowStatus: editorCreate.body?.doc?.workflowStatus ?? null,
  }

  if (createdId) {
    const editorPublish = await api(tokens.editor, `/api/gallery-albums/${createdId}`, {
      method: 'PATCH',
      body: JSON.stringify({ workflowStatus: 'published', _status: 'published' }),
    })
    result.permissionProbes.editorPublishAlbum = {
      status: editorPublish.status,
      message: editorPublish.body?.errors?.[0]?.message ?? null,
    }

    const editorArchive = await api(tokens.editor, `/api/gallery-albums/${createdId}`, {
      method: 'PATCH',
      body: JSON.stringify({ workflowStatus: 'archived' }),
    })
    result.permissionProbes.editorArchiveAlbum = {
      status: editorArchive.status,
      message: editorArchive.body?.errors?.[0]?.message ?? null,
    }

    const editorDelete = await api(tokens.editor, `/api/gallery-albums/${createdId}`, {
      method: 'DELETE',
    })
    result.permissionProbes.editorDeleteAlbum = { status: editorDelete.status }

    const adminDelete = await api(tokens.admin, `/api/gallery-albums/${createdId}`, {
      method: 'DELETE',
    })
    result.permissionProbes.adminCleanup = { status: adminDelete.status }
  }

  // Editor cannot read another user's account; admin can.
  const editorUsers = await api(tokens.editor, '/api/users?limit=200')
  result.permissionProbes.editorUsers = {
    status: editorUsers.status,
    total: editorUsers.body?.totalDocs ?? null,
    emails: (editorUsers.body?.docs || []).map((doc) => doc.email),
  }

  // Faculty cannot read another user; publisher sees audit log.
  const facultyUsers = await api(tokens.faculty, '/api/users?limit=200')
  result.permissionProbes.facultyUsers = {
    status: facultyUsers.status,
    total: facultyUsers.body?.totalDocs ?? null,
    emails: (facultyUsers.body?.docs || []).map((doc) => doc.email),
  }

  const publisherAudit = await api(tokens.publisher, '/api/audit-logs?limit=5')
  result.permissionProbes.publisherAudit = {
    status: publisherAudit.status,
    total: publisherAudit.body?.totalDocs ?? null,
  }

  // ------------------------------------------------------------- public entry
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await pageFor(context)
    attachProblemLogger(page, 'contact')
    await page.goto(`${BASE}/contact`, { waitUntil: 'networkidle' })
    const staffLink = page.getByRole('link', { name: /staff login/i }).first()
    result.publicEntry.staffLogin = {
      count: await page.getByRole('link', { name: /staff login/i }).count(),
      href: await staffLink.getAttribute('href').catch(() => null),
      visible: await staffLink.isVisible().catch(() => false),
    }
    await shot(page, '20-contact-staff-login-desktop', { fullPage: true })

    const mobile = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    })
    const mobilePage = await pageFor(mobile)
    await mobilePage.goto(`${BASE}/contact`, { waitUntil: 'networkidle' })
    await shot(mobilePage, '21-contact-staff-login-mobile', { fullPage: true })
    result.publicEntry.mobileStaffLoginVisible = await mobilePage
      .getByRole('link', { name: /staff login/i })
      .first()
      .isVisible()
      .catch(() => false)
    await mobile.close()

    await staffLink.click()
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1200)
    result.publicEntry.afterStaffLoginClick = {
      url: page.url(),
      hasEmailField: (await page.locator('input[name=email]').count()) > 0,
    }
    await shot(page, '22-staff-login-destination')

    // Already authenticated: open Staff Login again.
    await page.locator('input[name=email]').fill(accounts.admin)
    await page.locator('input[name=password]').fill(PASSWORD)
    await page.locator('button[type=submit]').click()
    await page.waitForURL((url) => !url.pathname.includes('/admin/login'), { timeout: 120000 })
    await page.goto(`${BASE}/contact`, { waitUntil: 'networkidle' })
    await page
      .getByRole('link', { name: /staff login/i })
      .first()
      .click()
    await page.waitForTimeout(1500)
    result.publicEntry.authenticatedStaffLogin = { url: page.url() }
    await context.close()
  }

  // --------------------------------------------------------------- public gallery
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await pageFor(context)
    attachProblemLogger(page, 'gallery')
    await page.goto(`${BASE}/gallery`, { waitUntil: 'networkidle' })
    result.gallery.index = {
      cards: await page.locator('.drive-album-card').count(),
      titles: await page
        .locator('.drive-album-card')
        .evaluateAll((nodes) =>
          nodes.map((node) => (node.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 120)),
        ),
      filters: await page
        .locator('[data-filter], .gallery-filter-btn, .filter-btn')
        .evaluateAll((nodes) =>
          nodes.map((node) => (node.textContent || '').replace(/\s+/g, ' ').trim()),
        ),
    }
    await shot(page, '23-public-gallery-desktop', { fullPage: true })

    const card = page.locator('.drive-album-card').first()
    if (await card.count()) {
      await card.click()
      await page.waitForLoadState('networkidle')
      result.gallery.detail = {
        url: page.url(),
        images: await page.locator('main img').count(),
        videos: await page.locator('main video').count(),
      }
      await shot(page, '24-public-gallery-album', { fullPage: true })
    }
    await context.close()
  }
} finally {
  await browser.close()
}

fs.writeFileSync(path.join(OUT, 'admin-walkthrough.json'), JSON.stringify(result, null, 2))
console.log(
  JSON.stringify(
    {
      screenshots: fs.readdirSync(SHOTS).length,
      roles: Object.keys(result.roles),
      probes: Object.keys(result.permissionProbes),
      consoleProblems: result.consoleProblems.length,
    },
    null,
    2,
  ),
)
