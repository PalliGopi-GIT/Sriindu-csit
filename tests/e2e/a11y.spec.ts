import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const pages = [
  { path: '/', name: 'home' },
  { path: '/announcements', name: 'announcements' },
  { path: '/faculty', name: 'faculty' },
  { path: '/contact', name: 'contact' },
  { path: '/about', name: 'about' },
  { path: '/academics', name: 'academics' },
  { path: '/infrastructure', name: 'infrastructure' },
  { path: '/placements', name: 'placements' },
  { path: '/resources', name: 'resources' },
  { path: '/events', name: 'events' },
  { path: '/gallery', name: 'gallery' },
  { path: '/achievements', name: 'achievements' },
  { path: '/search?q=synthetic', name: 'search' },
  { path: '/igris', name: 'igris' },
  { path: '/this-page-does-not-exist', name: 'not-found' },
]

for (const target of pages) {
  test(`${target.name} has no serious or critical axe violations`, async ({ page }) => {
    await page.goto(target.path)
    await page.waitForLoadState('networkidle')

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()

    const blocking = results.violations.filter(
      (violation) => violation.impact === 'serious' || violation.impact === 'critical',
    )

    expect(
      blocking.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        nodes: violation.nodes.map((node) => node.target.join(' ')),
      })),
    ).toEqual([])
  })
}
