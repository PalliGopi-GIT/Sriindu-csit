/**
 * AD-8 responsive image variants.
 *
 * The legacy photo archive was authored at camera resolution (up to 4608 px
 * wide) and served byte-for-byte, so the home page shipped several megabytes
 * of pixels that were then scaled down to a few hundred CSS pixels by
 * `object-fit: cover`. This script derives display-sized variants once, at
 * build time, and the deploy preparation attaches them as `srcset`.
 *
 * Nothing here is visible in the design: the same files, the same aspect
 * ratios, the same CSS. Only the number of bytes needed to fill a given layout
 * changes.
 *
 * AD-12: variant names carry a hash of the encoded bytes, so the URL changes
 * whenever the pixels change. That is the precondition for serving the files
 * with `Cache-Control: immutable` — without it, replacing a photo under a
 * deterministic name would serve the stale copy for the lifetime of the cache.
 *
 * Run: node scripts/ad8/build-image-variants.mjs
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

/**
 * Width rungs to derive for every source.
 *
 * 768 sits between 960 and 480 because the mobile Lighthouse profile
 * (412 px viewport at DPR 1.75) needs 721 device pixels. Before this rung
 * existed the browser skipped 480 (too small) and chose 960, oversampling by
 * 1.33x; 768 satisfies the requirement with far fewer bytes. A 720 rung was
 * measured and rejected: 720 < 721, so browsers still fall through to 960.
 *
 * AD-14: 240 exists for the faculty avatars. `.faculty-img-box` is a fixed
 * 110x110 CSS circle, which is 182 device pixels at DPR 1.75. Without a rung
 * below 480 the browser had to fetch whatever the archive held — up to a
 * 1031x1526 JPEG for a 182 px slot — because the pipeline never published a
 * candidate small enough to be selected.
 */
export const VARIANT_WIDTHS = [240, 480, 768, 960, 1600]
/** Where variants live on disk, relative to the project root. */
export const VARIANT_DIR = path.join('public', 'media-optimized')
/** Where they are served from: everything in `public/` is mounted at `/`. */
const VARIANT_URL_PREFIX = '/media-optimized'

/** Number of hex characters of the content hash used in a variant filename. */
const HASH_LENGTH = 10

const root = process.cwd()
const sourceDir = path.join(root, 'legacy', 'Assets')
const targetDir = path.join(root, VARIANT_DIR)

/** Short, stable digest of a file's bytes, used to make variant URLs unique. */
export function contentHash(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex').slice(0, HASH_LENGTH)
}

/** Stable, filesystem-safe name for a source path. Spaces and case vary in the
 * archive, so the variant name is derived from the relative path only. */
export function variantBase(relativePath) {
  return relativePath
    .replace(/^\/?Assets\//, '')
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full, out)
    else out.push(full)
  }
  return out
}

/**
 * Build every variant. Returns a manifest mapping the archive URL to the
 * generated variant URLs and their intrinsic sizes, which the view patcher
 * turns into `srcset`.
 */
