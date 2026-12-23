import { expect, test } from '@playwright/test'

test('faculty portrait and both album images load for visitors', async ({ page, request }) => {
  await page.goto('/faculty')
  const portrait = page.locator('main img').first()
  await expect(portrait).toBeVisible()
  await expect
    .poll(() => portrait.evaluate((img) => (img as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0)
  const album = await request.get('/api/events?where[slug][equals]=synthetic-event-album&depth=1')
  expect(album.status()).toBe(200)
  const { docs } = await album.json()
  expect(docs[0].gallery).toHaveLength(2)
  for (const item of docs[0].gallery) {
    const response = await request.get(new URL(item.image.url, 'http://localhost').pathname)
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toMatch(/^image\//)
  }
})

test('staff can sign in and approve a notice visible on its public URL', async ({
  browser,
  page,
  baseURL,
}) => {
  test.slow()
  if (!baseURL || !['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname))
    throw new Error('Use the local synthetic fixture server')
  const password = process.env.SEED_PASSWORD
  if (!password) throw new Error('Configure the synthetic seed password')
  const staff = await browser.newContext({
    baseURL,
    extraHTTPHeaders: { Origin: new URL(baseURL).origin },
  })
  const session = staff.request
  const slug = 'browser-notice-' + Date.now()
  try {
    const adminPage = await staff.newPage()
    await adminPage.goto('/admin/login')
    await adminPage.locator('input[name=email]').fill('wp2.publisher@example.test')
    await adminPage.locator('input[name=password]').fill(password)
    await adminPage.getByRole('button', { name: /login|sign in/i }).click()
    await expect(adminPage).toHaveURL(/\/admin\/?$/)
    const created = await session.post('/api/announcements?draft=true', {
      data: {
        title: 'Browser approval fixture',
        excerpt: 'Synthetic WP2 notice.',
        slug,
        workflowStatus: 'draft',
      },
    })
    expect(created.status()).toBe(201)
    const { doc } = await created.json()
    const path = '/announcements/' + slug
    expect((await page.goto(path))?.status()).toBe(404)
    const update = (workflowStatus: string) =>
      session.patch('/api/announcements/' + doc.id, { data: { workflowStatus } })
    expect((await update('published')).status()).toBe(200)
    await page.goto(path)
    await expect(
      page.getByRole('heading', { level: 1, name: 'Browser approval fixture' }),
    ).toBeVisible()
    expect((await update('archived')).status()).toBe(200)
    expect((await page.goto(path))?.status()).toBe(404)
  } finally {
    await staff.close()
  }
})
