/**
 * AD-8 production security validation.
 *
 * Runs independently of the indexing flag. Indexing controls *whether search
 * engines may crawl* the site; these checks control whether a deployment is
 * safe at all, so a production deployment must pass them even while indexing
 * stays off.
 *
 * Run: node scripts/ad8/check-production-security.mjs
 * Exit code 1 on any failed check.
 */
import fs from 'node:fs'
import path from 'node:path'

const errors = []
const warnings = []
const passes = []

function loadDotEnv() {
  for (const name of ['.env.local', '.env']) {
    const file = path.join(process.cwd(), name)
    if (!fs.existsSync(file)) continue
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const match = /^\s*([A-Za-z0-9_]+)\s*=\s*(.*)$/.exec(line)
      if (!match) continue
      if (process.env[match[1]] !== undefined) continue
      process.env[match[1]] = match[2].trim().replace(/^["']|["']$/g, '')
    }
  }
}
loadDotEnv()

/* A hosted production deployment declares itself; `next build` sets
   NODE_ENV=production locally too, so it is not a reliable signal. */
const hostedProduction =
  process.env.VERCEL_ENV === 'production' ||
  process.env.DEPLOY_TARGET === 'production' ||
  process.env.AD8_ENFORCE_PRODUCTION === 'true'

const placeholderHosts = ['localhost', '127.0.0.1', '0.0.0.0', 'example.com', 'example.test']
const origin = process.env.NEXT_PUBLIC_SITE_URL ?? ''
const secret = process.env.PAYLOAD_SECRET ?? ''

/* ---- always checked, regardless of environment --------------------------- */

let parsed = null
if (!origin) {
  errors.push(
    'NEXT_PUBLIC_SITE_URL is unset. Canonical URLs, sitemap and origin checks need a value.',
  )
} else {
  try {
    parsed = new URL(origin)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      errors.push('NEXT_PUBLIC_SITE_URL must use http or https.')
      parsed = null
    }
    if (parsed && (parsed.username || parsed.password)) {
      errors.push('NEXT_PUBLIC_SITE_URL must not contain credentials.')
      parsed = null
    }
    if (parsed && (parsed.search || parsed.hash)) {
      errors.push('NEXT_PUBLIC_SITE_URL must not contain a query string or fragment.')
      parsed = null
    }
  } catch {
    errors.push('NEXT_PUBLIC_SITE_URL is not a valid URL.')
  }
}

const serverOrigin = process.env.SITE_ORIGIN?.trim()
if (serverOrigin) {
  try {
    const parsedServerOrigin = new URL(serverOrigin)
    if (
      (parsedServerOrigin.protocol !== 'http:' && parsedServerOrigin.protocol !== 'https:') ||
      parsedServerOrigin.username ||
      parsedServerOrigin.password ||
      parsedServerOrigin.search ||
      parsedServerOrigin.hash
    ) {
      errors.push('SITE_ORIGIN must be an absolute http(s) URL without credentials, query or hash.')
    }
  } catch {
    errors.push('SITE_ORIGIN is not a valid URL.')
  }
}

if (secret && secret.length > 0 && secret.length < 32) {
  errors.push(
    `PAYLOAD_SECRET is ${secret.length} characters; at least 32 random bytes are required.`,
  )
}

/* ---- production-only checks --------------------------------------------- */

if (hostedProduction) {
  if (!secret) {
    errors.push('PAYLOAD_SECRET is unset. Session tokens would be unsigned.')
  } else if (/^(changeme|secret|password|test|dev|local|example)/i.test(secret)) {
    errors.push('PAYLOAD_SECRET looks like a placeholder value.')
  } else if (/(.)\1{15,}/.test(secret)) {
    errors.push('PAYLOAD_SECRET is a repeated character; generate random bytes.')
  } else {
    passes.push('PAYLOAD_SECRET is a strong, non-placeholder value')
  }

  if (process.env.SEED_PASSWORD) {
    errors.push(
      'SEED_PASSWORD is present in a production deployment. Remove synthetic credentials.',
    )
  } else {
    passes.push('no synthetic seed password')
  }

  if (parsed) {
    if (parsed.protocol !== 'https:') {
      errors.push(`Production origin is ${parsed.protocol}//, not HTTPS.`)
    } else {
      passes.push('production origin is HTTPS')
    }
    if (placeholderHosts.includes(parsed.hostname)) {
      errors.push(`Production origin is a placeholder host (${parsed.hostname}).`)
    }
  }

  // The upload counter pool must be bounded for serverless execution; an
  // unbounded pool exhausts the database connection limit under load.
  if (!process.env.DATABASE_URL) {
    errors.push('DATABASE_URL is unset. The runtime cannot reach the database.')
  } else {
    passes.push('DATABASE_URL present')
  }
  if (!process.env.DATABASE_URL_UNPOOLED && process.env.ALLOW_UNPOOLED_MIGRATION !== 'true') {
    warnings.push(
      'DATABASE_URL_UNPOOLED is unset; migrations must run against the direct (non-pooled) URL.',
    )
  }

  const storage = ['S3_BUCKET', 'S3_REGION', 'AWS_REGION', 'S3_ENDPOINT', 'AWS_ENDPOINT_URL_S3']
  const anyStorage = storage.some((key) => process.env[key])
  if (!anyStorage) warnings.push('No object-storage variables found; media uploads will fail.')
  else passes.push('object-storage configuration present')
}

/* ---- report ------------------------------------------------------------- */

for (const message of warnings) console.warn(`[security] warning: ${message}`)

if (errors.length) {
  console.error('[security] FAILED')
  for (const message of errors) console.error(`  - ${message}`)
  process.exit(1)
}

const mode = hostedProduction ? 'production' : 'preview/local'
console.log(`[security] passed (${mode})`)
for (const message of passes) console.log(`  ✓ ${message}`)
