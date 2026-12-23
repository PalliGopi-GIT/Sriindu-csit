export interface IgrisConfig {
  enabled: boolean
  apiKey?: string
  baseUrl: string
  model: string
  maxMessageLength: number
  maxBodyBytes: number
  maxOutputTokens: number
  maxOutputChars: number
  timeoutMs: number
  streamDeadlineMs: number
  leaseTtlMs: number
  maxConcurrency: number
  clientPerMinute: number
  clientPerDay: number
  globalPerDay: number
  globalPerMonth: number
  dailyTokenBudget: number
  monthlyTokenBudget: number
  hashSalt: string
}

function readInt(
  name: string,
  fallback: number,
  minimum: number,
  maximum: number,
  env: NodeJS.ProcessEnv,
): number {
  const raw = env[name]
  if (!raw) return fallback
  const value = Number.parseInt(raw, 10)
  if (!Number.isFinite(value) || value < minimum || value > maximum) return fallback
  return value
}

function readString(name: string, fallback: string, env: NodeJS.ProcessEnv): string {
  const raw = env[name]?.trim()
  return raw ? raw : fallback
}

/**
 * Read the IGRIS configuration once per process. Numeric overrides outside a
 * safe range fall back to the default instead of taking the endpoint down.
 * IGRIS is disabled when no provider key is configured or IGRIS_ENABLED=false.
 */
export function loadIgrisConfig(env: NodeJS.ProcessEnv = process.env): IgrisConfig {
  const apiKey = env.TOKENROUTER_API_KEY?.trim() || undefined
  const timeoutMs = readInt('IGRIS_TIMEOUT_MS', 30_000, 2_000, 120_000, env)
  const streamDeadlineMs = readInt(
    'IGRIS_STREAM_DEADLINE_MS',
    Math.max(60_000, timeoutMs),
    timeoutMs,
    180_000,
    env,
  )
  const leaseTtlMs = readInt(
    'IGRIS_LEASE_TTL_MS',
    streamDeadlineMs + 15_000,
    streamDeadlineMs,
    300_000,
    env,
  )
  const hashSalt =
    env.IGRIS_HASH_SALT?.trim() ||
    env.PAYLOAD_SECRET?.trim() ||
    (env.NODE_ENV === 'production' ? '' : 'igris-local-development')

  return {
    enabled: env.IGRIS_ENABLED === 'true' && Boolean(apiKey),
    apiKey,
    baseUrl: readString('TOKENROUTER_BASE_URL', 'https://api.tokenrouter.io/v1', env).replace(
      /\/+$/,
      '',
    ),
    model: readString('CHAT_MODEL', 'meta-llama/llama-3.1-8b-instruct', env),
    maxMessageLength: readInt('IGRIS_MAX_MESSAGE_LENGTH', 2_000, 50, 8_000, env),
    maxBodyBytes: readInt('IGRIS_MAX_BODY_BYTES', 8_192, 1_024, 65_536, env),
    maxOutputTokens: readInt('IGRIS_MAX_OUTPUT_TOKENS', 800, 64, 4_096, env),
    maxOutputChars: readInt('IGRIS_MAX_OUTPUT_CHARS', 12_000, 1_000, 50_000, env),
    timeoutMs,
    streamDeadlineMs,
    leaseTtlMs,
    maxConcurrency: readInt('IGRIS_MAX_CONCURRENCY', 8, 1, 100, env),
    clientPerMinute: readInt('IGRIS_CLIENT_PER_MINUTE', 6, 1, 120, env),
    clientPerDay: readInt('IGRIS_CLIENT_PER_DAY', 60, 1, 2_000, env),
    globalPerDay: readInt('IGRIS_GLOBAL_PER_DAY', 500, 1, 20_000, env),
    globalPerMonth: readInt('IGRIS_GLOBAL_PER_MONTH', 8_000, 1, 200_000, env),
    dailyTokenBudget: readInt('IGRIS_DAILY_TOKEN_BUDGET', 200_000, 1_000, 50_000_000, env),
    monthlyTokenBudget: readInt('IGRIS_MONTHLY_TOKEN_BUDGET', 4_000_000, 1_000, 500_000_000, env),
    hashSalt,
  }
}
