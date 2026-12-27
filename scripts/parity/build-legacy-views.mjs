/**
 * R1 parity helper: converts the extracted legacy view markup
 * (docs/audit/legacy-views/*.html) into React components that keep the
 * original element structure, class names and text exactly as the legacy
 * site rendered them.
 *
 * Inline `onclick` handlers become `data-*` hooks consumed by
 * LegacyRuntime (event delegation), so no inline script is emitted and the
 * strict CSP stays intact.
 *
 * Run: npm run parity:views
 */
import fs from 'node:fs'
import path from 'node:path'

const views = [
  ['home', 'HomeView'],
  ['objectives', 'ObjectivesView'],
  ['calendar', 'CalendarView'],
  ['laboratories', 'LaboratoriesView'],
  ['classrooms', 'ClassroomsView'],
  ['library', 'LibraryView'],
  ['seminar', 'SeminarView'],
  ['teaching', 'TeachingView'],
  ['non-teaching', 'NonTeachingView'],
  ['gallery', 'GalleryView'],
  ['placements', 'PlacementsView'],
  ['notes', 'NotesView'],
  ['placement-guide', 'PlacementGuideView'],
  ['contact', 'ContactView'],
]

const pageRoutes = {
  'home-page': '/',
  'objectives-page': '/objectives',
  'calendar-page': '/academics/calendar',
  'laboratories-page': '/infrastructure/laboratories',
  'classrooms-page': '/infrastructure/classrooms',
  'library-page': '/infrastructure/library',
  'seminar-page': '/infrastructure/seminar-hall',
  'teaching-page': '/faculty',
  'non-teaching-page': '/faculty/technical-staff',
  'gallery-page': '/gallery',
  'placements-page': '/placements',
  'notes-page': '/resources',
  'igris-page': '/igris',
  'placement-guide-page': '/placement-guide',
  'contact-page': '/contact',
  'faculty-publications-page': '/faculty/publications',
}

const outputDir = path.join(process.cwd(), 'src', 'components', 'public', 'legacy', 'views')
fs.mkdirSync(outputDir, { recursive: true })

function convertStyle(value) {
  const pairs = value
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const index = part.indexOf(':')
      const property = part.slice(0, index).trim()
      const raw = part.slice(index + 1).trim()
      const key = property.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())
      return `${key}: '${raw}'`
    })
  return `style={{ ${pairs.join(', ')} }}`
}

