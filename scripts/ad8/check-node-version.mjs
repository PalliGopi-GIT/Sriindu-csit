/**
 * Fail loudly when the running Node does not satisfy package.json `engines.node`.
 *
 * This exists because the declared floor (`>=22.23.5`) and a developer's actual
 * runtime had silently diverged once already: every "verified" result was produced
 * on 22.23.2 while the package claimed 22.23.5. A declaration nobody enforces is
 * how that happens, so CI now enforces it instead of trusting it.
 *
 * Run: node scripts/ad8/check-node-version.mjs
 */
import fs from 'node:fs'
import path from 'node:path'

const pkg = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'package.json'), 'utf8'))
const declared = pkg.engines?.node

if (!declared) {
  console.error('package.json has no engines.node — cannot verify the runtime floor.')
  process.exit(1)
}

const actual = process.versions.node
const isGte = declared.trim().startsWith('>=')

if (!isGte) {
  console.error(
    `Unsupported engines.node form "${declared}" — this guard only understands ">=x.y.z".`,
  )
  process.exit(1)
}

const floor = declared
  .replace(/^>=?\s*/, '')
  .trim()
  .split('.')
  .map(Number)
const current = actual.split('.').map(Number)

if (floor.length !== 3 || floor.some((n) => Number.isNaN(n))) {
  console.error(`Could not parse a x.y.z floor out of "${declared}".`)
  process.exit(1)
}

const cmp = current[0] - floor[0] || current[1] - floor[1] || current[2] - floor[2]

console.log(`declared engines.node : ${declared}`)
console.log(`actual runtime        : v${actual}`)

if (cmp < 0) {
  console.error(
    `FAIL: Node v${actual} is below the declared floor ${declared}. ` +
      'Use the pinned version (.nvmrc) before trusting any verification result.',
  )
  process.exit(1)
}

console.log(`PASS: v${actual} satisfies ${declared}`)
