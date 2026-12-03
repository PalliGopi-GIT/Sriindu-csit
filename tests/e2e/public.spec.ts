import { expect, test } from '@playwright/test'

test.describe('public site', () => {
  test('home renders the published notice and hides drafts and expired notices', async ({
    page,
  }) => {
    await page.goto('/')

    await expect(
      page.getByRole('heading', {
        level: 1,
        name: /Department of Computer Science & Information Technology/i,
      }),
    ).toBeVisible()

    await expect(
      page.getByRole('link', { name: 'Synthetic published notice (test data)' }).first(),
    ).toBeVisible()

    await expect(page.getByText('Synthetic draft notice (must stay private)')).toHaveCount(0)
    await expect(page.getByText('Synthetic expired notice (must stay hidden)')).toHaveCount(0)
  })

  test('a published announcement has a real URL', async ({ page }) => {
    await page.goto('/announcements/synthetic-published-notice')

    await expect(
      page.getByRole('heading', { level: 1, name: 'Synthetic published notice (test data)' }),
    ).toBeVisible()
    await expect(page.getByText(/not a department announcement/i)).toBeVisible()
  })

  test('a draft announcement URL returns the 404 page', async ({ page }) => {
    const response = await page.goto('/announcements/synthetic-draft-notice')
    expect(response?.status()).toBe(404)
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  })

  test('the public REST API does not expose drafts', async ({ request }) => {
    const draft = await request.get(
      '/api/announcements?where[slug][equals]=synthetic-draft-notice',
    )
    expect(draft.ok()).toBeTruthy()
    const draftBody = await draft.json()
    expect(draftBody.docs).toHaveLength(0)

    const published = await request.get(
      '/api/announcements?where[slug][equals]=synthetic-published-notice',
    )
    const publishedBody = await published.json()
    expect(publishedBody.docs).toHaveLength(1)
  })

  test('preview builds are not indexable', async ({ request }) => {
    const response = await request.get('/robots.txt')
    expect(response.ok()).toBeTruthy()
    const body = await response.text()
    expect(body).toContain('Disallow: /')
  })

  test('the admin login screen is reachable', async ({ page }) => {
    await page.goto('/admin/login')

    await expect(page.locator('input[name="email"]')).toBeVisible({ timeout: 30_000 })
    await expect(page.locator('input[name="password"]')).toBeVisible()
    await expect(page.getByRole('button', { name: /login|sign in/i }).first()).toBeVisible()
  })
})
