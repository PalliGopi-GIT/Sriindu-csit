import { randomUUID } from 'node:crypto'

import type { IgrisConfig } from './config'
import { IgrisProviderError, IgrisRequestError } from './errors'
import { clientFingerprint, periodKeys, retryAfterSeconds } from './limits'
import { buildSystemPrompt, temperatureFor } from './prompt'
import { consumeOpenAiStream } from './provider'
import type {
  CounterScope,
  IgrisMode,
  IgrisProvider,
  IgrisStore,
  IgrisTelemetryEvent,
  ProviderStream,
  TokenUsage,
} from './types'
import { isAllowedOrigin, parseChatInput, readJsonBody, requireJsonContentType } from './validation'

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
}

const SSE_HEADERS = {
  'Content-Type': 'text/event-stream; charset=utf-8',
  'Cache-Control': 'no-cache, no-transform',
  'X-Accel-Buffering': 'no',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  Vary: 'Origin',
}

function jsonResponse(
  body: unknown,
  status: number,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...JSON_HEADERS, ...(extraHeaders ?? {}) },
  })
}

function rateLimitMessage(scope: CounterScope): string {
  switch (scope) {
    case 'client_minute':
      return 'IGRIS is getting a lot of questions from this connection. Please wait a minute and try again.'
    case 'client_day':
      return 'This connection has reached its daily question limit. Please try again tomorrow.'
    case 'tokens_day':
      return 'IGRIS has reached its daily usage limit. Please try again tomorrow.'
    case 'tokens_month':
    case 'global_month':
      return 'IGRIS has reached its monthly usage limit.'
    default:
      return 'IGRIS has reached its daily question limit. Please try again tomorrow.'
  }
}

function friendlyProviderError(error: unknown): {
  status: number
  message: string
  retryAfter?: number
} {
  if (error instanceof IgrisProviderError) {
    switch (error.kind) {
      case 'timeout':
        return { status: 504, message: 'IGRIS took too long to respond. Please try again.' }
      case 'rate_limited':
        return {
          status: 429,
          message:
            'IGRIS is getting a lot of questions right now. Please wait a few seconds and try again.',
          retryAfter: 5,
        }
      case 'unauthorized':
        return {
          status: 503,
          message: 'IGRIS is not configured correctly. Please contact the site administrator.',
        }
      default:
        return {
          status: 502,
          message: 'IGRIS is temporarily unavailable. Please try again in a moment.',
        }
    }
  }
  return {
    status: 502,
    message: 'IGRIS is temporarily unavailable. Please try again in a moment.',
  }
}

export interface IgrisDeps {
  config: IgrisConfig
  store: IgrisStore
  provider: IgrisProvider
  siteOrigin: string
  now?: () => Date
  log?: (event: IgrisTelemetryEvent) => void
}

