/**
 * AD-8 pre-build preparation.
 *
 * Runs before `next build` and does two things the protected parity scripts
 * deliberately must not:
 *
 *   1. Copies the legacy media archive into `public/Assets`. That tree is
 *      git-ignored, so a clean checkout would otherwise deploy with every
 *      legacy image missing (404s on the home page, gallery, facilities).
 *      `scripts/parity/*` stays byte-identical to its approved version.
 *
 *   2. Applies the reviewed post-generation patches to the generated legacy
 *      views. `scripts/parity/build-legacy-views.mjs` is protected and still
 *      emits its original output, so anything that must differ from raw
 *      generation is expressed here, after generation, with an explicit check
 *      that the expected markup was found. A silent no-op is an error.
 *
 * Run: node scripts/ad8/prepare-deploy.mjs
 * Idempotent: running it repeatedly produces identical files.
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

import { buildVariants, variantBase } from './build-image-variants.mjs'

const root = process.cwd()
const failures = []

/* -------------------------------------------------------------------------- */
/* 1. Legacy media into the served tree                                        */
/* -------------------------------------------------------------------------- */
function copyAssets() {
  const source = path.join(root, 'legacy', 'Assets')
  const target = path.join(root, 'public', 'Assets')
  if (!fs.existsSync(source)) {
    failures.push('legacy/Assets is missing; the public site cannot serve its images.')
    return
  }
  fs.rmSync(target, { recursive: true, force: true })
  fs.cpSync(source, target, { recursive: true })
  let files = 0
  let bytes = 0
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else {
        files += 1
        bytes += fs.statSync(full).size
      }
    }
  }
  walk(target)
  console.log(`[prepare] public/Assets ${files} files, ${(bytes / 1048576).toFixed(2)} MB`)
}

/* -------------------------------------------------------------------------- */
/* 2. Reviewed patches to the generated views                                  */
/* -------------------------------------------------------------------------- */
const viewsDir = path.join(root, 'src', 'components', 'public', 'legacy', 'views')

/** Each patch must find its anchor and must not double-apply. */
const patches = [
  {
    // The generator maps the legacy `openPage('x')` buttons to routes, and the
    // staff entry point was authored against /admin. The approved public entry
    // point is the staff portal's own sign-in page.
    view: 'ContactView.tsx',
    name: 'staff login destination',
    find: '<Link href="/admin">',
    replace: '<Link href="/staff/login">',
    alreadyApplied: '<Link href="/staff/login">',
  },
]

function applyViewPatches() {
  for (const patch of patches) {
    const file = path.join(viewsDir, patch.view)
    if (!fs.existsSync(file)) {
      failures.push(`${patch.view} not found for the ${patch.name} patch`)
      continue
    }
    const original = fs.readFileSync(file, 'utf8')
    if (original.includes(patch.alreadyApplied) && !original.includes(patch.find)) {
      console.log(`[prepare] ${patch.name}: already applied`)
      continue
    }
    if (!original.includes(patch.find)) {
      failures.push(
        `${patch.name}: anchor ${JSON.stringify(patch.find)} not found in ${patch.view}. ` +
          'The generator output changed; review this patch instead of skipping it.',
      )
      continue
    }
    fs.writeFileSync(file, original.replace(patch.find, patch.replace))
    console.log(`[prepare] ${patch.name}: patched ${patch.view}`)
  }
}

/* -------------------------------------------------------------------------- */
/* 3. Intrinsic image dimensions (layout shift)                                */
/* -------------------------------------------------------------------------- */
/* Read straight from the file bytes, so the values cannot drift from the
   assets. PNG/JPEG/WebP/GIF only; SVG is resolution-independent and external
   hosts are left alone. */
const sizeCache = new Map()

const pngSize = (b) =>
  b.length >= 24 && b.readUInt32BE(0) === 0x89504e47
    ? { width: b.readUInt32BE(16), height: b.readUInt32BE(20) }
    : null

function jpegSize(b) {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null
  let offset = 2
  while (offset + 9 < b.length) {
    if (b[offset] !== 0xff) return null
    const marker = b[offset + 1]
    const isFrame =
      marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc
    if (isFrame) return { height: b.readUInt16BE(offset + 5), width: b.readUInt16BE(offset + 7) }
    offset += 2 + b.readUInt16BE(offset + 2)
  }
  return null
}

