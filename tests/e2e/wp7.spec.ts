import { expect, test } from '@playwright/test'

test('keyboard users can skip navigation and use resources at 320 CSS pixels', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('/resources')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  const search = page.locator('#notesSearch')
  await search.focus()
  await page.keyboard.type('Calculus')
  await expect(page.locator('.subject-row-entry:visible').first()).toContainText(/Calculus/i)
})

test('staff and API responses have cache and framing protections', async ({ request }) => {
  for (const path of ['/admin/login', '/preview/announcements/1', '/api/users/me']) {
    const response = await request.get(path, { maxRedirects: 0 })
    expect(response.status()).toBeLessThan(500)
    expect(response.headers()['cache-control']).toContain('no-store')
    expect(response.headers()['x-robots-tag']).toContain('noindex')
    expect(response.headers()['content-security-policy']).toContain("form-action 'self'")
    expect(response.headers()['x-content-type-options']).toBe('nosniff')
  }
})

/**
 * Regression: the workflow buttons are server-rendered, so before hydration a
 * click did nothing at all — no request, no error. They must stay disabled
 * until React has attached their handlers.
 */
test('workflow panel hydrates and its actions become interactive', async ({ page }) => {
  const password = process.env.SEED_PASSWORD
  test.skip(!password, 'Synthetic fixture password required')

  await page.context().request.post('/api/users/login', {
    data: { email: 'wp2.publisher@example.test', password },
  })

  // Reuse a seeded notice so the panel renders real transitions.
  const found = await page.context().request.get(
    '/api/announcements?where[workflowStatus][equals]=published&limit=1',
  )
  const id = (await found.json())?.docs?.[0]?.id
  test.skip(!id, 'Seeded published notice required')

  await page.goto(`/admin/collections/announcements/${id}`)

  // The workflow section is the hydration boundary. Any action button inside
  // it must end up enabled; if hydration never runs they stay disabled.
  const panel = page.locator('.csit-workflow')
  await expect(panel).toBeVisible({ timeout: 30_000 })
  const actions = panel.locator('.csit-workflow__button')
  await expect(actions.first()).toBeEnabled({ timeout: 30_000 })
})

