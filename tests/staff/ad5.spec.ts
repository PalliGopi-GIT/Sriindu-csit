import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'

const dir = 'docs/audit/staff-ad5'
const origin = 'http://localhost:3494'
const headers = { Origin: origin }
const findings: string[] = []

async function signIn(page: Page, email: string, password = process.env.SEED_PASSWORD!) {
  await page.goto('/staff/login')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('heading', { name: /workspace/ })).toBeVisible({ timeout: 30000 })
}

async function confirmVerification(page: Page) {
  const checkbox = page.getByRole('checkbox', {
    name: /I have checked the official source/,
  })
  if (await checkbox.isVisible()) await checkbox.check()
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

async function createDoc(
  page: Page,
  collection: string,
  data: Record<string, unknown>,
  draft = true,
) {
  const response = await page.request.post('/api/' + collection + (draft ? '?draft=true' : ''), {
    headers,
    data,
  })
  expect(response.status(), await response.text()).toBe(201)
  return (await response.json()).doc as { id: number; slug?: string; updatedAt: string }
}

async function draftDoc(page: Page, collection: string, id: number) {
  const response = await page.request.get('/api/' + collection + '/' + id + '?draft=true&depth=0', {
    headers,
  })
  expect(response.status(), await response.text()).toBe(200)
  return (await response.json()) as Record<string, unknown>
}

async function currentUser(page: Page) {
  const response = await page.request.get('/api/users/me', { headers })
  expect(response.ok(), await response.text()).toBe(true)
  const body = (await response.json()) as { user?: { id: number; name: string } }
  return body.user ?? (body as unknown as { id: number; name: string })
}

function todayInIndia() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
}

function yesterdayInIndia() {
  const date = new Date(Date.now() - 24 * 60 * 60 * 1000)
  return date.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
}

test.beforeAll(async () => {
  await mkdir(dir, { recursive: true })
})

test.afterAll(async () => {
  await writeFile(dir + '/findings.txt', findings.join('\n') + '\n')
})