function webpSize(b) {
  if (b.length < 30 || b.toString('ascii', 0, 4) !== 'RIFF') return null
  if (b.toString('ascii', 8, 12) !== 'WEBP') return null
  const kind = b.toString('ascii', 12, 16)
  if (kind === 'VP8X') return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) }
  if (kind === 'VP8 ')
    return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff }
  return null
}

function gifSize(b) {
  if (b.length < 10) return null
  const signature = b.toString('ascii', 0, 6)
  if (signature !== 'GIF87a' && signature !== 'GIF89a') return null
  return { width: b.readUInt16LE(6), height: b.readUInt16LE(8) }
}

/* Some legacy files do not match their extension (Chairman.jpg is a GIF), so
   the format is detected from the content. */
function imageSize(src) {
  if (sizeCache.has(src)) return sizeCache.get(src)
  let size = null
  if (src.startsWith('/Assets/')) {
    const file = path.join(root, 'legacy', src.replace(/^\//, ''))
    try {
      const buffer = fs.readFileSync(file)
      size = pngSize(buffer) ?? jpegSize(buffer) ?? webpSize(buffer) ?? gifSize(buffer)
    } catch {
      size = null
    }
  }
  sizeCache.set(src, size)
  return size
}

/* Display width per legacy component, read from the stylesheet's containers:
   the page shell is capped at 1380px, the gallery slider at 1100px, and the
   leadership portraits at 340px. Telling the browser the truth here is what
   stops it fetching a 1600px variant into a 340px box. */
function sizesFor(attrs, src = '') {
  const className = /className="([^"]+)"/.exec(attrs)?.[1] ?? ''
  if (/leader-photo/.test(className)) return '(min-width: 900px) 340px, 45vw'
  if (/\bgal-slide\b|gallery-slide/.test(className)) return '(min-width: 1100px) 1100px, 100vw'
  if (/hero-slide/.test(className)) return '100vw'
  if (/lab-photo|library-photo|classroom-photo/.test(className))
    return '(min-width: 1380px) 640px, (min-width: 900px) 45vw, 100vw'
  /* AD-14: the faculty avatars in the directory grid carry no `className` of
     their own — the 110x110 circle lives on the wrapping `.faculty-img-box` —
     so they would otherwise fall through to the full-page default and be given
     a 1380px/100vw hint. Their real box is a fixed 110 CSS px at every
     breakpoint. Matching on the archive path is what makes them truthful
     without hand-editing the generated view files. */
  if (/^\/Assets\/Faculty\//.test(src)) return '110px'
  return '(min-width: 1380px) 1380px, 100vw'
}

/**
 * Resolve an <img src> back to the archive URL it came from.
 *
 * The first run sees `/Assets/...`. Every later run sees a variant URL that a
 * previous run wrote (`/media-optimized/<base>-<width>[.<hash>].jpg`), because
 * this function rewrites the tracked view files in place. Both forms must map to
 * the same manifest entry, otherwise the hashed names generated by AD-12 would
 * never reach the markup on a rebuild — the tag would already have a `srcSet`
 * and be skipped forever.
 */
function archiveUrlFor(src, byBase) {
  if (src.startsWith('/Assets/')) return src
  const match = /^\/media-optimized\/(.+)-\d{2,5}(?:\.[0-9a-f]+)?\.(?:jpe?g|webp|avif)$/.exec(src)
  if (!match) return null
  return byBase.get(match[1]) ?? null
}

/**
 * Drop attributes this function owns, so re-running it is idempotent.
 *
 * `data-srcset` is included because a carousel slide deferred by
 * `deferInactiveSlides` carries its candidates there; without removing it, the
 * next run would append a second, fresher set and the file would grow on every
 * build.
 */
function stripManagedAttributes(attrs) {
  return attrs
    .replace(/\s+srcSet=\{[^}]*\}/gi, '')
    .replace(/\s+data-srcset=\{[^}]*\}/gi, '')
    .replace(/\s+sizes="[^"]*"/g, '')
    .replace(/\s+width=\{\d+\}/g, '')
    .replace(/\s+height=\{\d+\}/g, '')
    .trimEnd()
}

