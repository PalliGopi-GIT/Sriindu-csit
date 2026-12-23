/**
 * R1 interaction parity: drives the legacy reference and the upgraded routes
 * through the same user actions and compares the observable outcomes.
 *
 *   node scripts/parity/interactions-parity.mjs
 *
 * Legacy is served by scripts/parity/serve-legacy.mjs on :3100; the upgraded
 * app is expected on :3001 (npm run dev). Read-only: no data is changed.
 */
import { chromium } from '@playwright/test'
import fs from 'node:fs/promises'
import path from 'node:path'

const LEGACY = process.env.PARITY_LEGACY || 'http://localhost:3100'
const UPGRADED = process.env.PARITY_UPGRADED || 'http://localhost:3001'
const OUT = path.resolve(process.env.PARITY_OUTPUT || 'docs/audit/parity-r1')

const browser = await chromium.launch()

const round = (value, digits = 1) => (typeof value === 'number' ? Number(value.toFixed(digits)) : value)

async function setSearch(page, selector, value) {
  await page.locator(selector).evaluate((el, next) => {
    el.value = next
    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: 'a' }))
  }, value)
  await page.waitForTimeout(350)
}

async function activeHeading(page) {
  return page.evaluate(() => {
    const active = [...document.querySelectorAll('.page-view')].find((el) =>
      el.classList.contains('active-page'),
    )
    const heading = active?.querySelector('h1, h2')
    return heading?.textContent?.trim().replace(/\s+/g, ' ') ?? null
  })
}

