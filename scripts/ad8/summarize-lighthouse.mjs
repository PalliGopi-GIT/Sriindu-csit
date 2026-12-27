/**
 * AD-8 Lighthouse evidence summariser.
 *
 * Reads the raw LHCI JSON reports produced by `lighthouserc.ad8.json` and
 * prints a per-route, per-run table plus medians. Lab data only: no field
 * (real-user) metrics exist for this site, so nothing here is a CrUX figure.
 *
 * Run: node scripts/ad8/summarize-lighthouse.mjs [dir]
 */
import fs from 'node:fs'
import path from 'node:path'

const dir = process.argv[2] ?? 'docs/audit/evidence/lighthouse-ad8-mobile'
if (!fs.existsSync(dir)) {
  console.error(`No Lighthouse directory at ${dir}`)
  process.exit(1)
}

const files = fs.readdirSync(dir).filter((n) => n.endsWith('.report.json'))
if (!files.length) {
  console.error(`No report JSON in ${dir}`)
  process.exit(1)
}

const rows = []
for (const name of files) {
  const report = JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'))
  const url = new URL(report.finalUrl ?? report.requestedUrl)
  const audits = report.audits ?? {}

  /* The hero is a 5-slide rotation, so "the hero image" is ambiguous: the
     carousel fetches every slide eagerly. Report the largest single hero frame
     (the eager first slide, which is what LCP keys on) and the whole carousel
     separately, so the 200 KB per-image target is judged on one image and the
     home-page transfer target is judged on the sum. */
  const imageItems = (audits['network-requests']?.details?.items ?? []).filter(
    (item) => item.resourceType === 'Image',
  )
  const heroItems = imageItems.filter((item) => /campus-(main-block|campus\d)/.test(item.url ?? ''))
  const heroBytes = heroItems.length
    ? Math.max(...heroItems.map((item) => item.transferSize || 0))
    : null
  const heroGroupBytes = heroItems.length
    ? heroItems.reduce((sum, item) => sum + (item.transferSize || 0), 0)
    : null

  rows.push({
    run: name,
    route: url.pathname,
    formFactor: report.configSettings?.formFactor ?? 'unknown',
    screenWidth: report.configSettings?.screenEmulation?.width ?? null,
    throttlingMethod: report.configSettings?.throttlingMethod ?? 'unknown',
    lhVersion: report.lighthouseVersion,
    chrome: report.environment?.hostUserAgent?.match(/Chrome\/[\d.]+/)?.[0] ?? 'unknown',
    performance: Math.round((report.categories?.performance?.score ?? 0) * 100),
    accessibility: Math.round((report.categories?.accessibility?.score ?? 0) * 100),
    seo: Math.round((report.categories?.seo?.score ?? 0) * 100),
    bestPractices: Math.round((report.categories?.['best-practices']?.score ?? 0) * 100),
    fcp: audits['first-contentful-paint']?.numericValue ?? null,
    lcp: audits['largest-contentful-paint']?.numericValue ?? null,
    tbt: audits['total-blocking-time']?.numericValue ?? null,
    cls: audits['cumulative-layout-shift']?.numericValue ?? null,
    si: audits['speed-index']?.numericValue ?? null,
    totalBytes: audits['total-byte-weight']?.numericValue ?? null,
    requests: audits['network-requests']?.details?.items?.length ?? null,
    heroBytes,
    heroGroupBytes,
    lcpElement:
      audits['largest-contentful-paint-element']?.details?.items?.[0]?.items?.[0]?.node?.snippet ??
      null,
  })
}

const byRoute = new Map()
for (const row of rows) {
  if (!byRoute.has(row.route)) byRoute.set(row.route, [])
  byRoute.get(row.route).push(row)
}

const median = (values) => {
  const nums = values.filter((v) => typeof v === 'number').sort((a, b) => a - b)
  if (!nums.length) return null
  const mid = Math.floor(nums.length / 2)
  return nums.length % 2 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2
}
const ms = (v) => (v == null ? '—' : `${Math.round(v)}ms`)
const kb = (v) => (v == null ? '—' : `${Math.round(v / 1024)}KB`)
const n3 = (v) => (v == null ? '—' : v.toFixed(3))

const first = rows[0]
console.log('AD-8 Lighthouse lab evidence')
console.log(`  dir            : ${dir}`)
console.log(`  reports        : ${files.length}`)
console.log(`  lighthouse     : ${first.lhVersion}`)
console.log(`  chrome         : ${first.chrome}`)
console.log(`  formFactor     : ${first.formFactor}`)
console.log(`  screen width   : ${first.screenWidth}`)
console.log(`  throttling     : ${first.throttlingMethod}`)
console.log('  NOTE: lab data (simulated throttling). No field/CrUX data exists for this site.')

const header = ['route', 'perf', 'a11y', 'seo', 'LCP', 'CLS', 'TBT', 'bytes', 'hero', 'reps']
console.log('\n' + header.map((h, i) => h.padEnd(i === 0 ? 22 : 8)).join(''))
for (const [route, list] of [...byRoute].sort((a, b) => a[0].localeCompare(b[0]))) {
  const cells = [
    route,
    String(median(list.map((r) => r.performance))),
    String(median(list.map((r) => r.accessibility))),
    String(median(list.map((r) => r.seo))),
    ms(median(list.map((r) => r.lcp))),
    n3(median(list.map((r) => r.cls))),
    ms(median(list.map((r) => r.tbt))),
    kb(median(list.map((r) => r.totalBytes))),
    kb(median(list.map((r) => r.heroBytes))),
    String(list.length),
  ]
  console.log(cells.map((c, i) => String(c).padEnd(i === 0 ? 22 : 8)).join(''))
}

console.log('\nRun-level detail')
for (const row of rows) {
  console.log(
    `  ${row.route.padEnd(14)} ${String(row.performance).padStart(3)} ` +
      `LCP=${ms(row.lcp).padStart(7)} SI=${ms(row.si).padStart(7)} TBT=${ms(row.tbt).padStart(7)} ` +
      `CLS=${n3(row.cls).padStart(6)} bytes=${kb(row.totalBytes).padStart(7)} hero=${kb(row.heroBytes).padStart(7)}`,
  )
}

const carouselMedian = median(rows.filter((r) => r.route === '/').map((r) => r.heroGroupBytes))
console.log('\nTargets (AGENTS.md §15.1 / plan)')
const home = byRoute.get('/') ?? []
const homeHero = median(home.map((r) => r.heroBytes))
console.log(
  `  largest hero frame on / : ${kb(homeHero)} (target <= 200KB per image) ${homeHero != null && homeHero <= 200 * 1024 ? 'PASS' : 'FAIL'}`,
)
console.log(
  `  full carousel payload  : ${kb(carouselMedian)} (all 5 slides, eager) — informational`,
)
for (const [route, list] of byRoute) {
  const transfer = median(list.map((r) => r.totalBytes))
  console.log(
    `  transfer ${route.padEnd(12)}: ${kb(transfer)} (target <= ~1MB) ${transfer != null && transfer <= 1024 * 1024 ? 'PASS' : 'FAIL'}`,
  )
}
