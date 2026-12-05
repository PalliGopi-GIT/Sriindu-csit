import { afterEach, describe, expect, it, vi } from 'vitest'

import { IgrisProviderError } from '@/features/igris/errors'
import { consumeOpenAiStream, TokenRouterProvider } from '@/features/igris/provider'

function sseStream(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder()
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk))
      controller.close()
    },
  })
}

describe('consumeOpenAiStream', () => {
  it('buffers split lines, forwards deltas and reads usage', async () => {
    const deltas: string[] = []
    const body = sseStream([
      'data: {"choices":[{"delta":{"content":"Hel',
      'lo"}}]}\n\ndata: {"choices":[{"delta":{"content":" world"}}]}\n\n',
      'data: {"choices":[],"usage":{"prompt_tokens":10,"completion_tokens":4,"total_tokens":14}}\n\n',
      'data: [DONE]\n\n',
    ])

    const result = await consumeOpenAiStream(
      body,
      { onDelta: (text) => deltas.push(text) },
      { maxChars: 100 },
    )

    expect(deltas.join('')).toBe('Hello world')
    expect(result.text).toBe('Hello world')
    expect(result.usage).toEqual({ promptTokens: 10, completionTokens: 4, totalTokens: 14 })
    expect(result.truncated).toBe(false)
  })

  it('skips malformed events and caps the output', async () => {
    const body = sseStream([
      'data: not-json\n\n',
      'data: {"choices":[{"delta":{"content":"abcdef"}}]}\n\n',
      'data: {"choices":[{"delta":{"content":"ghij"}}]}\n\n',
      'data: [DONE]\n\n',
    ])

    const result = await consumeOpenAiStream(body, { onDelta: () => undefined }, { maxChars: 8 })
    expect(result.text).toBe('abcdefgh')
    expect(result.truncated).toBe(true)
  })
})

describe('TokenRouterProvider', () => {
  const request = {
    messages: [{ role: 'user' as const, content: 'hello' }],
    temperature: 0.6,
    maxTokens: 50,
    signal: new AbortController().signal,
  }

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('returns text and usage from a non-streaming response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json({
          choices: [{ message: { content: '  An answer.  ' } }],
          usage: { prompt_tokens: 3, completion_tokens: 2, total_tokens: 5 },
        }),
      ),
    )
    const provider = new TokenRouterProvider({
      apiKey: 'test',
      baseUrl: 'https://provider.test/v1',
      model: 'test-model',
    })
    await expect(provider.complete(request)).resolves.toEqual({
      text: 'An answer.',
      usage: { promptTokens: 3, completionTokens: 2, totalTokens: 5 },
    })
  })

  it('maps provider failures without leaking the body', async () => {
    const provider = new TokenRouterProvider({
      apiKey: 'test',
      baseUrl: 'https://provider.test/v1',
      model: 'test-model',
    })

    for (const [status, kind] of [
      [429, 'rate_limited'],
      [401, 'unauthorized'],
      [500, 'upstream'],
    ] as const) {
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => new Response('secret detail', { status })),
      )
      await expect(provider.complete(request)).rejects.toMatchObject({ kind })
    }
  })

  it('retries a stream once without usage options after a 400', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('unsupported', { status: 400 }))
      .mockResolvedValueOnce(
        new Response(sseStream(['data: {"choices":[{"delta":{"content":"ok"}}]}\n\n']), {
          status: 200,
          headers: { 'content-type': 'text/event-stream' },
        }),
      )
    vi.stubGlobal('fetch', fetchMock)

    const provider = new TokenRouterProvider({
      apiKey: 'test',
      baseUrl: 'https://provider.test/v1',
      model: 'test-model',
    })
    const stream = await provider.stream(request)
    expect(fetchMock).toHaveBeenCalledTimes(2)

    const bodies = fetchMock.mock.calls.map((call) => JSON.parse(String(call[1]?.body)))
    expect(bodies[0].stream).toBe(true)
    expect(bodies[0].stream_options).toEqual({ include_usage: true })
    expect(bodies[1].stream).toBe(true)
    expect(bodies[1].stream_options).toBeUndefined()

    await expect(
      consumeOpenAiStream(stream.body, { onDelta: () => undefined }, { maxChars: 100 }),
    ).resolves.toMatchObject({ text: 'ok' })
  })

  it('rejects a provider without a key before making a request', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const provider = new TokenRouterProvider({
      baseUrl: 'https://provider.test/v1',
      model: 'test-model',
    })
    await expect(provider.complete(request)).rejects.toBeInstanceOf(IgrisProviderError)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