async function collect(page, legacy) {
  const data = {}
  const base = legacy ? LEGACY : UPGRADED
  const url = (hash, route) => `${base}${legacy ? `/#/${hash}` : route}`
  const go = async (hash, route) => {
    await page.goto(url(hash, route), { waitUntil: 'load' })
    await page.waitForTimeout(1200)
  }

  /* ---------------------------------------------------------------- */
  /* Home: news bar, hero, counters, reveal, desktop nav               */
  /* ---------------------------------------------------------------- */
  await page.context().clearCookies()
  await page.goto(url('', ''), { waitUntil: 'load' })
  await page.evaluate(() => sessionStorage.clear())
  await page.reload({ waitUntil: 'load' })
  await page.waitForTimeout(1400)

  data['news.initialDisplay'] = await page
    .locator('#newsBar')
    .evaluate((el) => getComputedStyle(el).display)
  await page.locator('#newsDismiss').click()
  await page.waitForTimeout(350)
  data['news.displayAfterDismiss'] = await page
    .locator('#newsBar')
    .evaluate((el) => getComputedStyle(el).display)
  data['news.storage'] = await page.evaluate(() =>
    sessionStorage.getItem('csitNewsBarDismissed'),
  )
  await page.reload({ waitUntil: 'load' })
  await page.waitForTimeout(900)
  data['news.displayAfterReload'] = await page
    .locator('#newsBar')
    .evaluate((el) => getComputedStyle(el).display)
  await page.evaluate(() => sessionStorage.clear())
  await page.reload({ waitUntil: 'load' })
  await page.waitForTimeout(1200)

  data['hero.count'] = await page.locator('.hero-slide').count()
  data['hero.initial'] = await page.locator('.hero-slide.active').getAttribute('alt')
  await page.locator('#heroNext').click()
  await page.waitForTimeout(750)
  data['hero.afterNext'] = await page.locator('.hero-slide.active').getAttribute('alt')
  await page.locator('#heroPrev').click()
  await page.waitForTimeout(750)
  data['hero.afterPrev'] = await page.locator('.hero-slide.active').getAttribute('alt')

  await page.mouse.move(10, 10)
  await page.locator('.hero-wrapper').hover()
  await page.waitForTimeout(300)
  const hoverStart = await page.locator('.hero-slide.active').getAttribute('alt')
  await page.waitForTimeout(5600)
  data['hero.pausedOnHover'] =
    (await page.locator('.hero-slide.active').getAttribute('alt')) === hoverStart
  await page.mouse.move(10, 10)

  await page.locator('.stats-banner').scrollIntoViewIfNeeded()
  await page.waitForTimeout(2300)
  data['stats.final'] = await page.locator('.page-view.active-page .count-number').allTextContents()

  data['reveal.total'] = await page.locator('.reveal-on-scroll').count()
  data['reveal.revealed'] = await page.locator('.reveal-on-scroll.is-revealed').count()

  const dropdown = page.locator('.nav-links .dropdown').first()
  await dropdown.hover()
  await page.waitForTimeout(450)
  data['nav.dropdownVisible'] = await dropdown
    .locator('.dropdown-menu')
    .evaluate((el) => {
      const style = getComputedStyle(el)
      return style.visibility !== 'hidden' && Number(style.opacity) > 0.5
    })
  await dropdown.locator('.dropdown-menu a').first().click()
  await page.waitForTimeout(1000)
  data['nav.headingAfterSubmenu'] = await activeHeading(page)
  
  /* ---------------------------------------------------------------- */
  /* Faculty search                                                   */
  /* ---------------------------------------------------------------- */
  await go('faculty', '/faculty')
  data['faculty.cards'] = await page.locator('.page-view.active-page .faculty-card').count()
  await setSearch(page, '#facultySearch', 'Sumanjali')
  data['faculty.visibleSearch'] = await page
    .locator('.page-view.active-page .faculty-card')
    .evaluateAll((cards) => cards.filter((card) => getComputedStyle(card).display !== 'none').length)
  await setSearch(page, '#facultySearch', '')
  data['faculty.visibleCleared'] = await page
    .locator('.page-view.active-page .faculty-card')
    .evaluateAll((cards) => cards.filter((card) => getComputedStyle(card).display !== 'none').length)
  await setSearch(page, '#facultySearch', 'zzzz-no-match')
  data['faculty.noResultsDisplay'] =
    (await page.locator('#facultyNoResults').count()) === 0
      ? null
      : await page
          .locator('#facultyNoResults')
          .evaluate((el) => getComputedStyle(el).display)

  /* ---------------------------------------------------------------- */
  /* Notes accordions + search                                        */
  /* ---------------------------------------------------------------- */
  await go('notes', '/resources')
  data['notes.cards'] = await page.locator('.semester-accordion-card').count()
  data['notes.subjects'] = await page.locator('.subject-row-entry').count()
  const secondPanel = page.locator('.sem-expandable-panel').nth(1)
  data['notes.panelBefore'] = await secondPanel.evaluate((el) => getComputedStyle(el).maxHeight)
  await page.locator('.sem-card-trigger').nth(1).click()
  await page.waitForTimeout(650)
  data['notes.panelAfter'] = await secondPanel.evaluate((el) => getComputedStyle(el).maxHeight)
  data['notes.activeCards'] = await page.locator('.semester-accordion-card.active').count()
  await setSearch(page, '#notesSearch', 'DBMS')
  data['notes.visibleCardsAfterSearch'] = await page
    .locator('.semester-accordion-card')
    .evaluateAll((cards) => cards.filter((card) => getComputedStyle(card).display !== 'none').length)
  data['notes.visibleSubjectsAfterSearch'] = await page
    .locator('.subject-row-entry')
    .evaluateAll((rows) => rows.filter((row) => getComputedStyle(row).display !== 'none').length)
  await setSearch(page, '#notesSearch', '')
  data['notes.visibleCardsCleared'] = await page
    .locator('.semester-accordion-card')
    .evaluateAll((cards) => cards.filter((card) => getComputedStyle(card).display !== 'none').length)

  /* ---------------------------------------------------------------- */
  /* IGRIS subject context + mode + send                              */
  /* ---------------------------------------------------------------- */
  await page.locator('button.chip-link.igris').first().evaluate((el) => el.click())
  await page.waitForTimeout(1100)
    data['igris.badge'] = (await page.locator('#igrisSubjectBadge').textContent())?.trim()
  data['igris.mode'] = (await page.locator('#igrisModeIndicator').textContent())?.trim()
  await page.locator('#igrisModeBtn').click()
  await page.waitForTimeout(400)
  data['igris.modeAfterToggle'] = (await page.locator('#igrisModeIndicator').textContent())?.trim()
  await page.locator('#igrisInput').fill('Explain normalization briefly.')
  await page.locator('#igrisInput').press('Enter')
  await page.waitForTimeout(1200)
  data['igris.userMessages'] = await page.locator('.igris-message.user').count()
  data['igris.assistantMessages'] = await page.locator('.igris-message.assistant').count()
  data['igris.inputCleared'] = (await page.locator('#igrisInput').inputValue()) === ''

  /* ---------------------------------------------------------------- */
  /* Gallery carousel, filters, video controls                        */
  /* ---------------------------------------------------------------- */
  await go('gallery', '/gallery')
  data['gallery.slides'] = await page.locator('.gal-slide').count()
  data['gallery.videos'] = await page.locator('.gal-slide video').count()
  data['gallery.initial'] = await page.locator('.gal-slide.active').getAttribute('alt')
  await page.locator('#galNext').click()
  await page.waitForTimeout(700)
  data['gallery.afterNext'] = await page.locator('.gal-slide.active').getAttribute('alt')
  await page.locator('#galPrev').click()
  await page.waitForTimeout(700)
  data['gallery.afterPrev'] = await page.locator('.gal-slide.active').getAttribute('alt')

  await page.locator('[data-filter="workshops"]').click()
  await page.waitForTimeout(400)
  data['gallery.visibleWorkshops'] = await page
    .locator('.drive-album-card')
    .evaluateAll((cards) => cards.filter((card) => getComputedStyle(card).display !== 'none').length)
  await page.locator('[data-filter="all"]').click()
  await page.waitForTimeout(400)
  data['gallery.visibleAll'] = await page
    .locator('.drive-album-card')
    .evaluateAll((cards) => cards.filter((card) => getComputedStyle(card).display !== 'none').length)

  // Advance until a video slide is active.
  const slideCount = await page.locator('.gal-slide').count()
  for (let attempt = 0; attempt < slideCount; attempt += 1) {
    const hasVideo = await page.locator('.gal-slide.active video').count()
    if (hasVideo) break
    await page.locator('#galNext').click()
    await page.waitForTimeout(450)
  }
  const activeVideo = page.locator('.gal-slide.active video')
  if ((await activeVideo.count()) > 0) {
    await page.waitForTimeout(1200)
    data['video.mutedInitially'] = await activeVideo.evaluate((video) => video.muted)
    data['video.volumeInitially'] = round(
      await activeVideo.evaluate((video) => video.volume),
    )
    const audioButton = page.locator('.gal-slide.active .volume-toggle-btn')
    await audioButton.click()
    await page.waitForTimeout(250)
    data['video.mutedAfterToggle'] = await activeVideo.evaluate((video) => video.muted)
    data['video.volumeAfterToggle'] = round(
      await activeVideo.evaluate((video) => video.volume),
    )
    await audioButton.click()
    await page.waitForTimeout(250)
    data['video.mutedAfterSecondToggle'] = await activeVideo.evaluate((video) => video.muted)

    await activeVideo.evaluate((video) => {
      video.pause()
      video.currentTime = 2
    })
    await page.waitForTimeout(250)
    const before = await activeVideo.evaluate((video) => video.currentTime)
    await page.locator('.gal-slide.active .skip-btn.forward').click()
    await page.waitForTimeout(350)
    const afterForward = await activeVideo.evaluate((video) => video.currentTime)
    await page.locator('.gal-slide.active .skip-btn.backward').click()
    await page.waitForTimeout(350)
    const afterBackward = await activeVideo.evaluate((video) => video.currentTime)
    data['video.forwardMoved'] = afterForward > before + 8
    data['video.backwardMoved'] = afterBackward < afterForward - 8
  }

  /* ---------------------------------------------------------------- */
  /* Scroll-to-top                                                    */
  /* ---------------------------------------------------------------- */
  await page.evaluate(() => window.scrollTo(0, 1200))
  await page.waitForTimeout(500)
  data['scrollTop.display'] = await page
    .locator('#scrollTop')
    .evaluate((el) => getComputedStyle(el).display)
  await page.locator('#scrollTop').click()
  await page.waitForTimeout(1000)
  data['scrollTop.afterClick'] = round(await page.evaluate(() => window.scrollY), 0)

  /* ---------------------------------------------------------------- */
  /* External links (calendar + contact)                              */
  /* ---------------------------------------------------------------- */
  await go('academic-calendar', '/academics/calendar')
  data['calendar.externalLinks'] = await page.evaluate(() => {
    const active = document.querySelector('.page-view.active-page')
    return [...(active?.querySelectorAll('a[href^="http"]') ?? [])]
      .map((a) => a.getAttribute('href'))
      .sort()
  })
  await go('contact', '/contact')
  data['contact.mailto'] = await page.evaluate(() => {
    const active = document.querySelector('.page-view.active-page')
    return [...(active?.querySelectorAll('a[href^="mailto:"]') ?? [])]
      .map((a) => a.getAttribute('href'))
      .sort()
  })
  data['contact.tel'] = await page.evaluate(() => {
    const active = document.querySelector('.page-view.active-page')
    return [...(active?.querySelectorAll('a[href^="tel:"]') ?? [])]
      .map((a) => a.getAttribute('href'))
      .sort()
  })

  return data
}

