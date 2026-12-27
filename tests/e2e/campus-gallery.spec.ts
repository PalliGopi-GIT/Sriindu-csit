import { expect, test } from '@playwright/test'
import sharp from 'sharp'

test('staff upload photos, review a campus album, filter it and withdraw it', async ({
  browser,
  page,
  baseURL,
}) => {
  test.setTimeout(240_000)
  if (!baseURL || !['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname))
    throw new Error('Local development server required')
  const password = process.env.SEED_PASSWORD
  if (!password) throw new Error('Synthetic fixture password required')
  const editor = await browser.newContext({
    baseURL,
    extraHTTPHeaders: { Origin: new URL(baseURL).origin },
  })
  const publisher = await browser.newContext({
    baseURL,
    extraHTTPHeaders: { Origin: new URL(baseURL).origin },
  })
  const admin = await browser.newContext({
    baseURL,
    extraHTTPHeaders: { Origin: new URL(baseURL).origin },
  })
  const slug = 'campus-upload-' + crypto.randomUUID()
  const title = 'Synthetic album ' + slug
  const media: number[] = []
  let album: number | undefined
  try {
    for (const [context, role] of [
      [editor, 'editor'],
      [publisher, 'publisher'],
      [admin, 'admin'],
    ] as const) {
      const r = await context.request.post('/api/users/login', {
        data: { email: 'wp2.' + role + '@example.test', password },
      })
      expect(r.status()).toBe(200)
    }
    const form = await editor.newPage()
    await form.goto('/admin/collections/media/create')
    const bytes = await sharp({
      create: { width: 20, height: 20, channels: 3, background: 'teal' },
    })
      .png()
      .toBuffer()
    await form
      .locator('input[type=file]')
      .first()
      .setInputFiles({ name: slug + '.png', mimeType: 'image/png', buffer: bytes })
    await form.locator('#field-alt').fill('Synthetic teal square')
    const created = form.waitForResponse(
      (r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/media',
    )
    await form.getByRole('button', { name: /^save$/i }).click()
    const first = await created
    expect(first.status()).toBe(201)
    media.push((await first.json()).doc.id)
    for (let i = 1; i < 10; i++) {
      const r = await editor.request.post('/api/media', {
        multipart: {
          _payload: JSON.stringify({ alt: 'Synthetic square ' + i }),
          file: { name: slug + '-' + i + '.png', mimeType: 'image/png', buffer: bytes },
        },
      })
      expect(r.status()).toBe(201)
      media.push((await r.json()).doc.id)
    }
    const draft = await editor.request.post('/api/gallery-albums?draft=true', {
      data: {
        title,
        slug,
        category: 'workshop',
        listOnCampusGallery: true,
        cover: media[0],
        items: media.map((image, order) => ({ image, order, caption: 'Fixture photo ' + order })),
        workflowStatus: 'draft',
      },
    })
    expect(draft.status()).toBe(201)
    album = (await draft.json()).doc.id
    const api = '/api/gallery-albums/' + album
    const approve = () => publisher.request.patch(api, { data: { workflowStatus: 'published' } })
    expect(
      (
        await editor.request.patch(api + '?draft=true', { data: { workflowStatus: 'in_review' } })
      ).status(),
    ).toBe(200)
    expect((await approve()).status()).toBe(400)
    await page.goto('/gallery')
    await expect(page.locator('#driveLinksGrid').getByText(title)).toHaveCount(0)
    for (const id of media) {
      expect(
        (
          await publisher.request.patch('/api/media/' + id, {
            data: { consentStatus: 'approved', visibility: 'public' },
          })
        ).status(),
      ).toBe(200)
    }
    const review = await publisher.newPage()
    await review.goto('/admin/collections/gallery-albums/' + album)
    await review.getByRole('button', { name: 'Approve and publish' }).click()
    await expect(review.locator('.csit-workflow__badge')).toHaveText('Published')
    await page.reload()
    const card = page.locator('#driveLinksGrid').getByRole('link', { name: new RegExp(title) })
    await page.locator('[data-filter=fests]').click()
    await expect(card).toBeHidden()
    await page.locator('[data-filter=workshops]').click()
    await card.click()
    await expect(page.getByRole('heading', { name: title })).toBeVisible()
    await expect(page.locator('figure img')).toHaveCount(10)
    await expect(page.locator('figcaption').first()).toContainText('Fixture photo 0')
    expect(
      (await publisher.request.patch(api, { data: { workflowStatus: 'archived' } })).status(),
    ).toBe(200)
    await page.goto('/gallery')
    await expect(page.locator('#driveLinksGrid').getByText(title)).toHaveCount(0)
    expect((await page.request.get('/gallery/' + slug)).status()).toBe(404)
  } finally {
    try {
      if (album)
        expect((await admin.request.delete('/api/gallery-albums/' + album)).ok()).toBe(true)
      for (const id of media)
        expect((await admin.request.delete('/api/media/' + id)).ok()).toBe(true)
    } finally {
      await Promise.all([editor.close(), publisher.close(), admin.close()])
    }
  }
})
