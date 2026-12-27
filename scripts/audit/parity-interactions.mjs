/**
 * Interaction evidence for the legacy-vs-upgraded parity review.
 * Read-only: drives the public UI, never submits IGRIS messages.
 */
import { chromium } from '@playwright/test'
import fs from 'node:fs/promises'
import path from 'node:path'

const LEGACY = 'https://sriindu-csit.vercel.app'
const UPGRADED = 'http://localhost:3000'
const OUT = path.resolve('docs/audit/parity/interactions')

const results = {}
const record = (key, value) => {
  results[key] = value
  console.log(key, '=>', JSON.stringify(value))
}
const shot = async (page, name) => {
  await fs.mkdir(OUT, { recursive: true })
  const file = path.join(OUT, `${name}.jpg`)
  await page.screenshot({ path: file, fullPage: false, type: 'jpeg', quality: 70 })
  return path.relative(process.cwd(), file)
}

const browser = await chromium.launch({ headless: true })

// ---------- legacy desktop interactions ----------
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  await page.goto(`${LEGACY}/#/`, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForTimeout(2000)

  record('legacy.news.messages', await page.locator('.news-item').allTextContents())
  record('legacy.news.active', await page.locator('.news-item.active').textContent())
  await page.locator('#newsDismiss').click()
  await page.waitForTimeout(400)
  record(
    'legacy.news.dismissedDisplay',
    await page.locator('#newsBar').evaluate((el) => getComputedStyle(el).display),
  )
  record(
    'legacy.news.sessionStorage',
    await page.evaluate(() => sessionStorage.getItem('csitNewsBarDismissed')),
  )
  record('legacy.news.screenshot', await shot(page, 'legacy-home-news-dismissed--desktop'))

  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1500)
  record(
    'legacy.news.stillHiddenAfterReload',
    await page.locator('#newsBar').evaluate((el) => getComputedStyle(el).display),
  )
  await page.evaluate(() => sessionStorage.clear())

  const beforeSlide = await page.locator('.hero-slide.active').getAttribute('alt')
  await page.locator('#heroNext').click()
  await page.waitForTimeout(900)
  const afterSlide = await page.locator('.hero-slide.active').getAttribute('alt')
  record('legacy.hero.slideBefore', beforeSlide)
  record('legacy.hero.slideAfterNext', afterSlide)
  record('legacy.hero.slideCount', await page.locator('.hero-slide').count())
  record('legacy.hero.screenshot', await shot(page, 'legacy-home-hero-next--desktop'))

  await page.locator('.nav-links .dropdown').first().hover()
  await page.waitForTimeout(500)
  record(
    'legacy.nav.dropdownDisplay',
    await page
      .locator('.nav-links .dropdown')
      .first()
      .locator('.dropdown-menu')
      .evaluate((el) => getComputedStyle(el).visibility),
  )
  record('legacy.nav.screenshot', await shot(page, 'legacy-home-nav-dropdown--desktop'))

  await page.locator('.stats-banner').scrollIntoViewIfNeeded()
  await page.waitForTimeout(2200)
  record('legacy.stats.afterAnimation', await page.locator('.stat-number').allTextContents())

  await page.goto(`${LEGACY}/#/faculty`, { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1200)
  record('legacy.faculty.cardCount', await page.locator('.faculty-card').count())
  await page.locator('#facultySearch').pressSequentially('Sumanjali', { delay: 30 })
  await page.waitForTimeout(500)
  record(
    'legacy.faculty.visibleAfterSearch',
    await page
      .locator('.faculty-card')
      .evaluateAll((cards) => cards.filter((c) => getComputedStyle(c).display !== 'none').length),
  )
  record('legacy.faculty.screenshot', await shot(page, 'legacy-faculty-search--desktop'))

  await page.goto(`${LEGACY}/#/notes`, { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1200)
  record('legacy.notes.semesterCards', await page.locator('.semester-accordion-card').count())
  record('legacy.notes.subjects', await page.locator('.subject-row-entry').count())
  const secondPanel = page.locator('.sem-expandable-panel').nth(1)
  const beforeHeight = await secondPanel.evaluate((el) => getComputedStyle(el).maxHeight)
  await page.locator('.sem-card-trigger').nth(1).click()
  await page.waitForTimeout(600)
  record('legacy.notes.panelBefore', beforeHeight)
  record(
    'legacy.notes.panelAfter',
    await secondPanel.evaluate((el) => getComputedStyle(el).maxHeight),
  )
  await page.locator('#notesSearch').pressSequentially('DBMS', { delay: 40 })
  await page.waitForTimeout(600)
  record(
    'legacy.notes.visibleSemesterCardsAfterSearch',
    await page
      .locator('.semester-accordion-card')
      .evaluateAll((cards) => cards.filter((c) => getComputedStyle(c).display !== 'none').length),
  )
  record('legacy.notes.screenshot', await shot(page, 'legacy-notes-search--desktop'))

  await page.goto(`${LEGACY}/#/gallery`, { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(2500)
  record('legacy.gallery.slides', await page.locator('.gal-slide').count())
  record('legacy.gallery.videos', await page.locator('video').count())
  const galleryBefore = await page.locator('.gal-slide.active').getAttribute('alt')
  await page.locator('#galNext').click()
  await page.waitForTimeout(900)
  record('legacy.gallery.slideBefore', galleryBefore)
  record(
    'legacy.gallery.slideAfterNext',
    await page.locator('.gal-slide.active').getAttribute('alt'),
  )
  await page.locator('[data-filter="workshops"]').click()
  await page.waitForTimeout(400)
  record(
    'legacy.gallery.visibleAlbumsAfterFilter',
    await page
      .locator('.drive-album-card')
      .evaluateAll((cards) => cards.filter((c) => getComputedStyle(c).display !== 'none').length),
  )
  record('legacy.gallery.screenshot', await shot(page, 'legacy-gallery-filter--desktop'))

  await page.goto(`${LEGACY}/#/notes`, { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1500)
  // The subject chip sits inside a collapsed accordion panel and the sticky
  // navbar overlaps it; invoke the inline handler the chip itself would run.
  await page
    .locator('button.chip-link.igris')
    .first()
    .evaluate((el) => el.click())
  await page.waitForTimeout(1200)
  record('legacy.igris.badge', await page.locator('#igrisSubjectBadge').textContent())
  record('legacy.igris.mode', await page.locator('#igrisModeIndicator').textContent())
  record(
    'legacy.igris.firstMessage',
    await page
      .locator('.igris-message')
      .first()
      .textContent()
      .catch(() => null),
  )
  record('legacy.igris.screenshot', await shot(page, 'legacy-igris-subject-context--desktop'))
  await page.locator('#igrisModeBtn').click()
  await page.waitForTimeout(500)
  record('legacy.igris.modeAfterToggle', await page.locator('#igrisModeIndicator').textContent())

  await page.evaluate(() => window.scrollTo(0, 1200))
  await page.waitForTimeout(700)
  record(
    'legacy.scrollTop.display',
    await page.locator('#scrollTop').evaluate((el) => getComputedStyle(el).display),
  )
  await context.close()
}

// ---------- legacy mobile navigation ----------
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const page = await context.newPage()
  await page.goto(`${LEGACY}/#/`, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForTimeout(1800)
  record('legacy.mobile.menuButtonVisible', await page.locator('#menu-btn').isVisible())
  await page.locator('#menu-btn').click()
  await page.waitForTimeout(600)
  record('legacy.mobile.navClass', await page.locator('#nav-links').getAttribute('class'))
  record('legacy.mobile.navVisible', await page.locator('#nav-links').isVisible())
  record('legacy.mobile.screenshot', await shot(page, 'legacy-mobile-menu-open--mobile'))
  await context.close()
}

// ---------- upgraded interactions ----------
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()

  await page.goto(`${UPGRADED}/#/faculty`, { waitUntil: 'networkidle', timeout: 60000 })
  await page.waitForTimeout(1500)
  record('upgraded.hashRedirect.url', page.url())

  await page.goto(`${UPGRADED}/search`, { waitUntil: 'networkidle', timeout: 60000 })
  await page.locator('input[name="q"]').fill('synthetic')
  await page.locator('form[role="search"] button[type="submit"]').click()
  await page.waitForTimeout(1500)
  record('upgraded.search.url', page.url())
  record('upgraded.search.statusText', await page.locator('main').innerText())
  record('upgraded.search.screenshot', await shot(page, 'upgraded-search-results--desktop'))

  await page.goto(`${UPGRADED}/igris`, { waitUntil: 'networkidle', timeout: 60000 })
  await page.waitForTimeout(800)
  record(
    'upgraded.igris.inputs',
    await page.locator('form input, form select, form textarea').count(),
  )
  record('upgraded.igris.bodyText', (await page.locator('main').innerText()).slice(0, 700))
  record('upgraded.igris.screenshot', await shot(page, 'upgraded-igris-form--desktop'))
  await context.close()
}

// ---------- upgraded mobile header ----------
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const page = await context.newPage()
  await page.goto(`${UPGRADED}/`, { waitUntil: 'networkidle', timeout: 60000 })
  await page.waitForTimeout(1000)
  const header = await page.evaluate(() => {
    const nav = document.querySelector('header nav')
    const header = document.querySelector('header')
    return {
      headerHeight: Math.round(header.getBoundingClientRect().height),
      navHeight: Math.round(nav.getBoundingClientRect().height),
      navWidth: Math.round(nav.getBoundingClientRect().width),
      horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      linkCount: nav.querySelectorAll('a').length,
      hasMenuButton: Boolean(document.querySelector('[aria-controls], header button')),
    }
  })
  record('upgraded.mobile.header', header)
  record('upgraded.mobile.screenshot', await shot(page, 'upgraded-home-header--mobile'))
  await context.close()
}

await fs.mkdir(OUT, { recursive: true })
await fs.writeFile(path.join(OUT, 'interactions.json'), JSON.stringify(results, null, 2))
await browser.close()
console.log('interaction capture complete')
