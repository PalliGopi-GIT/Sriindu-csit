import { execFileSync } from 'node:child_process'

import { Client } from 'pg'

import 'dotenv/config'

/**
 * Creates a throwaway database on the configured Neon project, replays every
 * migration from empty, seeds synthetic data and runs the schema verifier.
 * It never touches the application database and drops the replay database at
 * the end. Requires ALLOW_REPLAY_DATABASE=true.
 */
async function main() {
  if (process.env.ALLOW_REPLAY_DATABASE !== 'true') {
    console.error('BLOCKED: set ALLOW_REPLAY_DATABASE=true to create a throwaway replay database.')
    process.exitCode = 2
    return
  }
  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) {
    console.error('BLOCKED: DATABASE_URL is not set.')
    process.exitCode = 2
    return
  }
  if (/prod|production/i.test(databaseUrl)) {
    console.error('BLOCKED: refusing to run against a production-looking database URL.')
    process.exitCode = 2
    return
  }

  const replayName = `wp3_replay_${Date.now()}`
  const admin = new Client({ connectionString: databaseUrl, ssl: { rejectUnauthorized: false } })
  await admin.connect()

  const replayUrl = new URL(databaseUrl)
  replayUrl.pathname = `/${replayName}`
  const directUrl = new URL(process.env.DATABASE_URL_UNPOOLED ?? databaseUrl)
  directUrl.pathname = `/${replayName}`
  const environment = {
    ...process.env,
    DATABASE_URL: replayUrl.toString(),
    DATABASE_URL_UNPOOLED: directUrl.toString(),
  }

  const npm = process.env.npm_execpath
  if (!npm) {
    console.error('BLOCKED: npm_execpath is unavailable; run this through npm.')
    process.exitCode = 2
    await admin.end()
    return
  }

  const run = (script: string) => {
    console.log(`\n=== ${script} (${replayName}) ===`)
    execFileSync(process.execPath, [npm, 'run', script], {
      cwd: process.cwd(),
      env: environment,
      stdio: 'inherit',
    })
  }

  let failed = false
  try {
    await admin.query(`CREATE DATABASE ${admin.escapeIdentifier(replayName)}`)
    run('migrate')
    run('seed')
    run('verify:migration')
    run('test:integration')
  } catch (error) {
    failed = true
    console.error(`Replay failed: ${error instanceof Error ? error.message : String(error)}`)
  } finally {
    await admin.query(
      `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()`,
      [replayName],
    )
    await admin.query(`DROP DATABASE IF EXISTS ${admin.escapeIdentifier(replayName)}`)
    await admin.end()
    console.log(`\nDropped replay database ${replayName}.`)
  }

  if (failed) process.exitCode = 1
}

await main()