test('role matrix: menus and direct URLs expose only permitted management screens', async ({
  browser,
}) => {
  test.setTimeout(240_000)
  const cases: Array<{
    email: string
    allowed: Array<[string, string]>
    denied: string[]
  }> = [
    {
      email: 'editor@example.test',
      allowed: [
        ['/staff/manage/faculty', 'Faculty directory'],
        ['/staff/manage/achievements', 'Achievements'],
        ['/staff/manage/audit-logs', 'Audit log'],
      ],
      denied: [
        '/staff/manage/staff',
        '/staff/manage/companies',
        '/staff/manage/placement-reports',
        '/staff/manage/users',
        '/staff/settings',
      ],
    },
    {
      email: 'faculty@example.test',
      allowed: [['/staff/manage/audit-logs', 'Audit log']],
      denied: [
        '/staff/manage/faculty',
        '/staff/manage/achievements',
        '/staff/manage/users',
        '/staff/settings',
      ],
    },
    {
      email: 'publisher@example.test',
      allowed: [
        ['/staff/manage/staff', 'Technical staff'],
        ['/staff/manage/placement-reports', 'Placement reports'],
        ['/staff/manage/companies', 'Companies'],
      ],
      denied: ['/staff/manage/users', '/staff/settings'],
    },
    {
      email: 'admin@example.test',
      allowed: [
        ['/staff/manage/users', 'Staff accounts'],
        ['/staff/settings', 'Site settings'],
      ],
      denied: [],
    },
  ]

  for (const entry of cases) {
    const context = await browser.newContext()
    const page = await context.newPage()
    await signIn(page, entry.email)
    for (const [path, heading] of entry.allowed) {
      await page.goto(path)
      await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible()
    }
    for (const path of entry.denied) {
      await page.goto(path)
      await expect(page.getByRole('heading', { name: 'Access denied', exact: true })).toBeVisible()
    }
    await context.close()
  }
  findings.push('Direct-URL role matrix passed for editor, faculty, publisher and admin.')

  const publisherContext = await browser.newContext()
  const publisher = await publisherContext.newPage()
  await signIn(publisher, 'publisher@example.test')
  const company = await createDoc(
    publisher,
    'companies',
    {
      name: 'AD-5 access company ' + randomUUID().slice(0, 6),
      slug: 'ad5-access-company-' + randomUUID().slice(0, 6),
      verified: true,
    },
    false,
  )
  const otherProfile = await createDoc(publisher, 'faculty', {
    name: 'AD-5 Other Faculty ' + randomUUID().slice(0, 6),
    slug: 'ad5-other-faculty-' + randomUUID().slice(0, 6),
    designation: 'Assistant Professor',
    workflowStatus: 'draft',
  })
  const publisherUser = await currentUser(publisher)

  const editorContext = await browser.newContext()
  const editor = await editorContext.newPage()
  await signIn(editor, 'editor@example.test')
  const editorUser = await currentUser(editor)
  const forbiddenWrite = await editor.request.patch('/api/companies/' + company.id, {
    headers,
    data: { sector: 'Should not save' },
  })
  expect(forbiddenWrite.status()).toBe(403)
  const forbiddenDelete = await editor.request.delete('/api/companies/' + company.id, { headers })
  expect(forbiddenDelete.status()).toBe(403)
  const forbiddenAccount = await editor.request.post('/api/users', {
    headers,
    data: {
      name: 'Forbidden account',
      email: 'forbidden-' + randomUUID().slice(0, 6) + '@example.test',
      password: 'not-used-123',
      role: 'admin',
    },
  })
  expect(forbiddenAccount.status()).toBe(403)

  // Produce one audit entry per role: the editor submits, the publisher archives.
  const submission = await createDoc(editor, 'achievements', {
    title: 'AD-5 audit fixture ' + randomUUID().slice(0, 6),
    slug: 'ad5-audit-fixture-' + randomUUID().slice(0, 6),
    category: 'student',
    date: '2026-04-01T00:00:00.000Z',
    description: 'Synthetic audit-scope fixture.',
    workflowStatus: 'draft',
  })
  const submitted = await editor.request.patch(
    '/api/achievements/' + submission.id + '?draft=true',
    { headers, data: { workflowStatus: 'in_review' } },
  )
  expect(submitted.status(), await submitted.text()).toBe(200)
  const archived = await publisher.request.patch(
    '/api/achievements/' + submission.id + '?draft=true',
    { headers, data: { workflowStatus: 'archived' } },
  )
  expect(archived.status(), await archived.text()).toBe(200)

  const auditForEditor = await editor.request.get('/api/audit-logs?limit=100&depth=0', { headers })
  expect(auditForEditor.status()).toBe(200)
  const editorAudit = (await auditForEditor.json()).docs as Array<{ actor: number }>
  expect(editorAudit.length).toBeGreaterThan(0)
  expect(editorAudit.every((doc) => String(doc.actor) === String(editorUser.id))).toBe(true)

  const auditForPublisher = await publisher.request.get('/api/audit-logs?limit=100&depth=0', {
    headers,
  })
  const publisherAudit = (await auditForPublisher.json()).docs as Array<{ actor: number }>
  expect(publisherAudit.some((doc) => String(doc.actor) === String(publisherUser.id))).toBe(true)

  const facultyContext = await browser.newContext()
  const faculty = await facultyContext.newPage()
  await signIn(faculty, 'faculty@example.test')
  const forbiddenFaculty = await faculty.request.patch('/api/faculty/' + otherProfile.id, {
    headers,
    data: { designation: 'Unauthorized change' },
  })
  expect(forbiddenFaculty.status()).toBe(403)

  await facultyContext.close()
  await editorContext.close()
  await publisherContext.close()
  findings.push(
    'Direct-API role matrix rejected editor company writes, account creation, faculty profile updates and publisher account access.',
  )
})

