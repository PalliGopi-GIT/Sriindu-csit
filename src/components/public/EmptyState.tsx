import type { ReactNode } from 'react'

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="border-line bg-surface-subtle text-ink-muted mt-8 rounded-xl border border-dashed p-6 text-sm">
      <p className="text-ink font-semibold">{title}</p>
      {children ? <div className="mt-2">{children}</div> : null}
    </div>
  )
}
