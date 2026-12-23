import { chromium } from '@playwright/test'

const browser = await chromium.launch()
for (const [label, url] of [
  ['legacy', 'http://localhost:3100/#/'],
  ['upgraded', 'http://localhost:3001/'],
]) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.goto(url, { waitUntil: 'load' })
  await page.waitForTimeout(1500)
  await page.evaluate(() => {
    const hero = document.querySelector('.hero-wrapper')
    window.__heroEvents = []
    for (const type of ['mouseenter', 'mouseleave', 'mouseover', 'mouseout']) {
      hero.addEventListener(type, () => window.__heroEvents.push(type))
    }
  })
  const before = await page.locator('.hero-slide.active').getAttribute('alt')
  await page.locator('.hero-wrapper').hover()
  await page.waitForTimeout(1000)
  const state = await page.evaluate(() => ({
    hover: document.querySelector('.hero-wrapper').matches(':hover'),
    events: window.__heroEvents,
  }))
  const afterHover = await page.locator('.hero-slide.active').getAttribute('alt')
  await page.waitForTimeout(5600)
  const afterWait = await page.locator('.hero-slide.active').getAttribute('alt')
  console.log(label, { before, afterHover, afterWait, ...state })
  await page.close()
}
await browser.close()
