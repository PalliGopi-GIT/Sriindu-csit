/**
 * R1 parity helper.
 *
 * 1. Copies the legacy media archive (legacy/Assets) to public/Assets so the
 *    Next.js public routes can serve the exact same bytes the legacy site
 *    served. public/Assets is git-ignored: media stays out of the active tree.
 * 2. Rebuilds src/styles/legacy.css from legacy/style.css, replacing the
 *    Google Fonts @import with self-hosted @font-face rules (same families,
 *    same weights) and keeping every other rule byte-for-byte.
 *
 * Run: npm run parity:sync
 */
import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const legacyCssPath = path.join(root, 'legacy', 'style.css')
const legacyAssetsDir = path.join(root, 'legacy', 'Assets')
const publicAssetsDir = path.join(root, 'public', 'Assets')
const targetCssPath = path.join(root, 'src', 'styles', 'legacy.css')

const fontFaces = `/* Self-hosted legacy fonts (Outfit, Plus Jakarta Sans).
   Replaces the Google Fonts @import in the original stylesheet so the public
   site makes no third-party font requests. */
@font-face {
  font-family: 'Outfit';
  font-style: normal;
  font-weight: 300 900;
  font-display: swap;
  src: url('/fonts/outfit-latin-ext.woff2') format('woff2');
  unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF;
}
@font-face {
  font-family: 'Outfit';
  font-style: normal;
  font-weight: 300 900;
  font-display: swap;
  src: url('/fonts/outfit-latin.woff2') format('woff2');
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
}
@font-face {
  font-family: 'Plus Jakarta Sans';
  font-style: normal;
  font-weight: 300 800;
  font-display: swap;
  src: url('/fonts/plus-jakarta-sans-latin-ext.woff2') format('woff2');
  unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF;
}
@font-face {
  font-family: 'Plus Jakarta Sans';
  font-style: normal;
  font-weight: 300 800;
  font-display: swap;
  src: url('/fonts/plus-jakarta-sans-latin.woff2') format('woff2');
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
}
`

function syncCss() {
  const source = fs.readFileSync(legacyCssPath, 'utf8')
  const importPattern = /@import url\('https:\/\/fonts\.googleapis\.com\/[^']*'\);\r?\n/
  if (!importPattern.test(source)) {
    throw new Error('Expected the Google Fonts @import in legacy/style.css')
  }
  const output = source.replace(importPattern, fontFaces)
  fs.mkdirSync(path.dirname(targetCssPath), { recursive: true })
  fs.writeFileSync(targetCssPath, output)
  console.log(`wrote ${path.relative(root, targetCssPath)} (${output.length} bytes)`)
}

function copyAssets() {
  fs.rmSync(publicAssetsDir, { recursive: true, force: true })
  fs.cpSync(legacyAssetsDir, publicAssetsDir, { recursive: true })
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
  walk(publicAssetsDir)
  console.log(`copied ${files} files (${bytes} bytes) to public/Assets`)
}

syncCss()
copyAssets()
