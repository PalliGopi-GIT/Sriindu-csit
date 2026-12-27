/**
 * Seed target guard.
 *
 * Seeding writes synthetic content and (optionally) fixture accounts. It must
 * never touch the operational database. The check is pure so it can be unit
 * tested without connecting to Postgres.
 */
export type SeedTargetEnv = Record<string, string | undefined>

export function seedTargetBlockers(env: SeedTargetEnv = process.env): string[] {
  const blockers: string[] = []
  if (env.NODE_ENV === 'production') blockers.push('NODE_ENV=production')
  if (env.VERCEL_ENV === 'production') blockers.push('VERCEL_ENV=production')
  if (env.DEPLOY_TARGET === 'production') blockers.push('DEPLOY_TARGET=production')
  if (env.AD8_ENFORCE_PRODUCTION === 'true') blockers.push('AD8_ENFORCE_PRODUCTION=true')
  if ((env.NEON_BRANCH ?? '').toLowerCase() === 'main') blockers.push('NEON_BRANCH=main')
  if (env.ALLOW_SEED !== 'true') blockers.push('ALLOW_SEED is not true')
  if (!env.DATABASE_URL) blockers.push('DATABASE_URL is unset')
  return blockers
}

export function assertSeedTarget(env: SeedTargetEnv = process.env): void {
  const blockers = seedTargetBlockers(env)
  if (blockers.length) {
    throw new Error(
      `Refusing to seed: ${blockers.join('; ')}. Seeding writes synthetic content and ` +
        'fixture accounts. Run only against an isolated Neon branch or a local disposable ' +
        'Postgres with ALLOW_SEED=true. Never seed operational main.',
    )
  }
}
