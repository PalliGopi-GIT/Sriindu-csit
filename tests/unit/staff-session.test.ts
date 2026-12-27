import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  findByID: vi.fn(),
  getPayload: vi.fn(),
  headers: vi.fn(),
  redirect: vi.fn(),
  headerList: new Headers({ cookie: 'payload-token=unit-test' }),
  payloadConfig: { secret: 'unit-test-only' },
}))

vi.mock('server-only', () => ({}))
vi.mock('@payload-config', () => ({ default: mocks.payloadConfig }))
vi.mock('payload', () => ({ getPayload: mocks.getPayload }))
vi.mock('next/headers', () => ({ headers: mocks.headers }))
vi.mock('next/navigation', () => ({ redirect: mocks.redirect }))

import { requireSession, session } from '@/components/staff/session'

const activeToken = { id: 7, role: 'faculty' as const, status: 'active' as const }
const activeRow = {
  id: 7,
  name: 'Faculty fixture',
  email: 'faculty@example.test',
  role: 'faculty' as const,
  status: 'active' as const,
}

describe('staff server session gate', () => {
  const payload = { auth: mocks.auth, findByID: mocks.findByID }

  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getPayload.mockResolvedValue(payload)
    mocks.headers.mockResolvedValue(mocks.headerList)
    mocks.redirect.mockImplementation((url: string) => {
      throw new Error('NEXT_REDIRECT:' + url)
    })
  })

  it('rejects anonymous requests without querying the users collection', async () => {
    mocks.auth.mockResolvedValue({ user: null })
    await expect(session()).resolves.toBeNull()
    expect(mocks.findByID).not.toHaveBeenCalled()
  })

  it('rejects disabled token users before the database reload', async () => {
    mocks.auth.mockResolvedValue({ user: { ...activeToken, status: 'disabled' } })
    await expect(session()).resolves.toBeNull()
    expect(mocks.findByID).not.toHaveBeenCalled()
  })

  it('reloads the current user with overrideAccess:false and rejects a disabled row', async () => {
    mocks.auth.mockResolvedValue({ user: activeToken })
    mocks.findByID.mockResolvedValue({ ...activeRow, status: 'disabled' })
    await expect(session()).resolves.toBeNull()
    expect(mocks.getPayload).toHaveBeenCalledWith({ config: mocks.payloadConfig })
    expect(mocks.auth).toHaveBeenCalledWith({ headers: mocks.headerList })
    expect(mocks.findByID).toHaveBeenCalledWith({
      collection: 'users',
      id: activeToken.id,
      user: activeToken,
      overrideAccess: false,
      depth: 0,
      disableErrors: true,
    })
  })

  it('rejects a session whose account no longer exists', async () => {
    mocks.auth.mockResolvedValue({ user: activeToken })
    mocks.findByID.mockResolvedValue(null)
    await expect(session()).resolves.toBeNull()
  })

  it('returns the freshly loaded active user and payload client', async () => {
    mocks.auth.mockResolvedValue({ user: activeToken })
    mocks.findByID.mockResolvedValue(activeRow)
    await expect(session()).resolves.toEqual({
      payload,
      user: { ...activeRow, collection: 'users' },
    })
  })

  it('requireSession redirects anonymous requests to /staff/login', async () => {
    mocks.auth.mockResolvedValue({ user: null })
    await expect(requireSession()).rejects.toThrow('NEXT_REDIRECT:/staff/login')
    expect(mocks.redirect).toHaveBeenCalledWith('/staff/login')
  })

  it('requireSession stops on an account disabled after token issue', async () => {
    mocks.auth.mockResolvedValue({ user: activeToken })
    mocks.findByID.mockResolvedValue({ ...activeRow, status: 'disabled' })
    await expect(requireSession()).rejects.toThrow('NEXT_REDIRECT:/staff/login')
    expect(mocks.redirect).toHaveBeenCalledWith('/staff/login')
  })

  it('requireSession returns an active staff session', async () => {
    mocks.auth.mockResolvedValue({ user: activeToken })
    mocks.findByID.mockResolvedValue(activeRow)
    await expect(requireSession()).resolves.toEqual({
      payload,
      user: { ...activeRow, collection: 'users' },
    })
    expect(mocks.redirect).not.toHaveBeenCalled()
  })
})
