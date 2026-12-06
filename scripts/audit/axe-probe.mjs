import path from 'node:path'
import { chromium } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const base = process.argv[2] || 'http://localhost:3000'
const routes = [
  '/',
  '/announcements',
  '/faculty',
  '/contact',
  '/about',
  '/academics',
  '/infrastructure',
  '/placements',
  '/resources',
  '/events',
  '/gallery',
  '/achievements',
  '/search?q=synthetic',
  '/igris',
]

const browser = await chromium.launch()
const ctx = await browser.newContext()
const page = await ctx.newPage()

const summary = []
for (const route of routes) {
  await page.goto(new URL(route, base).href, { waitUntil: 'networkidle' })
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()

  const violations = results.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.slice(0, 4).map((n) => ({
      target: n.target.join(' '),
      summary: (n.failureSummary || '').split('\n').slice(0, 3).join(' | '),
    })),
    count: v.nodes.length,
  }))
  summary.push({ route, violations })
  console.log(
    route,
    '->',
    violations.length === 0
      ? 'clean'
      : violations.map((v) => `${v.id}(${v.impact},${v.count})`).join(' '),
  )
}

// Aggregate by rule so one root cause across routes is obvious.
const byRule = new Map()
for (const { route, violations } of summary) {
  for (const v of violations) {
    if (!byRule.has(v.id)) byRule.set(v.id, { ...v, routes: [] })
    byRule.get(v.id).routes.push(route)
  }
}

console.log('\n=== AGGREGATE ===')
for (const [id, v] of byRule) {
  console.log(`\n${id} [${v.impact}] on ${v.routes.length} routes: ${v.help}`)
  console.log('  routes:', v.routes.join(', '))
  for (const n of v.nodes) console.log('  node:', n.target, '\n    ', n.summary)
}

const out = path.resolve('test-results/axe-wp7.json')
const { writeFileSync, mkdirSync } = await import('node:fs')
mkdirSync(path.dirname(out), { recursive: true })
writeFileSync(out, JSON.stringify(summary, null, 2))
console.log('\nwritten', out)
await browser.close()
