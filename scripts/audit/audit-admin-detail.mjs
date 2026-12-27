/**
 * Second-pass audit evidence: admin detail screens, field inventory, preview,
 * media upload affordances and account states.
 *
 * Read-only except for one synthetic disabled account, which is created and
 * deleted through the admin API to prove disabled-account login behaviour.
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
  users: [],
  album: {},
  fields: {},
  media: {},
  preview: {},
  forgot: {},
  disabledAccount: {},
  publicAlbum: {},
  mobile: {},
  notes: [],
}

async function login(email, password = PASSWORD) {
  const response = await fetch(`${BASE}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  const body = await response.json().catch(() => null)
  return { status: response.status, body }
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
    body = text.slice(0, 300)
  }
  return { status: response.status, body }
}

const adminLogin = await login('wp2.admin@example.test')
const adminToken = adminLogin.body.token

const users = await api(adminToken, '/api/users?limit=50&depth=0')
result.users = (users.body.docs || []).map((user) => ({
  id: user.id,
  email: user.email,
  role: user.role,
  status: user.status,
}))

const albums = await api(adminToken, '/api/gallery-albums?limit=20&depth=2&draft=true')
const album = albums.body.docs?.[0]
result.album = album
  ? {
      id: album.id,
      title: album.title,
      slug: album.slug,
      workflowStatus: album.workflowStatus,
      academicYear: album.academicYear,
      category: album.category,
      items: album.items?.length ?? 0,
      videos: album.videos?.length ?? 0,
      cover: album.cover?.filename ?? null,
    }
  : null

// A synthetic disabled account, removed at the end.
const disabledEmail = `audit.disabled.${Date.now()}@example.test`
const disabledCreate = await api(adminToken, '/api/users', {
  method: 'POST',
  body: JSON.stringify({
    name: 'Audit Disabled Account (synthetic)',
    email: disabledEmail,
    password: 'Synthetic-audit-password-1',
    role: 'faculty',
    status: 'disabled',
  }),
})
const disabledId = disabledCreate.body?.doc?.id
result.disabledAccount.create = { status: disabledCreate.status, id: disabledId ?? null }
if (disabledId) {
  const attempt = await login(disabledEmail, 'Synthetic-audit-password-1')
  result.disabledAccount.login = {
    status: attempt.status,
    message: attempt.body?.errors?.[0]?.message ?? attempt.body?.message ?? null,
  }
  const cleanup = await api(adminToken, `/api/users/${disabledId}`, { method: 'DELETE' })
  result.disabledAccount.cleanup = { status: cleanup.status }
}

const browser = await chromium.launch()
const NAV = 180_000

async function pageFor(context) {
  const page = await context.newPage()
  page.setDefaultTimeout(NAV)
  page.setDefaultNavigationTimeout(NAV)
  return page
}

async function shot(page, name, fullPage = false) {
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage })
}

async function uiLogin(page, email) {
  await page.goto(`${BASE}/admin/login`, { waitUntil: 'domcontentloaded' })
  await page.locator('input[name=email]').waitFor({ state: 'visible' })
  await page.locator('input[name=email]').fill(email)
  await page.locator('input[name=password]').fill(PASSWORD)
  await page.locator('button[type=submit]').click()
  await page.waitForURL((url) => !url.pathname.includes('/admin/login'))
  await page.waitForLoadState('networkidle').catch(() => {})
}

async function fieldInventory(page) {
  return page.evaluate(() => {
    const labelFor = (input) => {
      const id = input.getAttribute('id')
      if (id) {
        const label = document.querySelector(`label[for="${CSS.escape(id)}"]`)
        if (label) return (label.textContent || '').replace(/\s+/g, ' ').trim()
      }
      const wrapper = input.closest('.field-type, .field, .array-field, .relationship-field')
      const label = wrapper?.querySelector('label, .field-label')
      return label ? (label.textContent || '').replace(/\s+/g, ' ').trim() : null
    }
    return [...document.querySelectorAll('input, select, textarea')]
      .filter((node) => node.type !== 'hidden')
      .map((node) => ({
        tag: node.tagName.toLowerCase(),
        type: node.getAttribute('type'),
        name: node.getAttribute('name'),
        label: labelFor(node),
        required: node.hasAttribute('required') || node.getAttribute('aria-required') === 'true',
        disabled: node.hasAttribute('disabled') || node.getAttribute('aria-disabled') === 'true',
        options:
          node.tagName === 'SELECT'
            ? [...node.options].map((option) => ({
                value: option.value,
                text: option.textContent?.trim(),
              }))
            : undefined,
      }))
  })
}

try {
  // ------------------------------------------------------------- admin detail
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
    const page = await pageFor(context)
    await uiLogin(page, 'wp2.admin@example.test')

    // Expand the sidebar and record its groups.
    const menuButton = page
      .locator('button[aria-label*="Menu" i], button[aria-label*="menu" i]')
      .first()
    if (await menuButton.count()) {
      await menuButton.click()
      await page.waitForTimeout(800)
    }
    await shot(page, '30-admin-sidebar-open')
    result.sidebar = await page.evaluate(() => {
      const nav = document.querySelector('aside, nav')
      if (!nav) return null
      return {
        text: (nav.textContent || '').replace(/\s+/g, ' ').trim(),
        links: [...nav.querySelectorAll('a')].map((a) => ({
          text: (a.textContent || '').replace(/\s+/g, ' ').trim(),
          href: a.getAttribute('href'),
        })),
      }
    })

    if (result.album?.id) {
      await page.goto(`${BASE}/admin/collections/gallery-albums/${result.album.id}`, {
        waitUntil: 'domcontentloaded',
      })
      await page.waitForTimeout(2000)
      await shot(page, '31-admin-album-edit-full', true)
      result.fields.galleryAlbum = await fieldInventory(page)

      const workflow = page.locator('.csit-workflow')
      result.workflow = {
        present: (await workflow.count()) > 0,
        text: await workflow.innerText().catch(() => null),
        buttons: await workflow
          .locator('button, a')
          .evaluateAll((nodes) =>
            nodes.map((node) => ({
              text: (node.textContent || '').replace(/\s+/g, ' ').trim(),
              disabled: node.hasAttribute('disabled'),
              href: node.getAttribute('href'),
            })),
          )
          .catch(() => []),
      }
      await shot(page, '32-admin-album-workflow')

      // Open the relationship picker for one photo row without saving.
      const addItem = page.getByRole('button', { name: /add item/i }).first()
      if (await addItem.count()) {
        await addItem.click()
        await page.waitForTimeout(1200)
        await shot(page, '33-admin-album-add-photo-picker', true)
        result.album.addPhotoPicker = {
          text: (await page.locator('body').innerText()).slice(-1500),
        }
        await page.keyboard.press('Escape')
      } else {
        result.notes.push('No "Add Item" button found on the album edit screen.')
      }

      // Staff preview of the same album.
      await page.goto(`${BASE}/preview/gallery-albums/${result.album.id}`, {
        waitUntil: 'domcontentloaded',
      })
      await page.waitForTimeout(1200)
      result.preview = {
        url: page.url(),
        heading: await page
          .locator('h1')
          .first()
          .textContent()
          .catch(() => null),
        text: (await page.locator('body').innerText()).slice(0, 1200),
        images: await page.locator('img').count(),
      }
      await shot(page, '34-admin-staff-preview', true)
    }

    // Media create: bulk-upload affordances.
    await page.goto(`${BASE}/admin/collections/media/create`, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1800)
    result.media = await page.evaluate(() => {
      const input = document.querySelector('input[type=file]')
      return {
        fileInput: input
          ? {
              multiple: input.hasAttribute('multiple'),
              accept: input.getAttribute('accept'),
              capture: input.getAttribute('capture'),
            }
          : null,
        bodyText: (document.body.innerText || '').slice(0, 1500),
      }
    })
    result.fields.media = await fieldInventory(page)
    await shot(page, '35-admin-media-create', true)

    // User create: role and status controls.
    await page.goto(`${BASE}/admin/collections/users/create`, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    result.fields.user = await fieldInventory(page)
    await shot(page, '36-admin-user-create', true)

    // Site settings.
    await page.goto(`${BASE}/admin/globals/site-settings`, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    result.fields.siteSettings = await fieldInventory(page)
    await shot(page, '37-admin-site-settings', true)

    // Audit log list and one entry.
    await page.goto(`${BASE}/admin/collections/audit-logs`, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    result.audit = {
      text: (await page.locator('body').innerText()).slice(0, 1200),
      rows: await page.locator('table tbody tr').count(),
    }
    await shot(page, '38-admin-audit-logs')
    const firstLog = page.locator('table tbody tr a').first()
    if (await firstLog.count()) {
      await firstLog.click()
      await page.waitForLoadState('domcontentloaded')
      await page.waitForTimeout(1200)
      result.audit.entryText = (await page.locator('body').innerText()).slice(0, 1200)
      await shot(page, '39-admin-audit-entry', true)
    }

    // Forgot password.
    await page.goto(`${BASE}/admin/forgot`, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1000)
    result.forgot.page = (await page.locator('body').innerText()).slice(0, 800)
    await shot(page, '40-admin-forgot-password')
    await page
      .locator('input[name=email]')
      .fill('wp2.admin@example.test')
      .catch(() => {})
    await page
      .locator('button[type=submit]')
      .click()
      .catch(() => {})
    await page.waitForTimeout(1500)
    result.forgot.afterSubmit = (await page.locator('body').innerText()).slice(0, 800)
    await shot(page, '41-admin-forgot-password-submitted')

    await context.close()
  }

  // ------------------------------------------------------ editor/faculty views
  for (const [role, email] of [
    ['editor', 'wp2.editor@example.test'],
    ['faculty', 'wp2.faculty@example.test'],
    ['publisher', 'wp2.publisher@example.test'],
  ]) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
    const page = await pageFor(context)
    await uiLogin(page, email)
    if (result.album?.id) {
      await page.goto(`${BASE}/admin/collections/gallery-albums/${result.album.id}`, {
        waitUntil: 'domcontentloaded',
      })
      await page.waitForTimeout(1800)
      const entry = {
        url: page.url(),
        workflowText: await page
          .locator('.csit-workflow')
          .innerText()
          .catch(() => null),
        workflowButtons: await page
          .locator('.csit-workflow button, .csit-workflow a')
          .evaluateAll((nodes) =>
            nodes.map((node) => ({
              text: (node.textContent || '').replace(/\s+/g, ' ').trim(),
              disabled: node.hasAttribute('disabled'),
              href: node.getAttribute('href'),
            })),
          )
          .catch(() => []),
        editableFields: await page
          .locator('input:not([disabled]), textarea:not([disabled]), select:not([disabled])')
          .count(),
        saveVisible: await page.getByRole('button', { name: /^save/i }).count(),
        bodyText: (await page.locator('body').innerText()).slice(0, 800),
      }
      result[`${role}Album`] = entry
      await shot(page, `42-${role}-album-edit`, true)
    }
    await context.close()
  }

  // ------------------------------------------------------------------ mobile
  {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    })
    const page = await pageFor(context)
    await uiLogin(page, 'wp2.admin@example.test')
    await shot(page, '43-admin-dashboard-mobile')
    if (result.album?.id) {
      await page.goto(`${BASE}/admin/collections/gallery-albums/${result.album.id}`, {
        waitUntil: 'domcontentloaded',
      })
      await page.waitForTimeout(1500)
      await shot(page, '44-admin-album-edit-mobile', true)
    }
    await context.close()
  }

  // ------------------------------------------------------------ public album
  if (result.album?.slug) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await pageFor(context)
    await page.goto(`${BASE}/gallery/${result.album.slug}`, { waitUntil: 'networkidle' })
    result.publicAlbum = {
      url: page.url(),
      heading: await page
        .locator('h1')
        .first()
        .textContent()
        .catch(() => null),
      images: await page.locator('main img').count(),
      videos: await page.locator('main video').count(),
      text: (await page.locator('body').innerText()).slice(0, 800),
    }
    await shot(page, '45-public-album-detail', true)
    await context.close()
  }
} finally {
  await browser.close()
}

fs.writeFileSync(path.join(OUT, 'admin-detail.json'), JSON.stringify(result, null, 2))
console.log(
  JSON.stringify(
    {
      screenshots: fs.readdirSync(SHOTS).length,
      users: result.users.length,
      album: result.album?.title,
      workflow: result.workflow?.buttons,
      mediaInput: result.media?.fileInput,
      forgot: result.forgot.afterSubmit,
      disabled: result.disabledAccount,
      notes: result.notes,
    },
    null,
    2,
  ),
)