function addDimensions(manifest) {
  // base (e.g. `campus-campus2`) -> archive URL, so a previously patched tag can
  // be traced back to its source entry.
  const byBase = new Map()
  for (const archiveUrl of manifest.keys()) byBase.set(variantBase(archiveUrl), archiveUrl)

  let tags = 0
  let withSrcset = 0
  for (const name of fs.readdirSync(viewsDir).filter((f) => f.endsWith('.tsx'))) {
    const file = path.join(viewsDir, name)
    const original = fs.readFileSync(file, 'utf8')
    let touched = 0
    const next = original.replace(
      /<picture>\s*<source\b[^>]*\/>\s*<source\b[^>]*\/>\s*<img\b([^>]*?)\/>\s*<\/picture>|<img\b([^>]*?)\/>/g,
      (match, picturedAttrs, plainAttrs) => {
        const attrs = picturedAttrs ?? plainAttrs
        // A carousel slide deferred by a previous run carries `data-src` instead of
        // `src`. It still needs the current hash, so it is resolved and rewritten
        // exactly like an eager image; the deferral is re-applied afterwards.
        const isDeferred = /\bdata-src="/.test(attrs)
        const src = /(?:^|\s)(?:data-)?src="([^"]+)"/.exec(attrs)?.[1]
        if (!src) return match
        const archiveUrl = archiveUrlFor(src, byBase)
        const variants = archiveUrl ? manifest.get(archiveUrl) : undefined

        // Responsive candidates first: the browser downloads only the one that
        // matches the layout width, which is where the real byte saving is.
        if (variants?.length) {
          const srcSet = (key) => variants.map((v) => `${v[key]} ${v.width}w`).join(', ')
          const largest = variants[variants.length - 1]
          const sizes = sizesFor(attrs, archiveUrl ?? src)
          // Browsers that understand `srcSet` ignore `src`; the ones that do not
          // would still fetch the full-resolution archive file, so `src` points
          // at a mid-size variant instead. Prefer the 960 rung (the previous
          // behaviour) and fall back to the second-largest when it is absent.
          const fallback =
            variants.find((v) => v.width === 960) ?? variants[Math.max(0, variants.length - 2)]
          const rewritten = stripManagedAttributes(attrs).replace(
            /(^|\s)(?:data-)*src="[^"]+"/,
            (_, lead) => `${lead}${isDeferred ? 'data-' : ''}src="${fallback.jpegUrl}"`,
          )
          const avifSet = srcSet('avifUrl')
          const webpSet = srcSet('webpUrl')
          const jpegSet = srcSet('jpegUrl')
          const source = (type, candidates) =>
            `<source type="${type}" srcSet={${JSON.stringify(candidates)}} sizes="${sizes}" />`
          touched += 1
          withSrcset += 1
          return (
            `<picture>` +
            source('image/avif', avifSet) +
            source('image/webp', webpSet) +
            `<img${rewritten} srcSet={${JSON.stringify(jpegSet)}} sizes="${sizes}" width={${largest.width}} height={${largest.height}} />` +
            `</picture>`
          )
        }

        if (/\bwidth=/.test(attrs) || /\bheight=/.test(attrs)) return match
        const size = imageSize(archiveUrl ?? src)
        if (!size) return match
        touched += 1
        return `<img${attrs}width={${size.width}} height={${size.height}} />`
      },
    )
    if (next !== original) {
      fs.writeFileSync(file, next)
      tags += touched
      console.log(`[prepare] ${name}: ${touched} images sized`)
    }
  }
  console.log(`[prepare] ${withSrcset} image tags got responsive srcset, ${tags} touched`)
}

/**
 * Which slides are inert at first paint (AD-12 decision B).
 *
 * `.hero-slide` and `.gal-slide` are absolutely positioned inside a fixed-size
 * box, so every slide overlaps the viewport and `loading="lazy"` never defers
 * any of them. Only the slide carrying `active` is visible; the rest are
 * `opacity: 0` until the timer (hero) or a next/prev click (galleries) makes
 * them active. Emitting their URL only in `data-src` keeps them out of the
 * document's preload scan, so the browser fetches one slide plus the next,
 * exactly as `LegacyRuntime.hydrate` promotes them.
 */
