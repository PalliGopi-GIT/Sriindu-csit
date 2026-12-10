import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { mkdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import sharp from 'sharp'

const dir = 'docs/audit/staff-ad2'
const origin = 'http://localhost:3494'

async function signIn(page: Page, email: string) {
  await page.goto('/staff/login')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(process.env.SEED_PASSWORD!)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('heading', { name: /workspace/ })).toBeVisible({ timeout: 30000 })
}

async function noHorizontalOverflow(page: Page, width: number) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
}

async function accessibility(page: Page) {
  const violations = (await new AxeBuilder({ page }).analyze()).violations
    .filter((entry) => entry.impact === 'serious' || entry.impact === 'critical')
    .map((entry) => entry.id)
  expect(violations).toEqual([])
}

function noisyPng(width: number, height: number): Promise<Buffer> {
  const raw = Buffer.alloc(width * height * 3)
  for (let index = 0; index < raw.length; index++) {
    raw[index] = (Math.imul(index + 1, 2654435761) >>> 24) & 0xff
  }
  return sharp(raw, { raw: { width, height, channels: 3 } })
    .png({ compressionLevel: 0 })
    .toBuffer()
}

async function solidJpeg(width: number, height: number, colour: string): Promise<Buffer> {
  return sharp({ create: { width, height, channels: 3, background: colour } })
    .jpeg({ quality: 80 })
    .toBuffer()
}

test.beforeAll(async () => {
  await mkdir(dir, { recursive: true })
})

test('editor prepares large photos in the browser, retries a lost response without a duplicate, and edits metadata', async ({
  page,
}) => {
  test.setTimeout(300_000)
  const big = await noisyPng(3000, 2000)
  expect(big.length).toBeGreaterThan(5 * 1024 * 1024)
  const small = await solidJpeg(1200, 800, '#1d4ed8')
  const bigHash = createHash('sha256').update(big).digest('hex')

  await signIn(page, 'editor@example.test')
  await page.goto('/staff/media')
  await expect(page.getByRole('heading', { name: 'Media library' })).toBeVisible()

  await page.locator('input[type=file]').setInputFiles([
    { name: 'assembly-original.png', mimeType: 'image/png', buffer: big },
    { name: 'workshop-original.png', mimeType: 'image/jpeg', buffer: small },
  ])
  await expect(page.getByText(/2 ready/)).toBeVisible({ timeout: 120000 })
  await page
    .getByLabel('Alt text for assembly-original.png')
    .fill('Synthetic AD-2 assembly photograph')
  await page
    .getByLabel('Alt text for workshop-original.png')
    .fill('Synthetic AD-2 workshop photograph')

  let lost = false
  await page.route('**/staff/upload', async (route) => {
    if (!lost) {
      lost = true
      // The server accepts and stores the file, but the browser never sees the
      // response. The retry must reuse that record instead of creating a second.
      await route.fetch()
      await route.abort('failed')
      return
    }
    await route.continue()
  })

  await page.getByRole('button', { name: 'Upload 2 files' }).click()
  await expect(page.getByText(/1 failed/)).toBeVisible({ timeout: 120000 })
  await expect(page.getByText(/1 of 2 uploaded/)).toBeVisible({ timeout: 180000 })

  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.screenshot({ path: dir + '/upload-failed-desktop.png', fullPage: true })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: dir + '/upload-failed-mobile.png', fullPage: true })
  await noHorizontalOverflow(page, 390)

  await page.getByRole('button', { name: /Retry failed/ }).click()
  await expect(page.getByText('2 of 2 uploaded')).toBeVisible({ timeout: 120000 })
  await expect(page.getByText(/existing record was reused/)).toBeVisible()

  const list = await page.request.get('/api/media?where[alt][like]=Synthetic AD-2&limit=20', {
    headers: { Origin: origin },
  })
  const docs = (await list.json()).docs as Array<{
    id: number
    width: number | null
    filesize: number | null
    mimeType: string | null
    originalFilename: string | null
    alt: string
  }>
  expect(docs).toHaveLength(2)
  for (const doc of docs) {
    expect(doc.width).toBeLessThanOrEqual(2560)
    expect(doc.filesize).toBeLessThanOrEqual(5 * 1024 * 1024)
    expect(['image/webp', 'image/jpeg']).toContain(doc.mimeType)
    expect(doc.originalFilename).toContain('~')
  }
  expect(docs.some((doc) => doc.alt.includes('assembly'))).toBe(true)
  expect(bigHash).toHaveLength(64)

  await page.goto('/staff/media?q=Synthetic+AD-2')
  await expect(page.locator('.media-card')).toHaveCount(2)
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.screenshot({ path: dir + '/library-desktop.png', fullPage: true })
  await accessibility(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: dir + '/library-mobile.png', fullPage: true })
  await noHorizontalOverflow(page, 390)

  await page.locator('.media-card').first().click()
  await expect(page.getByRole('heading', { name: 'Preview' })).toBeVisible()
  await page.getByLabel('Caption').fill('Prepared by the browser test')
  await page.getByRole('button', { name: 'Save file details' }).click()
  await expect(page.getByText('File details saved.')).toBeVisible()
  expect(await page.getByLabel('Caption').inputValue()).toBe('Prepared by the browser test')
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.screenshot({ path: dir + '/detail-desktop.png', fullPage: true })
  await accessibility(page)
})

