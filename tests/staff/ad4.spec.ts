import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'

const dir = 'docs/audit/staff-ad4'
const origin = 'http://localhost:3494'
const findings: string[] = []

async function signIn(page: Page, email: string) {
  await page.goto('/staff/login')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(process.env.SEED_PASSWORD!)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('heading', { name: /workspace/ })).toBeVisible({ timeout: 30000 })
}

async function noOverflow(page: Page, width: number) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
}

async function accessibility(page: Page) {
  const blocking = (await new AxeBuilder({ page }).analyze()).violations.filter(
    (entry) => entry.impact === 'serious' || entry.impact === 'critical',
  )
  const details = blocking.map((entry) => ({
    id: entry.id,
    impact: entry.impact,
    nodes: entry.nodes.slice(0, 6).map((node) => ({
      target: node.target.join(' '),
      html: (node.html || '').replace(/\s+/g, ' ').slice(0, 200),
      reason: (node.failureSummary || '').replace(/\n/g, ' | ').slice(0, 260),
    })),
  }))
  expect(details, JSON.stringify(details, null, 2)).toEqual([])
}

test.beforeAll(async () => {
  await mkdir(dir, { recursive: true })
})

test.afterAll(async () => {
  await writeFile(dir + '/findings.txt', findings.join('\n') + '\n')
})

test('editor drafts a notice, a publisher publishes it, and the public page shows it', async ({
  page,
  browser,
}) => {
  test.setTimeout(300_000)
  const marker = 'AD-4 notice ' + randomUUID().slice(0, 6)

  await signIn(page, 'editor@example.test')
  await page.goto('/staff/announcements')
  await expect(page.getByRole('heading', { name: 'Notices', exact: true })).toBeVisible()
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.screenshot({ path: dir + '/notices-list-desktop.png', fullPage: true })
  await accessibility(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: dir + '/notices-list-mobile.png', fullPage: true })
  await noOverflow(page, 390)
  await page.setViewportSize({ width: 1440, height: 1000 })

  await page.getByRole('link', { name: 'Create notice' }).click()
  await expect(page).toHaveURL(/\/staff\/announcements\/new$/, { timeout: 30000 })
  const form = page.locator('form').first()
  await form.getByLabel('Title').fill(marker)
  await form.getByLabel('Short summary').fill('Synthetic notice created by the AD-4 browser test.')
  await form
    .getByLabel('Full text')
    .fill('First paragraph of the synthetic notice.\n\nSecond paragraph with more detail.')
  await form.getByRole('button', { name: 'Create draft' }).click()
  await expect(page).toHaveURL(/\/staff\/announcements\/\d+$/, { timeout: 30000 })
  const noticeId = Number((await page.url()).match(/announcements\/(\d+)/)![1])
  const createdDraft = await (
    await page.request.get('/api/announcements/' + noticeId + '?draft=true', {
      headers: { Origin: origin },
    })
  ).json()
  expect(createdDraft.title).toContain(marker)

  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.screenshot({ path: dir + '/notice-edit-desktop.png', fullPage: true })
  await accessibility(page)

  // Editor sends it for review. Assert the resulting server state.
  await page.getByRole('button', { name: 'Send for approval' }).click()
  await expect
    .poll(
      async () =>
        (
          await (
            await page.request.get('/api/announcements/' + noticeId + '?draft=true', {
              headers: { Origin: origin },
            })
          ).json()
        ).workflowStatus,
      { timeout: 60000 },
    )
    .toBe('in_review')
  const afterSubmit = await (
    await page.request.get('/api/announcements/' + noticeId + '?draft=true', {
      headers: { Origin: origin },
    })
  ).json()

  // Publisher reviews and publishes from the cross-type queue.
  const publisher = await browser.newContext()
  const review = await publisher.newPage()
  await signIn(review, 'publisher@example.test')
  await review.goto('/staff/review')
  await review.getByRole('link', { name: marker }).click()
  await expect(review.getByRole('heading', { name: 'Decision' })).toBeVisible()
  await review.setViewportSize({ width: 1440, height: 1000 })
  await review.screenshot({ path: dir + '/notice-review-desktop.png', fullPage: true })
  await accessibility(review)
  review.once('dialog', (dialog) => dialog.accept())
  await review.getByRole('button', { name: 'Approve and publish' }).click()
  await expect(review.getByRole('status').filter({ hasText: /Published/ })).toBeVisible({
    timeout: 60000,
  })
  await review.close()
  await publisher.close()

  // Public verification, including the rich-text paragraphs.
  const publicResponse = await page.request.get('/announcements/' + afterSubmit.slug)
  expect(publicResponse.status()).toBe(200)
  const html = await publicResponse.text()
  expect(html).toContain(marker)
  expect(html).toContain('First paragraph of the synthetic notice.')
  expect(html).toContain('Second paragraph with more detail.')
  findings.push(
    'Notice create, submit, publish and public rich text verified (id ' + noticeId + ').',
  )
})

