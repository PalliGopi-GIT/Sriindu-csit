export type IgrisMode = 'study' | 'exam'

export interface IgrisChatInput {
  message: string
  subject?: string
  semester?: string
  year?: string
  mode: IgrisMode
  sessionId?: string
}

export type CounterScope =
  'client_minute' | 'client_day' | 'global_day' | 'global_month' | 'tokens_day' | 'tokens_month'

export interface LimitDecision {
  allowed: boolean
  count: number
  limit: number
}

/**
 * Shared atomic counters and short-lived concurrency leases. The Postgres
 * implementation is authoritative on serverless; the in-memory version exists
 * only for tests and local scripting.
 */
export interface IgrisStore {
  consume(scope: CounterScope, key: string, limit: number): Promise<LimitDecision>
  read(scope: CounterScope, key: string): Promise<number>
  addTokens(scope: 'tokens_day' | 'tokens_month', key: string, tokens: number): Promise<void>
  reserve(
    day: string,
    month: string,
    amount: number,
    daily: number,
    monthly: number,
  ): Promise<boolean>
  acquireLease(id: string, ttlMs: number, max: number): Promise<boolean>
  releaseLease(id: string): Promise<void>
}

export interface TokenUsage {
  promptTokens?: number
  completionTokens?: number
  totalTokens?: number
}

export interface ProviderMessage {
  role: 'system' | 'user'
  content: string
}

export interface ProviderRequest {
  messages: ProviderMessage[]
  temperature: number
  maxTokens: number
  signal: AbortSignal
}

export interface ProviderStream {
  body: ReadableStream<Uint8Array>
}

export interface ProviderResult {
  text: string
  usage?: TokenUsage
  truncated?: boolean
}

export interface IgrisProvider {
  stream(request: ProviderRequest): Promise<ProviderStream>
  complete(request: ProviderRequest): Promise<ProviderResult>
}

export interface IgrisTelemetryEvent {
  requestId: string
  kind: 'stream' | 'complete'
  outcome: 'ok' | 'client_error' | 'rate_limited' | 'provider_error' | 'unavailable'
  status: number
  durationMs: number
  mode: IgrisMode
  promptTokens?: number
  completionTokens?: number
}
