import type { ReactNode } from 'react'

export function PageHeader({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow?: string
  title: string
  intro?: ReactNode
  children?: ReactNode
}) {
  return (
    <header className="border-line border-b pb-8">
      {eyebrow ? (
        <p className="text-brand-700 text-xs font-semibold tracking-wide uppercase">{eyebrow}</p>
      ) : null}
      <h1 className="text-ink mt-2 text-3xl font-bold sm:text-4xl">{title}</h1>
      {intro ? <div className="text-ink-muted mt-3 max-w-3xl text-base">{intro}</div> : null}
      {children}
    </header>
  )
}