function convertMarkup(html) {
  let out = html

  // Legacy was a single document at the site root, so relative asset paths
  // resolved from "/". Real routes live at /faculty, /gallery, ... — make the
  // archive paths root-absolute so the same bytes resolve everywhere.
  out = out.replace(/="Assets\//g, '="/Assets/')

  // HTML comments are not valid JSX children in this position.
  out = out.replace(/<!--[\s\S]*?-->/g, '')

  // onclick="openPage('x-page')" -> data-nav (anchors keep a real href).
  out = out.replace(/<a\b([^>]*?)\shref="#\/[^"]*"\s+onclick="openPage\('([a-z-]+)'\)"/g, (match, attrs, pageId) => {
    const route = pageRoutes[pageId]
    if (!route) return match
    return `<a${attrs} href="${route}"`
  })
  out = out.replace(/<a\b([^>]*?)\sonclick="openPage\('([a-z-]+)'\)"\s+href="#\/[^"]*"/g, (match, attrs, pageId) => {
    const route = pageRoutes[pageId]
    if (!route) return match
    return `<a${attrs} href="${route}"`
  })
  out = out.replace(/onclick="openPage\('([a-z-]+)'\)"/g, (match, pageId) => {
    const route = pageRoutes[pageId]
    return route ? `data-nav="${route}"` : match
  })

  // Accordions
  out = out.replace(/onclick="toggleSemAccordion\('([^']+)'\)"/g, 'data-accordion="$1"')

  // "Ask IGRIS" buttons carry their subject context.
  out = out.replace(
    /onclick="openIgris\('([^']*)', '([^']*)', '([^']*)'\)"/g,
    'data-igris-year="$1" data-igris-semester="$2" data-igris-subject="$3"',
  )

  // Video controls
  out = out.replace(/onclick="toggleSliderAudio\(this\)"/g, 'data-video-audio')
  out = out.replace(/onclick="skipVideo\(this, (-?\d+)\)"/g, 'data-video-skip="$1"')

  // Search inputs are bound by id in the runtime.
  out = out.replace(/\s+onkeyup="filterFaculty\(\)"/g, '')
  out = out.replace(/\s+onkeyup="filterNotes\(\)"/g, '')
  out = out.replace(/\s+oninput="filterNotes\(\)"/g, '')

  // Attribute + style conversions
  out = out.replace(/\bclass=/g, 'className=')
  out = out.replace(/\bfor=/g, 'htmlFor=')
  out = out.replace(/\bplaysinline\b/g, 'playsInline')
  out = out.replace(/\bautoplay\b/g, 'autoPlay')
  out = out.replace(/\bautocomplete\b/g, 'autoComplete')
  out = out.replace(/\bmaxlength=/g, 'maxLength=')
  out = out.replace(/\bminlength=/g, 'minLength=')
  out = out.replace(/\breadonly\b/g, 'readOnly')
  out = out.replace(/\btabindex=/g, 'tabIndex=')
  out = out.replace(/\bcolspan=/g, 'colSpan=')
  out = out.replace(/\sstyle="([^"]*)"/g, (match, value) => ` ${convertStyle(value)}`)

  // Void elements must be self-closed in JSX.
  out = out.replace(/<(img|br|hr|input|source|meta|link)\b([^>]*?)\s*\/?>/g, (match, tag, attrs) => {
    if (tag === 'input' || tag === 'source' || tag === 'meta' || tag === 'link') {
      return `<${tag}${attrs} />`
    }
    return `<${tag}${attrs} />`
  })

  // External links opened in a new tab get a safe rel.
  out = out.replace(/<a\b([^>]*target="_blank"[^>]*)>/g, (match, attrs) => {
    if (/\brel=/.test(attrs)) return match
    return `<a${attrs} rel="noreferrer">`
  })

  // The legacy root is hidden unless it carries active-page.
  out = out.replace(/className="page-view"/, 'className="page-view active-page"')

  // The legacy document contains a few stray closing tags that browsers
  // silently ignore (e.g. the gallery memory block). Drop unmatched closers
  // so the output is valid JSX without changing what the browser rendered.
  return balanceTags(out.trim())
}

const VOID_TAGS = new Set(['img', 'br', 'hr', 'input', 'source', 'meta', 'link', 'area', 'base', 'col', 'embed', 'param', 'track', 'wbr'])

function balanceTags(markup) {
  const tagPattern = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*?(\/?)>/g
  const stack = []
  let output = ''
  let last = 0
  let match
  while ((match = tagPattern.exec(markup)) !== null) {
    const name = match[2].toLowerCase()
    if (VOID_TAGS.has(name) || match[3]) continue

    if (!match[1]) {
      stack.push(name)
      continue
    }

    let index = stack.length - 1
    while (index >= 0 && stack[index] !== name) index -= 1

    if (index === -1) {
      // Stray closing tag: browsers ignore it, so drop it.
      output += markup.slice(last, match.index)
      last = tagPattern.lastIndex
      continue
    }

    output += markup.slice(last, match.index)
    // A closer that skips over open elements closes them implicitly, which
    // is what the browser did with the original document.
    for (let i = stack.length - 1; i > index; i -= 1) output += `</${stack[i]}>`
    output += match[0]
    stack.length = index
    last = tagPattern.lastIndex
  }

  output += markup.slice(last)
  for (let i = stack.length - 1; i >= 0; i -= 1) output += `</${stack[i]}>`
  return output
}

// Preserve the exact legacy children until staff enable this published-content section.
function bindContents(markup, opening, slot, occurrence = 0, append = false) {
  let start = -1
  for (let i = 0; i <= occurrence; i++) {
    start = markup.indexOf(opening, start + 1)
    if (start < 0) throw new Error('Missing legacy section ' + opening)
  }
  const content = start + opening.length
  const divs = /<div\b[^>]*>|<\/div>/g
  divs.lastIndex = content
  let depth = 1
  for (let match; (match = divs.exec(markup));) {
    depth += match[0] === '</div>' ? -1 : 1
    if (depth === 0) {
      if (append) return markup.slice(0, match.index) + '{slots?.[' + slot + ']}' + markup.slice(match.index)
      return markup.slice(0, content) + '{slots ? slots[' + slot + '] : <>' +
        markup.slice(content, match.index) + '</>}' + markup.slice(match.index)
    }
  }
  throw new Error('Unclosed legacy section ' + opening)
}

