'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

type NavItem = { href: string; label: string; icon: string }
type NavGroup = { label: string; icon: string; items: NavItem[] }
type NavEntry = NavItem | NavGroup

function isGroup(entry: NavEntry): entry is NavGroup {
  return 'items' in entry
}

/**
 * Primary navigation, ported from legacy/index.html.
 *
 * The markup and class names are the legacy ones so the original stylesheet
 * applies unchanged. The only difference is that hash routes became real
 * Next.js routes.
 */
const NAV: NavEntry[] = [
  { href: '/', label: 'Home', icon: 'fa-solid fa-house' },
  {
    label: 'Academics',
    icon: 'fa-solid fa-chevron-down',
    items: [
      { href: '/objectives', label: 'Objectives', icon: 'fa-solid fa-bullseye' },
      { href: '/academics/calendar', label: 'Academic Calendar', icon: 'fa-solid fa-calendar-days' },
    ],
  },
  {
    label: 'Infrastructure',
    icon: 'fa-solid fa-chevron-down',
    items: [
      { href: '/infrastructure/laboratories', label: 'Laboratories', icon: 'fa-solid fa-network-wired' },
      { href: '/infrastructure/classrooms', label: 'Classrooms', icon: 'fa-solid fa-chalkboard-user' },
      { href: '/infrastructure/library', label: 'Central Library', icon: 'fa-solid fa-book' },
      { href: '/infrastructure/seminar-hall', label: 'Seminar Hall', icon: 'fa-solid fa-users-line' },
    ],
  },
  {
    label: 'Faculty',
    icon: 'fa-solid fa-chevron-down',
    items: [
      { href: '/faculty', label: 'Teaching Faculty', icon: 'fa-solid fa-user-tie' },
      { href: '/faculty/technical-staff', label: 'Technical Staff', icon: 'fa-solid fa-users-gear' },
      { href: '/faculty/publications', label: 'Research & Publications', icon: 'fa-solid fa-book-open' },
    ],
  },
  {
    label: 'Student Corner',
    icon: 'fa-solid fa-chevron-down',
    items: [
      { href: '/gallery', label: 'Campus Gallery', icon: 'fa-solid fa-images' },
      { href: '/placements', label: 'Placement Records', icon: 'fa-solid fa-briefcase' },
      { href: '/resources', label: 'Notes & Resources', icon: 'fa-solid fa-folder-open' },
    ],
  },
  { href: '/placement-guide', label: 'Placement Guide', icon: 'fa-solid fa-graduation-cap' },
  { href: '/contact', label: 'Contact', icon: 'fa-solid fa-envelope' },
]

function isActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

function groupIsActive(pathname: string, group: NavGroup): boolean {
  return group.items.some((item) => isActive(pathname, item.href))
}

export function SiteHeader() {
  const pathname = usePathname() ?? '/'
  const [menuOpen, setMenuOpen] = useState(false)
  const [openGroup, setOpenGroup] = useState<string | null>(null)
  const navRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    // A route change belongs to the new page: close the mobile drawer and any
    // dropdown left open on the previous one. This synchronises with the
    // router (external state) rather than deriving render state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMenuOpen(false)
    setOpenGroup(null)
  }, [pathname])

  useEffect(() => {
    function onDocumentClick(event: MouseEvent) {
      if (!navRef.current) return
      if (navRef.current.contains(event.target as Node)) return
      setMenuOpen(false)
      setOpenGroup(null)
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        setOpenGroup(null)
      }
    }
    document.addEventListener('click', onDocumentClick)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('click', onDocumentClick)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  return (
    <div className="navbar-wrapper">
      <nav className="navbar" ref={navRef} role="navigation" aria-label="Main Navigation">
        <Link href="/" className="nav-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/Assets/Campus/Sri indu logo.png" className="logo" alt="Sri Indu College Emblem" />
          <div className="nav-brand-text">
            {/* The page itself owns the single H1. This brand line is a label,
                not a heading, so it is a paragraph that keeps the exact legacy
                typography (see `.nav-brand-text h1` in the parity stylesheet). */}
            <p className="nav-brand-title">Department of CSIT</p>
            <span className="subtext">Sri Indu College (Autonomous)</span>
          </div>
        </Link>

        <button
          className="menu-btn"
          id="menu-btn"
          type="button"
          aria-label="Toggle Navigation Menu"
          aria-expanded={menuOpen}
          aria-controls="nav-links"
          onClick={(event) => {
            event.stopPropagation()
            setMenuOpen((open) => !open)
          }}
        >
          <i className={menuOpen ? 'fa-solid fa-xmark' : 'fa-solid fa-bars'} />
        </button>

        <ul className={`nav-links${menuOpen ? ' active' : ''}`} id="nav-links">
          {NAV.map((entry) => {
            if (!isGroup(entry)) {
              const active = isActive(pathname, entry.href)
              return (
                <li key={entry.href}>
                  <Link
                    href={entry.href}
                    className={active ? 'nav-active' : undefined}
                    aria-current={active ? 'page' : undefined}
                  >
                    <i className={entry.icon} /> {entry.label}
                  </Link>
                </li>
              )
            }

            const active = groupIsActive(pathname, entry)
            const expanded = openGroup === entry.label
            return (
              <li
                key={entry.label}
                className={`dropdown${active ? ' active' : ''}${expanded ? ' active' : ''}`}
              >
                <a
                  href="#"
                  className={active ? 'nav-active' : undefined}
                  aria-haspopup="true"
                  aria-expanded={expanded}
                  onClick={(event) => {
                    event.preventDefault()
                    setOpenGroup((current) => (current === entry.label ? null : entry.label))
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'ArrowDown') {
                      event.preventDefault()
                      setOpenGroup(entry.label)
                      const menu = event.currentTarget.parentElement?.querySelector<HTMLElement>(
                        '.dropdown-menu',
                      )
                      window.requestAnimationFrame(() => {
                        menu?.querySelector<HTMLAnchorElement>('a')?.focus()
                      })
                    } else if (event.key === 'Escape') {
                      setOpenGroup(null)
                    }
                  }}
                >
                  {entry.label} <i className={entry.icon} />
                </a>
                <ul className="dropdown-menu">
                  {entry.items.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className={isActive(pathname, item.href) ? 'active-sublink' : undefined}
                        aria-current={isActive(pathname, item.href) ? 'page' : undefined}
                        onClick={() => {
                          setMenuOpen(false)
                          setOpenGroup(null)
                        }}
                        onKeyDown={(event) => {
                          const menu = event.currentTarget.closest('.dropdown-menu')
                          const links = Array.from(
                            menu?.querySelectorAll<HTMLAnchorElement>('a') ?? [],
                          )
                          const index = links.indexOf(event.currentTarget)
                          if (event.key === 'ArrowDown') {
                            event.preventDefault()
                            links[(index + 1) % links.length]?.focus()
                          } else if (event.key === 'ArrowUp') {
                            event.preventDefault()
                            links[(index - 1 + links.length) % links.length]?.focus()
                          } else if (event.key === 'Home') {
                            event.preventDefault()
                            links[0]?.focus()
                          } else if (event.key === 'End') {
                            event.preventDefault()
                            links[links.length - 1]?.focus()
                          } else if (event.key === 'Escape') {
                            event.preventDefault()
                            setOpenGroup(null)
                            event.currentTarget
                              .closest('.dropdown')
                              ?.querySelector<HTMLAnchorElement>('a[aria-haspopup]')
                              ?.focus()
                          }
                        }}
                      >
                        <i className={item.icon} /> {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}
