import { chromium } from '@playwright/test'
import { statSync } from 'node:fs'

const files = [
  '/Assets/Gallery/Traditional day Video-1.mp4',
  '/Assets/Gallery/Traditional day Video-2.mp4',
  '/Assets/Gallery/Certificate Presentation.mp4',
]

for (const f of files) {
  const url = 'http://localhost:3000' + encodeURI(f)
  const res = await fetch(url, { headers: { Range: 'bytes=0-1023' } })
  const buf = Buffer.from(await res.arrayBuffer())
  console.log('\n' + f)
  console.log('  status', res.status, 'content-type', res.headers.get('content-type'))
  console.log(
    '  accept-ranges',
    res.headers.get('accept-ranges'),
    'content-range',
    res.headers.get('content-range'),
  )
  console.log('  content-length', res.headers.get('content-length'))
  // ISO base media: bytes 4..8 must be "ftyp"
  console.log('  ftyp at offset 4:', buf.toString('ascii', 4, 8))
  console.log('  brand:', JSON.stringify(buf.toString('ascii', 8, 12)))
  console.log('  mdat present:', buf.includes(Buffer.from('mdat')))
}

const browser = await chromium.launch()
const ctx = await browser.newContext()
const page = await ctx.newPage()
await page.goto('http://localhost:3000/gallery')
await page.waitForTimeout(2500)

// The legacy gallery carousel mounts <video> elements directly.
const count = await page.locator('video').count()
console.log('\nvideo elements on /gallery:', count)
for (let i = 0; i < count; i++) {
  const v = page.locator('video').nth(i)
  const src = await v.locator('source').getAttribute('src')
  const info = await v.evaluate(async (el) => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms))
    if (el.readyState < 1)
      await Promise.race([
        wait(6000),
        new Promise((r) => el.addEventListener('loadedmetadata', r, { once: true })),
      ])
    el.muted = true
    const played = await el
      .play()
      .then(() => true)
      .catch(() => false)
    await wait(700)
    return {
      readyState: el.readyState,
      duration: Number.isFinite(el.duration) ? Math.round(el.duration * 10) / 10 : null,
      videoWidth: el.videoWidth,
      videoHeight: el.videoHeight,
      played,
      currentTime: Math.round(el.currentTime * 100) / 100,
      error: el.error ? el.error.code + ':' + el.error.message : null,
      networkState: el.networkState,
    }
  })
  console.log('  [' + i + ']', src, JSON.stringify(info))
}
await browser.close()

// Local file sanity: compare served size with disk size.
for (const f of files) {
  const local = 'public' + f
  console.log('disk', f, statSync(local).size)
}