const SLIDE_CLASSES = ['hero-slide', 'gal-slide', 'class-slide', 'lib-slide', 'sem-slide']

/**
 * Make the visible slide of every carousel eager (AD-14).
 *
 * The generated views marked the active slide `loading="lazy"`, which is
 * exactly backwards: the active slide is what the visitor sees first, and on
 * `/gallery` the measured LCP element *is* that slide
 * (`gallery-freshers-decoration-480...`), still deferred by a lazy hint.
 * `deferInactiveSlides` already assumed the active slide stayed eager — its
 * comment says "the visible slide of each carousel stays eager; it owns the
 * LCP" — but nothing enforced the attribute, so the browser was told to
 * deprioritise the element it had to paint.
 *
 * This pass normalises the attribute and promotes the image in the priority
 * hint order. Nothing about the markup's structure or the design changes: only
 * when the browser starts fetching the one image that is already visible.
 */
function eagerActiveSlides() {
  let promoted = 0
  for (const name of fs.readdirSync(viewsDir).filter((f) => f.endsWith('.tsx'))) {
    const file = path.join(viewsDir, name)
    const original = fs.readFileSync(file, 'utf8')
    let touched = 0
    const next = original.replace(/<img\b([^>]*?)\/>/g, (match, attrs) => {
      if (!SLIDE_CLASSES.some((c) => attrs.includes(c))) return match
      if (!/\bactive\b/.test(attrs)) return match
      /* Normalise first so repeated builds converge on one exact string. */
      let out = attrs.replace(/\s+loading="[^"]*"/g, '').replace(/\s+fetchPriority="[^"]*"/gi, '')
      out += ' loading="eager" fetchPriority="high"'
      if (out === attrs) return match
      touched += 1
      promoted += 1
      return `<img${out} />`
    })
    if (next !== original) {
      fs.writeFileSync(file, next)
      console.log(`[prepare] ${name}: ${touched} active slide(s) made eager`)
    }
  }
  console.log(`[prepare] ${promoted} visible slides promoted to eager/high priority`)
}

/**
 * Turn the `src`/`srcSet` of every non-active carousel slide into
 * `data-src`/`data-srcset`, and mark it so the runtime can find it.
 *
 * Only elements that carry one of the carousel classes are touched, and the
 * first `active` slide of each carousel keeps its real attributes.
 */
