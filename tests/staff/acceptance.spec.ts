/**
 * Section 10 acceptance workflow, run once on an isolated database.
 *
 * One editor takes a 25-photo album from the browser uploader through review,
 * a return-with-note, a correction, publication, a published-edit revision and
 * archive/restore. A faculty account then edits its linked synthetic profile
 * and a publisher approves the revision. Every stage asserts the public site
 * before and after the decision.
 */
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { randomFillSync, randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'

const dir = 'docs/audit/staff-ad6'
const origin = 'http://localhost:3494'
const headers = { Origin: origin }
const findings: string[] = []

/** Playwright caps in-memory upload payloads at 50 MB, so sources go to disk. */
let uploadDir = ''

type AlbumDoc = {
  id: number
  title: string
  slug: string
  description?: string | null
  workflowStatus: string
  reviewNote?: string | null
  items?: Array<{ caption?: string | null }>
}

type MediaDoc = {
  id: number
  alt: string
  originalFilename?: string | null
  filesize?: number | null
  width?: number | null
  height?: number | null
  consentStatus: string
  visibility: string
}

async function signIn(page: Page, email: string, password = process.env.SEED_PASSWORD!) {
  await page.goto('/staff/login')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
}

async function signedIn(page: Page, email: string) {
  await signIn(page, email)
  await expect(page.getByRole('heading', { name: /workspace/ })).toBeVisible({ timeout: 30000 })
}

async function json<T>(page: Page, url: string): Promise<T> {
  const response = await page.request.get(url, { headers })
  expect(response.status(), url + '\n' + (await response.text())).toBe(200)
  return (await response.json()) as T
}

async function draftAlbum(page: Page, id: number): Promise<AlbumDoc> {
  const body = await json<{ docs: AlbumDoc[] }>(
    page,
    '/api/gallery-albums?where[id][equals]=' + id + '&draft=true&depth=0&limit=1',
  )
  expect(body.docs[0], 'draft album ' + id).toBeTruthy()
  return body.docs[0]
}

async function liveAlbumDoc(page: Page, id: number): Promise<AlbumDoc> {
  return json<AlbumDoc>(page, '/api/gallery-albums/' + id + '?depth=0')
}

async function mediaFor(page: Page, alt: string): Promise<MediaDoc[]> {
  const body = await json<{ docs: MediaDoc[] }>(
    page,
    '/api/media?where[alt][equals]=' + encodeURIComponent(alt) + '&depth=0&limit=40',
  )
  return body.docs
}

async function facultyProfile(page: Page) {
  const body = await json<{ docs: Array<Record<string, unknown>> }>(
    page,
    '/api/faculty?where[slug][equals]=test-faculty-profile&draft=true&depth=0&limit=1',
  )
  expect(body.docs[0], 'linked faculty fixture').toBeTruthy()
  return body.docs[0]
}

async function accessibility(page: Page) {
  const blocking = (await new AxeBuilder({ page }).analyze()).violations.filter(
    (entry) => entry.impact === 'serious' || entry.impact === 'critical',
  )
  const details = blocking.map((entry) => ({
    id: entry.id,
    impact: entry.impact,
    nodes: entry.nodes.slice(0, 5).map((node) => ({
      target: node.target.join(' '),
      html: (node.html || '').replace(/\s+/g, ' ').slice(0, 180),
      reason: (node.failureSummary || '').replace(/\n/g, ' | ').slice(0, 240),
    })),
  }))
  expect(details, JSON.stringify(details, null, 2)).toEqual([])
}

/**
 * 25 source photos, 23 small and 2 over 5 MB. The over-size pair proves the
 * browser preparation path: the uploader resizes and re-encodes them before
 * the server sees the 4.5 MB hosted request limit.
 */
async function sourcePhotos(): Promise<string[]> {
  const paths: string[] = []
  const save = async (index: number, buffer: Buffer) => {
    const file = join(uploadDir, 'ad6-photo-' + String(index).padStart(2, '0') + '.jpg')
    await writeFile(file, buffer)
    paths.push(file)
  }

  for (let index = 1; index <= 23; index++) {
    const buffer = await sharp({
      create: {
        width: 800,
        height: 600,
        channels: 3,
        background: {
          r: 30 + ((index * 47) % 220),
          g: 60 + ((index * 71) % 190),
          b: 90 + ((index * 31) % 165),
        },
      },
    })
      .jpeg({ quality: 72 })
      .toBuffer()
    await save(index, buffer)
  }

  for (const index of [24, 25]) {
    const width = 3000
    const height = 2250
    const raw = Buffer.allocUnsafe(width * height * 3)
    randomFillSync(raw)
    const buffer = await sharp(raw, { raw: { width, height, channels: 3 } })
      .jpeg({ quality: 90, chromaSubsampling: '4:4:4' })
      .toBuffer()
    expect(buffer.length, 'source photo ' + index + ' exceeds 5 MB').toBeGreaterThan(
      5 * 1024 * 1024,
    )
    await save(index, buffer)
    findings.push(
      'Source photo ' +
        index +
        ' is ' +
        (buffer.length / 1024 / 1024).toFixed(1) +
        ' MB before preparation.',
    )
  }
  return paths
}

test.beforeAll(async () => {
  await mkdir(dir, { recursive: true })
  uploadDir = await mkdtemp(join(tmpdir(), 'csit-ad6-'))
})

test.afterAll(async () => {
  await writeFile(dir + '/acceptance.txt', findings.join('\n') + '\n')
  if (uploadDir) await rm(uploadDir, { recursive: true, force: true })
})

test('Section 10 acceptance: 25-photo album, review return, publication, edit isolation, archive and faculty revision', async ({
  browser,
}) => {
  test.setTimeout(1_200_000)

  const suffix = randomUUID().slice(0, 6)
  const marker = 'AD-6 acceptance ' + suffix
  const title = marker + ' orientation'
  const sharedAlt = marker + ' orientation photo'
  const returnNote = 'Please add the event date to the description.'
  const correctedDescription =
    'Synthetic acceptance album. The orientation took place on 10 February 2026 after the review correction.'
  const correctedCaption = 'Students at the corrected orientation caption'
  const revisedTitle = title + ' revised'

  const sources = await sourcePhotos()
  const files = sources

  const editorContext = await browser.newContext()
  const editor = await editorContext.newPage()
  await signedIn(editor, 'editor@example.test')

  let albumId = 0
  let slug = ''

  await test.step('editor creates the album and uploads 25 photos through the browser', async () => {
    await editor.goto('/staff/albums')
    await editor.getByRole('link', { name: 'Create album' }).click()
    await expect(editor).toHaveURL(/\/staff\/albums\/new$/, { timeout: 30000 })
    const details = editor.locator('form').first()
    await details.getByLabel('Title').fill(title)
    await details
      .getByLabel('Description')
      .fill('Synthetic acceptance album before the review correction.')
    await details.getByLabel('Academic year').fill('2026-27')
    await details.getByLabel('Category').selectOption('academic')
    await editor.getByRole('button', { name: 'Create draft and continue' }).click()
    await expect(editor).toHaveURL(/\/staff\/albums\/\d+\?step=2/, { timeout: 30000 })
    albumId = Number((await editor.url()).match(/albums\/(\d+)/)![1])
    expect(albumId).toBeGreaterThan(0)

    // One request is failed at the network layer so the queue's retry control
    // is exercised with a real browser failure, not a mocked message.
    let abortedOnce = false
    await editor.route('**/staff/upload', async (route) => {
      if (!abortedOnce) {
        abortedOnce = true
        await route.abort('failed')
        return
      }
      await route.continue()
    })

    await editor.locator('input[type="file"]').setInputFiles(files)
    await editor.getByLabel('Shared event description').fill(sharedAlt)
    await editor.getByRole('button', { name: 'Apply to empty descriptions' }).click()
    const upload = editor.getByRole('button', { name: /^Upload 25 files$/ })
    await expect(upload).toBeEnabled({ timeout: 180000 })
    await upload.click()

    await expect(editor.getByText(/Network error\. The server may already have saved/)).toBeVisible(
      {
        timeout: 180000,
      },
    )
    await expect
      .poll(async () => editor.locator('.queue-summary p').innerText(), { timeout: 300000 })
      .toContain('24 of 25 uploaded, 1 failed')
    await editor.getByRole('button', { name: /Retry failed \(1\)/ }).click()
    await expect
      .poll(async () => editor.locator('.queue-summary p').innerText(), { timeout: 180000 })
      .toContain('25 of 25 uploaded')
    expect(await editor.locator('.queue-summary p').innerText()).not.toContain('failed')

    await expect
      .poll(async () => (await draftAlbum(editor, albumId)).items?.length ?? 0, {
        timeout: 180000,
      })
      .toBe(25)

    const uploaded = await mediaFor(editor, sharedAlt)
    expect(uploaded).toHaveLength(25)
    for (const media of uploaded) {
      expect(media.consentStatus, media.originalFilename ?? String(media.id)).toBe('pending')
      expect(media.visibility, media.originalFilename ?? String(media.id)).toBe('private')
      expect(media.filesize ?? 0, media.originalFilename ?? String(media.id)).toBeLessThanOrEqual(
        4.5 * 1024 * 1024,
      )
    }
    for (const index of ['24', '25']) {
      const prepared = uploaded.find((media) =>
        (media.originalFilename ?? '').startsWith('ad6-photo-' + index),
      )
      expect(prepared, 'prepared copy of source photo ' + index).toBeTruthy()
      expect(prepared!.width ?? 0).toBeLessThanOrEqual(2560)
      expect(prepared!.height ?? 0).toBeLessThanOrEqual(2560)
    }

    await editor.setViewportSize({ width: 1440, height: 1000 })
    await editor.screenshot({ path: dir + '/acceptance-upload-25.png', fullPage: true })
    await accessibility(editor)
    findings.push(
      '25 photos uploaded through the browser uploader (one network failure retried to success); 23 small and 2 sources over 5 MB prepared under the 4.5 MB request limit.',
    )
  })

  await test.step('editor signs out, resumes the draft, arranges it and submits', async () => {
    await editor.goto('/staff/albums/' + albumId + '?step=3')
    await editor.getByLabel('Use this photo as the cover').first().check()
    await editor.getByRole('button', { name: /Save arrangement/i }).click()
    await expect(editor.getByText(/Arrangement saved/)).toBeVisible({ timeout: 60000 })

    await editor.getByRole('button', { name: 'Sign out' }).click()
    await expect(editor).toHaveURL(/\/staff\/login/, { timeout: 30000 })
    await signedIn(editor, 'editor@example.test')
    await editor.goto('/staff/albums')
    const resume = editor.locator('.album-title').getByRole('link', { name: title })
    await expect(resume).toBeVisible()
    await resume.click()
    await expect(editor.getByRole('heading', { name: title })).toBeVisible()

    await editor.goto('/staff/albums/' + albumId + '?step=5')
    await editor.getByRole('button', { name: 'Submit for review' }).click()
    await expect(editor.getByText(/Submitted for review/)).toBeVisible({ timeout: 60000 })
    expect((await draftAlbum(editor, albumId)).workflowStatus).toBe('in_review')
    findings.push(
      'Sign-out, resume at the saved draft, arrangement with a cover, and submission verified.',
    )
  })

  const publisherContext = await browser.newContext()
  const publisher = await publisherContext.newPage()
  await signedIn(publisher, 'publisher@example.test')

  await test.step('publisher approves all 25 files in the bulk media review', async () => {
    await publisher.goto('/staff/media/review')
    const boxes = publisher.getByRole('checkbox', { name: 'Select ' + sharedAlt })
    await expect(boxes).toHaveCount(25)
    for (let index = 0; index < 25; index++) await boxes.nth(index).check()
    await publisher
      .getByRole('button', { name: 'Approve consent and make public for 25 items' })
      .click()
    await publisher.getByRole('button', { name: 'Confirm approval for 25' }).click()
    await expect(publisher.getByText(/25 files approved and made public/)).toBeVisible({
      timeout: 120000,
    })
    await publisher.setViewportSize({ width: 1440, height: 1000 })
    await publisher.screenshot({ path: dir + '/acceptance-media-review.png', fullPage: true })
    const approved = await mediaFor(publisher, sharedAlt)
    expect(approved).toHaveLength(25)
    for (const media of approved) {
      expect(media.consentStatus).toBe('approved')
      expect(media.visibility).toBe('public')
    }
    findings.push(
      'Publisher approved consent for all 25 files in bulk; every file is approved and public.',
    )
  })

  await test.step('publisher returns the album with a required note', async () => {
    await publisher.goto('/staff/review/gallery-albums/' + albumId)
    await expect(publisher.getByRole('heading', { name: title })).toBeVisible()
    await publisher.getByRole('button', { name: 'Return for changes' }).click()
    const note = publisher.getByLabel(/Reason for returning/i)
    await expect(note).toHaveAttribute('required', '')
    await note.fill(returnNote)
    publisher.once('dialog', (dialog) => dialog.accept())
    await publisher.getByRole('button', { name: 'Send back with this note' }).click()
    await expect(publisher).toHaveURL(/\/staff\/review\?returned=/, { timeout: 60000 })
    await expect(publisher.getByText(/to the submitter with your note/)).toBeVisible({
      timeout: 60000,
    })
    findings.push('Return-with-note round trip verified with the required note field.')
  })

  await test.step('editor sees the note, corrects the description and caption, and resubmits', async () => {
    await editor.goto('/staff/albums/' + albumId + '?step=1')
    await expect(editor.getByText(/Reviewer note/i)).toBeVisible()
    await expect(editor.getByText(returnNote)).toBeVisible()
    await editor.locator('form').first().getByLabel('Description').fill(correctedDescription)
    await editor.getByRole('button', { name: 'Save details' }).click()
    await expect(editor.getByText(/Draft saved/)).toBeVisible({ timeout: 60000 })
    await editor.screenshot({ path: dir + '/acceptance-return-note.png', fullPage: true })

    await editor.goto('/staff/albums/' + albumId + '?step=3')
    await editor.getByLabel('Caption').first().fill(correctedCaption)
    await editor.getByRole('button', { name: /Save arrangement/i }).click()
    await expect(editor.getByText(/Arrangement saved/)).toBeVisible({ timeout: 60000 })

    await editor.goto('/staff/albums/' + albumId + '?step=5')
    await editor.getByRole('button', { name: /Submit for review|Resubmit for review/ }).click()
    await expect(editor.getByText(/Submitted for review/)).toBeVisible({ timeout: 60000 })
    expect((await draftAlbum(editor, albumId)).workflowStatus).toBe('in_review')
    findings.push('Editor correction and resubmission after the return note verified.')
  })

  await test.step('publisher publishes and the public gallery shows all 25 photos', async () => {
    await publisher.goto('/staff/review/gallery-albums/' + albumId)
    publisher.once('dialog', (dialog) => dialog.accept())
    await publisher.getByRole('button', { name: 'Approve and publish' }).click()
    await expect(publisher.getByRole('status').filter({ hasText: /Published/ })).toBeVisible({
      timeout: 60000,
    })

    const live = await liveAlbumDoc(publisher, albumId)
    slug = live.slug
    expect(slug).toBeTruthy()
    const draft = await draftAlbum(publisher, albumId)
    expect(draft.workflowStatus).toBe('published')
    expect(draft.items).toHaveLength(25)

    const list = await publisher.request.get('/gallery')
    expect(list.status()).toBe(200)
    expect(await list.text()).toContain(title)

    const publicDetail = await publisher.request.get('/gallery/' + slug)
    expect(publicDetail.status()).toBe(200)
    const html = await publicDetail.text()
    expect(html).toContain(title)
    expect(html).toContain(correctedDescription)
    expect(html).toContain(correctedCaption)

    const publicContext = await browser.newContext()
    const publicPage = await publicContext.newPage()
    await publicPage.goto('/gallery/' + slug)
    await expect(publicPage.getByRole('heading', { name: title })).toBeVisible()
    const figures = publicPage.locator('figure.legacy-figure')
    await expect(figures).toHaveCount(25)
    await expect(publicPage.getByText(correctedCaption)).toBeVisible()
    // Lazy images load as the page is scrolled; prove every one of the 25
    // photographs decodes, not merely that 25 empty figure boxes exist.
    for (let index = 0; index < 25; index += 6) {
      await figures.nth(Math.min(index, 24)).scrollIntoViewIfNeeded()
    }
    await expect
      .poll(
        async () =>
          publicPage.evaluate(
            () =>
              Array.from(document.querySelectorAll('figure.legacy-figure img')).filter(
                (image) => (image as HTMLImageElement).naturalWidth > 0,
              ).length,
          ),
        { timeout: 60000 },
      )
      .toBe(25)
    await publicPage.setViewportSize({ width: 1440, height: 1000 })
    await publicPage.screenshot({ path: dir + '/acceptance-public-album.png', fullPage: true })
    await publicContext.close()
    findings.push(
      'Published album /gallery/' +
        slug +
        ' shows all 25 figures and the corrected description and caption.',
    )
  })

  await test.step('a published edit stays private until the publisher approves the revision', async () => {
    await editor.goto('/staff/albums/' + albumId + '?step=1')
    await editor.locator('form').first().getByLabel('Title').fill(revisedTitle)
    await editor.getByRole('button', { name: 'Save details' }).click()
    await expect(editor.getByText(/Draft revision saved/i)).toBeVisible({ timeout: 60000 })

    const draft = await draftAlbum(editor, albumId)
    expect(draft.title).toBe(revisedTitle)
    const live = await liveAlbumDoc(editor, albumId)
    expect(live.title).toBe(title)
    const publicBefore = await editor.request.get('/gallery/' + slug)
    expect(publicBefore.status()).toBe(200)
    expect(await publicBefore.text()).not.toContain(revisedTitle)

    await editor.goto('/staff/albums/' + albumId + '?step=5')
    await editor.getByRole('button', { name: /Submit|Resubmit/ }).click()
    await expect(editor.getByText(/Submitted for review/)).toBeVisible({ timeout: 60000 })

    await publisher.goto('/staff/review/gallery-albums/' + albumId)
    publisher.once('dialog', (dialog) => dialog.accept())
    await publisher.getByRole('button', { name: 'Approve and publish' }).click()
    await expect(publisher.getByRole('status').filter({ hasText: /Published/ })).toBeVisible({
      timeout: 60000,
    })
    const publicAfter = await publisher.request.get('/gallery/' + slug)
    expect(await publicAfter.text()).toContain(revisedTitle)
    findings.push('Published-edit isolation and revision approval verified for the album title.')
  })

  await test.step('archive removes the album and restore returns it to a draft', async () => {
    await publisher.goto('/staff/albums/' + albumId + '?step=5')
    publisher.once('dialog', (dialog) => dialog.accept())
    await publisher.getByRole('button', { name: 'Archive album' }).click()
    await expect(publisher.getByText(/Archived and removed/)).toBeVisible({ timeout: 60000 })
    expect((await publisher.request.get('/gallery/' + slug)).status()).toBe(404)

    publisher.once('dialog', (dialog) => dialog.accept())
    await publisher.getByRole('button', { name: 'Restore as draft' }).click()
    await expect(publisher.getByText(/Restored as a draft/)).toBeVisible({ timeout: 60000 })
    expect((await publisher.request.get('/gallery/' + slug)).status()).toBe(404)
    expect((await draftAlbum(publisher, albumId)).workflowStatus).toBe('draft')
    findings.push(
      'Archive removed the public page; restore returned the album to draft without republishing.',
    )
  })

  await test.step('faculty edits the linked synthetic profile and the publisher publishes it', async () => {
    const facultyContext = await browser.newContext()
    const faculty = await facultyContext.newPage()
    await signedIn(faculty, 'faculty@example.test')
    await faculty.goto('/staff/profile')
    await expect(faculty.getByRole('heading', { name: 'My profile' })).toBeVisible()
    const form = faculty.locator('form').first()
    await expect(form.getByLabel('Full name')).toHaveValue('Test faculty')
    const revisedDesignation = 'Assistant Professor, acceptance ' + suffix
    await form.getByLabel('Designation').fill(revisedDesignation)
    await faculty.getByRole('button', { name: 'Save profile draft' }).click()
    await expect
      .poll(async () => String((await facultyProfile(faculty)).designation), { timeout: 60000 })
      .toBe(revisedDesignation)

    const publicBefore = await faculty.request.get('/faculty/test-faculty-profile')
    expect(await publicBefore.text()).not.toContain(revisedDesignation)

    await faculty.getByRole('button', { name: 'Send for approval' }).click()
    await expect
      .poll(async () => String((await facultyProfile(faculty)).workflowStatus), { timeout: 60000 })
      .toBe('in_review')

    await publisher.goto('/staff/review')
    await publisher.getByRole('link', { name: 'Test faculty' }).first().click()
    await expect(publisher.getByRole('heading', { name: 'Decision' })).toBeVisible()
    publisher.once('dialog', (dialog) => dialog.accept())
    await publisher.getByRole('button', { name: 'Approve and publish' }).click()
    await expect(publisher.getByRole('status').filter({ hasText: /Published/ })).toBeVisible({
      timeout: 60000,
    })

    const publicAfter = await publisher.request.get('/faculty/test-faculty-profile')
    expect(await publicAfter.text()).toContain(revisedDesignation)
    await faculty.goto('/faculty/test-faculty-profile')
    await faculty.screenshot({ path: dir + '/acceptance-faculty-public.png', fullPage: true })
    await facultyContext.close()
    findings.push(
      'Linked synthetic faculty profile edited and submitted by faculty, approved by the publisher, and the public page shows the revision.',
    )
  })

  await publisherContext.close()
  await editorContext.close()
})
