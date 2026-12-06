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