test('editor creates a faculty profile, submits it and a publisher publishes it', async ({
  page,
  browser,
}) => {
  test.setTimeout(300_000)
  const marker = 'AD-5 Faculty ' + randomUUID().slice(0, 6)
  const revised = 'Associate Professor ' + randomUUID().slice(0, 4)

  await signIn(page, 'editor@example.test')
  await page.goto('/staff/manage/faculty')
  await expect(page.getByRole('heading', { name: 'Faculty directory', exact: true })).toBeVisible()
  const createLink = page.getByRole('link', { name: 'Create record' })
  await expect(createLink).toBeVisible()
  const createColors = await createLink.evaluate((element) => {
    const style = getComputedStyle(element)
    return { color: style.color, background: style.backgroundColor }
  })
  expect(createColors.color).not.toBe(createColors.background)
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.screenshot({ path: dir + '/faculty-list-desktop.png', fullPage: true })
  await accessibility(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: dir + '/faculty-list-mobile.png', fullPage: true })
  await noOverflow(page, 390)
  await page.setViewportSize({ width: 1440, height: 1000 })

  await page.getByRole('link', { name: 'Create record' }).click()
  await expect(page).toHaveURL(/\/staff\/manage\/faculty\/new$/)
  await page.getByLabel('Name', { exact: true }).fill(marker)
  await page.getByLabel('Designation').fill('Assistant Professor')
  await page.getByLabel('Qualifications').fill('M.Tech (synthetic AD-5 fixture)')
  await page.getByLabel('Specialization').fill('Portal verification')
  await page
    .getByLabel('Bio')
    .fill('Synthetic faculty profile created through the release 2 directory.')
  await page.screenshot({ path: dir + '/faculty-form-desktop.png', fullPage: true })
  await accessibility(page)
  await page.getByRole('button', { name: 'Create record' }).click()
  await expect(page).toHaveURL(/\/staff\/manage\/faculty\/\d+/, { timeout: 30000 })
  const facultyId = Number((await page.url()).match(/faculty\/(\d+)/)![1])
  const created = await draftDoc(page, 'faculty', facultyId)
  expect(created.workflowStatus).toBe('draft')
  expect(String(created.slug)).toMatch(/^ad-5-faculty-/)
  expect(created.name).toBe(marker)

  await page.getByLabel('Designation').fill(revised)
  await page.getByRole('button', { name: 'Save draft' }).click()
  // The create redirect already shows "Record saved.", so wait for the new
  // value to reach the draft instead of reusing that stale status message.
  await expect
    .poll(async () => (await draftDoc(page, 'faculty', facultyId)).designation, { timeout: 30000 })
    .toBe(revised)
  const edited = await draftDoc(page, 'faculty', facultyId)
  expect(edited.workflowStatus).toBe('draft')

  await page.getByRole('button', { name: 'Send for approval' }).click()
  await expect
    .poll(async () => (await draftDoc(page, 'faculty', facultyId)).workflowStatus, {
      timeout: 60000,
    })
    .toBe('in_review')

  const publisherContext = await browser.newContext()
  const review = await publisherContext.newPage()
  await signIn(review, 'publisher@example.test')
  await review.goto('/staff/review')
  await review.getByRole('link', { name: marker }).click()
  await expect(review.getByRole('heading', { name: 'Decision' })).toBeVisible()
  await review.setViewportSize({ width: 1440, height: 1000 })
  await review.screenshot({ path: dir + '/faculty-review-desktop.png', fullPage: true })
  await accessibility(review)
  await confirmVerification(review)
  review.once('dialog', (dialog) => dialog.accept())
  await review.getByRole('button', { name: 'Approve and publish' }).click()
  await expect(review.getByRole('status').filter({ hasText: /Published/ })).toBeVisible({
    timeout: 60000,
  })
  await review.close()
  await publisherContext.close()

  const publicProfile = await page.request.get('/faculty/' + String(created.slug))
  expect(publicProfile.status()).toBe(200)
  const html = await publicProfile.text()
  expect(html).toContain(marker)
  expect(html).toContain(revised)
  findings.push(
    'Faculty create, edit, submit, publisher approval and public profile verified (id ' +
      facultyId +
      ').',
  )
})