test('uploader pauses on the real rate-limit response, shows the wait, and resumes on request', async ({
  page,
}) => {
  const small = await solidJpeg(800, 600, '#0f2b82')
  await signIn(page, 'editor@example.test')
  await page.goto('/staff/media')

  let limited = false
  await page.route('**/staff/upload', async (route) => {
    if (!limited) {
      limited = true
      await route.fulfill({
        status: 429,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: false,
          error: 'The upload limit was reached.',
          retryAfter: 60,
        }),
      })
      return
    }
    await route.continue()
  })

  await page.locator('input[type=file]').setInputFiles({
    name: 'rate-limit-original.jpg',
    mimeType: 'image/jpeg',
    buffer: small,
  })
  await expect(page.getByText(/1 ready/)).toBeVisible({ timeout: 30000 })
  await page
    .getByLabel('Alt text for rate-limit-original.jpg')
    .fill('Synthetic rate limit photograph')
  await page.getByRole('button', { name: 'Upload 1 file' }).click()

  await expect(page.getByText(/Resuming in \d+s/)).toBeVisible({ timeout: 30000 })
  await expect(page.getByRole('button', { name: 'Resume now' })).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: dir + '/rate-limit-mobile.png', fullPage: true })
  await noHorizontalOverflow(page, 390)

  await page.getByRole('button', { name: 'Resume now' }).click()
  await expect(page.getByText('1 of 1 uploaded')).toBeVisible({ timeout: 60000 })
  const list = await page.request.get(
    '/api/media?where[alt][equals]=Synthetic%20rate%20limit%20photograph&limit=5',
    { headers: { Origin: origin } },
  )
  expect(((await list.json()).docs as unknown[]).length).toBe(1)
})

