import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test'

type StaffSession = { context: BrowserContext; page: Page }

async function signIn(
  browser: Browser,
  baseURL: string,
  email: string,
  password: string,
): Promise<StaffSession> {
  const context = await browser.newContext({
    baseURL,
    extraHTTPHeaders: { Origin: new URL(baseURL).origin },
  })
  const page = await context.newPage()
  await page.goto('/admin/login')
  await page.locator('input[name=email]').fill(email)
  await page.locator('input[name=password]').fill(password)
  await page.getByRole('button', { name: /login|sign in/i }).click()
  await expect(page).toHaveURL(/\/admin\/?$/, { timeout: 60_000 })
  return { context, page }
}

/** Payload marks the form ready once it is hydrated and safe to interact with. */
async function waitForEditor(page: Page) {
  await page.locator('form[data-form-ready="true"]').waitFor({ timeout: 60_000 })
  await expect(page.locator('.csit-workflow__badge')).toBeVisible()
}

test('editor submits, publisher approves, archives and restores a notice', async ({
  browser,
  baseURL,
}) => {
  test.slow()
  if (!baseURL || !['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname))
    throw new Error('Use the local synthetic fixture server')
  const password = process.env.SEED_PASSWORD
  if (!password) throw new Error('Configure the synthetic seed password')

  const editor = await signIn(browser, baseURL, 'wp2.editor@example.test', password)
  const publisher = await signIn(browser, baseURL, 'wp2.publisher@example.test', password)
  const admin = await signIn(browser, baseURL, 'wp2.admin@example.test', password)
  const visitor = await browser.newContext({ baseURL })
  const slug = `wp5-browser-${Date.now()}`
  let id: number | string | undefined

  try {
    const created = await editor.context.request.post('/api/announcements?draft=true', {
      data: {
        title: 'WP5 browser workflow fixture',
        excerpt: 'Synthetic notice created for the WP5 acceptance test.',
        slug,
        workflowStatus: 'draft',
      },
    })
    expect(created.status()).toBe(201)
    id = (await created.json()).doc.id

    const publicPath = `/announcements/${slug}`
    expect((await visitor.request.get(publicPath)).status()).toBe(404)

    await editor.page.goto(`/admin/collections/announcements/${id}`)
    await waitForEditor(editor.page)
    await expect(editor.page.locator('.csit-workflow__badge')).toHaveText('Draft')
    await editor.page.getByRole('button', { name: 'Submit for review' }).click()
    await expect(editor.page.locator('.csit-workflow__badge')).toHaveText('In review')

    const forbidden = await editor.context.request.patch(`/api/announcements/${id}`, {
      data: { _status: 'published' },
    })
    expect(forbidden.status()).toBe(403)

    const preview = await editor.page.goto(`/preview/announcements/${id}`)
    expect(preview?.status()).toBe(200)
    await expect(editor.page.getByText('Staff preview — not public')).toBeVisible()

    await publisher.page.goto(`/admin/collections/announcements/${id}`)
    await waitForEditor(publisher.page)
    await expect(publisher.page.locator('.csit-workflow__badge')).toHaveText('In review')
    await publisher.page.getByRole('button', { name: 'Approve and publish' }).click()
    await expect(publisher.page.locator('.csit-workflow__badge')).toHaveText('Published')

    const published = await visitor.request.get(publicPath)
    expect(published.status()).toBe(200)
    expect(await published.text()).toContain('WP5 browser workflow fixture')

    await waitForEditor(publisher.page)
    publisher.page.once('dialog', (dialog) => void dialog.accept())
    await publisher.page.getByRole('button', { name: 'Archive', exact: true }).click()
    await expect(publisher.page.locator('.csit-workflow__badge')).toHaveText('Archived')
    expect((await visitor.request.get(publicPath)).status()).toBe(404)

    const sitemap = await visitor.request.get('/sitemap.xml')
    expect(sitemap.status()).toBe(200)
    expect(await sitemap.text()).not.toContain(slug)

    await waitForEditor(publisher.page)
    await publisher.page.getByRole('button', { name: 'Restore to draft' }).click()
    await expect(publisher.page.locator('.csit-workflow__badge')).toHaveText('Draft')

    const restoredPreview = await publisher.page.goto(`/preview/announcements/${id}`)
    expect(restoredPreview?.status()).toBe(200)
    await expect(publisher.page.getByText('Staff preview — not public')).toBeVisible()
  } finally {
    if (id) {
      await admin.context.request.delete(`/api/announcements/${id}`)
    }
    await Promise.all([
      editor.context.close(),
      publisher.context.close(),
      admin.context.close(),
      visitor.close(),
    ])
  }
})

test('anonymous visitors and other staff cannot open a draft preview', async ({
  browser,
  baseURL,
}) => {
  test.slow()
  if (!baseURL || !['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname))
    throw new Error('Use the local synthetic fixture server')
  const password = process.env.SEED_PASSWORD
  if (!password) throw new Error('Configure the synthetic seed password')

  const editor = await signIn(browser, baseURL, 'wp2.editor@example.test', password)
  const faculty = await signIn(browser, baseURL, 'wp2.faculty@example.test', password)
  const admin = await signIn(browser, baseURL, 'wp2.admin@example.test', password)
  const visitor = await browser.newContext({ baseURL })
  const visitorPage = await visitor.newPage()
  const slug = `wp5-preview-${Date.now()}`
  let id: number | string | undefined

  try {
    const created = await editor.context.request.post('/api/announcements?draft=true', {
      data: {
        title: 'WP5 private draft fixture',
        excerpt: 'Only its author and publishers may preview this draft.',
        slug,
        workflowStatus: 'draft',
      },
    })
    expect(created.status()).toBe(201)
    id = (await created.json()).doc.id

    const anonymous = await visitorPage.goto(`/preview/announcements/${id}`)
    expect(anonymous?.status()).toBe(200)
    await expect(visitorPage).toHaveURL(/\/admin\/login/)

    const facultyResponse = await faculty.context.request.get(`/preview/announcements/${id}`, {
      maxRedirects: 0,
    })
    expect(facultyResponse.status()).toBe(404)

    const publisher = await signIn(browser, baseURL, 'wp2.publisher@example.test', password)
    try {
      const publisherResponse = await publisher.context.request.get(`/preview/announcements/${id}`)
      expect(publisherResponse.status()).toBe(200)
      expect(await publisherResponse.text()).toContain('WP5 private draft fixture')
    } finally {
      await publisher.context.close()
    }
  } finally {
    if (id) {
      await admin.context.request.delete(`/api/announcements/${id}`)
    }
    await Promise.all([
      editor.context.close(),
      faculty.context.close(),
      admin.context.close(),
      visitor.close(),
    ])
  }
})
