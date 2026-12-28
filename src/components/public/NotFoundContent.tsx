import Link from 'next/link'

const QUICK_LINKS = [
  {
    href: '/announcements',
    label: 'Announcements',
    description: 'Published notices and department updates.',
    icon: 'fa-bullhorn',
  },
  {
    href: '/resources',
    label: 'Notes & Resources',
    description: 'Semester notes, question banks and lab manuals.',
    icon: 'fa-folder-open',
  },
  {
    href: '/faculty',
    label: 'Faculty Directory',
    description: 'Teaching faculty profiles and specialisations.',
    icon: 'fa-user-tie',
  },
  {
    href: '/placements',
    label: 'Placements',
    description: 'Placement records, recruiters and career guidance.',
    icon: 'fa-briefcase',
  },
  {
    href: '/academics/calendar',
    label: 'Academic Calendar',
    description: 'Semester dates and academic schedules.',
    icon: 'fa-calendar-days',
  },
  {
    href: '/contact',
    label: 'Contact',
    description: 'Department address, phone numbers and email contacts.',
    icon: 'fa-envelope',
  },
] as const

/**
 * Shared public 404 view. Rendered inside the public layout for `notFound()`
 * calls and by `global-not-found` for unmatched URLs, so every missing page
 * keeps the department header, footer, navigation and useful recovery links.
 */
export function NotFoundContent() {
  return (
    <div className="page-view active-page not-found-page">
      <section className="objectives-hero not-found-hero">
        <p className="not-found-kicker">
          <i className="fa-solid fa-compass" aria-hidden="true" /> Error 404
        </p>
        <h1>Page not found</h1>
        <p className="not-found-lead">
          The page you asked for doesn&rsquo;t exist, may have moved, or is no longer published.
          Search the site or use one of the links below to find what you need.
        </p>
      </section>

      <section className="objectives-section not-found-section">
        <section
          className="objective-box not-found-search-card"
          aria-labelledby="not-found-search-title"
        >
          <div className="objective-title">
            <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
            <h2 id="not-found-search-title">Search the department site</h2>
          </div>
          <div className="objective-content">
            <p>Look for announcements, faculty, resources, events or facilities by keyword.</p>
            <form method="get" role="search" action="/search" className="not-found-search-form">
              <label htmlFor="not-found-search" className="sr-only">
                Search the department site
              </label>
              <div className="notes-search-box">
                <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
                <input
                  id="not-found-search"
                  type="search"
                  name="q"
                  placeholder="Try a name, subject or event"
                  className="notes-search-input"
                />
              </div>
              <button type="submit" className="calendar-btn">
                <i className="fa-solid fa-magnifying-glass" aria-hidden="true" /> Search
              </button>
            </form>
            <div className="not-found-actions">
              <Link href="/" className="btn-primary-hero">
                <i className="fa-solid fa-house" aria-hidden="true" /> Go to the homepage
              </Link>
              <Link href="/contact" className="calendar-btn">
                <i className="fa-solid fa-envelope" aria-hidden="true" /> Contact the department
              </Link>
            </div>
          </div>
        </section>

        <section className="objective-box not-found-links-card" aria-labelledby="not-found-links">
          <div className="objective-title">
            <i className="fa-solid fa-compass" aria-hidden="true" />
            <h2 id="not-found-links">Popular destinations</h2>
          </div>
          <div className="objective-content">
            <ul className="not-found-links" role="list" aria-labelledby="not-found-links">
              {QUICK_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="not-found-link">
                    <span className="not-found-link-icon" aria-hidden="true">
                      <i className={`fa-solid ${link.icon}`} />
                    </span>
                    <span className="not-found-link-text">
                      <span className="not-found-link-title">{link.label}</span>
                      <span className="not-found-link-desc">{link.description}</span>
                    </span>
                    <i
                      className="fa-solid fa-arrow-right not-found-link-arrow"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <p className="not-found-note">
          If you typed the address, check the spelling. If you followed a link from this site,{' '}
          <Link href="/contact">let the department know</Link> so it can be corrected.
        </p>
      </section>
    </div>
  )
}