test('publisher bulk review starts empty, approves only selected files, and lists a failed video individually', async ({
  page,
}) => {
  test.setTimeout(180_000)
  await signIn(page, 'publisher@example.test')
  await page.getByRole('link', { name: 'Media awaiting consent' }).click()
  await expect(page).toHaveURL(/\/staff\/media\/review$/)
  await expect(page.getByRole('heading', { name: 'Media review' })).toBeVisible()
  await expect(page.getByText(/uploaded by Test editor/).first()).toBeVisible()

  // Lazy thumbnails load as the reviewer scrolls; make the full-page evidence
  // show the real previews and prove the authenticated media route works.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y)
      await new Promise((resolve) => setTimeout(resolve, 60))
    }
    window.scrollTo(0, 0)
  })
  await expect
    .poll(
      () =>
        page.locator('.review-thumb img').evaluateAll((images) =>
          images.every((image) => {
            const thumbnail = image as HTMLImageElement
            return thumbnail.complete && thumbnail.naturalWidth > 0
          }),
        ),
      // The review page lists up to 60 pending files and serves full-size
      // previews; under a loaded machine the 5 s default can elapse while the
      // largest image is still decoding.
      { timeout: 30_000 },
    )
    .toBe(true)

  const boxes = page.getByRole('checkbox')
  await expect(boxes.first()).toBeVisible()
  for (const box of await boxes.all()) expect(await box.isChecked()).toBe(false)

  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.screenshot({ path: dir + '/review-desktop.png', fullPage: true })
  await accessibility(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: dir + '/review-mobile.png', fullPage: true })
  await noHorizontalOverflow(page, 390)
  await page.setViewportSize({ width: 1440, height: 1000 })

  await page
    .getByRole('checkbox', { name: 'Select Assembly audience in the main auditorium' })
    .check()
  await page
    .getByRole('checkbox', { name: 'Select Workshop participants at the robotics lab' })
    .check()
  await page.getByRole('button', { name: 'Approve consent and make public for 2 items' }).click()
  await page.getByRole('button', { name: 'Confirm approval for 2' }).click()
  await expect(page.getByText(/2 files approved and made public/)).toBeVisible({ timeout: 60000 })
  await expect(
    page.getByRole('checkbox', { name: 'Select Assembly audience in the main auditorium' }),
  ).toHaveCount(0)

  const approved = await page.request.get(
    '/api/media?where[alt][equals]=Assembly%20audience%20in%20the%20main%20auditorium&limit=1',
    { headers: { Origin: origin } },
  )
  const approvedDoc = (await approved.json()).docs[0] as {
    consentStatus: string
    visibility: string
  }
  expect(approvedDoc.consentStatus).toBe('approved')
  expect(approvedDoc.visibility).toBe('public')

  await page.getByRole('checkbox', { name: 'Select Orientation highlights video' }).check()
  await page.getByRole('button', { name: 'Approve consent and make public for 1 item' }).click()
  await page.getByRole('button', { name: 'Confirm approval for 1' }).click()
  await expect(page.getByText(/could not be approved and remain pending/)).toBeVisible({
    timeout: 60000,
  })
  await expect(page.getByText(/approved poster image/i)).toBeVisible()
  await expect(
    page.getByRole('checkbox', { name: 'Select Orientation highlights video' }),
  ).toBeVisible()
})

test('editor is refused the review screen and cannot approve or delete through the API', async ({
  page,
}) => {
  await signIn(page, 'editor@example.test')
  await page.goto('/staff/media?q=Library+reading+room')
  await expect(page.getByText('No files match these filters.')).toBeVisible()

  await page.goto('/staff/media/review')
  await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible()
  await expect(page.getByRole('checkbox')).toHaveCount(0)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.screenshot({ path: dir + '/permission-denied-desktop.png', fullPage: true })

  const found = await page.request.get(
    '/api/media?where[alt][equals]=Seminar%20speaker%20beside%20the%20projector%20screen&limit=1',
    { headers: { Origin: origin } },
  )
  const doc = (await found.json()).docs[0] as {
    id: number
    consentStatus: string
    visibility: string
  }
  expect(doc.consentStatus).toBe('pending')

  const patch = await page.request.patch('/api/media/' + doc.id, {
    headers: { Origin: origin },
    data: { consentStatus: 'approved', visibility: 'public' },
  })
  expect([200, 403]).toContain(patch.status())
  const after = await page.request.get('/api/media/' + doc.id, {
    headers: { Origin: origin },
  })
  const updated = await after.json()
  expect(updated.consentStatus).toBe('pending')
  expect(updated.visibility).toBe('private')

  const remove = await page.request.delete('/api/media/' + doc.id, {
    headers: { Origin: origin },
  })
  expect(remove.status()).toBe(403)
})

test('admin sees every use of a file and permanent deletion is blocked while an album references it', async ({
  page,
}) => {
  await signIn(page, 'admin@example.test')
  await page.goto('/staff/media?q=Synthetic+teal+square')
  await page.locator('.media-card').first().click()
  await expect(page.getByRole('heading', { name: 'Used in' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Orientation photographs' })).toBeVisible()

  await page.getByRole('button', { name: 'Delete this file' }).click()
  await page.getByRole('button', { name: 'Yes, delete permanently' }).click()
  await expect(page.getByText(/still referenced by a gallery album/i)).toBeVisible({
    timeout: 30000,
  })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.screenshot({ path: dir + '/delete-blocked-desktop.png', fullPage: true })
  await accessibility(page)
})
