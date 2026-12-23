import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from '@playwright/test'

const BASE = process.env.AUDIT_BASE_URL || 'http://localhost:3001'
const SHOTS = path.resolve('docs/audit/final-evidence/screenshots')
const PASSWORD = process.env.SEED_PASSWORD
const out = {}

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
const page = await context.newPage()
page.setDefaultTimeout(180000)
page.setDefaultNavigationTimeout(180000)

await page.goto(`${BASE}/admin/login`, { waitUntil: 'domcontentloaded' })
await page.locator('input[name=email]').fill('wp2.admin@example.test')
await page.locator('input[name=password]').fill(PASSWORD)
await page.locator('button[type=submit]').click()
await page.waitForURL((url) => !url.pathname.includes('/admin/login'))

// Media list: every button/link and the bulk-upload affordance.
await page.goto(`${BASE}/admin/collections/media`, { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(1800)
out.mediaList = await page.evaluate(() => ({
  buttons: [...document.querySelectorAll('button')].map((node) => ({
    text: (node.textContent || '').replace(/\s+/g, ' ').trim(),
    aria: node.getAttribute('aria-label'),
  })),
  links: [...document.querySelectorAll('a')].map((node) => ({
    text: (node.textContent || '').replace(/\s+/g, ' ').trim(),
    href: node.getAttribute('href'),
  })),
  fileInputs: [...document.querySelectorAll('input[type=file]')].map((input) => ({
    multiple: input.hasAttribute('multiple'),
    accept: input.getAttribute('accept'),
  })),
  text: (document.body.innerText || '').slice(0, 1200),
}))
await page.screenshot({ path: path.join(SHOTS, '46-admin-media-list.png'), fullPage: true })

const bulk = page.getByRole('button', { name: /bulk upload/i }).first()
if (await bulk.count()) {
  await bulk.click()
  await page.waitForTimeout(1200)
  out.afterBulkClick = await page.evaluate(() => ({
    fileInputs: [...document.querySelectorAll('input[type=file]')].map((input) => ({
      multiple: input.hasAttribute('multiple'),
      accept: input.getAttribute('accept'),
    })),
    dialogText: (document.querySelector('[role=dialog]')?.textContent || '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 600),
    text: (document.body.innerText || '').slice(-800),
  }))
  await page.screenshot({
    path: path.join(SHOTS, '47-admin-media-bulk-upload.png'),
    fullPage: true,
  })
  await page.keyboard.press('Escape')
} else {
  out.afterBulkClick = { found: false }
}

// Logged-out forgot password.
const anon = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const anonPage = await anon.newPage()
anonPage.setDefaultNavigationTimeout(180000)
await anonPage.goto(`${BASE}/admin/forgot`, { waitUntil: 'domcontentloaded' })
await anonPage.waitForTimeout(1000)
out.forgotPage = (await anonPage.locator('body').innerText()).slice(0, 600)
await anonPage.screenshot({ path: path.join(SHOTS, '48-forgot-password-logged-out.png') })
const email = anonPage.locator('input[name=email]')
if (await email.count()) {
  await email.fill('wp2.admin@example.test')
  await anonPage.locator('button[type=submit]').click()
  await anonPage.waitForTimeout(2500)
  out.forgotAfterSubmit = (await anonPage.locator('body').innerText()).slice(0, 800)
  await anonPage.screenshot({ path: path.join(SHOTS, '49-forgot-password-submitted.png') })
}
await anon.close()

fs.writeFileSync(
  path.resolve('docs/audit/final-evidence/media-bulk-probe.json'),
  JSON.stringify(out, null, 2),
)
console.log(JSON.stringify(out, null, 2))
await browser.close()