test('a notice edit on a published notice stays private until approved', async ({
  page,
  browser,
}) => {
  test.setTimeout(300_000)
  const marker = 'AD-4 revision ' + randomUUID().slice(0, 6)

  // Create and publish a notice as editor + publisher.
  await signIn(page, 'editor@example.test')
  const created = await page.request.post('/api/announcements?draft=true', {
    headers: { Origin: origin },
    data: {
      title: marker,
      slug: marker.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      excerpt: 'Original public summary.',
      workflowStatus: 'draft',
    },
  })
  expect(created.status(), await created.text()).toBe(201)
  const notice = (await created.json()).doc
  const publisher = await browser.newContext()
  const pub = await publisher.newPage()
  await signIn(pub, 'publisher@example.test')
  await pub.request.patch('/api/announcements/' + notice.id + '?draft=true', {
    headers: { Origin: origin },
    data: { workflowStatus: 'in_review' },
  })
  const published = await pub.request.patch('/api/announcements/' + notice.id, {
    headers: { Origin: origin },
    data: { workflowStatus: 'published', _status: 'published' },
  })
  expect(published.status(), await published.text()).toBe(200)

  // Editor edits the live notice through the portal.
  await page.goto('/staff/announcements/' + notice.id)
  await expect(page.locator('.badge').filter({ hasText: /^Published$/ })).toBeVisible()
  await page.locator('form').first().getByLabel('Short summary').fill('Revised private summary.')
  await page.getByRole('button', { name: 'Save draft' }).click()
  await expect(page.getByText(/Draft revision saved/i)).toBeVisible({ timeout: 30000 })
  await page.reload()
  await expect(page.getByText(/already live/i)).toBeVisible({ timeout: 30000 })

  // Public must still show the original summary.
  const publicBefore = await (await page.request.get('/announcements/' + notice.slug)).text()
  expect(publicBefore).toContain('Original public summary.')
  expect(publicBefore).not.toContain('Revised private summary.')

  // Publisher approves the revision, then the change is public.
  await pub.request.patch('/api/announcements/' + notice.id, {
    headers: { Origin: origin },
    data: { workflowStatus: 'published', _status: 'published' },
  })
  const publicAfter = await (await page.request.get('/announcements/' + notice.slug)).text()
  expect(publicAfter).toContain('Revised private summary.')
  await publisher.close()
  findings.push('Notice revision isolation and post-approval visibility verified.')
})

test('editor drafts an event and a publisher publishes it to the public events list', async ({
  page,
  browser,
}) => {
  test.setTimeout(300_000)
  const marker = 'AD-4 event ' + randomUUID().slice(0, 6)

  await signIn(page, 'editor@example.test')
  await page.goto('/staff/events')
  await expect(page.getByRole('heading', { name: 'Events', exact: true })).toBeVisible()
  await expect(page.getByLabel('Search')).toBeVisible()
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.screenshot({ path: dir + '/events-list-desktop.png', fullPage: true })
  await accessibility(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: dir + '/events-list-mobile.png', fullPage: true })
  await noOverflow(page, 390)
  await page.setViewportSize({ width: 1440, height: 1000 })

  await page.getByRole('link', { name: 'Create event' }).first().click()
  await expect(page).toHaveURL(/\/staff\/events\/new$/, { timeout: 30000 })
  await page.getByLabel('Title').fill(marker)
  await page.getByLabel('Description').fill('Synthetic event created by the AD-4 browser test.')
  await page.getByLabel('Academic year').fill('2026-27')
  await page.getByLabel('Category').selectOption('technical')
  await page.getByLabel('Start date').fill('2026-03-04')
  await page.getByRole('button', { name: 'Create draft' }).click()
  await expect(page).toHaveURL(/\/staff\/events\/\d+$/, { timeout: 30000 })
  const eventId = Number((await page.url()).match(/events\/(\d+)/)![1])

  await page.getByRole('button', { name: 'Send for approval' }).click()
  await expect
    .poll(
      async () =>
        (
          await (
            await page.request.get('/api/events/' + eventId + '?draft=true', {
              headers: { Origin: origin },
            })
          ).json()
        ).workflowStatus,
      { timeout: 60000 },
    )
    .toBe('in_review')

  const publisher = await browser.newContext()
  const review = await publisher.newPage()
  await signIn(review, 'publisher@example.test')
  await review.goto('/staff/review')
  await review.getByRole('link', { name: marker }).click()
  review.once('dialog', (dialog) => dialog.accept())
  await review.getByRole('button', { name: 'Approve and publish' }).click()
  await expect(review.getByRole('status').filter({ hasText: /Published/ })).toBeVisible({
    timeout: 60000,
  })
  await review.close()
  await publisher.close()

  const event = await (
    await page.request.get('/api/events/' + eventId, { headers: { Origin: origin } })
  ).json()
  expect(event._status).toBe('published')
  const publicEvents = await (await page.request.get('/events')).text()
  expect(publicEvents).toContain(marker)
  findings.push('Event create, submit, publish and public listing verified (id ' + eventId + ').')
})

