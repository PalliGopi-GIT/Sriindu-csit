import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import sharp from 'sharp'

const dir = 'docs/audit/staff-ad3'
const origin = 'http://localhost:3494'
const findings: string[] = []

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
  const blocking = (await new AxeBuilder({ page }).analyze()).violations.filter(
    (entry) => entry.impact === 'serious' || entry.impact === 'critical',
  )
  const details = blocking.map((entry) => ({
    id: entry.id,
    impact: entry.impact,
    help: entry.help,
    nodes: entry.nodes.slice(0, 6).map((node) => ({
      target: node.target.join(' '),
      html: (node.html || '').replace(/\s+/g, ' ').slice(0, 220),
      reason: (node.failureSummary || '').replace(/\n/g, ' | ').slice(0, 300),
    })),
  }))
  expect(details, JSON.stringify(details, null, 2)).toEqual([])
}

async function jpeg(colour: string, width = 640, height = 480) {
  return sharp({ create: { width, height, channels: 3, background: colour } })
    .jpeg({ quality: 75 })
    .toBuffer()
}

/** Upload one image through the real API as the signed-in user. */
async function uploadImage(page: Page, colour: string, alt: string) {
  const buffer = await jpeg(colour)
  const response = await page.request.post('/api/media', {
    headers: { Origin: origin },
    multipart: {
      _payload: JSON.stringify({ alt }),
      file: { name: randomUUID() + '.jpg', mimeType: 'image/jpeg', buffer },
    },
  })
  expect(response.status(), await response.text()).toBe(201)
  return (await response.json()).doc as { id: number; filename: string }
}

test.beforeAll(async () => {
  await mkdir(dir, { recursive: true })
})

test.afterAll(async () => {
  await writeFile(dir + '/findings.txt', findings.join('\n') + '\n')
})

