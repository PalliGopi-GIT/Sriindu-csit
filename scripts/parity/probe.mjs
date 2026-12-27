import { chromium } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import path from 'node:path'

const LEGACY = `${pathToFileURL(path.resolve('legacy/index.html')).href}#/classrooms`
const UPGRADED = 'http://localhost:3001/infrastructure/classrooms'

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })
const page = await context.newPage()

async function probe(url, label) {
  await page.goto(url, { waitUntil: 'load' })
  await page.waitForTimeout(2500)
  const data = await page.evaluate(() => {
    const active = [...document.querySelectorAll('.page-view')].find((el) => el.classList.contains('active-page'))
    const card = active.querySelector('.spec-card-box')
    const walk = (el, depth = 0) => {
      const r = el.getBoundingClientRect()
      const s = getComputedStyle(el)
      const row = {
        depth,
        tag: el.tagName.toLowerCase(),
        cls: el.className,
        h: Math.round(r.height * 100) / 100,
        w: Math.round(r.width * 100) / 100,
        font: `${s.fontSize}/${s.lineHeight} ${s.fontWeight} ${s.fontFamily.split(',')[0]}`,
        margin: s.margin,
        padding: s.padding,
        display: s.display,
      }
      const children = depth < 4 ? [...el.children].map((child) => walk(child, depth + 1)) : []
      return { ...row, children }
    }
    return walk(card)
  })
  console.log(label)
  console.log(JSON.stringify(data, null, 2))
}

await probe(LEGACY, 'LEGACY')
await probe(UPGRADED, 'UPGRADED')
await browser.close()
