import { chromium } from '@playwright/test'

const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
const page = await ctx.newPage()
const failed = []
page.on('requestfailed', (r) => failed.push(r.url().slice(0, 80)))

await page.goto('http://localhost:3000/placement-guide', { waitUntil: 'networkidle' })
await page.waitForTimeout(1500)

const logos = await page.locator('img.resource-logo').evaluateAll((els) =>
  els.map((el) => ({
    src: (el.currentSrc || el.src).split('/').pop(),
    loaded: el.complete && el.naturalWidth > 0,
    w: el.naturalWidth,
    h: el.naturalHeight,
  })),
)
console.log('logos:', JSON.stringify(logos, null, 1))
console.log('failed requests:', JSON.stringify(failed))
console.log(
  'all logos loaded:',
  logos.every((l) => l.loaded),
)

const aix = page.locator('img[alt="Aixploria"]')
const box = await aix.boundingBox()
console.log('aixploria box:', JSON.stringify(box))
await page.screenshot({
  path: 'test-results/placement-guide-logos.png',
  clip: { x: 0, y: 0, width: 1440, height: 1000 },
})
await browser.close()