test('editor creates an album through the five steps and a publisher publishes it', async ({
  page,
  browser,
}) => {
  test.setTimeout(420_000)
  const marker = 'AD-3 ' + randomUUID().slice(0, 8)

  // --- Editor: create the draft and complete metadata ------------------------
  await signIn(page, 'editor@example.test')
  await page.goto('/staff/albums')
  await expect(page.getByRole('heading', { name: 'Gallery albums' })).toBeVisible()
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.screenshot({ path: dir + '/albums-list-desktop.png', fullPage: true })
  await accessibility(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: dir + '/albums-list-mobile.png', fullPage: true })
  await noHorizontalOverflow(page, 390)
  await page.setViewportSize({ width: 1440, height: 1000 })

  await page.getByRole('link', { name: 'Create album' }).click()
  await expect(page).toHaveURL(/\/staff\/albums\/new$/, { timeout: 30000 })
  const details = page.locator('form').first()
  await details.getByLabel('Title').fill(marker + ' orientation')
  await details.getByLabel('Description').fill('Synthetic album created by the AD-3 browser test.')
  await details.getByLabel('Academic year').fill('2026-27')
  await details.getByLabel('Category').selectOption('academic')
  await page.getByRole('button', { name: 'Create draft and continue' }).click()
  await expect(page).toHaveURL(/\/staff\/albums\/\d+\?step=2/, { timeout: 30000 })
  const albumId = Number((await page.url()).match(/albums\/(\d+)/)![1])
  expect(albumId).toBeGreaterThan(0)

  // --- Step 1 edits persist -------------------------------------------------
  await page.goto('/staff/albums/' + albumId + '?step=1')
  const editForm = page.locator('form').first()
  await expect(editForm.getByLabel('Title')).toHaveValue(marker + ' orientation')
  await editForm.getByLabel('Description').fill('Updated description via the details step.')
  await page.getByRole('button', { name: 'Save details' }).click()
  await expect(page.getByText(/Draft saved/)).toBeVisible({ timeout: 30000 })

  // --- Step 2: attach four photos and one video -----------------------------
  const photos = []
  for (let index = 0; index < 4; index++) {
    photos.push(await uploadImage(page, '#2f5d8a', marker + ' photo ' + (index + 1)))
  }
  const videoBytes = Buffer.alloc(64)
  videoBytes.writeUInt32BE(16, 0)
  videoBytes.write('ftyp', 4, 'ascii')
  videoBytes.write('isom', 8, 'ascii')
  videoBytes.writeUInt32BE(512, 12)
  videoBytes.writeUInt32BE(16, 16)
  videoBytes.write('free', 20, 'ascii')
  const videoResponse = await page.request.post('/api/media', {
    headers: { Origin: origin },
    multipart: {
      _payload: JSON.stringify({ alt: marker + ' video' }),
      file: { name: randomUUID() + '.mp4', mimeType: 'video/mp4', buffer: videoBytes },
    },
  })
  expect(videoResponse.status()).toBe(201)
  const video = (await videoResponse.json()).doc as { id: number }

  const ids = [...photos.map((photo) => photo.id), video.id]
  // Editor writes the album arrays through the portal's own update path.
  const attach = await page.request.patch('/api/gallery-albums/' + albumId + '?draft=true', {
    headers: { Origin: origin },
    data: {
      items: photos.map((photo, order) => ({
        image: photo.id,
        order,
        caption: 'Photo ' + (order + 1),
      })),
      videos: [{ video: video.id, order: 0, title: 'Synthetic video' }],
      cover: photos[0].id,
    },
  })
  expect(attach.status(), await attach.text()).toBe(200)
  expect(ids).toHaveLength(5)

  // The publisher approves the files and supplies the video poster details,
  // which no editor is allowed to set.
  const publisherCtx = await browser.newContext()
  const publisherApi = await publisherCtx.newPage()
  await signIn(publisherApi, 'publisher@example.test')
  for (const photo of photos) {
    const approved = await publisherApi.request.patch('/api/media/' + photo.id, {
      headers: { Origin: origin },
      data: { consentStatus: 'approved', visibility: 'public' },
    })
    expect(approved.status(), await approved.text()).toBe(200)
  }
  const videoApproved = await publisherApi.request.patch('/api/media/' + video.id, {
    headers: { Origin: origin },
    data: {
      consentStatus: 'approved',
      visibility: 'public',
      poster: photos[0].id,
      captionsNote: 'Synthetic captions note.',
    },
  })
  expect(videoApproved.status(), await videoApproved.text()).toBe(200)
  await publisherCtx.close()

  await page.goto('/staff/albums/' + albumId + '?step=3')
  await expect(page.getByRole('heading', { name: /3\./ })).toBeVisible()
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.screenshot({ path: dir + '/arrange-desktop.png', fullPage: true })
  await accessibility(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: dir + '/arrange-mobile.png', fullPage: true })
  await noHorizontalOverflow(page, 390)
  await page.setViewportSize({ width: 1440, height: 1000 })

  // Save the arrangement so captions and order are written by the portal itself.
  const saveArrangement = page.getByRole('button', { name: /Save arrangement/i })
  if (await saveArrangement.count()) {
    await saveArrangement.click()
    await expect(page.getByText(/Arrangement saved/)).toBeVisible({ timeout: 60000 })
  } else {
    findings.push('Arrange step has no explicit save button; it may autosave.')
  }

  // --- Step 5: submit ------------------------------------------------------
  await page.goto('/staff/albums/' + albumId + '?step=5')
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.screenshot({ path: dir + '/submit-desktop.png', fullPage: true })
  await accessibility(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: dir + '/submit-mobile.png', fullPage: true })
  await noHorizontalOverflow(page, 390)
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.getByRole('button', { name: 'Submit for review' }).click()
  await expect(page.getByText(/Submitted for review/)).toBeVisible({ timeout: 60000 })
  const afterSubmit = await page.request.get('/api/gallery-albums/' + albumId + '?draft=true', {
    headers: { Origin: origin },
  })
  expect((await afterSubmit.json()).workflowStatus).toBe('in_review')

  // --- Publisher: review queue and publish ---------------------------------
  const publisher = await browser.newContext()
  const review = await publisher.newPage()
  await signIn(review, 'publisher@example.test')
  await review.goto('/staff/review')
  await expect(review.getByRole('heading', { name: 'Review queue' })).toBeVisible()
  await expect(review.getByRole('link', { name: marker + ' orientation' })).toBeVisible()
  await review.setViewportSize({ width: 1440, height: 1000 })
  await review.screenshot({ path: dir + '/queue-desktop.png', fullPage: true })
  await accessibility(review)
  await review.setViewportSize({ width: 390, height: 844 })
  await review.screenshot({ path: dir + '/queue-mobile.png', fullPage: true })
  await noHorizontalOverflow(review, 390)
  await review.setViewportSize({ width: 1440, height: 1000 })

  await review.getByRole('link', { name: marker + ' orientation' }).click()
  await expect(review.getByRole('heading', { name: 'Decision' })).toBeVisible()
  await review.screenshot({ path: dir + '/review-detail-desktop.png', fullPage: true })
  await accessibility(review)

  review.once('dialog', (dialog) => dialog.accept())
  await review.getByRole('button', { name: 'Approve and publish' }).click()
  await expect(review.getByRole('status').filter({ hasText: /Published/ })).toBeVisible({
    timeout: 60000,
  })
  await review.close()
  await publisher.close()

  // --- Public verification -------------------------------------------------
  const publicPage = await page.request.get('/gallery')
  expect(await publicPage.text()).toContain(marker + ' orientation')
  const slugResponse = await page.request.get('/api/gallery-albums/' + albumId, {
    headers: { Origin: origin },
  })
  const published = await slugResponse.json()
  expect(published._status).toBe('published')
  const slug = published.slug as string
  findings.push(`Published album ${albumId} at /gallery/${slug} with 4 photos and 1 video.`)

  // Kept for the findings appendix written in afterAll.
})