export async function buildVariants({ quiet = false } = {}) {
  const manifest = new Map()
  if (!fs.existsSync(sourceDir)) return manifest

  fs.rmSync(targetDir, { recursive: true, force: true })
  fs.mkdirSync(targetDir, { recursive: true })

  const files = walk(sourceDir).filter((file) => /\.(jpe?g|png|webp)$/i.test(file))
  let derived = 0
  let bytes = 0

  for (const file of files) {
    const relative = path.relative(sourceDir, file).split(path.sep).join('/')
    const archiveUrl = `/Assets/${relative}`
    let metadata
    try {
      metadata = await sharp(file).metadata()
    } catch {
      continue
    }
    if (!metadata.width || !metadata.height) continue

    const base = variantBase(archiveUrl)
    const entries = []
    for (const width of VARIANT_WIDTHS) {
      // Never upscale: a 300 px logo does not need a 1600 px picture.
      if (width > metadata.width) continue
      /* Re-encoding an archive photo always changes its bytes, and the
         approved parity references were captured from the originals, so the
         photo-heavy views are sensitive to the encode settings. Full chroma
         (4:4:4) is used at every JPEG width because subsampling is what the
         parity diff actually detects; the byte saving then comes from resizing,
         not from discarding colour detail.

         AD-14: modern formats are derived from the same resized pixels.
         AVIF is offered first, WebP second, and the existing JPEG is kept as
         the universal fallback. The formats use tighter quantisation than the
         JPEG because their codecs produce materially smaller files at the same
         visual quality; the quality rungs step down with width so 1600px
         images do not ship the full lossless archive weight. */
      const fidelity =
        width <= 480
          ? { quality: 96, chromaSubsampling: '4:4:4' }
          : width <= 960
            ? { quality: 92, chromaSubsampling: '4:4:4' }
            : { quality: 88, chromaSubsampling: '4:4:4' }
      const webpQuality = width <= 480 ? 88 : width <= 960 ? 84 : 80
      const avifQuality = width <= 480 ? 72 : width <= 960 ? 68 : 64
      const pipeline = sharp(file).resize({ width, withoutEnlargement: true })

      const encoded = await pipeline
        .clone()
        .jpeg({ mozjpeg: true, ...fidelity })
        .toBuffer()
      const webpEncoded = await pipeline
        .clone()
        .webp({ quality: webpQuality, effort: 4, smartSubsample: true })
        .toBuffer()
      const avifEncoded = await pipeline
        .clone()
        .avif({ quality: avifQuality, effort: 3 })
        .toBuffer()

      /* The hash is of the *encoded* bytes, so a change to the source image,
         the width list or the encode settings all produce a new URL and force
         caches to refetch. Filenames are therefore never rewritten in place. */
      const name = (extension, buffer) => `${base}-${width}.${contentHash(buffer)}.${extension}`
      const write = (filename, buffer) => {
        const output = path.join(targetDir, filename)
        if (!fs.existsSync(output)) {
          fs.writeFileSync(output, buffer)
          derived += 1
        }
        return output
      }
      const jpegName = name('jpg', encoded)
      const jpegOutput = write(jpegName, encoded)
      const webpName = name('webp', webpEncoded)
      const webpOutput = write(webpName, webpEncoded)
      const avifName = name('avif', avifEncoded)
      const avifOutput = write(avifName, avifEncoded)

      const stat = fs.statSync(jpegOutput)
      /* A width earns a place in the srcset only if its JPEG fallback is
         smaller than the archive file the legacy page served; re-encoding an
         already display-sized photo can produce a bigger file. Every derived
         format is kept on disk regardless because generated views carry the
         hashed URLs, so deleting one here would leave a 404 behind. */
      if (stat.size >= fs.statSync(file).size) continue
      bytes += stat.size + fs.statSync(webpOutput).size + fs.statSync(avifOutput).size
      const ratio = metadata.height / metadata.width
      entries.push({
        jpegUrl: `${VARIANT_URL_PREFIX}/${jpegName}`,
        webpUrl: `${VARIANT_URL_PREFIX}/${webpName}`,
        avifUrl: `${VARIANT_URL_PREFIX}/${avifName}`,
        width,
        height: Math.round(width * ratio),
        bytes: stat.size,
        webpBytes: fs.statSync(webpOutput).size,
        avifBytes: fs.statSync(avifOutput).size,
      })
    }
    if (entries.length) manifest.set(archiveUrl, entries)
  }

  if (!quiet) {
    console.log(
      `[images] ${manifest.size} sources, ${derived} new variants (JPEG/WebP/AVIF), ${(bytes / 1048576).toFixed(2)} MB total`,
    )
  }
  return manifest
}

// Direct execution builds the variants and reports the reduction.
if (process.argv[1] && process.argv[1].endsWith('build-image-variants.mjs')) {
  const manifest = await buildVariants()
  let original = 0
  for (const url of manifest.keys()) {
    const file = path.join(root, 'legacy', url.replace(/^\//, ''))
    if (fs.existsSync(file)) original += fs.statSync(file).size
  }
  let largest = 0
  for (const entries of manifest.values()) {
    const top = entries[entries.length - 1]
    if (top) largest += top.bytes
  }
  console.log(
    `[images] photo archive ${(original / 1048576).toFixed(2)} MB -> largest variant per image ${(largest / 1048576).toFixed(2)} MB`,
  )
}
