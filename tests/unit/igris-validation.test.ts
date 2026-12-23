import { describe, expect, it } from 'vitest'

import { IgrisRequestError } from '@/features/igris/errors'
import {
  isAllowedOrigin,
  parseChatInput,
  readJsonBody,
  requireJsonContentType,
} from '@/features/igris/validation'

describe('IGRIS request validation', () => {
  it('trims and normalises accepted input', () => {
    const input = parseChatInput(
      {
        message: '  What is a   B-tree?\n',
        subject: '  Databases ',
        year: '2nd year',
        semester: '1st semester',
        mode: 'exam',
        sessionId: 'abc-123',
      },
      2000,
    )
    expect(input).toEqual({
      message: 'What is a B-tree?',
      subject: 'Databases',
      year: '2nd year',
      semester: '1st semester',
      mode: 'exam',
      sessionId: 'abc-123',
    })
  })

  it('strips control characters', () => {
    const input = parseChatInput({ message: 'hello\u0000\u0007 world' }, 2000)
    expect(input.message).toBe('hello world')
  })

  it('rejects empty, oversized and malformed input', () => {
    expect(() => parseChatInput({ message: '   ' }, 10)).toThrow(IgrisRequestError)
    expect(() => parseChatInput({ message: 'x'.repeat(11) }, 10)).toThrow(/too long/)
    expect(() => parseChatInput({ message: 'hello', mode: 'admin' }, 10)).toThrow(IgrisRequestError)
    expect(() => parseChatInput({ message: 'hello', sessionId: '../etc' }, 2000)).toThrow(
      IgrisRequestError,
    )
  })

  it('reads a JSON body and enforces the byte limit', async () => {
    const ok = new Request('http://localhost/api', {
      method: 'POST',
      body: JSON.stringify({ message: 'hello' }),
    })
    await expect(readJsonBody(ok, 100)).resolves.toEqual({ message: 'hello' })

    const tooLarge = new Request('http://localhost/api', {
      method: 'POST',
      body: JSON.stringify({ message: 'x'.repeat(100) }),
    })
    await expect(readJsonBody(tooLarge, 20)).rejects.toMatchObject({ status: 413 })

    const invalid = new Request('http://localhost/api', { method: 'POST', body: 'not json' })
    await expect(readJsonBody(invalid, 100)).rejects.toMatchObject({ status: 400 })
  })

  it('stops reading a chunked body once it exceeds the limit', async () => {
    const encoder = new TextEncoder()
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode('{"message":"'))
        controller.enqueue(encoder.encode('x'.repeat(100)))
        controller.close()
      },
    })
    const request = new Request('http://localhost/api', {
      method: 'POST',
      body: stream,
      duplex: 'half',
    } as RequestInit & { duplex: 'half' })

    await expect(readJsonBody(request, 20)).rejects.toMatchObject({ status: 413 })
  })

  it('requires JSON content type', () => {
    const text = new Request('http://localhost/api', {
      method: 'POST',
      headers: { 'content-type': 'text/plain' },
      body: 'hello',
    })
    expect(() => requireJsonContentType(text)).toThrow(IgrisRequestError)

    const json = new Request('http://localhost/api', {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=utf-8' },
      body: '{}',
    })
    expect(() => requireJsonContentType(json)).not.toThrow()
  })

  it('allows same-origin and non-browser requests only', () => {
    const same = new Request('http://localhost:3000/api/chat/stream', {
      headers: { origin: 'http://localhost:3000' },
    })
    expect(isAllowedOrigin(same, 'http://localhost:3000')).toBe(true)

    const configured = new Request('http://internal:3000/api/chat/stream', {
      headers: { origin: 'https://csit.example.edu' },
    })
    expect(isAllowedOrigin(configured, 'https://csit.example.edu')).toBe(true)

    const cross = new Request('http://localhost:3000/api/chat/stream', {
      headers: { origin: 'https://evil.example' },
    })
    expect(isAllowedOrigin(cross, 'http://localhost:3000')).toBe(false)

    // Preview/custom-domain requests are allowed when the Origin matches the
    // host that actually served the request, even if SITE_ORIGIN differs.
    const preview = new Request('http://internal:3000/api/chat/stream', {
      headers: {
        origin: 'https://preview-abc.vercel.app',
        host: 'preview-abc.vercel.app',
        'x-forwarded-proto': 'https',
      },
    })
    expect(isAllowedOrigin(preview, 'https://csit.example.edu')).toBe(false)

    const spoofedHost = new Request('http://internal:3000/api/chat/stream', {
      headers: { origin: 'https://evil.example', host: 'csit.example.edu' },
    })
    expect(isAllowedOrigin(spoofedHost, 'https://csit.example.edu')).toBe(false)

    const noOrigin = new Request('http://localhost:3000/api/chat/stream')
    expect(isAllowedOrigin(noOrigin, 'http://localhost:3000')).toBe(true)
  })
})
