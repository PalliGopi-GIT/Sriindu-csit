import { chromium } from '@playwright/test'

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const failures = []
page.on('requestfailed', (request) => {
  if (/\.mp4/i.test(request.url())) failures.push(`${request.url()} ${request.failure()?.errorText}`)
})
page.on('response', (response) => {
  if (/\.mp4/i.test(response.url())) console.log('response', response.status(), response.url())
})
await page.goto('http://localhost:3001/gallery', { waitUntil: 'load' })
await page.waitForTimeout(6000)
const videos = await page.evaluate(() =>
  [...document.querySelectorAll('video')].map((video) => ({
    src: video.currentSrc || video.src,
    readyState: video.readyState,
    networkState: video.networkState,
    error: video.error ? `${video.error.code}: ${video.error.message}` : null,
    paused: video.paused,
    preload: video.preload,
  })),
)
console.log(JSON.stringify(videos, null, 2))
console.log('failures', failures)
await browser.close()
