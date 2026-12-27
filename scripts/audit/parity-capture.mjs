/**
 * WP7/parity audit: capture every legacy view and every upgraded public route
 * at desktop, tablet and mobile widths, with measured page facts.
 *
 * Read-only against both sites. Screenshots and JSON are written under
 * docs/audit/parity/. Run with:
 *   node scripts/audit/parity-capture.mjs
 */
import { chromium } from '@playwright/test'
import fs from 'node:fs/promises'
import path from 'node:path'

const LEGACY = 'https://sriindu-csit.vercel.app'
const UPGRADED = 'http://localhost:3000'
const OUT = path.resolve('docs/audit/parity')

const viewports = [
  ['desktop', { width: 1440, height: 900 }],
  ['tablet', { width: 834, height: 1112 }],
  ['mobile', { width: 390, height: 844 }],
]

const legacyViews = [
  ['home', '/#/'],
  ['objectives', '/#/objectives'],
  ['academic-calendar', '/#/academic-calendar'],
  ['laboratories', '/#/laboratories'],
  ['classrooms', '/#/classrooms'],
  ['library', '/#/library'],
  ['seminar-hall', '/#/seminar-hall'],
  ['faculty', '/#/faculty'],
  ['technical-staff', '/#/technical-staff'],
  ['gallery', '/#/gallery'],
  ['placements', '/#/placements'],
  ['notes', '/#/notes'],
  ['igris', '/#/igris'],
  ['placement-guide', '/#/placement-guide'],
  ['contact', '/#/contact'],
]

const upgradedRoutes = [
  ['home', '/'],
  ['about', '/about'],
  ['academics', '/academics'],
  ['faculty', '/faculty'],
  ['infrastructure', '/infrastructure'],
  ['placements', '/placements'],
  ['resources', '/resources'],
  ['events', '/events'],
  ['gallery', '/gallery'],
  ['announcements', '/announcements'],
  ['achievements', '/achievements'],
  ['contact', '/contact'],
  ['igris', '/igris'],
  ['search', '/search'],
  ['privacy', '/privacy'],
  ['accessibility', '/accessibility'],
]

const legacySelectors = {
  newsBar: '.news-bar',
  heroSlider: '.hero-slider-bg',
  heroSlide: '.hero-slide',
  statsBanner: '.stats-banner',
  pillars: '.pillars-grid',
  leadership: '.leadership-grid',
  facultySearch: '.faculty-search-bar',
  facultyCard: '.faculty-card',
  gallerySlider: '.gallery-slider',
  galleryVideo: '.video-slide-container',
  albumCard: '.drive-album-card',
  placementStats: '.placement-stats-grid',
  recruiterLogos: '.recruiters-logo-grid',
  notesSearch: '.notes-search-input',
  semesterCard: '.semester-accordion-card',
  igrisChat: '.igris-chat-container',
  roadmap: '.roadmap-container',
  contactGrid: '.contact-grid-container',
  scrollTop: '.scroll-top',
}

const upgradedSelectors = {
  header: 'header',
  nav: 'header nav',
  hero: 'main section:first-of-type',
  quickLinks: 'main section:nth-of-type(2)',
  emptyState: 'text=/No .*published|being verified|being prepared|being reviewed/i',
  facultyCard: 'main a[href^="/faculty/"]',
  igrisForm: 'form',
  searchForm: 'form[role="search"], main form',
}

async function slowScroll(page) {
  await page.evaluate(async () => {
    const step = Math.max(300, Math.floor(window.innerHeight * 0.8))
    const max = document.body.scrollHeight
    for (let y = 0; y < max; y += step) {
      window.scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 80))
    }
    window.scrollTo(0, 0)
  })
  await page.waitForTimeout(700)
}

