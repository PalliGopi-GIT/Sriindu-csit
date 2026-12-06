/**
 * R1 parity harness: captures the legacy document and the upgraded Next.js
 * route for every legacy view at desktop, tablet and mobile widths, then
 * reports height deltas and a coarse pixel difference.
 *
 * Usage:
 *   node scripts/parity/capture-parity.mjs [--upgraded=http://localhost:3001]
 *
 * Output: docs/audit/parity-r1/
 */
import { chromium } from '@playwright/test'
import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { pathToFileURL } from 'node:url'

const args = Object.fromEntries(
  process.argv
    .slice(2)
    .filter((arg) => arg.startsWith('--'))
    .map((arg) => {
      const [key, value = 'true'] = arg.replace(/^--/, '').split('=')
      return [key, value]
    }),
)

const UPGRADED = args.upgraded || 'http://localhost:3001'
const OUT = path.resolve(args.output || 'docs/audit/parity-r1')
const LEGACY_FILE = pathToFileURL(path.resolve('legacy/index.html')).href

const viewports = [
  ['desktop', { width: 1440, height: 900 }],
  ['tablet', { width: 834, height: 1112 }],
  ['mobile', { width: 390, height: 844 }],
]

const views = [
  ['home', '/', '/#/'],
  ['objectives', '/objectives', '/#/objectives'],
  ['academic-calendar', '/academics/calendar', '/#/academic-calendar'],
  ['laboratories', '/infrastructure/laboratories', '/#/laboratories'],
  ['classrooms', '/infrastructure/classrooms', '/#/classrooms'],
  ['library', '/infrastructure/library', '/#/library'],
  ['seminar-hall', '/infrastructure/seminar-hall', '/#/seminar-hall'],
  ['faculty', '/faculty', '/#/faculty'],
  ['technical-staff', '/faculty/technical-staff', '/#/technical-staff'],
  ['gallery', '/gallery', '/#/gallery'],
  ['placements', '/placements', '/#/placements'],
  ['notes', '/resources', '/#/notes'],
  ['igris', '/igris', '/#/igris'],
  ['placement-guide', '/placement-guide', '/#/placement-guide'],
  ['contact', '/contact', '/#/contact'],
]

async function settle(page) {
  await page.waitForLoadState('networkidle').catch(() => undefined)
  await page.evaluate(async () => {
    const step = Math.max(320, Math.floor(window.innerHeight * 0.8))
    const max = document.body.scrollHeight
    for (let y = 0; y < max; y += step) {
      window.scrollTo(0, y)
      await new Promise((resolve) => setTimeout(resolve, 60))
    }
    window.scrollTo(0, 0)
    // Freeze the hero on its first slide so the comparison is stable.
    document.querySelectorAll('.hero-slide').forEach((slide, index) => {
      slide.classList.toggle('active', index === 0)
    })
    document.querySelectorAll('.reveal-on-scroll').forEach((el) => el.classList.add('is-revealed'))
  })
  await page.waitForTimeout(1800)
}

async function shoot(page, file) {
  await page.screenshot({ path: file, fullPage: true })
}

async function diff(legacyFile, upgradedFile) {
  const legacy = sharp(legacyFile)
  const upgraded = sharp(upgradedFile)
  const [a, b] = await Promise.all([legacy.metadata(), upgraded.metadata()])
  const width = 360
  const height = Math.max(
    Math.round((a.height / a.width) * width),
    Math.round((b.height / b.width) * width),
  )
  const toRaw = async (file) => {
    const { data } = await sharp(file)
      .resize({ width, height, fit: 'contain', background: '#ffffff' })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true })
    return data
  }
  const [ra, rb] = await Promise.all([toRaw(legacyFile), toRaw(upgradedFile)])
  let total = 0
  for (let i = 0; i < ra.length; i += 1) total += Math.abs(ra[i] - rb[i])
  return {
    legacy: { width: a.width, height: a.height },
    upgraded: { width: b.width, height: b.height },
    heightDelta: b.height - a.height,
    meanPixelDelta: Number((total / ra.length).toFixed(2)),
  }
}

async function main() {
  await fs.mkdir(OUT, { recursive: true })
  const browser = await chromium.launch()
  const report = []

  for (const [viewportName, viewport] of viewports) {
    for (const [name, upgradedPath, legacyHash] of views) {
      const context = await browser.newContext({ viewport, deviceScaleFactor: 1 })
      const page = await context.newPage()
      const problems = []
      // Media elements abort their in-flight range request whenever the
      // carousel advances or the page scrolls. The legacy site does the same,
      // so it is not a defect; record it separately instead of as a failure.
      const abortedMedia = []
      page.on('console', (message) => {
        if (message.type() === 'error') problems.push(`console: ${message.text()}`)
      })
      page.on('requestfailed', (request) => {
        const error = request.failure()?.errorText ?? ''
        const isMedia = request.resourceType() === 'media' || /\.(mp4|webm|m4v)(\?|$)/i.test(request.url())
        if (isMedia && error === 'net::ERR_ABORTED') {
          abortedMedia.push(request.url())
          return
        }
        problems.push(`requestfailed: ${request.url()} (${error})`)
      })
      page.on('response', (response) => {
        if (response.status() >= 400) problems.push(`http ${response.status()}: ${response.url()}`)
      })

      const legacyFile = path.join(args.reference || OUT, `${viewportName}-${name}-legacy.png`)
      const upgradedFile = path.join(OUT, `${viewportName}-${name}-upgraded.png`)

      page.setDefaultNavigationTimeout(90_000)
      if (!args.reference) {
        await page.goto(`${LEGACY_FILE}${legacyHash.replace(/^\//, '')}`, { waitUntil: 'load' })
        await settle(page)
        await shoot(page, legacyFile)
      }
      const legacyProblems = problems.slice(0, 8)
      problems.length = 0
      abortedMedia.length = 0

      await page.goto(`${UPGRADED}${upgradedPath}`, { waitUntil: 'load' })
      await settle(page)
      await shoot(page, upgradedFile)
      const upgradedProblems = problems.slice(0, 8)
      const upgradedAbortedMedia = abortedMedia.slice()

      const metrics = await diff(legacyFile, upgradedFile)
      report.push({
        viewport: viewportName,
        view: name,
        ...metrics,
        legacyProblems,
        upgradedProblems,
        upgradedAbortedMedia,
      })
      console.log(
        `${viewportName.padEnd(7)} ${name.padEnd(18)} height ${String(metrics.legacy.height).padStart(5)} -> ${String(
          metrics.upgraded.height,
        ).padStart(5)} (${metrics.heightDelta >= 0 ? '+' : ''}${metrics.heightDelta})  pixel Δ ${metrics.meanPixelDelta}`,
      )

      await context.close()
    }
  }

  await browser.close()
  await fs.writeFile(path.join(OUT, 'summary.json'), JSON.stringify(report, null, 2))
  console.log(`\nWrote ${path.relative(process.cwd(), OUT)}/summary.json`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
