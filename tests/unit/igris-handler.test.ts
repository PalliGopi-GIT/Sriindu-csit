import { describe, expect, it } from 'vitest'

import type { IgrisConfig } from '@/features/igris/config'
import { IgrisProviderError } from '@/features/igris/errors'
import { createIgrisHandlers, type IgrisDeps } from '@/features/igris/handler'
import { MemoryIgrisStore } from '@/features/igris/limits'
import type {
  IgrisProvider,
  IgrisTelemetryEvent,
  ProviderResult,
  ProviderStream,
} from '@/features/igris/types'

const encoder = new TextEncoder()

function baseConfig(overrides: Partial<IgrisConfig> = {}): IgrisConfig {
  return {
    enabled: true,
    apiKey: 'test-key',
    baseUrl: 'https://provider.test/v1',
    model: 'test-model',
    maxMessageLength: 2000,
    maxBodyBytes: 8192,
    maxOutputTokens: 100,
    maxOutputChars: 1000,
    timeoutMs: 5000,
    streamDeadlineMs: 10000,
    leaseTtlMs: 15000,
    maxConcurrency: 4,
    clientPerMinute: 10,
    clientPerDay: 100,
    globalPerDay: 1000,
    globalPerMonth: 10000,
    dailyTokenBudget: 100000,
    monthlyTokenBudget: 1000000,
    hashSalt: 'test-salt',
    ...overrides,
  }
}

class FakeProvider implements IgrisProvider {
  calls = 0
  private controller?: ReadableStreamDefaultController<Uint8Array>

  constructor(
    private readonly options: {
      text?: string
      error?: unknown
      hold?: boolean
      usage?: ProviderResult['usage']
    } = {},
  ) {}

  async complete(): Promise<ProviderResult> {
    this.calls += 1
    if (this.options.error) throw this.options.error
    return { text: this.options.text ?? 'Hello **student**', usage: this.options.usage }
  }

