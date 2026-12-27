/**
 * Read-only page-weight probe for the audit.
 * Visits a route in Chromium with a cold context, counts every response body
 * size and reports the total transferred bytes and media bytes.
 */
import { chromium } from '@playwright/test'
import { writeFile } from 'node:fs/promises'

const base = process.env.AUDIT_BASE ?? 'http://localhost:3001'
const routes = process.argv.slice(2)
const targets = routes.length ? routes : ['/', '/gallery', '/faculty', '/announcements']

const browser = await chromium.launch()
const results = []

for (const route of targets) {
  const context = await browser.newContext()
  const page = await context.newPage()
  const responses = []
  page.on('response', async (response) => {
    try {
      const body = await response.body()
      responses.push({
        url: response.url(),
        status: response.status(),
        type: response.request().resourceType(),
        bytes: body.length,
      })
    } catch {
      // Redirects and aborted media range requests have no readable body.
    }
  })
  await page.goto(base + route, { waitUntil: 'load' })
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(1500)
  const total = responses.reduce((sum, item) => sum + item.bytes, 0)
  const media = responses.filter((item) => item.type === 'media')
  const images = responses.filter((item) => item.type === 'image')
  results.push({
    route,
    totalBytes: total,
    totalKiB: Math.round(total / 1024),
    requests: responses.length,
    imageBytes: images.reduce((sum, item) => sum + item.bytes, 0),
    mediaBytes: media.reduce((sum, item) => sum + item.bytes, 0),
    mediaRequests: media.length,
    largest: responses
      .slice()
      .sort((a, b) => b.bytes - a.bytes)
      .slice(0, 8)
      .map((item) => ({
        url: new URL(item.url).pathname,
        type: item.type,
        KiB: Math.round(item.bytes / 1024),
      })),
  })
  await context.close()
}

await browser.close()
const out = { generatedAt: new Date().toISOString(), base, results }
await writeFile('docs/audit/final-evidence/page-weight.json', JSON.stringify(out, null, 2))
console.log(JSON.stringify(out, null, 2))