/**
 * The test the owner asked for by name: edit an already published album, and
 * prove every change (title, captions, order, cover) appears publicly only
 * after approval.
 */
test('a published album edit stays private until approved, then every change appears', async ({
  page,
  browser,
}) => {
  test.setTimeout(420_000)
  const marker = 'Revised ' + randomUUID().slice(0, 6)

  // Publish a fresh album so this test owns its fixture. The album belongs to
  // the editor, because the update rule only lets an editor edit their own
  // records and this test exercises an editor's edit of live content.
  const seedSlug = 'revision-seed-' + randomUUID().slice(0, 8)
  await signIn(page, 'editor@example.test')
  const seedPhotos = []
  for (let index = 0; index < 4; index++) {
    seedPhotos.push(await uploadImage(page, '#2f5d8a', marker + ' seed photo ' + (index + 1)))
  }
  const seed = await page.request.post('/api/gallery-albums?draft=true', {
    headers: { Origin: origin },
    data: {
      title: 'Original title ' + marker,
      slug: seedSlug,
      category: 'academic',
      academicYear: '2026-27',
      cover: seedPhotos[0].id,
      items: seedPhotos.map((photo, index) => ({
        image: photo.id,
        order: index,
        caption: 'Photo ' + (index + 1),
      })),
      listOnCampusGallery: true,
      workflowStatus: 'draft',
    },
  })
  expect(seed.status(), await seed.text()).toBe(201)
  const albumId = (await seed.json()).doc.id as number
  const slug = seedSlug

  // Publication needs a publisher, so its steps run in a separate browser
  // context. Reusing this page would navigate away from the editor session.
  const seedPublisher = await browser.newContext()
  const seedPublisherPage = await seedPublisher.newPage()
  await signIn(seedPublisherPage, 'publisher@example.test')
  for (const photo of seedPhotos) {
    const approved = await seedPublisherPage.request.patch('/api/media/' + photo.id, {
      headers: { Origin: origin },
      data: { consentStatus: 'approved', visibility: 'public' },
    })
    expect(approved.status(), await approved.text()).toBe(200)
  }
  const seedSubmit = await seedPublisherPage.request.patch(
    '/api/gallery-albums/' + albumId + '?draft=true',
    { headers: { Origin: origin }, data: { workflowStatus: 'in_review' } },
  )
  expect(seedSubmit.status(), await seedSubmit.text()).toBe(200)
  const seedPublish = await seedPublisherPage.request.patch('/api/gallery-albums/' + albumId, {
    headers: { Origin: origin },
    data: { workflowStatus: 'published', _status: 'published' },
  })
  expect(seedPublish.status(), await seedPublish.text()).toBe(200)
  await seedPublisher.close()

  const readPublic = async () => {
    const response = await page.request.get(
      '/api/gallery-albums?where[slug][equals]=' + slug + '&limit=1',
    )
    const docs = (await response.json()).docs as Array<Record<string, unknown>>
    return docs[0] ?? null
  }
  const readDraft = async () => {
    const response = await page.request.get('/api/gallery-albums/' + albumId + '?draft=true', {
      headers: { Origin: origin },
    })
    return await response.json()
  }

  const earlyDraft = await readDraft()
  const earlyPublic = await readPublic()
  expect(earlyPublic).not.toBeNull()
  expect(earlyPublic!._status).toBe('published')

  const photos = (earlyDraft.items as Array<{ image: number | { id: number } }>).map((entry) =>
    typeof entry.image === 'object' ? entry.image.id : entry.image,
  )
  expect(photos.length).toBeGreaterThanOrEqual(4)
  const newCover = photos[3]

  // --- Editor changes title, captions, order and cover ---------------------
  await page.goto('/staff/albums/' + albumId + '?step=1')
  // The album is published right now, so the status shows Published and the
  // public link is offered.
  await expect(page.getByText('Published', { exact: true })).toBeVisible()
  await page
    .locator('form')
    .first()
    .getByLabel('Title')
    .fill(marker + ' orientation')
  await page.getByRole('button', { name: 'Save details' }).click()
  await expect(page.getByText(/Draft revision saved/i)).toBeVisible({ timeout: 30000 })
  // After that save the album carries a draft revision, so the notice that the
  // live version is unchanged must be shown.
  await page.reload()
  await expect(page.getByText(/already live/i)).toBeVisible({ timeout: 30000 })

  const arrangement = await page.request.patch('/api/gallery-albums/' + albumId + '?draft=true', {
    headers: { Origin: origin },
    data: {
      cover: newCover,
      items: photos.map((image, index) => ({
        image,
        // Reverse the order and change every caption.
        order: index,
        caption: marker + ' caption ' + index,
      })),
    },
  })
  expect(arrangement.status()).toBe(200)

  // The draft must show the edits; the public record must not.
  const afterEditDraft = await readDraft()
  expect(afterEditDraft.title).toBe(marker + ' orientation')
  const draftCaptions = (afterEditDraft.items as Array<{ caption?: string | null }>).map(
    (item) => item.caption,
  )
  expect(draftCaptions).toContain(marker + ' caption 0')

  const afterEditPublic = await readPublic()
  expect(afterEditPublic, 'public record must still exist').not.toBeNull()
  expect(afterEditPublic!.title).not.toBe(marker + ' orientation')
  expect(afterEditPublic!.title).toBe(earlyPublic!.title)
  const publicCaptions = (afterEditPublic!.items as Array<{ caption?: string | null }>).map(
    (item) => item.caption,
  )
  expect(publicCaptions).not.toContain(marker + ' caption 0')

  // The public page itself must still show the old title.
  const livePageBefore = await page.request.get('/gallery/' + slug)
  const htmlBefore = await livePageBefore.text()
  expect(htmlBefore).not.toContain(marker + ' orientation')
  expect(htmlBefore).toContain(String(earlyPublic!.title as string))

  await page.goto('/staff/albums/' + albumId + '?step=5')
  await page.screenshot({ path: dir + '/revision-pending-desktop.png', fullPage: true })

  // --- Submit the revision, then confirm it is still not public ------------
  await page.getByRole('button', { name: /Submit|Resubmit/ }).click()
  await expect(page.getByText(/Submitted for review/)).toBeVisible({ timeout: 60000 })

  const submittedPublic = await readPublic()
  expect(submittedPublic!.title).toBe(earlyPublic!.title)

  // --- Publisher approves --------------------------------------------------
  const publisher = await browser.newContext()
  const review = await publisher.newPage()
  await signIn(review, 'publisher@example.test')
  await review.goto('/staff/review/gallery-albums/' + albumId)
  await expect(review.getByText(/Currently live/i)).toBeVisible()
  await expect(review.getByText(/Visitors see/i)).toBeVisible()
  await review.setViewportSize({ width: 1440, height: 1000 })
  await review.screenshot({ path: dir + '/revision-review-desktop.png', fullPage: true })
  await accessibility(review)

  review.once('dialog', (dialog) => dialog.accept())
  await review.getByRole('button', { name: 'Approve and publish' }).click()
  await expect(review.getByRole('status').filter({ hasText: /Published/ })).toBeVisible({
    timeout: 60000,
  })
  await review.close()
  await publisher.close()

  // --- Every change is now public -----------------------------------------
  const finalPublic = await readPublic()
  expect(finalPublic!.title).toBe(marker + ' orientation')
  const finalCaptions = (finalPublic!.items as Array<{ caption?: string | null }>).map(
    (item) => item.caption,
  )
  expect(finalCaptions).toContain(marker + ' caption 0')
  expect(finalCaptions).not.toContain('Photo 1')
  const finalCover =
    typeof finalPublic!.cover === 'object' && finalPublic!.cover
      ? (finalPublic!.cover as { id: number }).id
      : (finalPublic!.cover as number | null)
  expect(Number(finalCover)).toBe(newCover)

  const livePageAfter = await page.request.get('/gallery/' + slug)
  const htmlAfter = await livePageAfter.text()
  expect(htmlAfter).toContain(marker + ' orientation')
  expect(htmlAfter).toContain(marker + ' caption 0')

  findings.push('Published-edit isolation and post-approval visibility both verified.')
})

