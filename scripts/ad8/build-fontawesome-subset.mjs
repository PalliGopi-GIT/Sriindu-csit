/**
 * AD-14 — Font Awesome subset (CSS + icon font).
 *
 * The public layout imported `@fortawesome/fontawesome-free/css/all.min.css`,
 * which is 100.2 KB of CSS defining 1,873 icons and declaring 10 `@font-face`
 * rules across four binaries. The site references 85 icon names, all from the
 * solid face. Measured on the production build under a 4x CPU throttle, the
 * render-blocking stylesheet cost 160 ms of first contentful paint, and the
 * 152.8 KB `fa-solid-900.woff2` was the largest single asset on every route
 * (see docs/audit/AD-14-BOTTLENECKS.md).
 *
 * This script emits:
 *   - `src/styles/fontawesome-subset.css` — the shared machinery plus one
 *     `:before` rule per referenced icon, declaring only the solid face;
 *   - `public/fonts/fa-solid-subset.woff2` — the solid face cut down to the
 *     glyphs those rules actually use.
 *
 * Regenerating after adding an icon is one command:
 *
 *   node scripts/ad8/build-fontawesome-subset.mjs
 *
 * Two guards make this safe to rely on:
 *   - if an icon is referenced but absent from the package CSS, the script
 *     exits non-zero instead of shipping a blank glyph;
 *   - if the font subset needs `fontTools`, the CSS half still ships and the
 *     script says so loudly rather than silently falling back to the full font.
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const PACKAGE = 'node_modules/@fortawesome/fontawesome-free'
const PACKAGE_CSS = `${PACKAGE}/css/all.min.css`
const PACKAGE_FONT = `${PACKAGE}/webfonts/fa-solid-900.woff2`
const OUT_CSS = 'src/styles/fontawesome-subset.css'
const OUT_FONT = 'public/fonts/fa-solid-subset.woff2'

/** Split a minified stylesheet into its top-level rules. */
function topLevelRules(css) {
  const rules = []
  let depth = 0
  let start = 0
  let quote = null
  for (let i = 0; i < css.length; i++) {
    const ch = css[i]
    if (quote) {
      if (ch === quote && css[i - 1] !== '\\') quote = null
      continue
    }
    if (ch === '"' || ch === "'") quote = ch
    else if (ch === '{') depth++
    else if (ch === '}') {
      depth--
      if (depth === 0) {
        rules.push(css.slice(start, i + 1).trim())
        start = i + 1
      }
    }
  }
  return rules
}

/* Icon names referenced anywhere in the application source.
   The generated subset is excluded: it contains Font Awesome's own custom
   properties (`--fa-style-family-brands` and friends), and scanning it would
   make every regeneration feed its own output back in as "referenced icons". */
const sourceFiles = []
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full)
    else if (/\.(tsx?|jsx?|css)$/.test(entry.name) && !entry.name.startsWith('fontawesome-subset'))
      sourceFiles.push(full)
  }
}
walk('src')

/* Utility and modifier classes that are not icons. */
const NOT_ICONS = new Set(
  (
    'solid regular brands light thin duotone sharp light fw ul li border ' +
    'pull-left pull-right spin spin-pulse spin-reverse spin-pulse-reverse ' +
    'pulse beat beat-fade bounce fade flip flip-horizontal flip-vertical flip-both ' +
    'rotate-90 rotate-180 rotate-270 rotate-by stack stack-1x stack-2x stack-3x ' +
    'inverse swap-opacity sr-only sr-only-focusable icon'
  ).split(/\s+/),
)
const isSizeClass = (n) => /^(2?xs|sm|lg|xl|[1-9]0?x)$/.test(n)

const used = new Set()
for (const file of sourceFiles) {
  const text = fs.readFileSync(file, 'utf8')
  /* `--fa-style-family-brands` is a CSS custom property, not an icon class.
     The leading `--` check keeps those out of the icon list. */
  for (const match of text.matchAll(/(?<!-)\bfa-([a-z0-9-]+)\b/g)) {
    const name = match[1]
    if (NOT_ICONS.has(name) || isSizeClass(name)) continue
    used.add(name)
  }
}

const css = fs.readFileSync(PACKAGE_CSS, 'utf8')
const rules = topLevelRules(css)

