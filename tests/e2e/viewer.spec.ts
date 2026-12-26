import { expect, test } from '@playwright/test'

const viewerEmail = 'wp2.viewer@example.test'

// A real 1x1 PNG: media upload runs sharp sanitisation before the create
// access check, so a malformed buffer would fail with 400 instead of the 403
// the viewer's authorization must produce.
const onePixelPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

test('viewer signs in read-only and is denied every write surface', async ({
  browser,
  baseURL,
}) => {
  test.slow()
  if (!baseURL || !['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname))
    throw new Error('Use the local synthetic fixture server')
  const password = process.env.SEED_PASSWORD
  if (!password) throw new Error('Configure the synthetic seed password')

  const context = await browser.newContext({
    baseURL,
    extraHTTPHeaders: { Origin: new URL(baseURL).origin },
  })
  const page = await context.newPage()

  try {
    const login = await context.request.post('/api/users/login', {
      data: { email: viewerEmail, password },
    })
    expect(login.status()).toBe(200)
    const body = await login.json()
    expect(body?.user?.role).toBe('viewer')
    const token = String(body?.token ?? '')
    expect(token).not.toBe('')
    const auth = { Authorization: `JWT ${token}` }

    const me = await context.request.get('/api/users/me', { headers: auth })
    expect(me.status()).toBe(200)
    expect((await me.json())?.user?.role).toBe('viewer')

    // The strict read-only rule includes the viewer's own account row: even a
    // harmless non-role field must be rejected at the HTTP boundary.
    const selfPatch = await context.request.patch(`/api/users/${String(body.user.id)}`, {
      headers: auth,
      data: { name: 'Viewer must not rename itself' },
    })
    expect(selfPatch.status()).toBe(403)
    const meAfterSelfPatch = await context.request.get('/api/users/me', { headers: auth })
    expect(meAfterSelfPatch.status()).toBe(200)
    expect((await meAfterSelfPatch.json())?.user?.name).toBe(body.user.name)

    const read = await context.request.get('/api/announcements', { headers: auth })
    expect(read.status()).toBe(200)

    const visible = await context.request.get(
      '/api/announcements?where[slug][equals]=synthetic-draft-notice',
      { headers: auth },
    )
    expect(visible.status()).toBe(200)
    expect((await visible.json())?.docs).toHaveLength(0)

    const published = await context.request.get(
      '/api/announcements?where[slug][equals]=synthetic-published-notice',
      { headers: auth },
    )
    expect(published.status()).toBe(200)
    expect((await published.json())?.docs).toHaveLength(1)

    const create = await context.request.post('/api/announcements?draft=true', {
      headers: auth,
      data: {
        title: 'Viewer must not create this',
        slug: 'viewer-e2e-create-' + Date.now(),
        excerpt: 'Denied by server access control.',
        workflowStatus: 'draft',
      },
    })
    expect(create.status()).toBe(403)

    const upload = await context.request.post('/api/media', {
      headers: auth,
      multipart: {
        _payload: JSON.stringify({ alt: 'Viewer upload attempt' }),
        file: {
          name: 'viewer-attempt.png',
          mimeType: 'image/png',
          buffer: onePixelPng,
        },
      },
    })
    expect(upload.status()).toBe(403)

    const users = await context.request.get('/api/users', { headers: auth })
    expect(users.status()).toBe(200)
    const userDocs = (await users.json())?.docs ?? []
    expect(userDocs.length).toBeGreaterThan(0)
    expect(userDocs.every((doc: { email?: string }) => doc.email === viewerEmail)).toBe(true)

    const forbiddenUser = await context.request.post('/api/users', {
      headers: auth,
      data: {
        email: 'viewer-e2e-user-' + Date.now() + '@example.test',
        name: 'Viewer must not create users',
        role: 'admin',
        status: 'active',
        password: 'ViewerPassw0rd!123',
      },
    })
    expect(forbiddenUser.status()).toBe(403)

    await page.goto('/staff')
    await expect(page.getByRole('heading', { level: 1, name: 'Read-only viewer' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Media library' })).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Review queue' })).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Gallery albums' })).toHaveCount(0)
    await expect(page.getByText('Manage records', { exact: true })).toHaveCount(0)

    const manage = await page.goto('/staff/manage/faculty')
    expect(manage?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1, name: 'Access denied' })).toBeVisible()

    const preview = await context.request.get('/preview/announcements/1', {
      headers: auth,
      maxRedirects: 0,
    })
    expect(preview.status()).toBe(404)

    const uploadRoute = await context.request.post('/staff/upload', {
      headers: auth,
      multipart: {
        file: {
          name: 'viewer-route.png',
          mimeType: 'image/png',
          buffer: onePixelPng,
        },
      },
    })
    expect(uploadRoute.status()).toBe(403)
  } finally {
    await context.close()
  }
})