/** Normalise and prefix one image tag's lazy-loading attributes. */
function deferImageAttributes(attrs) {
  /* Normalise first, so this pass is idempotent. A previous run leaves
     `data-src`/`data-srcset` behind; folding them back to the plain names
     before re-prefixing is what stops `data-data-src` accumulating. The loop
     guards against any depth of earlier damage. */
  let normalised = attrs
  for (let prev = ''; prev !== normalised;) {
    prev = normalised
    normalised = normalised
      .replace(/\bdata-src="/g, 'src="')
      .replace(/\bdata-srcset=\{(.*?)\}(?=\s|$)/g, 'srcSet={$1}')
  }
  return normalised
    .replace(/(^|\s)src="/, '$1data-src="')
    .replace(/(^|\s)srcSet=\{/, '$1data-srcset={')
}

/** Normalise and prefix one `<source>` tag's lazy-loading `srcSet`. */
function deferSourceAttributes(attrs) {
  let normalised = attrs
  for (let prev = ''; prev !== normalised;) {
    prev = normalised
    normalised = normalised.replace(/\bdata-srcset=\{/g, 'srcSet={')
  }
  return normalised.replace(/(^|\s)srcSet=\{/, '$1data-srcset={')
}

function deferInactiveSlides() {
  let deferredCount = 0
  for (const name of fs.readdirSync(viewsDir).filter((f) => f.endsWith('.tsx'))) {
    const file = path.join(viewsDir, name)
    const original = fs.readFileSync(file, 'utf8')
    let touched = 0
    const next = original.replace(
      /<picture>[\s\S]*?<\/picture>|<img\b([^>]*?)\/>/g,
      (match, plainAttrs) => {
        const isPicture = match.startsWith('<picture>')
        const attrs = isPicture ? /<img\b([^>]*?)\/>/.exec(match)?.[1] : plainAttrs
        if (!attrs) return match
        if (!SLIDE_CLASSES.some((c) => attrs.includes(c))) return match
        // The visible slide of each carousel stays eager; it owns the LCP.
        if (/\bactive\b/.test(attrs)) return match

        const deferredAttrs = deferImageAttributes(attrs)
        if (!isPicture) {
          if (deferredAttrs === attrs) return match
          touched += 1
          deferredCount += 1
          return `<img${deferredAttrs} />`
        }

        /* A `<picture>` must defer its `<source>` candidates too. Leaving
           `srcSet` on a `<source>` would make the preload scanner fetch the
           modern URL even though the `<img>` itself carries only `data-src`. */
        let deferredPicture = match.replace(/<img\b([^>]*?)\/>/, () => `<img${deferredAttrs} />`)
        deferredPicture = deferredPicture.replace(
          /<source\b([^>]*?)\/>/g,
          (sourceMatch, sourceAttrs) => {
            const deferredSource = deferSourceAttributes(sourceAttrs)
            if (deferredSource === sourceAttrs) return sourceMatch
            return `<source${deferredSource} />`
          },
        )
        if (deferredPicture === match) return match
        touched += 1
        deferredCount += 1
        return deferredPicture
      },
    )
    if (next !== original) {
      fs.writeFileSync(file, next)
      console.log(`[prepare] ${name}: ${touched} slides deferred`)
    }
  }
  console.log(`[prepare] ${deferredCount} carousel images load on demand`)
}

/**
 * Stop the browser fetching video bytes before the user asks for them
 * (AD-12 decision B).
 *
 * A `<video>` without `preload` defaults to `metadata`, and Chromium in practice
 * starts buffering immediately — for the gallery's three clips that is tens of
 * megabytes of a 50 MB archive. `preload="none"` makes the element fetch
 * nothing until `play()` is called, which the carousel already does for the
 * active slide only. The poster attribute is left alone: these clips have no
 * poster image in the archive, and inventing one would change the design.
 */
function disableVideoPreload() {
  let touched = 0
  for (const name of fs.readdirSync(viewsDir).filter((f) => f.endsWith('.tsx'))) {
    const file = path.join(viewsDir, name)
    const original = fs.readFileSync(file, 'utf8')
    const next = original.replace(/<video\b([^>]*?)(\/?)>/g, (match, attrs, selfClose) => {
      if (/\bpreload=/.test(attrs)) return match
      touched += 1
      return `<video${attrs} preload="none"${selfClose}>`
    })
    if (next !== original) fs.writeFileSync(file, next)
  }
  console.log(`[prepare] ${touched} videos set to preload="none"`)
}

/* -------------------------------------------------------------------------- */

/**
 * Regenerate the Font Awesome subset before the build (AD-14).
 *
 * The subset is derived from the icon names present in `src/`, so it must be
 * rebuilt whenever a view gains an icon. Running it here rather than relying on
 * a committed artifact means a stale CSS file can never ship: the build either
 * refreshes the subset or fails loudly if a referenced icon does not exist.
 *
 * The CSS half is authoritative. The font half needs `fontTools`; if that is
 * unavailable the script warns but does not fail, and the previously generated
 * font is reused — the CSS would still reference a file that exists.
 */
function buildFontAwesomeSubset() {
  const result = spawnSync(
    process.execPath,
    [path.join(root, 'scripts', 'ad8', 'build-fontawesome-subset.mjs')],
    {
      encoding: 'utf8',
    },
  )
  if (result.status !== 0) {
    failures.push(`Font Awesome subset generation failed:\n${result.stderr ?? result.stdout}`)
    return
  }
  const line = (result.stdout ?? '').split('\n').filter((l) => l.startsWith('[fa-subset]'))
  for (const l of line) console.log(l)
}

copyAssets()
buildFontAwesomeSubset()
applyViewPatches()
const manifest = await buildVariants()
addDimensions(manifest)
eagerActiveSlides()
deferInactiveSlides()
disableVideoPreload()

if (failures.length) {
  console.error('[prepare] FAILED')
  for (const message of failures) console.error(`  - ${message}`)
  process.exit(1)
}
console.log('[prepare] complete')
