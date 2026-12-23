import { IgrisProviderError } from './errors'
import type {
  IgrisProvider,
  ProviderRequest,
  ProviderResult,
  ProviderStream,
  TokenUsage,
} from './types'

export interface TokenRouterConfig {
  apiKey?: string
  baseUrl: string
  model: string
}

interface StreamHandlers {
  onDelta: (text: string) => void
}

function isAbortError(error: unknown): boolean {
  return (
    (error instanceof DOMException && error.name === 'AbortError') ||
    (typeof error === 'object' &&
      error !== null &&
      (error as { name?: string }).name === 'AbortError')
  )
}

function mapUsage(raw: unknown): TokenUsage | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const usage = raw as Record<string, unknown>
  const promptTokens = typeof usage.prompt_tokens === 'number' ? usage.prompt_tokens : undefined
  const completionTokens =
    typeof usage.completion_tokens === 'number' ? usage.completion_tokens : undefined
  const totalTokens = typeof usage.total_tokens === 'number' ? usage.total_tokens : undefined
  if (promptTokens === undefined && completionTokens === undefined && totalTokens === undefined) {
    return undefined
  }
  return { promptTokens, completionTokens, totalTokens }
}

/** OpenAI-compatible provider. TokenRouter uses the standard chat shape. */
export class TokenRouterProvider implements IgrisProvider {
  constructor(private readonly config: TokenRouterConfig) {}

  private async post(
    request: ProviderRequest,
    options: { stream: boolean; includeUsage: boolean },
  ): Promise<Response> {
    if (!this.config.apiKey) {
      throw new IgrisProviderError('unauthorized', 'No provider key is configured.')
    }

    let response: Response
    try {
      response = await fetch(`${this.config.baseUrl}/chat/completions`, {
        method: 'POST',
        redirect: 'error',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify({
          model: this.config.model,
          stream: options.stream,
          temperature: request.temperature,
          max_tokens: request.maxTokens,
          messages: request.messages,
          ...(options.stream && options.includeUsage
            ? { stream_options: { include_usage: true } }
            : {}),
        }),
        signal: request.signal,
      })
    } catch (error) {
      if (isAbortError(error)) {
        throw new IgrisProviderError('timeout', 'The provider request timed out.')
      }
      throw new IgrisProviderError('network', 'The provider could not be reached.')
    }

    if (!response.ok) {
      // Never relay the provider body: it can contain account hints or raw
      // error detail that must not reach a student.
      if (response.status === 429) {
        throw new IgrisProviderError('rate_limited', 'The provider is rate limiting.', 429)
      }
      if (response.status === 401 || response.status === 403) {
        throw new IgrisProviderError(
          'unauthorized',
          'The provider rejected the key.',
          response.status,
        )
      }
      throw new IgrisProviderError('upstream', 'The provider returned an error.', response.status)
    }

    return response
  }

  async stream(request: ProviderRequest): Promise<ProviderStream> {
    let response: Response
    try {
      response = await this.post(request, { stream: true, includeUsage: true })
    } catch (error) {
      // Some OpenAI-compatible providers reject stream_options. Retry once as
      // a stream without usage reporting rather than failing the whole request.
      if (error instanceof IgrisProviderError && error.upstreamStatus === 400) {
        response = await this.post(request, { stream: true, includeUsage: false })
      } else {
        throw error
      }
    }

    if (!response.body) {
      throw new IgrisProviderError('invalid_response', 'The provider returned no stream.')
    }
    return { body: response.body }
  }

  async complete(request: ProviderRequest): Promise<ProviderResult> {
    const response = await this.post(request, { stream: false, includeUsage: false })

    let data: unknown
    try {
      data = (await response.json()) as unknown
    } catch {
      throw new IgrisProviderError('invalid_response', 'The provider returned invalid JSON.')
    }

    const record = data as {
      choices?: Array<{ message?: { content?: unknown } }>
      usage?: unknown
    }
    const text = record?.choices?.[0]?.message?.content
    if (typeof text !== 'string' || !text.trim()) {
      throw new IgrisProviderError('invalid_response', 'The provider returned no answer.')
    }

    return { text: text.trim(), usage: mapUsage(record.usage) }
  }
}

/**
 * Parse an OpenAI-compatible SSE body. Partial lines are buffered, malformed
 * JSON is skipped, and output is capped so a runaway model cannot exhaust the
 * serverless response budget.
 */
export async function consumeOpenAiStream(
  body: ReadableStream<Uint8Array>,
  handlers: StreamHandlers,
  options: { maxChars: number },
): Promise<ProviderResult> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let text = ''
  let usage: TokenUsage | undefined
  let truncated = false

  const handleLine = (rawLine: string) => {
    const line = rawLine.trim()
    if (!line.startsWith('data:')) return
    const payload = line.slice(5).trim()
    if (!payload || payload === '[DONE]') return

    let parsed: unknown
    try {
      parsed = JSON.parse(payload) as unknown
    } catch {
      return
    }

    const record = parsed as {
      choices?: Array<{ delta?: { content?: unknown } }>
      usage?: unknown
    }
    const delta = record?.choices?.[0]?.delta?.content
    if (typeof delta === 'string' && delta) {
      if (text.length >= options.maxChars) {
        truncated = true
        return
      }
      const remaining = options.maxChars - text.length
      const piece = delta.slice(0, remaining)
      text += piece
      if (piece) handlers.onDelta(piece)
      if (piece.length < delta.length) truncated = true
    }

    const nextUsage = mapUsage(record?.usage)
    if (nextUsage) usage = nextUsage
  }

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''
      for (const line of lines) handleLine(line)
    }
    if (buffer) handleLine(buffer)
  } catch (error) {
    if (isAbortError(error)) {
      throw new IgrisProviderError('timeout', 'The provider stream timed out.')
    }
    throw new IgrisProviderError('upstream', 'The provider stream was interrupted.')
  } finally {
    reader.releaseLock()
  }

  return { text, usage, truncated }
}
