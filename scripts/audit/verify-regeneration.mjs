/**
 * Proves every accessibility and approved-UI fix survives a regeneration of the
 * legacy views. Records the markers, regenerates, then verifies each one is
 * still present. Exits non-zero if anything is lost.
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const views = path.join(process.cwd(), 'src', 'components', 'public', 'legacy', 'views')

const checks = [
  {
    file: 'ContactView.tsx',
    marker: 'Staff Login',
    why: 'approved Staff Login link',
    present: (s) => s.includes('contact-staff-login') && s.includes('href="/admin"'),
  },
  {
    file: 'ContactView.tsx',
    marker: "import Link from 'next/link'",
    why: 'Staff Login uses next/link, not a raw anchor',
    present: (s) =>
      s.startsWith("import Link from 'next/link'") || s.includes("\nimport Link from 'next/link'"),
  },
  {
    file: 'ObjectivesView.tsx',
    marker: 'tabIndex={0}',
    why: 'scroll region is keyboard focusable',
    present: (s) => s.includes('tabIndex={0}') && s.includes('role="region"'),
  },
  {
    file: 'PlacementGuideView.tsx',
    marker: '/logos/aixploria.svg',
    why: 'self-hosted logo instead of the blocked third-party URL',
    present: (s) => s.includes('/logos/aixploria.svg') && !s.includes('aixploria.com/wp-content'),
  },
  {
    file: 'GalleryView.tsx',
    marker: '{children}',
    why: 'gallery grid still accepts published album cards',
    present: (s) => s.includes('id="driveLinksGrid"') && s.includes('{children}'),
  },
]

function snapshot() {
  const out = {}
  for (const c of checks) {
    const p = path.join(views, c.file)
    const s = readFileSync(p, 'utf8')
    out[c.file + '::' + c.marker] = {
      sha256: createHash('sha256').update(s).digest('hex'),
      ok: c.present(s),
    }
  }
  return out
}

const before = snapshot()
for (const c of checks) {
  const key = c.file + '::' + c.marker
  console.log(`${before[key].ok ? 'PASS' : 'FAIL'} before  ${c.file.padEnd(22)} ${c.why}`)
  if (!before[key].ok) process.exitCode = 1
}

console.log('\nRegenerating views...')
execFileSync('node', ['scripts/parity/build-legacy-views.mjs'], { stdio: 'pipe' })
console.log('Regenerated.\n')

const after = snapshot()
let failed = 0
for (const c of checks) {
  const key = c.file + '::' + c.marker
  const survived = after[key].ok
  const identical = after[key].sha256 === before[key].sha256
  console.log(
    `${survived ? 'PASS' : 'FAIL'} after   ${c.file.padEnd(22)} ${c.why}` +
      `${identical ? ' (byte-identical)' : ' (changed)'}`,
  )
  if (!survived) failed++
}
console.log(`\nSUMMARY: ${checks.length - failed}/${checks.length} fixes survive regeneration`)
if (failed) process.exitCode = 1
