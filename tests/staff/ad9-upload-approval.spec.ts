import { test, expect, type Page } from '@playwright/test'
import sharp from 'sharp'

/**
 * Proves the upload approval rule at the HTTP route, not just at the payload API.
 *
 *  - An administrator's image upload returns `published: true` and is public.
 *  - An editor's image upload returns `published: false` and stays private.
 *  - An administrator's video upload also stays private, because video needs a
 *    poster and a captions note before it can go public.
 */

const origin = 'http://localhost:3494'

async function signIn(page: Page, email: string) {
  await page.goto('/staff/login')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(process.env.SEED_PASSWORD!)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('heading', { name: /workspace/ })).toBeVisible({ timeout: 30_000 })
}

function png(): Promise<Buffer> {
  return sharp({ create: { width: 64, height: 64, channels: 3, background: '#2f7d32' } })
    .png()
    .toBuffer()
}

/** Smallest valid ISO base media file: a real `ftyp` box with an accepted brand. */
function mp4(): Buffer {
  const header = Buffer.alloc(32)
  header.writeUInt32BE(24, 0)
  header.write('ftyp', 4, 'ascii')
  header.write('isom', 8, 'ascii')
  header.writeUInt32BE(512, 12)
  header.write('isom', 16, 'ascii')
  header.write('mp41', 20, 'ascii')
  return Buffer.concat([header, Buffer.alloc(2048, 0)])
}

function key() {
  return Math.random().toString(36).slice(2, 12).padEnd(8, '0')
}

async function upload(
  page: Page,
  file: { bytes: Buffer; name: string; mimeType: string },
  alt: string,
) {
  const response = await page.request.post('/staff/upload', {
    headers: { Origin: origin },
    multipart: {
      file: { name: file.name, mimeType: file.mimeType, buffer: file.bytes },
      alt,
      uploadKey: key(),
    },
  })
  return { status: response.status(), body: await response.json() }
}

async function mediaIsPublic(page: Page, id: number | string) {
  const response = await page.request.get(`/api/media/${id}?depth=0`)
  return response.status()
}

test('an administrator image upload publishes immediately', async ({ page }) => {
  test.setTimeout(120_000)
  await signIn(page, 'admin@example.test')

  const result = await upload(
    page,
    { bytes: await png(), name: 'admin-shot.png', mimeType: 'image/png' },
    'Administrator photo',
  )
  expect(result.status).toBe(200)
  expect(result.body.ok).toBe(true)
  expect(result.body.published).toBe(true)

  expect(await mediaIsPublic(page, result.body.id)).toBe(200)
})

test('an editor image upload stays pending and private', async ({ page }) => {
  test.setTimeout(120_000)
  await signIn(page, 'editor@example.test')

  const result = await upload(
    page,
    { bytes: await png(), name: 'editor-shot.png', mimeType: 'image/png' },
    'Editor photo',
  )
  expect(result.status).toBe(200)
  expect(result.body.ok).toBe(true)
  expect(result.body.published).toBe(false)

  // Private media is not readable anonymously.
  expect(await mediaIsPublic(page, result.body.id)).toBe(404)
})

test('an administrator video upload stays pending until a poster and captions exist', async ({
  page,
}) => {
  test.setTimeout(120_000)
  await signIn(page, 'admin@example.test')

  const result = await upload(
    page,
    { bytes: mp4(), name: 'admin-clip.mp4', mimeType: 'video/mp4' },
    'Administrator video',
  )
  expect(result.status).toBe(200)
  expect(result.body.ok).toBe(true)
  expect(result.body.published).toBe(false)

  expect(await mediaIsPublic(page, result.body.id)).toBe(404)
})
