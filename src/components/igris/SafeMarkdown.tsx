import type { ReactNode } from 'react'

const INLINE_PATTERN = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g
const UNORDERED = /^\s*[-*]\s+(.+)$/
const ORDERED = /^\s*\d+[.)]\s+(.+)$/
const FENCE = /^```[A-Za-z0-9_-]*\s*$/

/** Only http(s), mailto and same-site relative links are rendered as links. */
function safeHref(raw: string): string | null {
  const value = raw.trim()
  if (value.startsWith('/') && !value.startsWith('//')) return value
  try {
    const url = new URL(value)
    if (url.protocol === 'http:' || url.protocol === 'https:' || url.protocol === 'mailto:') {
      return value
    }
  } catch {
    // Not an absolute URL.
  }
  return null
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = []
  const parts = text.split(INLINE_PATTERN)

  parts.forEach((part, index) => {
    if (!part) return
    const key = `${keyPrefix}-${index}`

    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      nodes.push(<strong key={key}>{part.slice(2, -2)}</strong>)
      return
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      nodes.push(<em key={key}>{part.slice(1, -1)}</em>)
      return
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      nodes.push(
        <code key={key} className="bg-surface-subtle rounded px-1 py-0.5 text-[0.9em]">
          {part.slice(1, -1)}
        </code>,
      )
      return
    }

    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (link) {
      const href = safeHref(link[2])
      nodes.push(
        href ? (
          <a key={key} href={href} target="_blank" rel="noopener noreferrer nofollow">
            {link[1]}
          </a>
        ) : (
          <span key={key}>{link[1]}</span>
        ),
      )
      return
    }

    nodes.push(part)
  })

  return nodes
}

function isBlockStart(line: string): boolean {
  return (
    FENCE.test(line) ||
    /^(#{1,6})\s+/.test(line) ||
    UNORDERED.test(line) ||
    ORDERED.test(line) ||
    /^\s*>\s?/.test(line) ||
    /^\s*(---+|\*\*\*+)\s*$/.test(line)
  )
}

/**
 * A deliberately small markdown renderer for model output. It builds React
 * elements, never HTML, so raw markup in a model answer is displayed as text.
 */
export function SafeMarkdown({ text }: { text: string }) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n')
  const blocks: ReactNode[] = []
  let index = 0
  let key = 0

  while (index < lines.length) {
    const line = lines[index]
    if (!line.trim()) {
      index += 1
      continue
    }

    if (FENCE.test(line)) {
      const code: string[] = []
      index += 1
      while (index < lines.length && !FENCE.test(lines[index])) {
        code.push(lines[index])
        index += 1
      }
      if (index < lines.length) index += 1
      blocks.push(
        <pre
          key={key++}
          className="bg-surface-subtle border-line overflow-x-auto rounded-lg border p-3 text-sm"
        >
          <code>{code.join('\n')}</code>
        </pre>,
      )
      continue
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/)
    if (heading) {
      const level = heading[1].length
      const Tag = level <= 2 ? 'h2' : level === 3 ? 'h3' : 'h4'
      blocks.push(<Tag key={key++}>{renderInline(heading[2], `h-${key}`)}</Tag>)
      index += 1
      continue
    }

    if (UNORDERED.test(line)) {
      const items: string[] = []
      while (index < lines.length) {
        const match = lines[index].match(UNORDERED)
        if (!match) break
        items.push(match[1])
        index += 1
      }
      blocks.push(
        <ul key={key++}>
          {items.map((item, itemIndex) => (
            <li key={itemIndex}>{renderInline(item, `ul-${key}-${itemIndex}`)}</li>
          ))}
        </ul>,
      )
      continue
    }

    if (ORDERED.test(line)) {
      const items: string[] = []
      while (index < lines.length) {
        const match = lines[index].match(ORDERED)
        if (!match) break
        items.push(match[1])
        index += 1
      }
      blocks.push(
        <ol key={key++}>
          {items.map((item, itemIndex) => (
            <li key={itemIndex}>{renderInline(item, `ol-${key}-${itemIndex}`)}</li>
          ))}
        </ol>,
      )
      continue
    }

    if (/^\s*>\s?/.test(line)) {
      const quote: string[] = []
      while (index < lines.length && /^\s*>\s?/.test(lines[index])) {
        quote.push(lines[index].replace(/^\s*>\s?/, ''))
        index += 1
      }
      blocks.push(
        <blockquote key={key++}>{renderInline(quote.join(' '), `quote-${key}`)}</blockquote>,
      )
      continue
    }

    if (/^\s*(---+|\*\*\*+)\s*$/.test(line)) {
      blocks.push(<hr key={key++} className="border-line" />)
      index += 1
      continue
    }

    const paragraph: string[] = []
    while (index < lines.length && lines[index].trim() && !isBlockStart(lines[index])) {
      paragraph.push(lines[index].trim())
      index += 1
    }
    blocks.push(<p key={key++}>{renderInline(paragraph.join(' '), `p-${key}`)}</p>)
  }

  return <div className="prose-csit igris-markdown">{blocks}</div>
}
