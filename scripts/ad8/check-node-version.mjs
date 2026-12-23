/**
 * Fail loudly when the running Node does not satisfy package.json `engines.node`.
 *
 * This exists because the declared range and a developer's actual runtime had
 * silently diverged once already: every "verified" result was produced on
 * 22.23.2 while the package claimed 22.23.5. A declaration nobody enforces is
 * how that happens, so CI now enforces it instead of trusting it.
 *
 * The declared range is a floor (`>=22.23.5`) with an optional exclusive major
 * ceiling (`<23`) so hosted builders cannot quietly move to a new major before
 * it has been verified. Unsupported range syntax is rejected rather than guessed.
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

if (typeof declared !== 'string') {
  console.error(
    `Unsupported engines.node value ${JSON.stringify(declared)} — expected a string range.`,
  )
  process.exit(1)
}

const actual = process.versions.node

function parseVersion(value) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(value)
  if (!match) return null
  return [Number(match[1]), Number(match[2]), Number(match[3])]
}

function compare(a, b) {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2]
}

/* engines.node is a small comparator set: a required `>=x.y.z` floor and an
   optional `<X[.Y[.Z]]` exclusive ceiling. Anything else is rejected instead
   of guessed, because a guard that silently misreads its own input is how the
   floor drifted in the first place. */
const comparators = declared.trim().split(/\s+/)
const floorMatch = /^>=(\d+\.\d+\.\d+)$/.exec(comparators[0] ?? '')
const ceilingMatch =
  comparators.length === 2 ? /^<(\d+)(?:\.(\d+))?(?:\.(\d+))?$/.exec(comparators[1]) : null

if (!floorMatch || (comparators.length > 1 && (comparators.length > 2 || !ceilingMatch))) {
  console.error(
    `Unsupported engines.node form "${declared}" — this guard only understands ">=x.y.z" ` +
      'or ">=x.y.z <MAJOR[.MINOR[.PATCH]]".',
  )
  process.exit(1)
}

const floor = parseVersion(floorMatch[1])
const ceiling = ceilingMatch
  ? [
      Number(ceilingMatch[1]),
      ceilingMatch[2] === undefined ? 0 : Number(ceilingMatch[2]),
      ceilingMatch[3] === undefined ? 0 : Number(ceilingMatch[3]),
    ]
  : null
const current = parseVersion(actual)

if (!floor || (ceiling && ceiling.length !== 3)) {
  console.error(`Could not parse a x.y.z floor out of "${declared}".`)
  process.exit(1)
}

console.log(`declared engines.node : ${declared}`)
console.log(`actual runtime        : v${actual}`)

if (!current) {
  console.error(`FAIL: could not parse the running Node version "v${actual}" as x.y.z.`)
  process.exit(1)
}

if (compare(current, floor) < 0) {
  console.error(
    `FAIL: Node v${actual} is below the declared floor ${declared}. ` +
      'Use the pinned version (.nvmrc) before trusting any verification result.',
  )
  process.exit(1)
}

if (ceiling && compare(current, ceiling) >= 0) {
  console.error(
    `FAIL: Node v${actual} is outside the declared range ${declared}. ` +
      'Use the pinned version (.nvmrc) before trusting any verification result.',
  )
  process.exit(1)
}

console.log(`PASS: v${actual} satisfies ${declared}`)