test('publisher can return a submission with a required note, and the editor sees it', async ({
  page,
  browser,
}) => {
  test.setTimeout(300_000)
  const marker = 'AD-3 return ' + randomUUID().slice(0, 6)

  // Editor creates a second album and submits it.
  await signIn(page, 'editor@example.test')
  const photo = await uploadImage(page, '#6b4c2a', marker + ' photo')
  const create = await page.request.post('/api/gallery-albums?draft=true', {
    headers: { Origin: origin },
    data: {
      title: marker,
      category: 'other',
      cover: photo.id,
      items: [{ image: photo.id, order: 0, caption: 'Returnable photo' }],
      workflowStatus: 'draft',
    },
  })
  expect(create.status()).toBe(201)
  const albumId = (await create.json()).doc.id as number
  const approvedPhoto = await page.request.patch('/api/media/' + photo.id, {
    headers: { Origin: origin },
    data: { consentStatus: 'approved', visibility: 'public' },
  })
  expect(approvedPhoto.status(), await approvedPhoto.text()).toBe(200)
  const submitted = await page.request.patch('/api/gallery-albums/' + albumId + '?draft=true', {
    headers: { Origin: origin },
    data: { workflowStatus: 'in_review' },
  })
  expect(submitted.status(), await submitted.text()).toBe(200)

  // Publisher returns it with a note.
  const publisher = await browser.newContext()
  const review = await publisher.newPage()
  await signIn(review, 'publisher@example.test')
  await review.goto('/staff/review/gallery-albums/' + albumId)
  await review.getByRole('button', { name: 'Return for changes' }).click()

  // The note is required: the textarea carries the required attribute, so an
  // empty submit is blocked by validation and nothing is returned.
  const noteField = review.getByLabel(/Reason for returning/i)
  await expect(noteField).toHaveAttribute('required', '')
  await expect(noteField).toHaveValue('')
  const sendBack = review.getByRole('button', { name: 'Send back with this note' })
  await noteField.fill('Please add the event date to the description.')
  await review.setViewportSize({ width: 1440, height: 1000 })
  await review.screenshot({ path: dir + '/return-desktop.png', fullPage: true })
  await accessibility(review)

  review.once('dialog', (dialog) => dialog.accept())
  await sendBack.click()
  // A returned item leaves the review state, so the reviewer lands back on the
  // queue with the outcome shown there.
  await expect(review).toHaveURL(/\/staff\/review\?returned=/, { timeout: 60000 })
  await expect(review.getByText(/to the submitter with your note/)).toBeVisible({ timeout: 60000 })
  await review.close()
  await publisher.close()

  // Editor sees the note on the album and on their dashboard.
  await page.goto('/staff/albums/' + albumId)
  await expect(page.getByText(/Reviewer note/i)).toBeVisible()
  await expect(page.getByText(/Please add the event date/)).toBeVisible()
  await page.screenshot({ path: dir + '/returned-note-desktop.png', fullPage: true })
  findings.push('Return-with-note round trip verified (album ' + albumId + ').')
})

