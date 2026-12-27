import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { mkdir } from 'node:fs/promises'

const dir = 'docs/audit/staff-ad1'
test.beforeAll(async () => {
  await mkdir(dir, { recursive: true })
})
test('anonymous routes, password help, publisher login, counts, keyboard, breakpoints and logout', async ({
  page,
  request,
}) => {
  const privateRoute = await request.get('/staff/account', { maxRedirects: 0 })
  expect(privateRoute.status()).toBe(307)
  await page.goto('/staff')
  await expect(page).toHaveURL(/\/staff\/login$/)
  await page.getByRole('link', { name: 'Forgot password?' }).click()
  await expect(page.getByRole('heading', { name: 'Password help' })).toBeVisible()
  await expect(page.locator('form')).toHaveCount(0)
  await page.getByRole('link', { name: 'Back to sign in' }).click()
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.evaluate(() => document.fonts.ready)
  for (const alt of ['Sri Indu main campus building', 'Sri Indu College']) {
    expect(
      await page
        .getByAltText(alt)
        .evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0),
    ).toBe(true)
  }
  await page.screenshot({ path: dir + '/login-desktop.png' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: dir + '/login-mobile.png' })
  expect(
    (await new AxeBuilder({ page }).analyze()).violations
      .filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .map((v) => v.id),
  ).toEqual([])
  await page.keyboard.press('Tab')
  await page.getByLabel('Email address').fill('publisher@example.test')
  await page.getByLabel('Password', { exact: true }).fill('incorrect-test-input')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  const signInError = page.locator('form [role="alert"]')
  await expect(signInError).toHaveText(/Sign-in failed/)
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeEnabled()
  await page.screenshot({ path: dir + '/login-error-mobile.png' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.screenshot({ path: dir + '/login-error-desktop.png' })
  await page.getByLabel('Password', { exact: true }).fill(process.env.SEED_PASSWORD!)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Department workspace' })).toBeVisible({
    timeout: 30000,
  })
  await expect(page.getByRole('link', { name: 'Laboratory timetable' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Revised orientation photographs' })).toBeVisible()
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: width > 768 ? 900 : 844 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    )
    if (width === 390 || width === 1440)
      await page.screenshot({ path: dir + '/dashboard-' + width + '.png', fullPage: true })
  }
  expect(
    (await new AxeBuilder({ page }).analyze()).violations
      .filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .map((v) => v.id),
  ).toEqual([])
  await page.getByText('Workspace menu').focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('link', { name: 'My account' })).toBeHidden()
  await page.keyboard.press('Enter')
  await page.getByRole('link', { name: 'My account' }).click()
  await expect(page.getByText('publisher@example.test')).toBeVisible()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/staff\/login$/)
})
test('faculty navigation and native API permissions', async ({ page }) => {
  await page.goto('/staff/login')
  await page.getByLabel('Email address').fill('faculty@example.test')
  await page.getByLabel('Password', { exact: true }).fill(process.env.SEED_PASSWORD!)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'My workspace' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Create album' })).toHaveCount(0)
  const response = await page.request.post('/api/gallery-albums', {
    headers: { Origin: 'http://localhost:3494' },
    data: { title: 'Denied synthetic fixture', slug: 'denied-fixture', category: 'other' },
  })
  expect(response.status()).toBe(403)
  const publicPage = await page.request.get('/contact')
  const publicHtml = await publicPage.text()
  expect(publicHtml).not.toContain('/staff/main-block.webp')
  expect(publicHtml).not.toContain('.staff-portal')
  const stylesheets = [...publicHtml.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)]
  expect(stylesheets.length).toBeGreaterThan(0)
  for (const [, href] of stylesheets) {
    const stylesheet = await page.request.get(href)
    expect(stylesheet.ok()).toBe(true)
    expect(await stylesheet.text()).not.toContain('.staff-portal')
  }
})
test('editor dashboard is scoped and does not offer publishing', async ({ page }) => {
  await page.goto('/staff/login')
  await page.getByLabel('Email address').fill('editor@example.test')
  await page.getByLabel('Password', { exact: true }).fill(process.env.SEED_PASSWORD!)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Department workspace' })).toBeVisible({
    timeout: 30000,
  })
  await expect(page.getByRole('link', { name: 'Returned for changes' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'My drafts' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Sent for approval' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Waiting for approval' })).toHaveCount(0)
  await expect(page.getByText('My uploads')).toBeVisible()
  await expect(page.getByText('Media awaiting consent')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Create album' })).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})

test('disabled account shows access error with loaded images', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/staff/login')
  await page.getByLabel('Email address').fill('disabled@example.test')
  await page.getByLabel('Password', { exact: true }).fill(process.env.SEED_PASSWORD!)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  const error = page.locator('form [role="alert"]')
  await expect(error).toHaveText(/Access is unavailable/)
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeEnabled()
  expect(
    await page
      .getByAltText('Sri Indu College')
      .evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0),
  ).toBe(true)
  await page.screenshot({ path: dir + '/disabled-mobile.png' })
  await page.setViewportSize({ width: 1440, height: 900 })
  for (const alt of ['Sri Indu main campus building', 'Sri Indu College']) {
    expect(
      await page
        .getByAltText(alt)
        .evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0),
    ).toBe(true)
  }
  await page.screenshot({ path: dir + '/disabled-desktop.png' })
})
test('locked account shows the timed lock error with loaded images', async ({ page, request }) => {
  for (let attempt = 1; attempt <= 5; attempt++) {
    const failed = await request.post('/api/users/login', {
      data: { email: 'locked@example.test', password: 'incorrect-' + attempt },
    })
    expect(failed.status()).toBe(401)
  }
  const locked = await request.post('/api/users/login', {
    data: { email: 'locked@example.test', password: process.env.SEED_PASSWORD! },
  })
  expect(locked.status()).toBe(401)
  const body = await locked.json()
  expect(body?.errors?.[0]?.message ?? body?.message).toMatch(/locked/i)

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/staff/login')
  await page.getByLabel('Email address').fill('locked@example.test')
  await page.getByLabel('Password', { exact: true }).fill(process.env.SEED_PASSWORD!)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  const error = page.locator('form [role="alert"]')
  await expect(error).toHaveText(/temporarily locked/)
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeEnabled()
  expect(
    await page
      .getByAltText('Sri Indu College')
      .evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0),
  ).toBe(true)
  await page.screenshot({ path: dir + '/locked-mobile.png' })
  await page.setViewportSize({ width: 1440, height: 900 })
  for (const alt of ['Sri Indu main campus building', 'Sri Indu College']) {
    expect(
      await page
        .getByAltText(alt)
        .evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0),
    ).toBe(true)
  }
  await page.screenshot({ path: dir + '/locked-desktop.png' })
})
test('public route and interaction parity against the approved WP7 reference', async () => {
  test.setTimeout(60 * 60_000)
  const { execFile } = await import('node:child_process')
  const { promisify } = await import('node:util')
  await promisify(execFile)(process.execPath, ['tests/staff/parity.mjs'], { windowsHide: true })
})