export function createIgrisHandlers(deps: IgrisDeps) {
  const now = deps.now ?? (() => new Date())
  const log = deps.log ?? ((event) => console.info('igris_request', JSON.stringify(event)))

  async function handle(request: Request, kind: 'stream' | 'complete'): Promise<Response> {
    const started = Date.now()
    const requestId = randomUUID()
    let mode: IgrisMode = 'study'
    let usage: TokenUsage | undefined
    let leaseId: string | undefined
    let finished = false

    const finish = (status: number, outcome: IgrisTelemetryEvent['outcome']) => {
      if (finished) return
      finished = true
      log({
        requestId,
        kind,
        outcome,
        status,
        durationMs: Date.now() - started,
        mode,
        promptTokens: usage?.promptTokens,
        completionTokens: usage?.completionTokens,
      })
    }

    const release = async () => {
      if (!leaseId) return
      const id = leaseId
      leaseId = undefined
      await deps.store.releaseLease(id).catch(() => undefined)
    }

    const recordTokens = async (
      tokens: number | undefined,
      keys: ReturnType<typeof periodKeys>,
    ) => {
      if (!tokens || tokens <= 0) return
      await Promise.all([
        deps.store.addTokens('tokens_day', keys.day, tokens).catch(() => undefined),
        deps.store.addTokens('tokens_month', keys.month, tokens).catch(() => undefined),
      ])
    }

    try {
      if (request.method !== 'POST') {
        throw new IgrisRequestError(405, 'Method not allowed.')
      }
      if (!isAllowedOrigin(request, deps.siteOrigin)) {
        throw new IgrisRequestError(403, 'This request is not allowed.')
      }
      requireJsonContentType(request)
      const raw = await readJsonBody(request, deps.config.maxBodyBytes)
      const input = parseChatInput(raw, deps.config.maxMessageLength)
      mode = input.mode

      if (!deps.config.enabled) {
        throw new IgrisRequestError(
          503,
          'IGRIS is not available yet. Please try again once the department enables it.',
        )
      }

      const current = now()
      const keys = periodKeys(current)

      const dayTokens = await deps.store.read('tokens_day', keys.day)
      if (dayTokens >= deps.config.dailyTokenBudget) {
        throw new IgrisRequestError(
          429,
          rateLimitMessage('tokens_day'),
          retryAfterSeconds('client_day', current),
        )
      }
      const monthTokens = await deps.store.read('tokens_month', keys.month)
      if (monthTokens >= deps.config.monthlyTokenBudget) {
        throw new IgrisRequestError(
          429,
          rateLimitMessage('tokens_month'),
          retryAfterSeconds('global_month', current),
        )
      }

      const fingerprint = clientFingerprint(request, deps.config.hashSalt)
      const checks: Array<[CounterScope, string, number]> = [
        ['client_day', `${fingerprint}:${keys.day}`, deps.config.clientPerDay],
        ['client_minute', `${fingerprint}:${keys.minute}`, deps.config.clientPerMinute],
        ['global_day', keys.day, deps.config.globalPerDay],
        ['global_month', keys.month, deps.config.globalPerMonth],
      ]
      for (const [scope, key, limit] of checks) {
        const decision = await deps.store.consume(scope, key, limit)
        if (!decision.allowed) {
          throw new IgrisRequestError(
            429,
            rateLimitMessage(scope),
            retryAfterSeconds(scope, current),
          )
        }
      }

      leaseId = requestId
      const leased = await deps.store.acquireLease(
        leaseId,
        deps.config.leaseTtlMs,
        deps.config.maxConcurrency,
      )
      if (!leased) {
        leaseId = undefined
        throw new IgrisRequestError(
          429,
          'IGRIS is answering a lot of questions right now. Please try again in a moment.',
          5,
        )
      }

      const system = buildSystemPrompt(input)
      // Reserve conservatively even if the stream is interrupted or omits usage.
      const reservation =
        Buffer.byteLength(system) +
        Buffer.byteLength(input.message) +
        128 +
        deps.config.maxOutputTokens
      if (
        !(await deps.store.reserve(
          keys.day,
          keys.month,
          reservation,
          deps.config.dailyTokenBudget,
          deps.config.monthlyTokenBudget,
        ))
      ) {
        throw new IgrisRequestError(429, 'IGRIS has reached its usage budget.')
      }
      const controller = new AbortController()
      const deadline = setTimeout(
        () => controller.abort(),
        kind === 'stream' ? deps.config.streamDeadlineMs : deps.config.timeoutMs,
      )
      const onClientAbort = () => controller.abort()
      request.signal.addEventListener('abort', onClientAbort)

      const providerRequest = {
        messages: [
          { role: 'system' as const, content: system },
          { role: 'user' as const, content: input.message },
        ],
        temperature: temperatureFor(input.mode),
        maxTokens: deps.config.maxOutputTokens,
        signal: controller.signal,
      }
      const sessionId = input.sessionId ?? randomUUID()

      if (kind === 'complete') {
        try {
          const result = await deps.provider.complete(providerRequest)
          usage = result.usage
          await recordTokens(usage?.totalTokens, keys)
          finish(200, 'ok')
          return jsonResponse(
            {
              success: true,
              response: result.text.slice(0, deps.config.maxOutputChars),
              sessionId,
              sources: [],
            },
            200,
          )
        } finally {
          clearTimeout(deadline)
          request.signal.removeEventListener('abort', onClientAbort)
          await release()
        }
      }

      let upstream: ProviderStream
      try {
        upstream = await deps.provider.stream(providerRequest)
      } catch (error) {
        clearTimeout(deadline)
        request.signal.removeEventListener('abort', onClientAbort)
        await release()
        throw error
      }

      let closed = false
      const close = async () => {
        if (closed) return
        closed = true
        clearTimeout(deadline)
        request.signal.removeEventListener('abort', onClientAbort)
        await release()
      }

      const encoder = new TextEncoder()
      const stream = new ReadableStream<Uint8Array>({
        async start(controller) {
          const send = (payload: unknown) => {
            try {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`))
            } catch {
              // The client disconnected; cancellation handles cleanup.
            }
          }

          send({ type: 'session', sessionId })

          try {
            const result = await consumeOpenAiStream(
              upstream.body,
              { onDelta: (text) => send({ type: 'chunk', text }) },
              { maxChars: deps.config.maxOutputChars },
            )
            usage = result.usage
            await recordTokens(usage?.totalTokens, keys)

            if (result.text) {
              send({
                type: 'done',
                response: result.text,
                ...(result.truncated ? { truncated: true } : {}),
              })
              finish(200, 'ok')
            } else {
              send({ type: 'error', error: 'IGRIS did not return an answer. Please try again.' })
              finish(502, 'provider_error')
            }
          } catch (error) {
            const friendly = friendlyProviderError(error)
            send({ type: 'error', error: friendly.message })
            finish(200, 'provider_error')
          } finally {
            try {
              controller.close()
            } catch {
              // Already cancelled.
            }
            await close()
          }
        },
        async cancel() {
          controller.abort()
          await close()
        },
      })

      return new Response(stream, { headers: SSE_HEADERS })
    } catch (error) {
      await release()
      if (error instanceof IgrisRequestError) {
        finish(error.status, error.status === 429 ? 'rate_limited' : 'client_error')
        const headers: Record<string, string> = {}
        if (error.retryAfterSeconds) headers['Retry-After'] = String(error.retryAfterSeconds)
        if (error.status === 405) headers.Allow = 'POST'
        return jsonResponse({ error: error.message }, error.status, headers)
      }

      if (error instanceof IgrisProviderError) {
        const friendly = friendlyProviderError(error)
        finish(friendly.status, 'provider_error')
        return jsonResponse(
          { error: friendly.message },
          friendly.status,
          friendly.retryAfter ? { 'Retry-After': String(friendly.retryAfter) } : undefined,
        )
      }

      console.error('igris_unexpected_error', {
        requestId,
        name: error instanceof Error ? error.name : 'unknown',
      })
      finish(503, 'unavailable')
      return jsonResponse(
        { error: 'IGRIS is temporarily unavailable. Please try again in a moment.' },
        503,
      )
    }
  }

  return {
    stream: (request: Request) => handle(request, 'stream'),
    complete: (request: Request) => handle(request, 'complete'),
  }
}
