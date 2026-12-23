import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { SafeMarkdown } from '@/components/igris/SafeMarkdown'

function render(text: string): string {
  return renderToStaticMarkup(<SafeMarkdown text={text} />)
}

describe('SafeMarkdown', () => {
  it('renders headings, lists, emphasis and code blocks', () => {
    const html = render(
      [
        '## B-trees',
        '',
        '- **Balanced** search',
        '- *Ordered* keys',
        '',
        '```sql',
        'SELECT 1;',
        '```',
      ].join('\n'),
    )

    expect(html).toContain('<h2>B-trees</h2>')
    expect(html).toContain('<strong>Balanced</strong>')
    expect(html).toContain('<em>Ordered</em>')
    expect(html).toContain('<pre')
    expect(html).toContain('SELECT 1;')
  })

  it('escapes raw HTML instead of rendering it', () => {
    const html = render('<script>alert(1)</script> <img src=x onerror=alert(2)>')

    expect(html).not.toContain('<script>')
    expect(html).not.toContain('<img')
    expect(html).toContain('&lt;script&gt;')
  })

  it('drops unsafe link protocols but keeps safe ones', () => {
    const unsafe = render('[click](javascript:alert(1)) [data](data:text/html,<script>)')
    expect(unsafe).not.toContain('href="javascript:')
    expect(unsafe).not.toContain('href="data:')
    expect(unsafe).toContain('click')

    const safe = render('[site](https://example.edu/page) [mail](mailto:csit@example.edu)')
    expect(safe).toContain('href="https://example.edu/page"')
    expect(safe).toContain('rel="noopener noreferrer nofollow"')
    expect(safe).toContain('href="mailto:csit@example.edu"')
  })

  it('treats a link-like string without a valid target as text', () => {
    const html = render('[internal](/faculty) [protocol-relative](//evil.example)')
    expect(html).toContain('href="/faculty"')
    expect(html).not.toContain('href="//evil.example"')
    expect(html).toContain('protocol-relative')
  })

  it('renders blockquotes and horizontal rules', () => {
    const html = render('> Study hint\n\n---')
    expect(html).toContain('<blockquote>')
    expect(html).toContain('<hr')
  })
})