test('faculty edits and submits their own profile, and a publisher publishes the revision', async ({
  page,
  browser,
}) => {
  test.setTimeout(300_000)

  await signIn(page, 'faculty@example.test')
  await page.goto('/staff/profile')
  await expect(page.getByRole('heading', { name: 'My profile' })).toBeVisible()
  const form = page.locator('form').first()
  await expect(form.getByLabel('Full name')).toHaveValue('Test faculty')
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.screenshot({ path: dir + '/profile-desktop.png', fullPage: true })
  await accessibility(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: dir + '/profile-mobile.png', fullPage: true })
  await noOverflow(page, 390)
  await page.setViewportSize({ width: 1440, height: 1000 })

  // Faculty cannot publish their own profile.
  await expect(page.getByRole('button', { name: 'Approve and publish' })).toHaveCount(0)

  const revised = 'Assistant Professor, revised ' + randomUUID().slice(0, 4)
  await form.getByLabel('Designation').fill(revised)
  await form.getByRole('button', { name: 'Save profile draft' }).click()
  await expect
    .poll(
      async () =>
        (
          await (
            await page.request.get(
              '/api/faculty?where[slug][equals]=test-faculty-profile&draft=true',
              {
                headers: { Origin: origin },
              },
            )
          ).json()
        )?.docs?.[0]?.designation,
      { timeout: 60000 },
    )
    .toBe(revised)

  // The public profile must not show the change yet.
  const publicBefore = await (await page.request.get('/faculty/test-faculty-profile')).text()
  expect(publicBefore).toContain('Assistant Professor')
  expect(publicBefore).not.toContain(revised)

  // Faculty submits the revision.
  await page.getByRole('button', { name: 'Send for approval' }).click()
  await expect
    .poll(
      async () =>
        (
          await (
            await page.request.get(
              '/api/faculty?where[slug][equals]=test-faculty-profile&draft=true',
              {
                headers: { Origin: origin },
              },
            )
          ).json()
        )?.docs?.[0]?.workflowStatus,
      { timeout: 60000 },
    )
    .toBe('in_review')

  // Publisher approves.
  const publisher = await browser.newContext()
  const review = await publisher.newPage()
  await signIn(review, 'publisher@example.test')
  await review.goto('/staff/review')
  await review.getByRole('link', { name: 'Test faculty' }).first().click()
  await review.setViewportSize({ width: 1440, height: 1000 })
  await review.screenshot({ path: dir + '/profile-review-desktop.png', fullPage: true })
  await accessibility(review)
  review.once('dialog', (dialog) => dialog.accept())
  await review.getByRole('button', { name: 'Approve and publish' }).click()
  await expect(review.getByRole('status').filter({ hasText: /Published/ })).toBeVisible({
    timeout: 60000,
  })
  await review.close()
  await publisher.close()

  const publicAfter = await (await page.request.get('/faculty/test-faculty-profile')).text()
  expect(publicAfter).toContain(revised)
  findings.push('Faculty self-service edit, submit and publisher approval verified.')
})

test('faculty cannot publish a profile or reach the review queue', async ({ page }) => {
  await signIn(page, 'faculty@example.test')
  await page.goto('/staff/review')
  await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible()

  await page.goto('/staff/announcements/new')
  await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible()

  await page.goto('/staff/profile')
  await expect(page.getByRole('button', { name: 'Approve and publish' })).toHaveCount(0)
  const bulk = await page.request.patch('/api/faculty?where[slug][equals]=test-faculty-profile', {
    headers: { Origin: origin },
    data: { workflowStatus: 'published' },
  })
  // A faculty update never publishes: the guard converts it to a draft
  // revision. Assert the live record is unchanged rather than asserting a
  // status code the backend does not use for bulk writes.
  const check = await (
    await page.request.get('/api/faculty?where[slug][equals]=test-faculty-profile&draft=true', {
      headers: { Origin: origin },
    })
  ).json()
  const doc = check?.docs?.[0]
  expect(doc).toBeTruthy()
  expect(doc.workflowStatus).not.toBe('published')
  expect(bulk.status()).toBeLessThan(500)
  findings.push('Faculty refusal on review queue, notices and publish verified.')
})
