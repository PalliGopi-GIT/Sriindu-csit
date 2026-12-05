import 'server-only'

import { loadIgrisConfig } from './config'
import { createIgrisHandlers } from './handler'
import { createIgrisPool, PostgresIgrisStore } from './limits'
import { TokenRouterProvider } from './provider'

type Handlers = ReturnType<typeof createIgrisHandlers>

const globalForIgris = globalThis as unknown as { __igrisHandlers?: Handlers }

/**
 * One lazily created handler set per process. The Postgres pool is reused
 * across requests; usage limits are shared through Neon, not process memory.
 */
export function getIgrisHandlers(): Handlers {
  if (globalForIgris.__igrisHandlers) return globalForIgris.__igrisHandlers

  const config = loadIgrisConfig()
  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) throw new Error('DATABASE_URL is required for IGRIS usage limits')

  const store = new PostgresIgrisStore(createIgrisPool(databaseUrl))
  const provider = new TokenRouterProvider({
    apiKey: config.apiKey,
    baseUrl: config.baseUrl,
    model: config.model,
  })
  const siteOrigin =
    process.env.SITE_ORIGIN ?? process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

  const handlers = createIgrisHandlers({ config, store, provider, siteOrigin })
  globalForIgris.__igrisHandlers = handlers
  return handlers
}
