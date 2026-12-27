import { expect, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'

test('editing a notice summary preserves its attachment, rich text and timestamp', async ({
  page,
}) => {
  const origin = 'http://localhost:3494'
  const headers = { Origin: origin }
  const login = await page.request.post('/api/users/login', {
    headers,
    data: { email: 'editor@example.test', password: process.env.SEED_PASSWORD },
  })
  expect(login.ok()).toBe(true)
  await page.goto('/staff')
  await page.getByRole('link', { name: 'Write notice' }).click()
  await expect(page).toHaveURL(origin + '/staff/announcements/new')

  const files = await page.request.get(
    '/api/media?where[mimeType][equals]=application/pdf&limit=1',
    { headers },
  )
  const attachment = (await files.json()).docs[0].id
  const slug = 'preserve-' + randomUUID()
  const body = {
    root: {
      type: 'root',
      version: 1,
      direction: 'ltr',
      format: '',
      indent: 0,
      children: [
        {
          type: 'paragraph',
          version: 1,
          direction: 'ltr',
          format: '',
          indent: 0,
          children: [
            {
              type: 'text',
              version: 1,
              format: 1,
              detail: 0,
              mode: 'normal',
              style: '',
              text: 'Formatted notice',
            },
          ],
        },
      ],
    },
  }
  const created = await page.request.post('/api/announcements?draft=true', {
    headers,
    data: {
      title: 'Notice with a document',
      slug,
      excerpt: 'Original summary',
      attachment,
      expiresAt: '2030-05-02T13:44:51.789Z',
      body,
    },
  })
  expect(created.status()).toBe(201)
  const { doc } = await created.json()
  await page.goto('/staff/announcements/' + doc.id)
  await page.getByLabel('Short summary').fill('Revised summary')
  await page.getByRole('button', { name: 'Save draft' }).click()
  await expect(page.getByText('Draft saved.', { exact: true })).toBeVisible()
  const read = await page.request.get('/api/announcements/' + doc.id + '?draft=true&depth=0', {
    headers,
  })
  expect(await read.json()).toMatchObject({
    excerpt: 'Revised summary',
    attachment,
    body,
    expiresAt: doc.expiresAt,
  })
  await page.getByRole('button', { name: 'Send for approval' }).click()
  await expect(page.getByText(/Sent for approval\. A publisher/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Approve and publish' })).toHaveCount(0)
})
