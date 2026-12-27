export type LegacyImportEnvironment = Record<string, string | undefined>

/**
 * Real legacy content may only be imported into a durable, owner-approved
 * database. The temporary claimable Neon project used for WP2/WP3 development
 * is explicitly refused even if every other flag is set.
 */
export function legacyImportGuard(environment: LegacyImportEnvironment): string | null {
  if (environment.LEGACY_IMPORT_CONFIRM !== 'durable-non-expiring-database') {
    return 'Set LEGACY_IMPORT_CONFIRM=durable-non-expiring-database after a durable Neon project is approved.'
  }
  if (environment.LEGACY_IMPORT_ALLOW_REAL_DATA !== 'true') {
    return 'Set LEGACY_IMPORT_ALLOW_REAL_DATA=true only after the owner approves importing real data.'
  }
  const databaseUrl = environment.DATABASE_URL ?? ''
  if (
    databaseUrl.includes('still-credit-87970086') ||
    databaseUrl.includes('br-misty-night-bilimk2z')
  ) {
    return 'Refusing to import real legacy content into the temporary claimable Neon project.'
  }
  return null
}