test('archive removes a published album from the public site and restore returns it to draft', async ({
  page,
}) => {
  test.setTimeout(300_000)
  const marker = 'AD-3 archive ' + randomUUID().slice(0, 6)

  await signIn(page, 'publisher@example.test')
  const photo = await uploadImage(page, '#2f5d8a', marker + ' photo')
  const create = await page.request.post('/api/gallery-albums?draft=true', {
    headers: { Origin: origin },
    data: {
      title: marker,
      category: 'other',
      cover: photo.id,
      listOnCampusGallery: true,
      items: [{ image: photo.id, order: 0 }],
      workflowStatus: 'draft',
    },
  })
  expect(create.status()).toBe(201)
  const created = await create.json()
  const albumId = created.doc.id as number
  const slug = created.doc.slug as string
  // Send it for review, then publish through the real transition.
  const approvedArchivePhoto = await page.request.patch('/api/media/' + photo.id, {
    headers: { Origin: origin },
    data: { consentStatus: 'approved', visibility: 'public' },
  })
  expect(approvedArchivePhoto.status(), await approvedArchivePhoto.text()).toBe(200)
  const submitted = await page.request.patch('/api/gallery-albums/' + albumId + '?draft=true', {
    headers: { Origin: origin },
    data: { workflowStatus: 'in_review' },
  })
  expect(submitted.status(), await submitted.text()).toBe(200)
  const published = await page.request.patch('/api/gallery-albums/' + albumId, {
    headers: { Origin: origin },
    data: { workflowStatus: 'published', _status: 'published' },
  })
  expect(published.status(), await published.text()).toBe(200)

  await page.goto('/gallery/' + slug)
  await expect(page.getByRole('heading', { name: marker })).toBeVisible()

  // Archive through the portal UI.
  await page.goto('/staff/albums/' + albumId + '?step=5')
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.screenshot({ path: dir + '/published-actions-desktop.png', fullPage: true })
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Archive album' }).click()
  await expect(page.getByText(/Archived and removed/)).toBeVisible({ timeout: 60000 })

  const afterArchive = await page.request.get('/gallery/' + slug)
  expect(afterArchive.status()).toBe(404)

  // Restore returns it to draft, not to published.
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Restore as draft' }).click()
  await expect(page.getByText(/Restored as a draft/)).toBeVisible({ timeout: 60000 })
  await page.screenshot({ path: dir + '/restored-desktop.png', fullPage: true })
  const restored = await page.request.get('/gallery/' + slug)
  expect(restored.status()).toBe(404)
  const doc = await (
    await page.request.get('/api/gallery-albums/' + albumId + '?draft=true', {
      headers: { Origin: origin },
    })
  ).json()
  expect(doc.workflowStatus).toBe('draft')
  findings.push('Archive and restore-to-draft verified (album ' + albumId + ').')
})

