import type { ReactNode } from 'react'

/**
 * Shell for pages that did not exist in the legacy site (announcements, events,
 * search, policies, detail pages).
 *
 * It deliberately reuses the legacy Objectives hero and section classes rather
 * than Tailwind utilities, so new functionality inherits the department's
 * original visual language instead of looking like a separate template.
 */
export function LegacyPage({
  title,
  intro,
  children,
}: {
  title: string
  intro?: string
  children: ReactNode
}) {
  return (
    <div className="page-view active-page">
      <section className="objectives-hero">
        <h1>{title}</h1>
        {intro ? <p>{intro}</p> : null}
      </section>
      <section className="objectives-section">{children}</section>
    </div>
  )
}

/** Empty state that matches the legacy card treatment. */
export function LegacyEmpty({ children }: { children: ReactNode }) {
  return (
    <div className="objective-box">
      <div className="objective-content">
        <p>{children}</p>
      </div>
    </div>
  )
}

/** A legacy `.objective-box` card with an icon heading. */
export function LegacyCard({
  icon,
  title,
  children,
}: {
  icon?: string
  title: string
  children: ReactNode
}) {
  return (
    <div className="objective-box">
      <div className="objective-title">
        {icon ? <i className={icon} aria-hidden="true" /> : null}
        <h2>{title}</h2>
      </div>
      <div className="objective-content">{children}</div>
    </div>
  )
}
