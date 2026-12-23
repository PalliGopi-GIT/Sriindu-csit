/**
 * Element-level parity probe: walks the active legacy view and the matching
 * upgraded route in the same order and reports geometry differences.
 *
 *   node scripts/parity/probe-diff.mjs [desktop|tablet|mobile] view...
 */
import { chromium } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import path from 'node:path'

const viewports = {
  desktop: { width: 1440, height: 900 },
  tablet: { width: 834, height: 1112 },
  mobile: { width: 390, height: 844 },
}

const routes = {
  home: ['/#/', '/'],
  objectives: ['/#/objectives', '/objectives'],
  'academic-calendar': ['/#/academic-calendar', '/academics/calendar'],
  laboratories: ['/#/laboratories', '/infrastructure/laboratories'],
  classrooms: ['/#/classrooms', '/infrastructure/classrooms'],
  library: ['/#/library', '/infrastructure/library'],
  'seminar-hall': ['/#/seminar-hall', '/infrastructure/seminar-hall'],
  faculty: ['/#/faculty', '/faculty'],
  'technical-staff': ['/#/technical-staff', '/faculty/technical-staff'],
  gallery: ['/#/gallery', '/gallery'],
  placements: ['/#/placements', '/placements'],
  notes: ['/#/notes', '/resources'],
  igris: ['/#/igris', '/igris'],
  'placement-guide': ['/#/placement-guide', '/placement-guide'],
  contact: ['/#/contact', '/contact'],
}

const viewportName = process.argv[2] || 'desktop'
const viewNames = process.argv.slice(3).length ? process.argv.slice(3) : Object.keys(routes)
const viewport = viewports[viewportName]
const LEGACY = pathToFileURL(path.resolve('legacy/index.html')).href
const UPGRADED = 'http://localhost:3001'

const browser = await chromium.launch()

async function snapshot(page, url) {
  await page.goto(url, { waitUntil: 'load' })
  await page.waitForTimeout(1200)
  return page.evaluate(() => {
    const active = [...document.querySelectorAll('.page-view')].find((el) => el.classList.contains('active-page'))
    if (!active) return { error: 'no active page', items: [] }
    const items = []
    const walk = (el, path) => {
      const r = el.getBoundingClientRect()
      const s = getComputedStyle(el)
      items.push({
        path,
        tag: el.tagName.toLowerCase(),
        cls: typeof el.className === 'string' ? el.className : '',
        y: Math.round((r.y + window.scrollY) * 10) / 10,
        w: Math.round(r.width * 10) / 10,
        h: Math.round(r.height * 10) / 10,
        fs: s.fontSize,
        lh: s.lineHeight,
        text: (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 48),
      })
      ;[...el.children].forEach((child, index) => walk(child, `${path}.${index}`))
    }
    walk(active, 'root')
    return { items }
  })
}

for (const view of viewNames) {
  const [legacyHash, upgradedPath] = routes[view]
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 })
  const page = await context.newPage()
  const legacy = await snapshot(page, `${LEGACY}${legacyHash.replace(/^\//, '')}`)
  const upgraded = await snapshot(page, `${UPGRADED}${upgradedPath}`)

  const byPath = new Map(upgraded.items.map((item) => [item.path, item]))
  const diffs = []
  for (const item of legacy.items) {
    const other = byPath.get(item.path)
    if (!other) {
      diffs.push({ ...item, missing: true })
      continue
    }
    const dy = Math.abs(other.y - item.y)
    const dh = Math.abs(other.h - item.h)
    const dw = Math.abs(other.w - item.w)
    const df = other.fs !== item.fs || other.lh !== item.lh
    if (dy > 1 || dh > 1 || dw > 1 || df) {
      diffs.push({
        path: item.path,
        tag: item.tag,
        cls: item.cls.slice(0, 40),
        text: item.text,
        legacy: { y: item.y, w: item.w, h: item.h, fs: item.fs, lh: item.lh },
        upgraded: { y: other.y, w: other.w, h: other.h, fs: other.fs, lh: other.lh },
      })
    }
  }
  const missing = upgraded.items.filter((item) => !legacy.items.some((legacyItem) => legacyItem.path === item.path))

  diffs.sort((a, b) => Math.abs((b.upgraded?.h ?? 0) - (b.legacy?.h ?? 0)) - Math.abs((a.upgraded?.h ?? 0) - (a.legacy?.h ?? 0)))
  console.log(`\n=== ${viewportName} ${view}: ${diffs.length} geometry diffs, ${missing.length} extra upgraded nodes`)
  for (const diff of diffs.slice(0, 14)) {
    if (diff.missing) {
      console.log(`  MISSING ${diff.path} ${diff.tag}.${diff.cls} "${diff.text}"`)
      continue
    }
    const dy = diff.upgraded.y - diff.legacy.y
    const dh = diff.upgraded.h - diff.legacy.h
    console.log(
      `  ${diff.path} ${diff.tag}.${diff.cls} "${diff.text}" y${dy >= 0 ? '+' : ''}${dy.toFixed(1)} h${dh >= 0 ? '+' : ''}${dh.toFixed(1)} fs ${diff.legacy.fs}->${diff.upgraded.fs} lh ${diff.legacy.lh}->${diff.upgraded.lh}`,
    )
  }
  for (const item of missing.slice(0, 6)) {
    console.log(`  EXTRA ${item.path} ${item.tag}.${item.cls.slice(0, 40)} "${item.text}"`)
  }
  await context.close()
}

await browser.close()
