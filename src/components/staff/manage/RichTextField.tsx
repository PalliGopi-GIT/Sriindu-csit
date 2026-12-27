'use client'

type Node = {
  type: string
  version: number
  children?: Node[]
  text?: string
  format?: number | string
  fields?: Record<string, unknown>
  [key: string]: unknown
}
type Document = { root: Node }
function paragraph(): Node {
  return {
    type: 'paragraph',
    version: 1,
    direction: 'ltr',
    indent: 0,
    format: '',
    children: [
      { type: 'text', version: 1, text: '', detail: 0, format: 0, mode: 'normal', style: '' },
    ],
  }
}
const formats = [
  ['Bold', 1],
  ['Italic', 2],
  ['Underline', 8],
] as const

// Update the selected node in place in a clone. Links, lists, embeds and other
// Lexical properties elsewhere in an existing document survive a text edit.
export function RichTextField({
  label,
  value,
  onChange,
}: {
  label: string
  value: unknown
  onChange: (doc: Document) => void
}) {
  const doc = value as Document | null
  const root = doc?.root ?? {
    type: 'root',
    version: 1,
    direction: null,
    indent: 0,
    format: '',
    children: [paragraph()],
  }
  function change(path: number[], fn: (node: Node) => void) {
    const next = structuredClone(root)
    let node = next
    for (const index of path) node = node.children![index]
    fn(node)
    onChange({ ...doc, root: next })
  }
  function content(node: Node, path: number[]): React.ReactNode {
    if (node.type === 'text') {
      const format = Number(node.format || 0)
      return (
        <div key={path.join('.')} className="field">
          <label>
            Text {path.map((n) => n + 1).join('.')}
            <textarea
              value={node.text ?? ''}
              onChange={(e) =>
                change(path, (part) => {
                  part.text = e.target.value
                })
              }
            />
          </label>
          <div className="actions">
            {formats.map(([name, bit]) => (
              <button
                type="button"
                key={name}
                aria-pressed={Boolean(format & bit)}
                onClick={() =>
                  change(path, (part) => {
                    part.format = format ^ bit
                  })
                }
              >
                {name}
              </button>
            ))}
          </div>
        </div>
      )
    }
    const link = node.type === 'link'
    if (!node.children && !link)
      return <p key={path.join('.')}>{node.type} kept without changes.</p>
    return (
      <div key={path.join('.')}>
        {link ? (
          <label className="field">
            Link address
            <input
              type="url"
              value={String(node.fields?.url ?? '')}
              onChange={(e) =>
                change(path, (part) => {
                  part.fields = { ...part.fields, url: e.target.value }
                })
              }
            />
          </label>
        ) : null}
        {(node.children ?? []).map((child, i) => content(child, [...path, i]))}
      </div>
    )
  }
  return (
    <fieldset className="panel">
      <legend>{label}</legend>
      <p className="muted">
        Edit the text in place. Links, lists and other blocks keep their structure; link addresses
        can be changed.
      </p>
      {(root.children ?? []).map((node, i) => (
        <fieldset key={i}>
          <legend>
            {node.type} {i + 1}
          </legend>
          {content(node, [i])}
          <button
            type="button"
            onClick={() =>
              change([], (part) => {
                part.children?.splice(i, 1)
              })
            }
          >
            Remove block {i + 1}
          </button>
        </fieldset>
      ))}
      <button
        type="button"
        onClick={() =>
          change([], (part) => {
            ;(part.children ??= []).push(paragraph())
          })
        }
      >
        Add paragraph
      </button>
    </fieldset>
  )
}