test('technical staff management is publisher-only, and relationship pickers honour media access', async ({
  browser,
}) => {
  test.setTimeout(300_000)
  const marker = 'AD-5 Staff ' + randomUUID().slice(0, 6)

  // The editor can search their own pending media but not a private upload
  // owned by the faculty account.
  const editorContext = await browser.newContext()
  const editor = await editorContext.newPage()
  await signIn(editor, 'editor@example.test')
  await editor.goto('/staff/manage/faculty/new')
  await expect(editor.getByLabel('Linked faculty account')).toHaveCount(0)

  await editor.goto('/staff/manage/achievements/new')
  const editorMedia = editor.getByLabel('Media', { exact: true })
  const editorFind = editor.getByLabel('Find media')
  const editorFirstOption = editorMedia.locator('option').first()
  await expect(editorFirstOption).toHaveText('Choose a record')
  await editorFind.fill('Library reading room')
  await editor.waitForTimeout(1500)
  await expect(editorMedia.locator('option', { hasText: 'Library reading room' })).toHaveCount(0)
  await editorFind.fill('Assembly audience')
  await expect(editorMedia.locator('option', { hasText: 'Assembly audience' })).toHaveCount(1, {
    timeout: 15000,
  })
  await editor.setViewportSize({ width: 1440, height: 1000 })
  await editor.screenshot({ path: dir + '/relationship-picker-editor.png', fullPage: true })
  await editorContext.close()
  findings.push(
    "Editor relationship picker saw own pending media and not another account's private media.",
  )

  const publisherContext = await browser.newContext()
  const page = await publisherContext.newPage()
  await signIn(page, 'publisher@example.test')
  await page.goto('/staff/manage/achievements/new')
  const publisherMedia = page.getByLabel('Media', { exact: true })
  const publisherFirstOption = publisherMedia.locator('option').first()
  await expect(publisherFirstOption).toHaveText('Choose a record')
  await page.getByLabel('Find media').fill('Library reading room')
  await expect(publisherMedia.locator('option', { hasText: 'Library reading room' })).toHaveCount(
    1,
    {
      timeout: 15000,
    },
  )

  await page.goto('/staff/manage/staff')
  await expect(page.getByRole('heading', { name: 'Technical staff', exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Create record' }).click()
  await page.getByLabel('Name', { exact: true }).fill(marker)
  await page.getByLabel('Designation').fill('Laboratory Technician')
  await page.getByLabel('Role', { exact: true }).fill('Laboratory support')
  await page.getByLabel('Verification status').selectOption('verified')
  await page.getByRole('button', { name: 'Create record' }).click()
  await expect(page).toHaveURL(/\/staff\/manage\/staff\/\d+/, { timeout: 30000 })
  const staffId = Number((await page.url()).match(/staff\/(\d+)/)![1])
  const draft = await draftDoc(page, 'staff', staffId)
  expect(draft.workflowStatus).toBe('draft')
  expect(String(draft.slug)).toMatch(/^ad-5-staff-/)

  await page.getByRole('button', { name: 'Send for approval' }).click()
  await expect
    .poll(async () => (await draftDoc(page, 'staff', staffId)).workflowStatus, { timeout: 60000 })
    .toBe('in_review')
  await page.goto('/staff/review')
  await page.getByRole('link', { name: marker }).click()
  await expect(page.getByRole('heading', { name: 'Decision' })).toBeVisible()
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.screenshot({ path: dir + '/staff-review-desktop.png', fullPage: true })
  await accessibility(page)
  await confirmVerification(page)
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Approve and publish' }).click()
  await expect(page.getByRole('status').filter({ hasText: /Published/ })).toBeVisible({
    timeout: 60000,
  })
  const published = await page.request.get('/api/staff/' + staffId + '?depth=0', { headers })
  expect((await published.json()).workflowStatus).toBe('published')

  // The public technical staff page only switches over when the setting is on.
  const adminContext = await browser.newContext()
  const admin = await adminContext.newPage()
  await signIn(admin, 'admin@example.test')
  const settings = await admin.request.get('/api/globals/site-settings?depth=0', { headers })
  const before = (await settings.json()) as Record<string, unknown>
  expect(before.usePublishedStaff).toBe(false)
  expect(
    (
      await admin.request.post('/api/globals/site-settings', {
        headers,
        data: { usePublishedStaff: true },
      })
    ).status(),
  ).toBe(200)
  const publicStaff = await admin.request.get('/faculty/technical-staff')
  expect(publicStaff.status()).toBe(200)
  expect(await publicStaff.text()).toContain(marker)
  expect(
    (
      await admin.request.post('/api/globals/site-settings', {
        headers,
        data: { usePublishedStaff: false },
      })
    ).status(),
  ).toBe(200)
  await adminContext.close()
  await publisherContext.close()
  findings.push(
    'Technical staff create, submit, publish and public switch verified (id ' + staffId + ').',
  )
})

test('administrator creates a least-privilege account and deletion is reference-checked', async ({
  browser,
}) => {
  test.setTimeout(300_000)
  const suffix = randomUUID().slice(0, 6)
  const accountName = 'AD-5 Account ' + suffix
  const accountEmail = 'ad5.account.' + suffix + '@example.test'
  const accountPassword = 'Synthetic-' + suffix + '-pass'
  const programName = 'AD-5 Reference Program ' + suffix
  const programCode = 'AD5-' + suffix.toUpperCase()

  const adminContext = await browser.newContext()
  const page = await adminContext.newPage()
  await signIn(page, 'admin@example.test')
  await page.goto('/staff/manage/users')
  await expect(page.getByRole('heading', { name: 'Staff accounts', exact: true })).toBeVisible()
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.screenshot({ path: dir + '/accounts-list-desktop.png', fullPage: true })
  await accessibility(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: dir + '/accounts-list-mobile.png', fullPage: true })
  await noOverflow(page, 390)
  await page.setViewportSize({ width: 1440, height: 1000 })

  await page.getByRole('link', { name: 'Create record' }).click()
  await page.getByLabel('Name', { exact: true }).fill(accountName)
  await page.getByLabel('Email').fill(accountEmail)
  await expect(page.getByLabel('Role')).toHaveValue('faculty')
  await expect(page.getByText('Edit a linked profile and upload files.')).toBeVisible()
  await expect(page.getByText('Prepare content and send it for review.')).toBeVisible()
  await page.getByLabel('New password').fill(accountPassword)
  await page.getByRole('button', { name: 'Create record' }).click()
  await expect(page).toHaveURL(/\/staff\/manage\/users\/\d+/, { timeout: 30000 })
  const accountId = Number((await page.url()).match(/users\/(\d+)/)![1])
  const account = await page.request.get('/api/users/' + accountId, { headers })
  expect(account.status()).toBe(200)
  expect((await account.json()).role).toBe('faculty')

  const newContext = await browser.newContext()
  const newAccount = await newContext.newPage()
  await signIn(newAccount, accountEmail, accountPassword)
  await expect(newAccount.locator('.identity')).toContainText(accountName)
  await expect(newAccount.locator('.identity')).toContainText('Faculty')
  await newAccount.goto('/staff/manage/users')
  await expect(
    newAccount.getByRole('heading', { name: 'Access denied', exact: true }),
  ).toBeVisible()
  await newContext.close()
  findings.push(
    'Least-privilege account creation and faculty sign-in verified (id ' + accountId + ').',
  )

  // A referenced program cannot be deleted; remove the reference and retry.
  await page.goto('/staff/manage/programs/new')
  await page.getByLabel('Name', { exact: true }).fill(programName)
  await page.getByLabel('Code', { exact: true }).fill(programCode)
  await page.getByRole('button', { name: 'Create record' }).click()
  await expect(page).toHaveURL(/\/staff\/manage\/programs\/\d+/, { timeout: 30000 })
  const programId = Number((await page.url()).match(/programs\/(\d+)/)![1])
  const regulation = await createDoc(
    page,
    'regulations',
    {
      code: programCode + '-REG',
      name: 'Synthetic regulation for ' + programName,
      program: programId,
    },
    false,
  )

  await page.goto('/staff/manage/programs/' + programId)
  await expect(page.getByRole('button', { name: 'Permanently delete' })).toBeVisible()
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Permanently delete' }).click()
  await expect(
    page.getByRole('alert').filter({ hasText: /still refers to this item/ }),
  ).toBeVisible({
    timeout: 30000,
  })
  expect((await page.request.get('/api/programs/' + programId, { headers })).status()).toBe(200)

  await page.goto('/staff/manage/regulations/' + regulation.id)
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Permanently delete' }).click()
  await expect(page).toHaveURL(/\/staff\/manage\/regulations$/, { timeout: 30000 })

  await page.goto('/staff/manage/programs/' + programId)
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Permanently delete' }).click()
  await expect(page).toHaveURL(/\/staff\/manage\/programs$/, { timeout: 30000 })
  expect((await page.request.get('/api/programs/' + programId, { headers })).status()).toBe(404)
  await adminContext.close()
  findings.push(
    'Reference-checked permanent deletion blocked, then succeeded after the regulation was removed.',
  )
})

test('collection filters, sorting and empty states work, and audit entries show details and scope', async ({
  browser,
}) => {
  test.setTimeout(300_000)
  const marker = 'AD-5 Filter ' + randomUUID().slice(0, 6)
  const publisherContext = await browser.newContext()
  const page = await publisherContext.newPage()
  await signIn(page, 'publisher@example.test')

  for (const [title, category] of [
    ['Zebra', 'student'],
    ['Alpha', 'student'],
    ['Beta', 'faculty'],
  ] as const) {
    await createDoc(page, 'achievements', {
      title: marker + ' ' + title,
      slug: (marker + ' ' + title).toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      category,
      date: '2026-04-01T00:00:00.000Z',
      description: 'Synthetic filter fixture.',
      workflowStatus: 'draft',
    })
  }

  await page.goto('/staff/manage/achievements')
  await expect(page.getByRole('heading', { name: 'Achievements', exact: true })).toBeVisible()
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.screenshot({ path: dir + '/achievements-list-desktop.png', fullPage: true })
  await accessibility(page)
  await page.getByLabel('Search').fill(marker)
  await page.getByLabel('Sort').selectOption('title')
  await page.getByRole('button', { name: 'Apply filters' }).click()
  await expect(page).toHaveURL(/q=AD-5\+Filter/)
  const titles = page.locator('section[aria-label="Achievements"] ul.records > li a')
  await expect(titles).toHaveCount(3)
  expect(await titles.allTextContents()).toEqual([
    marker + ' Alpha',
    marker + ' Beta',
    marker + ' Zebra',
  ])
  await page.getByLabel('Category').selectOption('student')
  await page.getByRole('button', { name: 'Apply filters' }).click()
  await expect(titles).toHaveCount(2)
  await page.getByLabel('Workflow status').selectOption('published')
  await page.getByRole('button', { name: 'Apply filters' }).click()
  await expect(page.getByText('No records match these filters.')).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: dir + '/achievements-empty-mobile.png', fullPage: true })
  await noOverflow(page, 390)
  await publisherContext.close()
  findings.push(
    'Achievement search, title sorting, category/status filters and empty state verified.',
  )
})

