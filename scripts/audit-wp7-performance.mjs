import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'

import { launch } from 'chrome-launcher'
import lighthouse from 'lighthouse'
import { chromium } from 'playwright'

const origin = new URL(process.argv[2])
assert(['localhost', '127.0.0.1'].includes(origin.hostname), 'Local production build required')

const routes = ['/', '/academics', '/faculty', '/placements']
const runs = 3
const results = []

for (const path of routes) {
  for (let run = 1; run <= runs; run++) {
    const chrome = await launch({
      chromePath: chromium.executablePath(),
      chromeFlags: ['--headless', '--disable-gpu'],
    })
    try {
      const { lhr } = await lighthouse(new URL(path, origin).href, {
        port: chrome.port,
        logLevel: 'error',
        output: 'json',
        onlyCategories: ['performance', 'accessibility', 'seo'],
      })
      assert(!lhr.runtimeError, 'Lighthouse navigation failed')
      assert.equal(lhr.audits['http-status-code'].score, 1)

      const record = {
        path,
        run,
        url: new URL(path, origin).href,
        lighthouse: lhr.lighthouseVersion,
        browser: lhr.environment.hostUserAgent,
        emulation: lhr.configSettings.screenEmulation,
        throttling: lhr.configSettings.throttling,
        throttlingMethod: lhr.configSettings.throttlingMethod,
        performance: lhr.categories.performance.score,
        accessibility: lhr.categories.accessibility.score,
        seo: lhr.categories.seo.score,
        fcpMs: lhr.audits['first-contentful-paint'].numericValue,
        lcpMs: lhr.audits['largest-contentful-paint'].numericValue,
        tbtMs: lhr.audits['total-blocking-time'].numericValue,
        cls: lhr.audits['cumulative-layout-shift'].numericValue,
        speedIndex: lhr.audits['speed-index'].numericValue,
        transferBytes: lhr.audits['total-byte-weight'].numericValue,
      }
      results.push(record)
      console.log(JSON.stringify(record))
    } finally {
      await chrome.kill()
    }
  }
}

// Median of the three runs per route, which is what the acceptance target uses.
// A single run is too noisy to compare against the WP0 baseline.
const summary = routes.map((path) => {
  const runsForPath = results.filter((r) => r.path === path)
  const median = (key) => {
    const values = runsForPath.map((r) => r[key]).sort((a, b) => a - b)
    return values[Math.floor(values.length / 2)]
  }
  return {
    path,
    performance: median('performance'),
    accessibility: median('accessibility'),
    seo: median('seo'),
    lcpMs: median('lcpMs'),
    cls: median('cls'),
    tbtMs: median('tbtMs'),
    transferBytes: median('transferBytes'),
    runs: runsForPath.length,
  }
})

mkdirSync('docs/audit/evidence/lighthouse-wp7', { recursive: true })
const evidence = {
  recordedAt: new Date().toISOString(),
  origin: origin.href,
  lighthouse: results[0]?.lighthouse,
  browser: results[0]?.browser,
  emulation: results[0]?.emulation,
  throttling: results[0]?.throttling,
  method: results[0]?.throttlingMethod,
  runsPerRoute: runs,
  summary,
  results,
}
writeFileSync('docs/audit/evidence/lighthouse-wp7/summary.json', JSON.stringify(evidence, null, 2))
console.log('\nSUMMARY')
for (const row of summary) {
  console.log(
    `${row.path} perf=${row.performance?.toFixed(2)} a11y=${row.accessibility?.toFixed(2)} ` +
      `seo=${row.seo?.toFixed(2)} lcp=${Math.round(row.lcpMs)}ms cls=${row.cls?.toFixed(3)} ` +
      `tbt=${Math.round(row.tbtMs)}ms bytes=${row.transferBytes}`,
  )
}