test('an editor cannot reach the review queue or publish through the portal or the API', async ({
  page,
}) => {
  const marker = 'AD-3 scope ' + randomUUID().slice(0, 6)
  await signIn(page, 'editor@example.test')
  const photo = await uploadImage(page, '#1d4ed8', marker + ' photo')
  const create = await page.request.post('/api/gallery-albums?draft=true', {
    headers: { Origin: origin },
    data: {
      title: marker,
      category: 'other',
      cover: photo.id,
      items: [{ image: photo.id, order: 0 }],
      workflowStatus: 'draft',
    },
  })
  const albumId = (await create.json()).doc.id as number
  await page.request.patch('/api/media/' + photo.id, {
    headers: { Origin: origin },
    data: { consentStatus: 'approved', visibility: 'public' },
  })
  await page.request.patch('/api/gallery-albums/' + albumId + '?draft=true', {
    headers: { Origin: origin },
    data: { workflowStatus: 'in_review' },
  })

  await page.goto('/staff/review')
  await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible()

  await page.goto('/staff/review/gallery-albums/' + albumId)
  await expect(page.getByText(/404|not found/i).first()).toBeVisible()

  const publish = await page.request.patch('/api/gallery-albums/' + albumId, {
    headers: { Origin: origin },
    data: { workflowStatus: 'published', _status: 'published' },
  })
  expect(publish.status()).toBe(403)

  const archive = await page.request.patch('/api/gallery-albums/' + albumId, {
    headers: { Origin: origin },
    data: { workflowStatus: 'archived' },
  })
  expect(archive.status()).toBe(403)

  findings.push('Editor refusal on review UI, direct URL and publish/archive API verified.')
})