async function measure(page, site, route, viewport, consoleErrors, failedRequests) {
  return page.evaluate(
    ({
      site,
      route,
      viewport,
      legacySelectors,
      upgradedSelectors,
      consoleErrors,
      failedRequests,
    }) => {
      const text = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim()
      const rect = (el) => {
        if (!el) return null
        const r = el.getBoundingClientRect()
        return { w: Math.round(r.width), h: Math.round(r.height) }
      }
      const present = {}
      const selectors = site === 'legacy' ? legacySelectors : upgradedSelectors
      for (const [key, selector] of Object.entries(selectors)) {
        try {
          present[key] = document.querySelectorAll(selector).length
        } catch {
          present[key] = 0
        }
      }
      const imgs = [...document.images]
      const bodyStyle = getComputedStyle(document.body)
      const h1 = document.querySelector('h1')
      return {
        site,
        route,
        viewport,
        url: location.href,
        title: document.title,
        description: document.querySelector('meta[name="description"]')?.content || null,
        canonical: document.querySelector('link[rel="canonical"]')?.href || null,
        robots: document.querySelector('meta[name="robots"]')?.content || null,
        lang: document.documentElement.lang,
        h1: [...document.querySelectorAll('h1')].map(text),
        h2: [...document.querySelectorAll('h2')].map(text).slice(0, 30),
        h3: [...document.querySelectorAll('h3')].map(text).slice(0, 30),
        counts: {
          sections: document.querySelectorAll('section').length,
          images: imgs.length,
          brokenImages: imgs.filter((i) => i.complete && i.naturalWidth === 0).length,
          videos: document.querySelectorAll('video').length,
          links: document.querySelectorAll('a').length,
          buttons: document.querySelectorAll('button').length,
          forms: document.querySelectorAll('form').length,
          emptyStates: [...document.querySelectorAll('main *')].filter((el) =>
            /No .*(published|match|verified)|being (verified|prepared|reviewed)/i.test(
              el.textContent || '',
            ),
          ).length,
        },
        nav: [...document.querySelectorAll('header a, nav a')]
          .map((a) => text(a))
          .filter(Boolean)
          .slice(0, 30),
        buttons: [...document.querySelectorAll('button')]
          .map((b) => text(b))
          .filter(Boolean)
          .slice(0, 30),
        headings: [...document.querySelectorAll('h1,h2,h3')]
          .map((h) => `${h.tagName}: ${text(h)}`)
          .filter((h) => h.length > 4)
          .slice(0, 40),
        metrics: {
          scrollHeight: document.body.scrollHeight,
          scrollWidth: document.documentElement.scrollWidth,
          viewportWidth: window.innerWidth,
          horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
          fontBody: bodyStyle.fontFamily,
          fontHero: h1 ? getComputedStyle(h1).fontFamily : null,
          bodyBg: bodyStyle.backgroundColor,
          mainWidth: rect(document.querySelector('main')),
        },
        present,
        consoleErrors,
        failedRequests,
      }
    },
    {
      site,
      route,
      viewport,
      legacySelectors,
      upgradedSelectors,
      consoleErrors,
      failedRequests,
    },
  )
}

async function captureSite(browser, site, base, routes) {
  const results = []
  for (const [name, route] of routes) {
    for (const [vpName, viewport] of viewports) {
      const context = await browser.newContext({ viewport, deviceScaleFactor: 1 })
      const page = await context.newPage()
      const consoleErrors = []
      const failedRequests = []
      page.on('console', (msg) => {
        if (msg.type() === 'error' && consoleErrors.length < 10) {
          consoleErrors.push(msg.text().slice(0, 240))
        }
      })
      page.on('requestfailed', (req) => {
        if (failedRequests.length < 10) {
          failedRequests.push(
            `${req.method()} ${req.url().slice(0, 200)} :: ${req.failure()?.errorText}`,
          )
        }
      })
      const url = `${base}${route}`
      try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 })
        await page.waitForTimeout(site === 'legacy' ? 1800 : 1200)
        await slowScroll(page)
        const metrics = await measure(page, site, route, vpName, consoleErrors, failedRequests)
        const file = path.join(OUT, site, `${name}--${vpName}.jpg`)
        await fs.mkdir(path.dirname(file), { recursive: true })
        await page.screenshot({ path: file, fullPage: true, type: 'jpeg', quality: 65 })
        results.push({ ...metrics, screenshot: path.relative(process.cwd(), file) })
        console.log(`OK   ${site} ${name} ${vpName} ${metrics.metrics.scrollHeight}px`)
      } catch (error) {
        results.push({
          site,
          route,
          viewport: vpName,
          error: String(error).slice(0, 300),
          consoleErrors,
          failedRequests,
        })
        console.log(`FAIL ${site} ${name} ${vpName}: ${String(error).slice(0, 160)}`)
      } finally {
        await context.close()
      }
    }
  }
  return results
}

const browser = await chromium.launch({ headless: true })
try {
  const legacy = await captureSite(browser, 'legacy', LEGACY, legacyViews)
  const upgraded = await captureSite(browser, 'upgraded', UPGRADED, upgradedRoutes)
  await fs.mkdir(OUT, { recursive: true })
  await fs.writeFile(
    path.join(OUT, 'capture.json'),
    JSON.stringify({ capturedAt: new Date().toISOString(), legacy, upgraded }, null, 2),
  )
  console.log(`Wrote ${legacy.length + upgraded.length} route captures.`)
} finally {
  await browser.close()
}
