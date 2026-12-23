import { z } from 'zod'

import { IgrisRequestError } from './errors'
import type { IgrisChatInput } from './types'

const CONTROL_CHARACTERS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g

function cleanText(value: string): string {
  return value.replace(CONTROL_CHARACTERS, '').replace(/\s+/g, ' ').trim()
}

export function createChatSchema(maxMessageLength: number) {
  return z.object({
    message: z
      .string()
      .transform(cleanText)
      .pipe(
        z
          .string()
          .min(1, 'Please enter a message.')
          .max(maxMessageLength, `Message is too long (max ${maxMessageLength} characters).`),
      ),
    subject: z.string().transform(cleanText).pipe(z.string().max(120)).optional(),
    semester: z.string().transform(cleanText).pipe(z.string().max(40)).optional(),
    year: z.string().transform(cleanText).pipe(z.string().max(40)).optional(),
    mode: z.enum(['study', 'exam']).default('study'),
    sessionId: z
      .string()
      .trim()
      .max(64)
      .regex(/^[A-Za-z0-9_-]+$/, 'Invalid session id.')
      .optional(),
  })
}

export function parseChatInput(raw: unknown, maxMessageLength: number): IgrisChatInput {
  const result = createChatSchema(maxMessageLength).safeParse(raw)
  if (!result.success) {
    const first = result.error.issues[0]
    throw new IgrisRequestError(400, first?.message ?? 'Invalid request body.')
  }
  return result.data
}

/**
 * Read a JSON request body without buffering an unbounded payload. The
 * Content-Length check is advisory; the streamed byte count is the real limit
 * because a chunked request can omit or lie about its length.
 */
export async function readJsonBody(request: Request, maxBytes: number): Promise<unknown> {
  const declared = Number(request.headers.get('content-length') ?? 0)
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw new IgrisRequestError(413, 'Request body is too large.')
  }

  if (!request.body) {
    throw new IgrisRequestError(400, 'Invalid request body.')
  }

  const reader = request.body.getReader()
  const decoder = new TextDecoder()
  let text = ''
  let bytes = 0

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > maxBytes) {
        await reader.cancel().catch(() => undefined)
        throw new IgrisRequestError(413, 'Request body is too large.')
      }
      text += decoder.decode(value, { stream: true })
    }
    text += decoder.decode()
  } finally {
    reader.releaseLock()
  }

  try {
    return JSON.parse(text) as unknown
  } catch {
    throw new IgrisRequestError(400, 'Invalid request body.')
  }
}

export function requireJsonContentType(request: Request): void {
  const contentType = request.headers.get('content-type')?.toLowerCase() ?? ''
  if (!contentType.startsWith('application/json')) {
    throw new IgrisRequestError(415, 'Send an application/json request body.')
  }
}

/** Same-origin only. A missing Origin (curl, server-to-server) is allowed. */
export function isAllowedOrigin(request: Request, configuredOrigin: string): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return true

  try {
    return origin === new URL(configuredOrigin).origin
  } catch {
    return false
  }
}