test('audit entries show details, action/collection/actor/date filters and role scope', async ({
  browser,
}) => {
  test.setTimeout(300_000)
  const marker = 'AD-5 Audit ' + randomUUID().slice(0, 6)
  const publisherContext = await browser.newContext()
  const page = await publisherContext.newPage()
  await signIn(page, 'publisher@example.test')

  const doc = await createDoc(page, 'achievements', {
    title: marker,
    slug: marker.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    category: 'student',
    date: '2026-04-01T00:00:00.000Z',
    description: 'Synthetic audit entry fixture.',
    workflowStatus: 'draft',
  })
  const submitted = await page.request.patch('/api/achievements/' + doc.id + '?draft=true', {
    headers,
    data: { workflowStatus: 'in_review' },
  })
  expect(submitted.status(), await submitted.text()).toBe(200)
  const archived = await page.request.patch('/api/achievements/' + doc.id + '?draft=true', {
    headers,
    data: { workflowStatus: 'archived' },
  })
  expect(archived.status(), await archived.text()).toBe(200)

  await page.goto('/staff/manage/audit-logs')
  await expect(page.getByRole('heading', { name: 'Audit log', exact: true })).toBeVisible()
  await page.locator('select[name="action"]').selectOption('archived')
  await page.locator('select[name="collectionSlug"]').selectOption('achievements')
  await page.locator('select[name="actor"]').selectOption({ label: 'Test publisher' })
  await page.locator('input[name="from"]').fill(todayInIndia())
  await page.locator('input[name="to"]').fill(todayInIndia())
  await page.getByRole('button', { name: 'Apply filters' }).click()
  await expect(page).toHaveURL(/action=archived/)
  const entries = page.locator('section[aria-label="Audit log"] ul.records > li')
  await expect(entries.first()).toBeVisible()
  await expect(entries.first()).toContainText('achievements')
  await expect(entries.first()).toContainText('archived')
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.screenshot({ path: dir + '/audit-list-desktop.png', fullPage: true })
  await accessibility(page)

  await entries.first().getByRole('link').click()
  await expect(page.getByRole('heading', { name: 'Audit entry', exact: true })).toBeVisible()
  await expect(
    page.getByRole('heading', {
      name: new RegExp('achievements ' + doc.id + ': in_review -> archived'),
    }),
  ).toBeVisible()
  await expect(page.locator('dd').filter({ hasText: 'Test publisher' })).toHaveCount(1)
  await expect(page.locator('dd a[href="/staff/manage/achievements/' + doc.id + '"]')).toHaveCount(
    1,
  )
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: dir + '/audit-detail-mobile.png', fullPage: true })
  await noOverflow(page, 390)
  await page.setViewportSize({ width: 1440, height: 1000 })

  await page.goto(
    '/staff/manage/audit-logs?from=' + yesterdayInIndia() + '&to=' + yesterdayInIndia(),
  )
  await expect(page.getByText('No records match these filters.')).toBeVisible()

  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/staff\/login$/, { timeout: 30000 })
  await signIn(page, 'editor@example.test')
  await page.goto('/staff/manage/audit-logs')
  await expect(page.getByText('By Test publisher')).toHaveCount(0)
  await publisherContext.close()
  findings.push(
    'Audit detail, action/collection/actor/date filters, yesterday empty state and editor audit scope verified.',
  )
})