/* Font Awesome groups aliases into one rule, e.g.
   `.fa-building-columns:before,.fa-university:before{content:"\f19c"}`.
   Indexing only the first selector of each rule would report 17 icons used by
   the app as "missing", so every selector in the rule is registered. */
const isIconRule = (rule) => {
  const brace = rule.indexOf('{')
  if (brace < 0) return false
  return /\.fa-[a-z0-9-]+:before/.test(rule.slice(0, brace))
}
const iconRules = rules.filter(isIconRule)
const otherRules = rules.filter((rule) => !isIconRule(rule) && !rule.startsWith('@font-face'))

const iconByName = new Map()
for (const rule of iconRules) {
  const brace = rule.indexOf('{')
  const selector = rule.slice(0, brace)
  for (const match of selector.matchAll(/\.fa-([a-z0-9-]+):before/g)) {
    if (!iconByName.has(match[1])) iconByName.set(match[1], rule)
  }
}

const missing = [...used].filter((name) => !iconByName.has(name)).sort()
if (missing.length) {
  console.error('\n[fa-subset] FAILED — referenced icons not found in the package CSS:')
  for (const name of missing) console.error('  fa-' + name)
  process.exit(1)
}

const keptIcons = [...used].sort().map((name) => iconByName.get(name))

/* The subset CSS declares the solid face only, and points it at the local
   subset file. Weights stay 900 because every reference is `.fa-solid`.
   `font-display: block` is kept from upstream on purpose: with `swap` the
   fallback glyph renders as a tofu box, which would be a visible change. The
   measured data also shows webfonts do not delay first paint here, and the
   subset is 2.5 KB, so the block period is inconsequential. */
const face = (family, weight) =>
  `@font-face{font-family:"${family}";font-style:normal;${weight ? `font-weight:${weight};` : ''}` +
  `font-display:block;src:url("/fonts/fa-solid-subset.woff2") format("woff2")}`

const header = `/*
 * GENERATED by scripts/ad8/build-fontawesome-subset.mjs — do not edit by hand.
 *
 * Font Awesome 6 Free subset for the public site. The upstream
 * \`css/all.min.css\` is 100.2 KB and defines 1,873 icons; this file carries the
 * ${used.size} icons the application actually references plus the shared
 * machinery, and declares only the solid face, which is the only one used.
 *
 * Regenerate with: node scripts/ad8/build-fontawesome-subset.mjs
 */

`

const body = [
  face('Font Awesome 6 Free', 900),
  face('FontAwesome'),
  ...otherRules,
  ...keptIcons,
].join('\n')
fs.mkdirSync(path.dirname(OUT_CSS), { recursive: true })
fs.writeFileSync(OUT_CSS, header + body + '\n')

/* Cut the font down to the code points the kept rules actually use. */
const codepoints = new Set()
for (const rule of keptIcons) {
  for (const match of rule.matchAll(/\\([0-9a-fA-F]{4,6})/g)) codepoints.add(match[1].toLowerCase())
}
const unicodes = [...codepoints].sort().join(',')

let fontNote = ''
try {
  fs.mkdirSync(path.dirname(OUT_FONT), { recursive: true })
  execFileSync(
    'python',
    [
      '-m',
      'fontTools.subset',
      PACKAGE_FONT,
      `--unicodes=${unicodes}`,
      '--flavor=woff2',
      `--output-file=${OUT_FONT}`,
    ],
    { stdio: 'pipe' },
  )
  fontNote = `${(fs.statSync(OUT_FONT).size / 1024).toFixed(1)} KB (from ${(fs.statSync(PACKAGE_FONT).size / 1024).toFixed(1)} KB)`
} catch (error) {
  console.error('[fa-subset] WARNING — could not subset the icon font.')
  console.error('[fa-subset]   Install it with: python -m pip install fonttools brotli')
  console.error(
    '[fa-subset]   The CSS subset is written but references a font that does not exist yet.',
  )
  console.error(String(error.message).slice(0, 300))
  fontNote = 'NOT GENERATED'
}

console.log(`[fa-subset] ${used.size} icons referenced, ${codepoints.size} glyphs`)
console.log(
  `[fa-subset] css  ${(css.length / 1024).toFixed(1)} KB -> ${(fs.statSync(OUT_CSS).size / 1024).toFixed(1)} KB`,
)
console.log(`[fa-subset] font -> ${fontNote}`)
