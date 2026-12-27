'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'

import { SafeMarkdown } from './SafeMarkdown'

type Mode = 'study' | 'exam'

type ChatMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
  pending?: boolean
  error?: boolean
}

class ApiMessageError extends Error {}
class StreamInterruptedError extends Error {}

function newId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ?? `m-${Date.now()}-${Math.random().toString(36).slice(2)}`
  )
}

function parseEventBlock(block: string): Record<string, unknown> | null {
  const data = block
    .split('\n')
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice(5).trim())
    .join('\n')
  if (!data) return null
  try {
    const parsed = JSON.parse(data) as unknown
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null
  } catch {
    return null
  }
}

const YEAR_OPTIONS = ['1st year', '2nd year', '3rd year', '4th year']
const SEMESTER_OPTIONS = ['1st semester', '2nd semester']

export function IgrisChat({ configured }: { configured: boolean }) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [subject, setSubject] = useState('')
  const [year, setYear] = useState('')
  const [semester, setSemester] = useState('')
  const [mode, setMode] = useState<Mode>('study')
  const [pending, setPending] = useState(false)
  const abortRef = useRef<AbortController | null>(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      abortRef.current?.abort()
    }
  }, [])

  const updateMessage = (id: string, update: (message: ChatMessage) => ChatMessage) => {
    if (!mountedRef.current) return
    setMessages((previous) =>
      previous.map((message) => (message.id === id ? update(message) : message)),
    )
  }

  async function streamReply(message: string, assistantId: string, signal: AbortSignal) {
    const response = await fetch('/api/chat/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        subject: subject.trim() || undefined,
        year: year || undefined,
        semester: semester || undefined,
        mode,
      }),
      signal,
    })

    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { error?: string } | null
      throw new ApiMessageError(data?.error ?? 'IGRIS is unavailable right now. Please try again.')
    }
    if (!response.body) throw new Error('IGRIS returned no response stream.')

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let received = false
    let completed = false

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const blocks = buffer.split('\n\n')
        buffer = blocks.pop() ?? ''

        for (const block of blocks) {
          const event = parseEventBlock(block)
          if (!event) continue
          const text = typeof event.text === 'string' ? event.text : ''

          if (event.type === 'chunk' && text) {
            received = true
            updateMessage(assistantId, (current) => ({
              ...current,
              content: current.content + text,
              pending: true,
            }))
          } else if (event.type === 'error') {
            throw new ApiMessageError(
              typeof event.error === 'string'
                ? event.error
                : 'IGRIS could not answer. Please try again.',
            )
          } else if (event.type === 'done') {
            completed = true
            const answer = typeof event.response === 'string' ? event.response : ''
            if (answer) {
              updateMessage(assistantId, (current) => ({
                ...current,
                content: answer,
                pending: true,
              }))
            }
          }
        }
      }
    } catch (error) {
      if (signal.aborted) throw error
      if (error instanceof ApiMessageError) throw error
      if (received) throw new StreamInterruptedError('The connection was interrupted.')
      throw error
    } finally {
      reader.releaseLock()
    }

    if (!completed && !received) throw new Error('IGRIS returned an empty response.')
  }

  async function completeReply(message: string, assistantId: string, signal: AbortSignal) {
    const response = await fetch('/api/study/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        subject: subject.trim() || undefined,
        year: year || undefined,
        semester: semester || undefined,
        mode,
      }),
      signal,
    })
    const data = (await response.json().catch(() => null)) as {
      success?: boolean
      response?: string
      error?: string
    } | null

    if (!response.ok || !data?.success || typeof data.response !== 'string') {
      throw new ApiMessageError(data?.error ?? 'IGRIS is unavailable right now. Please try again.')
    }

    updateMessage(assistantId, (current) => ({
      ...current,
      content: data.response as string,
      pending: true,
    }))
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const message = input.trim()
    if (!message || pending || !configured) return

    setInput('')
    setPending(true)
    const assistantId = newId()
    setMessages((previous) => [
      ...previous,
      { id: newId(), role: 'user', content: message },
      { id: assistantId, role: 'assistant', content: '', pending: true },
    ])

    const controller = new AbortController()
    abortRef.current = controller

    try {
      await streamReply(message, assistantId, controller.signal)
    } catch (error) {
      if (controller.signal.aborted || !mountedRef.current) return

      if (error instanceof ApiMessageError) {
        updateMessage(assistantId, (current) => ({
          ...current,
          content: error.message,
          pending: false,
          error: true,
        }))
      } else if (error instanceof StreamInterruptedError) {
        updateMessage(assistantId, (current) => ({
          ...current,
          content: error.message,
          pending: false,
          error: true,
        }))
      } else {
        // The stream never started; try the non-streaming endpoint once.
        try {
          await completeReply(message, assistantId, controller.signal)
        } catch (fallbackError) {
          if (controller.signal.aborted || !mountedRef.current) return
          const text =
            fallbackError instanceof ApiMessageError
              ? fallbackError.message
              : 'Unable to reach IGRIS. Please check your connection and try again.'
          updateMessage(assistantId, (current) => ({
            ...current,
            content: text,
            pending: false,
            error: true,
          }))
        }
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
      if (mountedRef.current) {
        setPending(false)
        updateMessage(assistantId, (current) => ({ ...current, pending: false }))
      }
    }
  }

  function clearChat() {
    abortRef.current?.abort()
    abortRef.current = null
    setMessages([])
    setPending(false)
  }

  if (!configured) {
    return (
      <div className="border-amber-accent/40 bg-amber-accent/10 rounded-xl border p-5 text-sm">
        <h2 className="text-base font-semibold">IGRIS is not enabled in this environment</h2>
        <p className="text-ink-muted mt-2">
          You can still browse department resources and contact faculty for help.
        </p>
      </div>
    )
  }

  return (
    <div className="border-line bg-surface rounded-2xl border p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={
              mode === 'exam'
                ? 'bg-amber-accent/15 text-ink rounded-full px-3 py-1 text-xs font-semibold'
                : 'bg-brand-100 text-brand-800 rounded-full px-3 py-1 text-xs font-semibold'
            }
          >
            {mode === 'study' ? 'Study mode' : 'Exam mode'}
          </span>
          <button
            type="button"
            onClick={() => setMode((current) => (current === 'study' ? 'exam' : 'study'))}
            aria-pressed={mode === 'exam'}
            className="border-line hover:bg-surface-subtle rounded-lg border px-3 py-2 text-sm font-semibold"
          >
            Switch to {mode === 'study' ? 'exam' : 'study'} mode
          </button>
        </div>
        <button
          type="button"
          onClick={clearChat}
          disabled={pending || messages.length === 0}
          className="border-line hover:bg-surface-subtle rounded-lg border px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
        >
          Clear chat
        </button>
      </div>

      <details className="mt-4">
        <summary className="cursor-pointer text-sm font-semibold">
          Subject context (optional)
        </summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <label className="text-ink-muted text-sm font-medium">
            Subject
            <input
              type="text"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              maxLength={120}
              className="border-line bg-surface text-ink mt-1 w-full rounded-lg border px-3 py-2"
              placeholder="e.g. Database Management Systems"
            />
          </label>
          <label className="text-ink-muted text-sm font-medium">
            Year
            <select
              value={year}
              onChange={(event) => setYear(event.target.value)}
              className="border-line bg-surface text-ink mt-1 w-full rounded-lg border px-3 py-2"
            >
              <option value="">Not selected</option>
              {YEAR_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label className="text-ink-muted text-sm font-medium">
            Semester
            <select
              value={semester}
              onChange={(event) => setSemester(event.target.value)}
              className="border-line bg-surface text-ink mt-1 w-full rounded-lg border px-3 py-2"
            >
              <option value="">Not selected</option>
              {SEMESTER_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        </div>
      </details>

      <div
        role="log"
        aria-live="off"
        aria-busy={pending}
        className="border-line bg-body mt-5 min-h-48 space-y-4 rounded-xl border p-4"
      >
        {messages.length === 0 ? (
          <p className="text-ink-muted text-sm">
            Ask a question about a topic, a concept or a practice problem. IGRIS answers one
            question at a time and does not keep a transcript.
          </p>
        ) : (
          messages.map((message) => (
            <article
              key={message.id}
              className={
                message.role === 'user'
                  ? 'border-brand-200 bg-brand-50 ml-auto max-w-[85%] rounded-xl border p-3'
                  : message.error
                    ? 'border-rose-accent/40 bg-rose-accent/10 max-w-[95%] rounded-xl border p-3'
                    : 'border-line bg-surface max-w-[95%] rounded-xl border p-3'
              }
            >
              <p className="text-ink-muted text-xs font-semibold tracking-wide uppercase">
                {message.role === 'user' ? 'You' : 'IGRIS'}
              </p>
              <div className="mt-2">
                {message.role === 'user' ? (
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                ) : message.pending && !message.content ? (
                  <p className="text-ink-muted text-sm">IGRIS is thinking…</p>
                ) : (
                  <SafeMarkdown text={message.content} />
                )}
              </div>
            </article>
          ))
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        {pending ? 'IGRIS is thinking.' : messages.length > 0 ? 'Answer ready.' : ''}
      </p>

      <form onSubmit={sendMessage} className="mt-4">
        <label htmlFor="igris-input" className="text-sm font-semibold">
          Your question
        </label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <textarea
            id="igris-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            rows={3}
            maxLength={2000}
            disabled={pending}
            placeholder="Ask about a topic, a concept or a practice question…"
            className="border-line bg-surface focus:border-brand-500 w-full rounded-lg border px-3 py-2 text-sm disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={pending || !input.trim()}
            className="bg-brand-700 hover:bg-brand-800 min-h-11 rounded-lg px-5 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pending ? 'Answering…' : 'Ask IGRIS'}
          </button>
        </div>
        <p className="text-ink-muted mt-2 text-xs">
          Each question is answered independently; no chat history is stored. Limits: 6 questions
          per minute per connection, plus daily and monthly caps.
        </p>
      </form>

      <p className="text-ink-muted mt-3 text-xs">
        IGRIS answers from general model knowledge and can be wrong. Verify official dates,
        policies, accreditation and placement figures with the department.
      </p>
    </div>
  )
}