  async stream(): Promise<ProviderStream> {
    this.calls += 1
    if (this.options.error) throw this.options.error
    if (this.options.hold) {
      return {
        body: new ReadableStream<Uint8Array>({
          start: (controller) => {
            this.controller = controller
          },
        }),
      }
    }
    const text = this.options.text ?? 'Hello **student**'
    return {
      body: new ReadableStream<Uint8Array>({
        start: (controller) => {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}\n\n`,
            ),
          )
          controller.enqueue(encoder.encode('data: [DONE]\n\n'))
          controller.close()
        },
      }),
    }
  }

  finish() {
    this.controller?.enqueue(
      encoder.encode(
        `data: ${JSON.stringify({ choices: [{ delta: { content: 'held answer' } }] })}\n\n`,
      ),
    )
    this.controller?.enqueue(encoder.encode('data: [DONE]\n\n'))
    this.controller?.close()
  }
}

function makeRequest(body: unknown, headers: Record<string, string> = {}) {
  return new Request('http://localhost:3000/api/chat/stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'http://localhost:3000',
      ...headers,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

function makeHandlers(
  options: {
    provider?: IgrisProvider
    config?: Partial<IgrisConfig>
    store?: MemoryIgrisStore
    log?: (event: IgrisTelemetryEvent) => void
  } = {},
) {
  const deps: IgrisDeps = {
    config: baseConfig(options.config),
    store: options.store ?? new MemoryIgrisStore(),
    provider: options.provider ?? new FakeProvider(),
    siteOrigin: 'http://localhost:3000',
    now: () => new Date('2026-12-05T10:00:00.000Z'),
    log: options.log ?? (() => undefined),
  }
  return createIgrisHandlers(deps)
}

describe('IGRIS handler — complete', () => {
  it('returns the legacy-compatible success shape with security headers', async () => {
    const response = await makeHandlers().complete(makeRequest({ message: 'Explain stacks' }))
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
    await expect(response.json()).resolves.toMatchObject({
      success: true,
      response: 'Hello **student**',
      sources: [],
    })
  })

  it('records token totals without storing question content', async () => {
    const store = new MemoryIgrisStore()
    const events: IgrisTelemetryEvent[] = []
    const response = await makeHandlers({
      store,
      log: (event) => events.push(event),
      provider: new FakeProvider({
        usage: { promptTokens: 10, completionTokens: 5, totalTokens: 15 },
      }),
    }).complete(makeRequest({ message: 'Private question text' }))

    expect(response.status).toBe(200)
    expect(await store.read('tokens_day', '2026-12-05')).toBe(15)
    expect(await store.read('tokens_month', '2026-12')).toBe(15)
    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({ outcome: 'ok', status: 200 })
    expect(JSON.stringify(events[0])).not.toContain('Private question text')
  })
})

describe('IGRIS handler — streaming', () => {
  it('emits session, chunk and done events', async () => {
    const response = await makeHandlers().stream(makeRequest({ message: 'Explain queues' }))
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('text/event-stream')

    const body = await response.text()
    expect(body).toContain('"type":"session"')
    expect(body).toContain('"type":"chunk"')
    expect(body).toContain('"type":"done"')
    expect(body).toContain('Hello **student**')
  })

  it('holds a concurrency lease until the stream closes', async () => {
    const provider = new FakeProvider({ hold: true })
    const handlers = makeHandlers({ provider, config: { maxConcurrency: 1 } })

    const first = await handlers.stream(makeRequest({ message: 'First' }))
    expect(first.status).toBe(200)

    const second = await handlers.stream(makeRequest({ message: 'Second' }))
    expect(second.status).toBe(429)

    provider.finish()
    await first.text()
    await new Promise((resolve) => setTimeout(resolve, 10))

    const third = await handlers.stream(makeRequest({ message: 'Third' }))
    expect(third.status).toBe(200)
    await third.body?.cancel()
  })
})

describe('IGRIS handler — policy', () => {
  it('rejects cross-origin, non-JSON and oversized requests', async () => {
    const handlers = makeHandlers()

    const crossOrigin = await handlers.complete(
      makeRequest({ message: 'hello' }, { Origin: 'https://evil.example' }),
    )
    expect(crossOrigin.status).toBe(403)

    const wrongType = await handlers.complete(
      makeRequest({ message: 'hello' }, { 'Content-Type': 'text/plain' }),
    )
    expect(wrongType.status).toBe(415)

    const oversized = await handlers.complete(makeRequest({ message: 'x'.repeat(9000) }))
    expect(oversized.status).toBe(413)
  })

  it('rejects invalid bodies and oversized messages', async () => {
    const handlers = makeHandlers({ config: { maxMessageLength: 10 } })
    expect((await handlers.complete(makeRequest('not json'))).status).toBe(400)
    expect((await handlers.complete(makeRequest({ message: 'x'.repeat(11) }))).status).toBe(400)
    expect((await handlers.complete(makeRequest({ message: '' }))).status).toBe(400)
  })

  it('is unavailable when disabled or when the usage store fails', async () => {
    const disabled = makeHandlers({ config: { enabled: false } })
    expect((await disabled.complete(makeRequest({ message: 'hello' }))).status).toBe(503)

    const failingStore = new MemoryIgrisStore()
    failingStore.consume = async () => {
      throw new Error('database unavailable')
    }
    const failing = makeHandlers({ store: failingStore })
    const response = await failing.complete(makeRequest({ message: 'hello' }))
    expect(response.status).toBe(503)
    await expect(response.json()).resolves.toMatchObject({
      error: expect.stringContaining('temporarily unavailable'),
    })
  })

  it('enforces per-connection rate limits with Retry-After', async () => {
    const handlers = makeHandlers({ config: { clientPerMinute: 1 } })
    expect((await handlers.complete(makeRequest({ message: 'one' }))).status).toBe(200)

    const limited = await handlers.complete(makeRequest({ message: 'two' }))
    expect(limited.status).toBe(429)
    expect(limited.headers.get('retry-after')).toBeTruthy()
    await expect(limited.json()).resolves.toMatchObject({
      error: expect.stringContaining('wait a minute'),
    })
  })

  it('denies a request exceeding the remaining token allowance before contacting the provider', async () => {
    const provider = new FakeProvider()
    const handlers = makeHandlers({ provider, config: { dailyTokenBudget: 1 } })
    expect((await handlers.complete(makeRequest({ message: 'hello' }))).status).toBe(429)
    expect(provider.calls).toBe(0)
  })

  it('maps provider rate limits and upstream failures', async () => {
    const limited = makeHandlers({
      provider: new FakeProvider({
        error: new IgrisProviderError('rate_limited', 'upstream busy', 429),
      }),
    })
    const limitedResponse = await limited.complete(makeRequest({ message: 'hello' }))
    expect(limitedResponse.status).toBe(429)
    expect(limitedResponse.headers.get('retry-after')).toBe('5')

    const upstream = makeHandlers({
      provider: new FakeProvider({ error: new IgrisProviderError('upstream', 'boom', 500) }),
    })
    expect((await upstream.complete(makeRequest({ message: 'hello' }))).status).toBe(502)
  })

  it('does not call the provider when policy rejects the request', async () => {
    const provider = new FakeProvider()
    const handlers = makeHandlers({ provider })
    await handlers.complete(makeRequest({ message: 'hello' }, { Origin: 'https://evil.example' }))
    expect(provider.calls).toBe(0)
  })
})