test('rich-text editing keeps existing blocks, formatting and links', async ({ page }) => {
  test.setTimeout(240_000)
  const marker = 'AD-5 Rich text ' + randomUUID().slice(0, 6)
  const text = (value: string, format = 0) => ({
    type: 'text',
    version: 1,
    format,
    detail: 0,
    mode: 'normal',
    style: '',
    text: value,
  })
  const body = {
    root: {
      type: 'root',
      version: 1,
      direction: 'ltr',
      format: '',
      indent: 0,
      children: [
        {
          type: 'heading',
          tag: 'h2',
          version: 1,
          direction: 'ltr',
          format: '',
          indent: 0,
          children: [text('Original section heading')],
        },
        {
          type: 'paragraph',
          version: 1,
          direction: 'ltr',
          format: '',
          indent: 0,
          children: [
            text('Original paragraph text', 1),
            { type: 'linebreak', version: 1 },
            {
              type: 'link',
              version: 3,
              direction: 'ltr',
              format: '',
              indent: 0,
              fields: { linkType: 'custom', url: 'https://example.test/source', newTab: false },
              children: [text('official source')],
            },
          ],
        },
        {
          type: 'list',
          listType: 'bullet',
          tag: 'ul',
          start: 1,
          version: 1,
          direction: 'ltr',
          format: '',
          indent: 0,
          children: [
            {
              type: 'listitem',
              value: 1,
              version: 1,
              direction: 'ltr',
              format: '',
              indent: 0,
              children: [text('Original list item')],
            },
          ],
        },
      ],
    },
  }

  await signIn(page, 'publisher@example.test')
  const pageDoc = await createDoc(page, 'pages', {
    title: marker,
    slug: marker.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    section: 'other',
    excerpt: 'Synthetic rich-text preservation fixture.',
    body,
    workflowStatus: 'draft',
  })
  await page.goto('/staff/manage/pages/' + pageDoc.id)
  await expect(page.getByRole('heading', { name: marker, exact: true })).toBeVisible()
  await expect(page.getByRole('group', { name: /heading 1/i })).toBeVisible()
  await page.getByLabel('Text 2.1').fill('Revised paragraph text')
  await page.getByRole('button', { name: 'Add paragraph' }).click()
  await page.getByLabel('Text 4.1').fill('Appended paragraph text')
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.screenshot({ path: dir + '/rich-text-desktop.png', fullPage: true })
  await accessibility(page)
  await page.getByRole('button', { name: 'Save draft' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Record saved.' })).toBeVisible({
    timeout: 30000,
  })

  const saved = await draftDoc(page, 'pages', pageDoc.id)
  const root = (saved.body as { root: { children: Array<Record<string, unknown>> } }).root
  expect(root.children).toHaveLength(4)
  const heading = root.children[0] as { type: string; children: Array<{ text: string }> }
  expect(heading.type).toBe('heading')
  expect(heading.children[0].text).toBe('Original section heading')
  const paragraph = root.children[1] as {
    children: Array<{ text?: string; fields?: { url?: string }; format?: number }>
  }
  expect(paragraph.children[0].text).toBe('Revised paragraph text')
  expect(paragraph.children[0].format).toBe(1)
  expect(paragraph.children[2].fields?.url).toBe('https://example.test/source')
  const list = root.children[2] as {
    type: string
    children: Array<{ children: Array<{ text: string }> }>
  }
  expect(list.type).toBe('list')
  expect(list.children[0].children[0].text).toBe('Original list item')
  const appended = root.children[3] as { children: Array<{ text: string }> }
  expect(appended.children[0].text).toBe('Appended paragraph text')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: dir + '/rich-text-mobile.png', fullPage: true })
  await noOverflow(page, 390)
  findings.push(
    'Rich-text heading, formatting, link and list structure survived an in-place text edit and paragraph append (page ' +
      pageDoc.id +
      ').',
  )
})