async function run(viewport, legacy) {
  const context = await browser.newContext({ viewport })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const data = await collect(page, legacy)
  await context.close()
  return { data, errors }
}

const viewport = { width: 1440, height: 900 }
console.log('Collecting legacy reference…')
const legacy = await run(viewport, true)
console.log('Collecting upgraded site…')
const upgraded = await run(viewport, false)

const keys = [...new Set([...Object.keys(legacy.data), ...Object.keys(upgraded.data)])]
let passed = 0
let failed = 0
const report = []
for (const key of keys) {
  const a = legacy.data[key]
  const b = upgraded.data[key]
  const ok = JSON.stringify(a) === JSON.stringify(b)
  if (ok) passed += 1
  else failed += 1
  report.push({ key, legacy: a, upgraded: b, ok })
  if (!ok) {
    console.log(`FAIL ${key}\n  legacy   ${JSON.stringify(a)}\n  upgraded ${JSON.stringify(b)}`)
  }
}

console.log(`\n${passed} matched, ${failed} differed`)
if (legacy.errors.length) console.log('Legacy page errors:', legacy.errors)
if (upgraded.errors.length) console.log('Upgraded page errors:', upgraded.errors)

await fs.mkdir(OUT, { recursive: true })
await fs.writeFile(
  path.join(OUT, 'interactions.json'),
  JSON.stringify({ passed, failed, report, legacyErrors: legacy.errors, upgradedErrors: upgraded.errors }, null, 2),
)
console.log(`Wrote ${path.relative(process.cwd(), path.join(OUT, 'interactions.json'))}`)
await browser.close()

