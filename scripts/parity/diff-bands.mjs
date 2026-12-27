/**
 * Diagnostic: where do the legacy and upgraded screenshots differ?
 * Reports the worst 40px bands and writes a highlighted diff image.
 *
 *   node scripts/parity/diff-bands.mjs mobile classrooms [more views...]
 */
import sharp from 'sharp'
import path from 'node:path'

const OUT = path.resolve('docs/audit/parity-r1')
const [viewport, ...views] = process.argv.slice(2)

async function raw(file, width, height) {
  const { data } = await sharp(file)
    .resize({ width, height, fit: 'contain', background: '#ffffff' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  return data
}

for (const view of views) {
  const legacyFile = path.join(OUT, `${viewport}-${view}-legacy.png`)
  const upgradedFile = path.join(OUT, `${viewport}-${view}-upgraded.png`)
  const [a, b] = await Promise.all([sharp(legacyFile).metadata(), sharp(upgradedFile).metadata()])
  const width = 480
  const height = Math.max(
    Math.round((a.height / a.width) * width),
    Math.round((b.height / b.width) * width),
  )
  const [ra, rb] = await Promise.all([raw(legacyFile, width, height), raw(upgradedFile, width, height)])

  const rows = []
  for (let y = 0; y < height; y += 1) {
    let sum = 0
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 3
      sum += Math.abs(ra[i] - rb[i]) + Math.abs(ra[i + 1] - rb[i + 1]) + Math.abs(ra[i + 2] - rb[i + 2])
    }
    rows.push(sum / (width * 3))
  }

  const bands = []
  const band = 20
  for (let y = 0; y < height; y += band) {
    const slice = rows.slice(y, y + band)
    bands.push({ y: Math.round((y / height) * a.height), mean: slice.reduce((s, v) => s + v, 0) / slice.length })
  }
  bands.sort((x, y) => y.mean - x.mean)
  console.log(`\n${viewport} ${view}: legacy ${a.height}px upgraded ${b.height}px`)
  for (const entry of bands.slice(0, 6)) {
    console.log(`  around y=${entry.y}px (full-size)  meanΔ ${entry.mean.toFixed(1)}`)
  }

  // Highlight differing pixels in red over a dimmed legacy image.
  const diff = Buffer.alloc(width * height * 3)
  for (let i = 0; i < diff.length; i += 3) {
    const d = Math.abs(ra[i] - rb[i]) + Math.abs(ra[i + 1] - rb[i + 1]) + Math.abs(ra[i + 2] - rb[i + 2])
    if (d > 40) {
      diff[i] = 255
      diff[i + 1] = 0
      diff[i + 2] = 0
    } else {
      const grey = Math.round((ra[i] + ra[i + 1] + ra[i + 2]) / 3 / 3 + 160)
      diff[i] = grey
      diff[i + 1] = grey
      diff[i + 2] = grey
    }
  }
  const diffFile = path.join(OUT, `${viewport}-${view}-diff.png`)
  await sharp(diff, { raw: { width, height, channels: 3 } }).png().toFile(diffFile)
  console.log(`  wrote ${path.relative(process.cwd(), diffFile)}`)
}
