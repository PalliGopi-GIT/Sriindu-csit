import { expect, test } from '@playwright/test'

test.describe('public site', () => {
  test('home shows its restored news bar and excludes unpublished notices', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('.hero-headline')).toContainText('Computer Science & IT')
    await expect(page.locator('#newsRotator .news-item').first()).toBeVisible()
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

  test('an unknown URL renders the branded 404 page with working recovery links', async ({
    page,
  }) => {
    const response = await page.goto('/this-page-does-not-exist')
    expect(response?.status()).toBe(404)
    await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible()
    await expect(page.locator('.navbar-wrapper')).toBeVisible()
    await expect(page.locator('.footer')).toBeVisible()

    await expect(page.getByRole('link', { name: 'Go to the homepage' })).toHaveAttribute(
      'href',
      '/',
    )
    for (const href of [
      '/announcements',
      '/resources',
      '/faculty',
      '/placements',
      '/academics/calendar',
      '/contact',
    ]) {
      await expect(page.locator(`.not-found-links a[href="${href}"]`)).toBeVisible()
    }

    const search = page.getByRole('search')
    await expect(search).toHaveAttribute('action', '/search')
    await search.locator('input[name="q"]').fill('Calculus')
    await search.getByRole('button', { name: /search/i }).click()
    await expect(page).toHaveURL(/\/search\?q=Calculus$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Search' })).toBeVisible()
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
  test('the restored directory filters cards and published CMS profiles resolve', async ({
    page,
  }) => {
    await page.goto('/faculty')
    await expect(page.getByRole('heading', { name: 'Department Faculty Directory' })).toBeVisible()
    await page.locator('#facultySearch').fill('charan')
    await expect(page.locator('.faculty-card:visible')).toHaveCount(1)
    await page.goto('/faculty/synthetic-faculty-a')
    await expect(page.getByRole('heading', { name: 'Synthetic Faculty Record A' })).toBeVisible()
  })

  test('a draft faculty profile returns 404', async ({ page }) => {
    const response = await page.goto('/faculty/synthetic-faculty-b')
    expect(response?.status()).toBe(404)
  })

  test('academic and facility navigation keeps legacy destinations and published records', async ({
    page,
    request,
  }) => {
    await page.goto('/academics')
    await expect(page).toHaveURL(/objectives$/)
    const programs = await request.get('/api/programs?where[slug][equals]=synthetic-btech-csit')
    expect((await programs.json()).docs[0].name).toMatch(/Synthetic/)
    await page.goto('/infrastructure')
    await expect(page.getByRole('heading', { name: 'Department Laboratories' })).toBeVisible()
    await page.goto('/infrastructure/synthetic-computing-lab')
    await expect(
      page.getByRole('heading', { name: 'Synthetic Computing Lab (test data)' }),
    ).toBeVisible()
  })

  test('placements retains the original presentation and published report data', async ({
    page,
    request,
  }) => {
    await page.goto('/placements')
    await expect(
      page.getByRole('heading', { name: 'Placement Achievements & Corporate Partners' }),
    ).toBeVisible()
    const reports = await request.get('/api/placement-reports')
    expect(
      (await reports.json()).docs.some(
        (doc: { placementPercentage: number }) => doc.placementPercentage === 80,
      ),
    ).toBe(true)
  })

  test('resources search filters the restored semester rows', async ({ page }) => {
    await page.goto('/resources')
    await expect(
      page.getByRole('heading', { name: 'Academic Resources & Notes Portal' }),
    ).toBeVisible()
    await page.locator('#notesSearch').fill('Calculus')
    await expect(page.locator('.subject-row-entry:visible').first()).toContainText(/Calculus/i)
  })

  test('events lists the published event and its album', async ({ page }) => {
    await page.goto('/events')

    await expect(
      page.getByRole('heading', { level: 1, name: /Events & Activities/i }),
    ).toBeVisible()
    await expect(
      page
        .locator('article')
        .filter({ has: page.getByRole('heading', { name: 'Synthetic event album (test data)' }) })
        .getByRole('link'),
    ).toBeVisible()

    await page.getByRole('link', { name: 'Event details' }).first().click()
    await expect(
      page.getByRole('heading', { level: 1, name: 'Synthetic event album (test data)' }),
    ).toBeVisible()
    await expect(page.getByText('Synthetic image one')).toBeVisible()
  })

  test('the campus gallery retains its filter controls and published album detail views', async ({
    page,
  }) => {
    await page.goto('/gallery')
    await expect(
      page.getByRole('heading', { name: 'Campus Moments & Media Gallery' }),
    ).toBeVisible()
    await expect(page.locator('[data-filter=workshops]')).toBeVisible()
    await page.goto('/gallery/synthetic-campus-album')
    await expect(
      page.getByRole('heading', { name: 'Synthetic campus album (test data)' }),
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

    await expect(page.getByRole('heading', { level: 1, name: 'Search' })).toBeVisible()
    await expect(
      page.getByRole('link', { name: /Synthetic published notice \(test data\)/i }),
    ).toBeVisible()
    await expect(page.getByText('Synthetic draft notice (must stay private)')).toHaveCount(0)
  })

  test('IGRIS explains that the protected release is disabled', async ({ page }) => {
    await page.goto('/igris')

    await expect(page.getByRole('heading', { level: 1, name: 'IGRIS' })).toBeVisible()
    await page.locator('#igrisInput').fill('Explain a stack')
    await page.getByRole('button', { name: 'Send message' }).click()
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

  test('about keeps the objectives route and CMS pages have public URLs', async ({ page }) => {
    await page.goto('/about')
    await expect(page).toHaveURL(/objectives$/)
    await page.goto('/pages/synthetic-about')
    await expect(
      page.getByRole('heading', { name: 'Synthetic about page (test data)' }),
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
        name: /Department of Computer Science & IT/i,
      }),
    ).toBeVisible()
    await expect(page.locator('#newsRotator .news-item').first()).toBeVisible()

    await page.goto('/faculty')
    await expect(page.getByRole('heading', { name: 'Department Faculty Directory' })).toBeVisible()

    await context.close()
  })
})
