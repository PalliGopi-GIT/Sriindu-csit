import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'

const dir = 'docs/audit/staff-ad6'
const origin = 'http://localhost:3494'
const headers = { Origin: origin }
const findings: string[] = []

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

async function api(
  page: Page,
  method: 'get' | 'post' | 'patch' | 'delete',
  url: string,
  data?: unknown,
) {
  const response = await page.request[method](url, { headers, data })
  return { status: response.status(), text: await response.text() }
}

async function firstDoc(page: Page, collection: string, where: string, draft = false) {
  const response = await page.request.get(
    '/api/' + collection + '?limit=1&depth=0&where' + where + (draft ? '&draft=true' : ''),
    { headers },
  )
  expect(response.status(), await response.text()).toBe(200)
  const body = (await response.json()) as { docs: Array<Record<string, unknown>> }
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

async function activeElement(page: Page) {
  return page.evaluate(() => {
    const element = document.activeElement as HTMLElement | null
    const style = element ? getComputedStyle(element) : null
    return {
      tag: element?.tagName ?? 'none',
      key:
        (element?.tagName ?? 'none') +
        ':' +
        (element?.getAttribute('aria-label') ?? element?.textContent?.trim().slice(0, 40) ?? ''),
      text: element?.textContent?.trim().slice(0, 60) ?? '',
      outline: style?.outlineStyle ?? 'none',
      focusVisible: element?.matches(':focus-visible') ?? false,
      html: (element?.outerHTML ?? '').replace(/\s+/g, ' ').slice(0, 240),
    }
  })
}

/**
 * Manual keyboard pass. On a signed-in screen the skip link must be the first
 * tab stop and must move focus to the workspace; on the anonymous screens the
 * first tab stop is the first form field. Every following focus stop in the
 * page body must have a visible indicator. The loop stops when focus leaves the
 * document (browser chrome) or after twelve stops, so screens with few controls
 * are not penalised.
 */
type TraceStop = {
  index: number
  tag: string
  key: string
  outline: string
  focusVisible: boolean
  html: string
}

const keyboardTrace: Array<{ screen: string; stops: TraceStop[] }> = []

async function writeKeyboardTrace() {
  const body = JSON.stringify(keyboardTrace, null, 2) + '\n'
  // The repository sits inside a synced folder, so a single write can lose a
  // race with the sync client. Retry briefly instead of failing the pass.
  for (let attempt = 0; ; attempt++) {
    try {
      await writeFile(dir + '/keyboard-trace.json', body)
      return
    } catch (error) {
      if (attempt === 2) throw error
      await delay(200)
    }
  }
}

async function keyboardTraversal(page: Page, screen: string, mode: 'signed-in' | 'anonymous') {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  const seen = new Set<string>()
  const stops: TraceStop[] = []
  if (mode === 'signed-in') {
    await page.keyboard.press('Tab')
    const first = await activeElement(page)
    expect(first.text, screen + ': first tab stop is the skip link').toContain('Skip to workspace')
    expect(first.outline, screen + ': skip link has a visible focus indicator').not.toBe('none')
    await page.keyboard.press('Enter')
    await expect(page.locator('#workspace'), screen + ': skip link moves focus').toBeFocused()
    stops.push({
      index: 0,
      tag: first.tag,
      key: first.key,
      outline: first.outline,
      focusVisible: first.focusVisible,
      html: first.html,
    })
  }
  // Keep the trace in memory and write it once when the traversal ends (see
  // the test body), so a failing stop is still recorded without touching the
  // file on every tab press.
  keyboardTrace.push({ screen, stops })
  for (let index = 0; index < 12; index++) {
    await page.keyboard.press('Tab')
    const active = await activeElement(page)
    stops.push({
      index: stops.length,
      tag: active.tag,
      key: active.key,
      outline: active.outline,
      focusVisible: active.focusVisible,
      html: active.html,
    })
    if (active.tag === 'BODY' || active.tag === 'HTML') break
    expect(
      active.outline,
      screen +
        ': focused ' +
        active.key +
        ' at stop ' +
        stops.length +
        ' (focus-visible ' +
        active.focusVisible +
        ') has a visible outline: ' +
        active.html,
    ).not.toBe('none')
    seen.add(active.key)
  }
  // A signed-in shell must expose at least two controls after the skip link.
  // The sparse password-help page has a single link, so one stop is complete.
  const minimumStops = mode === 'signed-in' ? 2 : 1
  expect(seen.size, screen + ': focus advances through the screen').toBeGreaterThanOrEqual(
    minimumStops,
  )
}

test.beforeAll(async () => {
  await mkdir(dir, { recursive: true })
})

test.afterAll(async () => {
  await writeFile(dir + '/findings.txt', findings.join('\n') + '\n')
})

test('complete role matrix rejects direct URL, API, publication, archive, delete and consent abuse', async ({
  browser,
}) => {
  test.setTimeout(300_000)

  // Anonymous visitors cannot open any staff screen. The redirect must be a
  // real server response (not a streamed 200 loading shell with a client-side
  // redirect): the session gate runs in the protected layout, above every
  // route's loading.tsx Suspense boundary.
  const anon = await browser.newContext()
  const anonPage = await anon.newPage()
  for (const path of [
    '/staff',
    '/staff/account',
    '/staff/media',
    '/staff/settings',
    '/staff/manage/faculty',
    '/staff/manage/users',
  ]) {
    const response = await anonPage.request.get(path, { maxRedirects: 0 })
    expect(response.status(), path).toBe(307)
    expect(response.headers().location ?? '', path).toContain('/staff/login')
    const body = await response.text()
    expect(body, path).not.toContain('Sign out')
    expect(body, path).not.toContain('Staff accounts')
  }
  // The native CMS route is Payload's generated page under a streaming
  // generateMetadata boundary. An anonymous request may therefore receive a
  // 200 shell that carries only the RSC redirect instruction (see the 26 Dec
  // note in PROJECT_REFERENCE.md §3.1) or a 302/307/308 from the server-side
  // redirect. In every case there must be no signed-in CMS frame, and the
  // browser must land on the CMS login form.
  const adminResponse = await anonPage.request.get('/admin', { maxRedirects: 0 })
  expect([200, 302, 307, 308]).toContain(adminResponse.status())
  await anonPage.goto('/admin')
  await expect(anonPage).toHaveURL(/\/admin\/login/, { timeout: 30000 })
  await expect(anonPage.locator('input[name="email"]')).toBeVisible({ timeout: 30000 })
  await anonPage.goto('/staff/manage/users')
  await expect(anonPage).toHaveURL(/\/staff\/login/)
  await anon.close()
  findings.push('Anonymous staff URLs and the native CMS route redirect to sign-in.')

  const publisherContext = await browser.newContext()
  const publisher = await publisherContext.newPage()
  await signedIn(publisher, 'publisher@example.test')
  const publisherMe = (await (await publisher.request.get('/api/users/me', { headers })).json())
    .user as { id: number; role: string }
  const notice = await api(publisher, 'post', '/api/announcements?draft=true', {
    title: 'AD-6 permission fixture ' + Date.now(),
    excerpt: 'Synthetic record used by the AD-6 permission matrix.',
    workflowStatus: 'draft',
  })
  expect(notice.status, notice.text).toBe(201)
  const noticeId = (JSON.parse(notice.text).doc as { id: number }).id
  const media = await firstDoc(publisher, 'media', '[consentStatus][equals]=pending')
  expect(media?.id).toBeTruthy()
  const mediaId = Number(media.id)
  const profile = await firstDoc(publisher, 'faculty', '[slug][equals]=test-faculty-profile')
  expect(profile?.id).toBeTruthy()

  // A second publisher-owned profile that belongs to nobody, used to prove an
  // editor cannot edit another person's record and a faculty member cannot edit
  // a profile that is not linked to their account.
  const other = await api(publisher, 'post', '/api/faculty?draft=true', {
    name: 'AD-6 unrelated profile ' + Date.now(),
    slug: 'ad6-unrelated-' + Date.now(),
    designation: 'Assistant Professor',
    workflowStatus: 'draft',
  })
  expect(other.status, other.text).toBe(201)
  const otherProfileId = (JSON.parse(other.text).doc as { id: number }).id

  // Editor: content author, never a publisher, account manager or deleter.
  const editorContext = await browser.newContext()
  const editor = await editorContext.newPage()
  await signedIn(editor, 'editor@example.test')
  const editorMe = (await (await editor.request.get('/api/users/me', { headers })).json()).user as {
    id: number
  }
  for (const path of [
    '/staff/review',
    '/staff/settings',
    '/staff/media/review',
    '/staff/manage/users',
    '/staff/manage/staff',
    '/staff/manage/companies',
  ]) {
    await editor.goto(path)
    await expect(
      editor.getByRole('heading', { name: 'Access denied', exact: true }),
      path,
    ).toBeVisible()
  }
  const editorWrites: Array<[string, string, unknown]> = [
    [
      'post',
      '/api/users',
      {
        email: 'ad6-denied@example.test',
        name: 'Denied',
        password: 'Synthetic-pass-123',
        role: 'editor',
      },
    ],
    ['patch', '/api/globals/site-settings', { contactPhone: '+91 90000 00000' }],
    ['delete', '/api/media/' + mediaId, undefined],
    [
      'patch',
      '/api/announcements/' + noticeId + '?draft=true',
      { workflowStatus: 'published', _status: 'published' },
    ],
    ['patch', '/api/announcements/' + noticeId, { workflowStatus: 'archived' }],
    ['delete', '/api/announcements/' + noticeId, undefined],
    ['patch', '/api/faculty/' + otherProfileId + '?draft=true', { designation: 'Denied change' }],
    ['patch', '/api/users/' + publisherMe.id, { role: 'admin' }],
  ]
  for (const [method, url, data] of editorWrites) {
    const result = await api(editor, method as 'post' | 'patch' | 'delete', url, data)
    expect([403, 404], method + ' ' + url + ' -> ' + result.status + ' ' + result.text).toContain(
      result.status,
    )
  }
  const editorUsers = await editor.request.get('/api/users?limit=100&depth=0', { headers })
  expect(editorUsers.status()).toBe(200)
  const editorDocs = (await editorUsers.json()).docs as Array<{ id: number; email: string }>
  expect(editorDocs.map((doc) => Number(doc.id))).toEqual([Number(editorMe.id)])

  // Field-level media access strips publisher-only consent fields, so the
  // editor request may return 200. What matters is that nothing changed.
  const editorConsent = await api(editor, 'patch', '/api/media/' + mediaId, {
    consentStatus: 'approved',
    visibility: 'public',
  })
  expect([200, 403]).toContain(editorConsent.status)
  const mediaAfterEditor = (await (
    await publisher.request.get('/api/media/' + mediaId + '?depth=0', { headers })
  ).json()) as { consentStatus: string; visibility: string }
  expect(mediaAfterEditor.consentStatus).toBe('pending')
  expect(mediaAfterEditor.visibility).toBe('private')
  await editorContext.close()
  findings.push(
    'Editor direct URLs, account, settings, publish, archive, delete, consent and other-person writes denied; account list limited to self.',
  )

  // Faculty: own profile only, no content creation, publication or review.
  const facultyContext = await browser.newContext()
  const faculty = await facultyContext.newPage()
  await signedIn(faculty, 'faculty@example.test')
  for (const path of [
    '/staff/announcements/new',
    '/staff/events/new',
    '/staff/albums/new',
    '/staff/review',
    '/staff/media/review',
    '/staff/manage/faculty',
    '/staff/settings',
  ]) {
    await faculty.goto(path)
    await expect(
      faculty.getByRole('heading', { name: 'Access denied', exact: true }),
      path,
    ).toBeVisible()
  }
  await faculty.goto('/staff/profile')
  await expect(faculty.getByRole('heading', { name: 'My profile' })).toBeVisible()
  await expect(faculty.getByLabel('Full name')).toHaveValue('Test faculty')
  const facultyWrites: Array<[string, string, unknown]> = [
    ['post', '/api/gallery-albums?draft=true', { title: 'Denied album', category: 'other' }],
    ['patch', '/api/faculty/' + otherProfileId + '?draft=true', { designation: 'Denied change' }],
    ['delete', '/api/media/' + mediaId, undefined],
    ['post', '/api/users', { email: 'faculty-denied@example.test', password: 'Denied-pass-123' }],
  ]
  for (const [method, url, data] of facultyWrites) {
    const result = await api(faculty, method as 'post' | 'patch' | 'delete', url, data)
    expect([403, 404], method + ' ' + url + ' -> ' + result.text).toContain(result.status)
  }
  await facultyContext.close()
  findings.push(
    'Faculty saw the linked profile; content creation, other-profile writes, account creation, delete and review denied.',
  )

  // Publisher: publication and consent allowed; accounts, settings and delete denied.
  for (const path of ['/staff/settings', '/staff/manage/users']) {
    await publisher.goto(path)
    await expect(
      publisher.getByRole('heading', { name: 'Access denied', exact: true }),
      path,
    ).toBeVisible()
  }
  const publisherDenied: Array<[string, string, unknown]> = [
    [
      'post',
      '/api/users',
      {
        email: 'ad6-publisher-denied@example.test',
        name: 'Denied',
        password: 'Synthetic-pass-123',
        role: 'editor',
      },
    ],
    ['patch', '/api/globals/site-settings', { contactPhone: '+91 90000 00000' }],
    ['delete', '/api/media/' + mediaId, undefined],
  ]
  for (const [method, url, data] of publisherDenied) {
    const result = await api(publisher, method as 'post' | 'patch' | 'delete', url, data)
    expect([403, 404], method + ' ' + url + ' -> ' + result.text).toContain(result.status)
  }
  const publisherUsers = await publisher.request.get('/api/users?limit=100&depth=0', { headers })
  expect(publisherUsers.status()).toBe(200)
  const publisherDocs = (await publisherUsers.json()).docs as Array<{ id: number }>
  expect(publisherDocs.map((doc) => Number(doc.id))).toEqual([Number(publisherMe.id)])
  const consent = await api(publisher, 'patch', '/api/media/' + mediaId, {
    consentStatus: 'approved',
    visibility: 'public',
  })
  expect(consent.status, consent.text).toBe(200)
  findings.push(
    'Publisher consent approval allowed; account creation, settings, delete and account listing denied beyond self.',
  )

  // Admin: account and settings management allowed; reference-checked delete
  // stays the product boundary. A throwaway company proves the admin delete
  // path without touching a fixture another test uses.
  const adminContext = await browser.newContext()
  const admin = await adminContext.newPage()
  await signedIn(admin, 'admin@example.test')
  await admin.goto('/staff/manage/users')
  await expect(admin.getByRole('heading', { name: 'Staff accounts', exact: true })).toBeVisible()
  await admin.goto('/staff/settings')
  await expect(admin.getByRole('heading', { name: 'Site settings', exact: true })).toBeVisible()
  const company = await api(admin, 'post', '/api/companies', {
    name: 'AD-6 delete fixture ' + Date.now(),
    slug: 'ad6-delete-' + Date.now(),
    verified: true,
  })
  expect(company.status, company.text).toBe(201)
  const companyId = (JSON.parse(company.text).doc as { id: number }).id
  const removed = await api(admin, 'delete', '/api/companies/' + companyId)
  expect(removed.status, removed.text).toBe(200)
  const adminUsers = await admin.request.get('/api/users?limit=100&depth=0', { headers })
  expect(adminUsers.status()).toBe(200)
  expect(((await adminUsers.json()).docs as unknown[]).length).toBeGreaterThan(1)
  await adminContext.close()
  findings.push(
    'Admin account/settings screens, unconstrained account listing and guarded delete path allowed.',
  )

  // Disabled fixture: a disabled account cannot sign in through the portal.
  const disabledFixture = await browser.newContext()
  const disabledPage = await disabledFixture.newPage()
  await signIn(disabledPage, 'disabled@example.test')
  await expect(disabledPage.locator('form [role="alert"]')).toHaveText(/Access is unavailable/i, {
    timeout: 30000,
  })
  await disabledFixture.close()

  // Disabled live session: an account disabled after sign-in loses access
  // immediately, because every server action reloads the account and checks it.
  const adminContext2 = await browser.newContext()
  const admin2 = await adminContext2.newPage()
  await signedIn(admin2, 'admin@example.test')
  const created = await api(admin2, 'post', '/api/users', {
    email: 'ad6-disabled@example.test',
    name: 'AD-6 disabled',
    password: 'Synthetic-pass-123',
    role: 'editor',
    status: 'active',
  })
  expect(created.status, created.text).toBe(201)
  const disabledId = (JSON.parse(created.text).doc as { id: number }).id
  const disabledContext = await browser.newContext()
  const disabled = await disabledContext.newPage()
  await signIn(disabled, 'ad6-disabled@example.test', 'Synthetic-pass-123')
  await expect(disabled.getByRole('heading', { name: /workspace/ })).toBeVisible({ timeout: 30000 })
  const disable = await api(admin2, 'patch', '/api/users/' + disabledId, { status: 'disabled' })
  expect(disable.status, disable.text).toBe(200)
  await disabled.goto('/staff')
  await expect(disabled).toHaveURL(/\/staff\/login/)
  // Session revocation is a documented limit: the JWT itself is not revoked,
  // but every portal page reloads the account and every content access
  // function rejects inactive users. Prove a write and an account list are
  // denied rather than asserting the identity endpoint disappears.
  const deniedAfterDisable = await api(disabled, 'post', '/api/announcements?draft=true', {
    title: 'Disabled account write ' + Date.now(),
    excerpt: 'This write must be rejected.',
    workflowStatus: 'draft',
  })
  expect([401, 403], deniedAfterDisable.text).toContain(deniedAfterDisable.status)
  const deniedListAfterDisable = await api(disabled, 'get', '/api/users?limit=100&depth=0')
  expect([401, 403], deniedListAfterDisable.text).toContain(deniedListAfterDisable.status)
  await disabledContext.close()
  await adminContext2.close()
  findings.push(
    'Disabled account refused at sign-in; an existing session lost portal access immediately and content writes and account lists were denied (identity echo until token expiry is the documented session-revocation limit).',
  )

  // Locked account: five failed attempts lock it; the correct password still
  // reports the temporary lock rather than signing in.
  const lockedContext = await browser.newContext()
  const locked = await lockedContext.newPage()
  for (let attempt = 0; attempt < 5; attempt++) {
    const failure = await api(locked, 'post', '/api/users/login', {
      email: 'locked@example.test',
      password: 'wrong-password-' + attempt,
    })
    expect([400, 401]).toContain(failure.status)
  }
  const blocked = await api(locked, 'post', '/api/users/login', {
    email: 'locked@example.test',
    password: process.env.SEED_PASSWORD,
  })
  expect(blocked.status).toBe(401)
  expect(blocked.text.toLowerCase()).toContain('locked')
  await signIn(locked, 'locked@example.test')
  await expect(locked.locator('form [role="alert"]')).toHaveText(/temporarily locked/i, {
    timeout: 30000,
  })
  await lockedContext.close()
  findings.push('Locked account refuses the correct password and shows the temporary lock message.')

  await publisherContext.close()
})

test('axe and keyboard traversal pass on every portal screen', async ({ browser }) => {
  test.setTimeout(900_000)
  const context = await browser.newContext()
  const page = await context.newPage()
  await signedIn(page, 'admin@example.test')

  const announcement = await firstDoc(
    page,
    'announcements',
    '[workflowStatus][equals]=in_review',
    true,
  )
  const event = await firstDoc(page, 'events', '[slug][equals]=synthetic-industry-seminar')
  const album = await firstDoc(
    page,
    'gallery-albums',
    '[slug][equals]=library-renovation-archive',
    true,
  )
  const photo = await firstDoc(
    page,
    'media',
    '[alt][equals]=Refurbished study hall with new shelving',
  )
  const facultyProfile = await firstDoc(page, 'faculty', '[slug][equals]=test-faculty-profile')
  const user = await firstDoc(page, 'users', '[email][equals]=faculty@example.test')
  const audit = await firstDoc(page, 'audit-logs', '[id][greater_than]=0')
  expect(announcement && event && album && photo && facultyProfile && user && audit).toBeTruthy()
  expect(typeof photo.originalFilename).toBe('string')

  const routes: Array<[string, RegExp]> = [
    ['/staff', /workspace/i],
    ['/staff/account', /^My account$/i],
    ['/staff/profile', /^My profile$/i],
    ['/staff/media', /^Media library$/i],
    ['/staff/media/' + photo.id, new RegExp(String(photo.originalFilename), 'i')],
    ['/staff/media/review', /^Media review$/i],
    ['/staff/review', /^Review queue$/i],
    ['/staff/review/announcements/' + announcement.id, new RegExp(String(announcement.title), 'i')],
    ['/staff/albums', /^Gallery albums$/i],
    ['/staff/albums/new', /^Create a gallery album$/i],
    ['/staff/albums/' + album.id + '?step=1', new RegExp(String(album.title), 'i')],
    ['/staff/albums/' + album.id + '?step=2', new RegExp(String(album.title), 'i')],
    ['/staff/albums/' + album.id + '?step=3', new RegExp(String(album.title), 'i')],
    ['/staff/albums/' + album.id + '?step=4', new RegExp(String(album.title), 'i')],
    ['/staff/albums/' + album.id + '?step=5', new RegExp(String(album.title), 'i')],
    ['/staff/announcements', /^Notices$/i],
    ['/staff/announcements/new', /^Create a notice$/i],
    ['/staff/announcements/' + announcement.id, new RegExp(String(announcement.title), 'i')],
    ['/staff/events', /^Events$/i],
    ['/staff/events/new', /^Create an event$/i],
    ['/staff/events/' + event.id, new RegExp(String(event.title), 'i')],
    ['/staff/settings', /^Site settings$/i],
    ['/staff/manage/faculty', /^Faculty directory$/i],
    ['/staff/manage/faculty/new', /^New record$/i],
    ['/staff/manage/faculty/' + facultyProfile.id, new RegExp(String(facultyProfile.name), 'i')],
    ['/staff/manage/staff', /^Technical staff$/i],
    ['/staff/manage/achievements', /^Achievements$/i],
    ['/staff/manage/pages', /^Department pages$/i],
    ['/staff/manage/facilities', /^Facilities$/i],
    ['/staff/manage/resources', /^Academic resources$/i],
    ['/staff/manage/academic-years', /^Academic years$/i],
    ['/staff/manage/programs', /^Programs$/i],
    ['/staff/manage/regulations', /^Regulations$/i],
    ['/staff/manage/subjects', /^Subjects$/i],
    ['/staff/manage/companies', /^Companies$/i],
    ['/staff/manage/placement-reports', /^Placement reports$/i],
    ['/staff/manage/users', /^Staff accounts$/i],
    ['/staff/manage/users/new', /^New record$/i],
    ['/staff/manage/users/' + user.id, new RegExp(String(user.name), 'i')],
    ['/staff/manage/audit-logs', /^Audit log$/i],
    ['/staff/manage/audit-logs/' + audit.id, /^Audit entry$/i],
  ]

  try {
    for (const [path, expected] of routes) {
      await page.goto(path)
      await page.waitForLoadState('domcontentloaded')
      await expect(page.locator('body')).not.toContainText(
        /Application error|Internal Server Error/,
      )
      await expect(page.getByRole('heading', { name: expected }).first(), path).toBeVisible({
        timeout: 30000,
      })
      await accessibility(page)
      await keyboardTraversal(page, path, 'signed-in')
    }
  } finally {
    await writeKeyboardTrace()
  }
  await context.close()
  findings.push(
    'axe and keyboard traversal passed on ' + routes.length + ' signed-in portal screens.',
  )

  // Login and help are the two anonymous portal screens.
  try {
    for (const [path, expected] of [
      ['/staff/login', /Sign in/i],
      ['/staff/login/help', /Password help/i],
    ] as Array<[string, RegExp]>) {
      const anon = await browser.newContext()
      const login = await anon.newPage()
      await login.goto(path)
      await expect(login.getByRole('heading', { name: expected }).first()).toBeVisible()
      await accessibility(login)
      await keyboardTraversal(login, path, 'anonymous')
      await anon.close()
    }
  } finally {
    await writeKeyboardTrace()
  }
  findings.push('axe and keyboard traversal passed on both anonymous screens.')
})

test('public routes load no staff stylesheet, image or portal class', async ({ browser }) => {
  const context = await browser.newContext()
  const page = await context.newPage()
  for (const path of ['/', '/about', '/contact', '/faculty', '/gallery']) {
    const response = await page.goto(path)
    expect(response?.status(), path).toBe(200)
    const html = await response!.text()
    expect(html, path + ' body class').not.toContain('staff-portal')

    // Distinguish resources the page *loads* from links the visitor can follow.
    // The contact view intentionally offers a "Staff Login" navigation link to
    // /staff/login; that is a destination, not a staff stylesheet, image or
    // portal asset leaking into the public bundle.
    const stylesheets = [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)].map(
      (match) => match[1],
    )
    const scripts = [...html.matchAll(/<script\b[^>]*src="([^"]+)"/g)].map((match) => match[1])
    const images = [...html.matchAll(/<img\b[^>]*src="([^"]+)"/g)].map((match) => match[1])
    const loaded = [...stylesheets, ...scripts, ...images]

    expect(
      loaded.filter((url) => url.includes('/staff/')),
      path + ' staff assets',
    ).toEqual([])

    // Any staff URL that survives must be the approved public entry point.
    const staffLinks = [...html.matchAll(/href="([^"]*\/staff\/[^"]*)"/g)]
      .map((match) => match[1])
      .filter((url) => !loaded.includes(url))
    for (const link of staffLinks) {
      expect(link, path + ' staff link').toBe('/staff/login')
    }

    const css = stylesheets.filter((url) => url.includes('.css'))
    for (const href of css) {
      const asset = await page.request.get(new URL(href, origin).toString())
      expect(asset.status()).toBe(200)
      const body = await asset.text()
      expect(body, href + ' must not contain portal rules').not.toContain('.staff-portal')
      expect(body, href + ' must not contain portal assets').not.toContain('/staff/emblem')
    }
  }
  await context.close()
  findings.push(
    'Public home, about, contact, faculty and gallery loaded no staff stylesheet, image or portal class.',
  )
})
