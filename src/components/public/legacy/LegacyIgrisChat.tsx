'use client'

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useRouter } from 'next/navigation'

import { SafeMarkdown } from '@/components/igris/SafeMarkdown'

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

type Props = {
  configured: boolean
  initialSubject?: string
  initialYear?: string
  initialSemester?: string
}

/**
 * IGRIS with the original legacy chat interface.
 *
 * The UI (markup, class names, copy, mode toggle and subject badge) is the
 * legacy one; the transport is the protected WP6 backend: per-client and
 * global limits, timeouts, token caps and safe error mapping.
 */
export function LegacyIgrisChat({ configured, initialSubject, initialYear, initialSemester }: Props) {
  const router = useRouter()
  const subject = initialSubject?.trim() ?? ''
  const year = initialYear?.trim() ?? ''
  const semester = initialSemester?.trim() ?? ''

  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [mode, setMode] = useState<Mode>('study')
  const [pending, setPending] = useState(false)

  const scrollRef = useRef<HTMLDivElement | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      abortRef.current?.abort()
    }
  }, [])

  useEffect(() => {
    if (!subject) return
    setMessages([
      {
        id: newId(),
        role: 'assistant',
        content: `Hello! I'm IGRIS, your AI study assistant. I'm here to help you with ${subject}. Ask me anything about the course material, concepts, or practice questions. How can I help you today?`,
      },
    ])
  }, [subject])

  useEffect(() => {
    const container = scrollRef.current
    if (container) container.scrollTop = container.scrollHeight
  }, [messages])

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
        subject: subject || undefined,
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
        subject: subject || undefined,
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

  async function send() {
    const message = input.trim()
    if (!message || pending) return

    setInput('')

    if (!configured) {
      setMessages((previous) => [
        ...previous,
        { id: newId(), role: 'user', content: message },
        {
          id: newId(),
          role: 'assistant',
          content:
            'IGRIS is not enabled in this environment. You can still browse department resources and contact faculty for help.',
          error: true,
        },
      ])
      return
    }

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

      if (error instanceof ApiMessageError || error instanceof StreamInterruptedError) {
        updateMessage(assistantId, (current) => ({
          ...current,
          content: error.message,
          pending: false,
          error: true,
        }))
      } else {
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

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void send()
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void send()
    }
  }

  function toggleMode() {
    const next: Mode = mode === 'study' ? 'exam' : 'study'
    setMode(next)
    setMessages((previous) => [
      ...previous,
      {
        id: newId(),
        role: 'assistant',
        content:
          next === 'exam'
            ? "Exam Mode activated! I'll now ask you practice questions based on your syllabus. Answer them and I'll give you feedback."
            : 'Study Mode activated! Ask me anything about your course material and I\'ll explain the concepts step by step.',
      },
    ])
  }

  const badge = subject ? `${subject} (${year} - ${semester})` : 'Select a subject from Notes'

  return (
    <div id="igris-page" className="page-view active-page">
      <section className="igris-section">
        <div className="igris-header">
          <div className="igris-header-left">
            <div className="igris-logo">
              <i className="fa-solid fa-robot" />
            </div>
            <div className="igris-header-info">
              <h1>IGRIS</h1>
              <p>AI Study Assistant</p>
            </div>
          </div>
          <div className="igris-header-right">
            <span id="igrisSubjectBadge" className="igris-subject-badge">
              {badge}
            </span>
            <span
              id="igrisModeIndicator"
              className={`igris-mode-indicator ${mode === 'exam' ? 'exam' : 'study'}`}
            >
              {mode === 'study' ? 'Study Mode' : 'Exam Mode'}
            </span>
          </div>
        </div>

        <div className="igris-chat-container">
          <div
            id="igrisChatMessages"
            className="igris-chat-messages"
            ref={scrollRef}
            role="log"
            aria-live="polite"
            aria-busy={pending}
          >
            {messages.map((message) => (
              <div
                key={message.id}
                className={`igris-message ${message.role}${message.error ? ' error' : ''}${
                  message.pending && !message.content ? ' typing' : ''
                }`}
              >
                <div className="igris-message-content">
                  {message.role === 'user' ? (
                    <p>{message.content}</p>
                  ) : message.pending && !message.content ? (
                    <div className="igris-typing-dots">
                      <span />
                      <span />
                      <span />
                    </div>
                  ) : (
                    <SafeMarkdown text={message.content} />
                  )}
                </div>
              </div>
            ))}
          </div>

          <form className="igris-input-area" onSubmit={onSubmit}>
            <div className="igris-input-wrapper">
              <textarea
                id="igrisInput"
                className="igris-input"
                placeholder="Ask IGRIS about your subject..."
                rows={1}
                maxLength={2000}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={onKeyDown}
              />
              <button
                type="submit"
                className="igris-send-btn"
                title="Send message"
                aria-label="Send message"
                disabled={pending || !input.trim()}
              >
                <i className="fa-solid fa-paper-plane" />
              </button>
            </div>
            <div className="igris-input-actions">
              <button type="button" id="igrisModeBtn" className="igris-action-btn" onClick={toggleMode}>
                <i className="fa-solid fa-graduation-cap" /> Switch to{' '}
                {mode === 'study' ? 'Exam' : 'Study'} Mode
              </button>
              <button
                type="button"
                className="igris-action-btn secondary"
                onClick={() => router.push('/resources')}
              >
                <i className="fa-solid fa-arrow-left" /> Back to Notes
              </button>
            </div>
          </form>
        </div>

        <div className="igris-info-panel">
          <div className="igris-info-card">
            <i className="fa-solid fa-lightbulb" />
            <h4>Study Mode</h4>
            <p>
              Ask questions about concepts, get explanations, and explore topics from your course
              materials.
            </p>
          </div>
          <div className="igris-info-card">
            <i className="fa-solid fa-clipboard-question" />
            <h4>Exam Mode</h4>
            <p>
              Practice with AI-generated questions based on your syllabus. Test your knowledge
              before exams.
            </p>
          </div>
          <div className="igris-info-card">
            <i className="fa-solid fa-book-open" />
            <h4>Verify Sources</h4>
            <p>Answers use general model knowledge - always check your notes, lab manuals, and more.</p>
          </div>
        </div>
      </section>
    </div>
  )
}
