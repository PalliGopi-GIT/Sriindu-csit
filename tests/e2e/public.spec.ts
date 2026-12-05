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
    const draft = await request.get('/api/announcements?where[slug][equals]=synthetic-draft-notice')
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

test.describe('WP4 public routes', () => {
  test('the faculty directory links to a published profile and hides drafts', async ({ page }) => {
    await page.goto('/faculty')

    await expect(
      page.getByRole('heading', { level: 1, name: /Faculty and technical staff/i }),
    ).toBeVisible()
    await expect(page.getByRole('link', { name: 'Synthetic Faculty Record A' })).toBeVisible()
    await expect(page.getByText('Synthetic Faculty Record B')).toHaveCount(0)

    await page.getByRole('link', { name: 'Synthetic Faculty Record A' }).first().click()
    // The first client navigation compiles the profile route in development.
    await expect(
      page.getByRole('heading', { level: 1, name: 'Synthetic Faculty Record A' }),
    ).toBeVisible({ timeout: 45_000 })
    await expect(page.getByText(/Test record/)).toBeVisible()
  })

  test('a draft faculty profile returns 404', async ({ page }) => {
    const response = await page.goto('/faculty/synthetic-faculty-b')
    expect(response?.status()).toBe(404)
  })

  test('academics lists the verified programme and subjects', async ({ page }) => {
    await page.goto('/academics')

    await expect(
      page.getByRole('heading', { level: 1, name: /Programmes, regulations and resources/i }),
    ).toBeVisible()
    await expect(page.getByText('Synthetic B.Tech CSIT Programme')).toBeVisible()
    await expect(page.getByText('SYN-CSIT')).toBeVisible()
  })

  test('infrastructure lists a facility and its detail page', async ({ page }) => {
    await page.goto('/infrastructure')

    await expect(
      page.getByRole('heading', { level: 1, name: /Department infrastructure/i }),
    ).toBeVisible()
    await expect(
      page.getByRole('link', { name: 'Synthetic Computing Lab (test data)' }),
    ).toBeVisible()

    await page.getByRole('link', { name: 'Synthetic Computing Lab (test data)' }).click()
    await expect(
      page.getByRole('heading', { level: 1, name: 'Synthetic Computing Lab (test data)' }),
    ).toBeVisible()
    await expect(page.getByText('Synthetic workstations')).toBeVisible()
  })

  test('placements shows the derived rate and verified recruiter', async ({ page }) => {
    await page.goto('/placements')

    await expect(
      page.getByRole('heading', { level: 1, name: /Placement outcomes and recruiters/i }),
    ).toBeVisible()
    await expect(page.getByText('80%')).toBeVisible()
    await expect(page.getByText('Synthetic Recruiter (test data)')).toBeVisible()
  })

  test('resources filters by type and year', async ({ page }) => {
    await page.goto('/resources?type=notes&year=2')

    await expect(
      page.getByRole('heading', { level: 1, name: /Notes, question banks and lab manuals/i }),
    ).toBeVisible()
    await expect(page.getByText('Synthetic Data Structures notes (test data)')).toBeVisible()

    await page.goto('/resources?type=lab_manual')
    await expect(page.getByText(/No resources match these filters/i)).toBeVisible()
  })

  test('events lists the published event and its album', async ({ page }) => {
    await page.goto('/events')

    await expect(
      page.getByRole('heading', { level: 1, name: /Events and activities/i }),
    ).toBeVisible()
    await expect(
      page.getByRole('link', { name: 'Synthetic event album (test data)' }),
    ).toBeVisible()

    await page.getByRole('link', { name: 'Synthetic event album (test data)' }).first().click()
    await expect(
      page.getByRole('heading', { level: 1, name: 'Synthetic event album (test data)' }),
    ).toBeVisible()
    await expect(page.getByText('Synthetic image one')).toBeVisible()
  })

  test('gallery lists albums by year and opens an album', async ({ page }) => {
    await page.goto('/gallery')

    await expect(page.getByRole('heading', { level: 1, name: 'Gallery' })).toBeVisible()
    await expect(
      page.getByRole('link', { name: 'Synthetic campus album (test data)' }),
    ).toBeVisible()

    await page.getByRole('link', { name: 'Synthetic campus album (test data)' }).click()
    await expect(
      page.getByRole('heading', { level: 1, name: 'Synthetic campus album (test data)' }),
    ).toBeVisible()
    await expect(page.getByText('Synthetic album image one')).toBeVisible()
  })

  test('achievements shows only verified records', async ({ page }) => {
    await page.goto('/achievements')

    await expect(page.getByRole('heading', { level: 1, name: 'Achievements' })).toBeVisible()
    await expect(page.getByText('Synthetic achievement (test data)')).toBeVisible()
    await expect(page.getByText('Verified', { exact: true }).first()).toBeVisible()
  })

  test('search returns published results only', async ({ page }) => {
    await page.goto('/search?q=synthetic')

    await expect(
      page.getByRole('heading', { level: 1, name: /Search published content/i }),
    ).toBeVisible()
    await expect(
      page.getByRole('link', { name: /Synthetic published notice \(test data\)/i }),
    ).toBeVisible()
    await expect(page.getByText('Synthetic draft notice (must stay private)')).toHaveCount(0)
  })

  test('IGRIS explains that the protected release is disabled', async ({ page }) => {
    await page.goto('/igris')

    await expect(page.getByRole('heading', { level: 1, name: 'IGRIS' })).toBeVisible()
    await expect(page.getByText(/not enabled in this environment/i)).toBeVisible()
  })

  test('disabled IGRIS rejects both API modes and keeps study resources available', async ({
    request,
  }) => {
    for (const path of ['/api/chat/stream', '/api/study/chat']) {
      const response = await request.post(path, { data: { message: 'Explain a stack' } })
      expect(response.status()).toBe(503)
    }
    const resources = await request.get('/resources')
    expect(resources.status()).toBe(200)
    expect(resources.headers()['content-security-policy']).toContain("object-src 'none'")
  })

  test('about lists published department pages', async ({ page }) => {
    await page.goto('/about')

    await expect(page.getByRole('heading', { level: 1, name: 'About CSIT' })).toBeVisible()
    await expect(
      page.getByRole('link', { name: /Synthetic about page \(test data\)/i }),
    ).toBeVisible()

    await page.getByRole('link', { name: /Synthetic about page \(test data\)/i }).click()
    await expect(
      page.getByRole('heading', { level: 1, name: 'Synthetic about page (test data)' }),
    ).toBeVisible()
  })

  test('the preview sitemap stays empty', async ({ request }) => {
    const response = await request.get('/sitemap.xml')
    expect(response.ok()).toBeTruthy()
    const body = await response.text()
    expect(body).not.toContain('<url>')
  })

  test('a legacy faculty hash link redirects to the new route', async ({ page }) => {
    await page.goto('/#/faculty')
    await expect(page).toHaveURL(/\/faculty$/)
  })

  test('a legacy notes hash link redirects to resources', async ({ page }) => {
    await page.goto('/#/notes')
    await expect(page).toHaveURL(/\/resources$/)
  })

  test('meaningful content is server-rendered without JavaScript', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()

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

    await page.goto('/faculty')
    await expect(page.getByRole('link', { name: 'Synthetic Faculty Record A' })).toBeVisible()

    await context.close()
  })
})