for (const [id, component] of views) {
  const source = fs.readFileSync(
    path.join(process.cwd(), 'docs', 'audit', 'legacy-views', `${id}.html`),
    'utf8',
  )
  let markup = convertMarkup(source)
  const gallery = component === 'GalleryView'
  const managed = ['HomeView','TeachingView','NonTeachingView','NotesView'].includes(component)
  if (component === 'HomeView') markup = bindContents(markup, '<div className="news-rotator" id="newsRotator" role="status" aria-live="polite">', 0)
  if (component === 'TeachingView') markup = bindContents(markup, '<div className="faculty-grid">', 1, 1)
  if (['TeachingView','NonTeachingView'].includes(component)) markup = bindContents(markup, '<div className="faculty-grid">', 0)
  if (component === 'NotesView') {
    const panels = [...markup.matchAll(/<div className="sem-expandable-panel"[^>]+>/g)]
    panels.forEach(([opening], index) => { markup = bindContents(markup, opening, index) })
    markup = bindContents(markup, '<div className="semester-dashboard-grid">', 5, 0, true)
  }
  if (gallery) {
    const grid = '<div className="drive-links-grid" id="driveLinksGrid">'
    if (!markup.includes(grid)) throw new Error('Gallery card grid missing')
    markup = markup.replace(grid, grid + '{children}')
  }
  // The Program Outcomes block scrolls inside a fixed height. It has no
  // focusable children, so keyboard users could not scroll it. Make the region
  // itself focusable and labelled; the markup, height and spacing are unchanged.
  if (component === 'ObjectivesView') {
    const outcomes = '<div className="objective-content scroll-big">'
    if (!markup.includes(outcomes)) throw new Error('Objectives scroll region missing')
    markup = markup.replace(
      outcomes,
      '<div className="objective-content scroll-big" tabIndex={0} role="region" aria-label="Program Outcomes summary, scrollable">',
    )
  }

  // The legacy placement guide hot-linked this vendor logo. That host now
  // blocks cross-origin embedding, so the image was broken on the old site too.
  // Serve the self-hosted mark instead; the element, size and alt are unchanged.
  if (component === 'PlacementGuideView') {
    markup = markup.replace(
      'https://www.aixploria.com/wp-content/uploads/2024/01/logo-light-aixploria-2024.webp',
      '/logos/aixploria.svg',
    )
  }

  // The only approved addition to the restored public design: a discreet staff
  // entry point at the foot of the Contact view. It is not part of the global
  // navigation and sits inside the existing panel, so the layout is unchanged.
  if (component === 'ContactView') {
    // The extracted markup mixes CRLF and LF, so match on the tags only.
    const closing = /<\/section>\s*<\/div>\s*$/
    if (!closing.test(markup)) throw new Error('Contact section closing tags missing')
    markup = markup.replace(
      closing,
      `<p className="contact-staff-login">
          <Link href="/admin">
            <i className="fa-solid fa-lock" aria-hidden="true"></i> Staff Login
          </Link>
        </p>
      </section>
      </div>`,
    )
  }
  const needsLink = component === 'ContactView'
  const file = `/* AUTO-GENERATED from legacy/index.html by scripts/parity/build-legacy-views.mjs.
   The markup, class names and copy mirror the legacy view exactly so the
   public site keeps its original presentation. Regenerate with
   \`npm run parity:views\`; do not hand-edit. */
${needsLink ? "import Link from 'next/link'\n" : ''}${gallery || managed ? "import type { ReactNode } from 'react'\n\n" : ''}export function ${component}(${gallery ? '{ children }: { children?: ReactNode }' : managed ? '{ slots }: { slots?: ReactNode[] }' : ''}) {
  return (
${markup
  .split('\n')
  .map((line) => `    ${line}`)
  .join('\n')}
  )
}
`
  fs.writeFileSync(path.join(outputDir, `${component}.tsx`), file)
  console.log(`${component}.tsx ${file.length} bytes`)
}