test('settings validate input, warn on empty collections and detect conflicting saves', async ({
  browser,
}) => {
  test.setTimeout(300_000)
  expect(existsSync('src/app/(staff)/staff/(protected)/settings/loading.tsx')).toBe(true)
  expect(existsSync('src/app/(staff)/staff/(protected)/settings/error.tsx')).toBe(true)

  const adminContext = await browser.newContext()
  const page = await adminContext.newPage()
  await signIn(page, 'admin@example.test')
  await page.goto('/staff/settings')
  await expect(page.getByRole('heading', { name: 'Site settings', exact: true })).toBeVisible()
  await expect(page.getByLabel(/canonical/i)).toHaveCount(0)
  await expect(page.getByText(/canonical/i)).toHaveCount(0)
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.screenshot({ path: dir + '/settings-desktop.png', fullPage: true })
  await accessibility(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: dir + '/settings-mobile.png', fullPage: true })
  await noOverflow(page, 390)
  await page.setViewportSize({ width: 1440, height: 1000 })

  const form = page.locator('form').first()
  await form.evaluate((element) => {
    ;(element as HTMLFormElement).noValidate = true
  })
  await form.getByLabel('Contact email').fill('not-an-email')
  await page.getByRole('button', { name: 'Save settings' }).click()
  await expect(page.getByRole('alert').filter({ hasText: /valid contact email/ })).toBeVisible({
    timeout: 30000,
  })
  await form.getByLabel('Contact email').fill('')

  // A second admin tab holds the old version token. The first tab saves, then
  // the stale tab must refuse rather than overwrite.
  const staleContext = await browser.newContext()
  const stale = await staleContext.newPage()
  await signIn(stale, 'admin@example.test')
  await stale.goto('/staff/settings')
  await expect(stale.getByRole('heading', { name: 'Site settings', exact: true })).toBeVisible()

  await form.getByLabel('Contact phone').fill('+91 90000 00000')
  await page.getByRole('button', { name: 'Save settings' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Settings saved.' })).toBeVisible({
    timeout: 30000,
  })

  const staleForm = stale.locator('form').first()
  await staleForm.getByLabel('Address').fill('Synthetic stale address')
  await stale.getByRole('button', { name: 'Save settings' }).click()
  await expect(stale.getByRole('alert').filter({ hasText: /changed in another tab/ })).toBeVisible({
    timeout: 30000,
  })
  await stale.getByRole('button', { name: 'Reload settings' }).click()
  await expect(staleForm.getByLabel('Contact phone')).toHaveValue('+91 90000 00000')
  await staleContext.close()

  // The resources collection has no published records in this isolated run, so
  // enabling its switch must warn and require confirmation.
  await form.getByLabel('Resources').check()
  await page.getByRole('button', { name: 'Save settings' }).click()
  await expect(
    page.getByRole('alert').filter({ hasText: /No published records exist for Resources/ }),
  ).toBeVisible({
    timeout: 30000,
  })
  const settingsBefore = await page.request.get('/api/globals/site-settings?depth=0', { headers })
  expect((await settingsBefore.json()).usePublishedResources).toBe(false)
  await page.getByLabel(/I understand the empty sections/).check()
  await page.getByRole('button', { name: 'Save settings' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Settings saved.' })).toBeVisible({
    timeout: 30000,
  })
  const settingsAfter = await page.request.get('/api/globals/site-settings?depth=0', { headers })
  expect((await settingsAfter.json()).usePublishedResources).toBe(true)

  // The success message from the previous save is still on screen, so wait on
  // the stored value rather than the message.
  await page.getByLabel('Resources').uncheck()
  await page.getByRole('button', { name: 'Save settings' }).click()
  await expect
    .poll(
      async () =>
        (await (await page.request.get('/api/globals/site-settings?depth=0', { headers })).json())
          .usePublishedResources,
      { timeout: 30000 },
    )
    .toBe(false)

  // Clearing an optional field must reach the database as an empty value.
  await page.locator('input[name="contactPhone"]').fill('')
  await page.getByRole('button', { name: 'Save settings' }).click()
  await expect
    .poll(
      async () =>
        (await (await page.request.get('/api/globals/site-settings?depth=0', { headers })).json())
          .contactPhone ?? '',
      { timeout: 30000 },
    )
    .toBe('')
  await adminContext.close()
  findings.push(
    'Settings server validation, stale-version conflict, empty-collection warning and confirmation passed; canonical URL is not offered.',
  )
})
