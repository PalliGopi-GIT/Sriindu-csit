import { describe, expect, it } from 'vitest'

import { assertSeedTarget, seedTargetBlockers } from '../../scripts/lib/seed-guard'

const isolated = {
  ALLOW_SEED: 'true',
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/disposable',
  NEON_BRANCH: 'seed-check',
}

describe('seed target guard', () => {
  it('allows an explicitly opted-in isolated target', () => {
    expect(seedTargetBlockers(isolated)).toEqual([])
    expect(() => assertSeedTarget(isolated)).not.toThrow()
  })

  it('refuses the operational Neon main branch even when ALLOW_SEED=true', () => {
    const blockers = seedTargetBlockers({ ...isolated, NEON_BRANCH: 'main' })
    expect(blockers).toContain('NEON_BRANCH=main')
    expect(() => assertSeedTarget({ ...isolated, NEON_BRANCH: 'main' })).toThrow(/NEON_BRANCH=main/)
  })

  it('treats the branch name case-insensitively', () => {
    expect(seedTargetBlockers({ ...isolated, NEON_BRANCH: 'MAIN' })).toContain('NEON_BRANCH=main')
  })

  it('requires an explicit ALLOW_SEED opt-in', () => {
    expect(seedTargetBlockers({ ...isolated, ALLOW_SEED: undefined })).toContain(
      'ALLOW_SEED is not true',
    )
    expect(seedTargetBlockers({ ...isolated, ALLOW_SEED: '1' })).toContain('ALLOW_SEED is not true')
  })

  it('refuses production deployment markers', () => {
    expect(seedTargetBlockers({ ...isolated, NODE_ENV: 'production' })).toContain(
      'NODE_ENV=production',
    )
    expect(seedTargetBlockers({ ...isolated, VERCEL_ENV: 'production' })).toContain(
      'VERCEL_ENV=production',
    )
    expect(seedTargetBlockers({ ...isolated, DEPLOY_TARGET: 'production' })).toContain(
      'DEPLOY_TARGET=production',
    )
    expect(seedTargetBlockers({ ...isolated, AD8_ENFORCE_PRODUCTION: 'true' })).toContain(
      'AD8_ENFORCE_PRODUCTION=true',
    )
  })

  it('refuses to run without a database target', () => {
    expect(seedTargetBlockers({ ...isolated, DATABASE_URL: undefined })).toContain(
      'DATABASE_URL is unset',
    )
  })

  it('reports every blocker at once so the operator sees the full reason', () => {
    const blockers = seedTargetBlockers({ NODE_ENV: 'production', NEON_BRANCH: 'main' })
    expect(blockers).toEqual(
      expect.arrayContaining([
        'NODE_ENV=production',
        'NEON_BRANCH=main',
        'ALLOW_SEED is not true',
        'DATABASE_URL is unset',
      ]),
    )
  })
})
