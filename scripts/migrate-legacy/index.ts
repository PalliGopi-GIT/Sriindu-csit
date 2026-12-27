import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

import type { Payload } from 'payload'

import { legacyImportGuard } from './guard'
import { buildManifest, manifestToCsv, parseLegacyContent, summaryToMarkdown } from './manifest'
import { listAssetFiles } from './parse'

const root = process.cwd()
const legacyHtmlPath = path.join(root, 'legacy', 'index.html')
const assetRoot = path.join(root, 'legacy', 'Assets')
const outputDirectory = path.join(root, 'docs', 'migration')

function sourceCommit(): string {
  try {
    const commit = execFileSync('git', ['log', '-1', '--format=%H', '--', 'legacy/index.html'], {
      cwd: root,
      encoding: 'utf8',
    }).trim()
    if (commit) return commit
    return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim()
  } catch {
    return process.env.SOURCE_COMMIT ?? 'unknown'
  }
}

async function readLegacy() {
  const html = await readFile(legacyHtmlPath, 'utf8')
  return { html, content: parseLegacyContent(html) }
}

async function writeOutputs(manifest: Awaited<ReturnType<typeof buildManifest>>) {
  await mkdir(outputDirectory, { recursive: true })
  await writeFile(
    path.join(outputDirectory, 'manifest.csv'),
    `${manifestToCsv(manifest.rows)}\n`,
    'utf8',
  )
  await writeFile(path.join(outputDirectory, 'summary.md'), summaryToMarkdown(manifest), 'utf8')
  console.log(`manifest: ${manifest.rows.length} rows -> docs/migration/manifest.csv`)
  console.log(`summary: docs/migration/summary.md`)
  console.log(`statuses: ${JSON.stringify(manifest.summary.byStatus)}`)
}

async function runCheck() {
  const { content } = await readLegacy()
  const failures: string[] = []
  const expected: Array<[string, number, number]> = [
    ['faculty', content.faculty.length, 10],
    ['staff', content.staff.length, 1],
    ['gallery albums', content.albums.length, 4],
    ['facilities', content.facilities.length, 4],
    ['companies', content.companies.length, 12],
    ['placement stats', content.stats.length, 4],
    ['pages', content.pages.length, 6],
  ]
  for (const [label, actual, wanted] of expected) {
    const passed = actual === wanted
    console.log(`${label}: ${passed ? 'PASSED' : 'FAILED'} (${actual}/${wanted})`)
    if (!passed) failures.push(label)
  }
  if (content.resources.length < 60) {
    console.log(`resources: FAILED (${content.resources.length}, expected at least 60)`)
    failures.push('resources')
  } else {
    console.log(`resources: PASSED (${content.resources.length})`)
  }
  const duplicates = content.albums.filter((album) => album.duplicateOf)
  if (duplicates.length === 0) {
    console.log('duplicate album detection: FAILED')
    failures.push('duplicate album detection')
  } else {
    console.log(`duplicate album detection: PASSED (${duplicates.length})`)
  }
  if (content.resources.some((resource) => !resource.externalUrl || !resource.title)) {
    console.log('resource fields: FAILED')
    failures.push('resource fields')
  } else {
    console.log('resource fields: PASSED')
  }
  if (failures.length > 0) {
    console.error(`BLOCKED: ${failures.join(', ')}`)
    process.exitCode = 1
  }
}

function applyGuard(): string | null {
  return legacyImportGuard(process.env)
}

function galleryCategory(
  value: string,
): 'academic' | 'cultural' | 'technical' | 'sports' | 'workshop' | 'other' {
  switch (value) {
    case 'traditional':
      return 'cultural'
    case 'fests':
      return 'technical'
    case 'workshops':
      return 'workshop'
    default:
      return 'other'
  }
}

async function findExisting(payload: Payload, collection: string, legacySourceId: string) {
  const result = await payload.find({
    collection: collection as never,
    where: { legacySourceId: { equals: legacySourceId } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return result.docs[0] as { id: number | string } | undefined
}

async function applyImport() {
  const blocked = applyGuard()
  if (blocked) {
    console.error(`BLOCKED: ${blocked}`)
    process.exitCode = 2
    return
  }

  const { html, content } = await readLegacy()
  const assetFiles = await listAssetFiles(assetRoot)
  const manifest = await buildManifest({
    html,
    sourceCommit: sourceCommit(),
    assetRoot,
    assetFiles,
  })
  const rows = new Map(manifest.rows.map((row) => [row.source_id, row]))

  const { default: config } = await import('../../src/payload.config')
  const { getPayload } = await import('payload')
  const payload = await getPayload({ config })
  const migrationUser = process.env.MIGRATION_USER_EMAIL
    ? (
        await payload.find({
          collection: 'users',
          where: { email: { equals: process.env.MIGRATION_USER_EMAIL } },
          limit: 1,
          overrideAccess: true,
        })
      ).docs[0]
    : undefined

  async function record(
    collection: string,
    sourceId: string,
    data: Record<string, unknown>,
    options: { draft?: boolean } = {},
  ) {
    const row = rows.get(sourceId)
    if (!row) return
    try {
      const existing = await findExisting(payload, collection, sourceId)
      if (existing) {
        row.target_record_id = String(existing.id)
        row.migration_status = 'skipped'
        row.error_reason = `${row.error_reason} Already imported; no changes made.`
        return
      }
      const created = await payload.create({
        collection: collection as never,
        data: { ...data, legacySourceId: sourceId } as never,
        draft: options.draft,
        overrideAccess: true,
        user: migrationUser,
      })
      row.target_record_id = String((created as { id: number | string }).id)
      row.migration_status = 'imported'
    } catch (error) {
      row.migration_status = 'failed'
      row.error_reason = `${row.error_reason} Import error: ${
        error instanceof Error ? error.message : String(error)
      }`
    }
  }

  for (const faculty of content.faculty) {
    await record(
      'faculty',
      faculty.sourceId,
      {
        name: faculty.name,
        slug: faculty.slug,
        designation: faculty.designation,
        qualifications: faculty.qualifications,
        email: faculty.email,
        emailApproved: false,
        joinedOn: faculty.joinedOn,
        verificationStatus: 'unverified',
        displayOrder: faculty.displayOrder,
        workflowStatus: 'draft',
      },
      { draft: true },
    )
  }

  for (const member of content.staff) {
    await record(
      'staff',
      member.sourceId,
      {
        name: member.name,
        slug: member.slug,
        designation: member.designation,
        role: member.role,
        staffId: member.staffId,
        email: member.email,
        emailApproved: false,
        verificationStatus: 'unverified',
        workflowStatus: 'draft',
      },
      { draft: true },
    )
  }

  for (const album of content.albums) {
    await record(
      'gallery-albums',
      album.sourceId,
      {
        title: album.title,
        slug: album.slug,
        category: galleryCategory(album.category),
        externalAlbumUrl: album.externalUrl,
        workflowStatus: 'draft',
      },
      { draft: true },
    )
  }

  for (const resource of content.resources) {
    await record(
      'resources',
      resource.sourceId,
      {
        title: resource.title,
        slug: resource.slug,
        type: resource.type,
        year: resource.year,
        semester: resource.semester,
        semesterLabel: resource.semesterLabel,
        externalUrl: resource.externalUrl,
        sourceName: resource.sourceName,
        description:
          'Imported from the legacy notes portal. Link ownership, permission and availability are unverified.',
        verifiedSource: false,
        workflowStatus: 'draft',
      },
      { draft: true },
    )
  }

  for (const facility of content.facilities) {
    await record(
      'facilities',
      facility.sourceId,
      {
        name: facility.name,
        slug: facility.slug,
        category: facility.category,
        summary: facility.summary,
        features: facility.features.map((feature) => ({ feature })),
        displayOrder: content.facilities.indexOf(facility) + 1,
        workflowStatus: 'draft',
      },
      { draft: true },
    )
  }

  for (const company of content.companies) {
    await record('companies', company.sourceId, {
      name: company.name,
      slug: company.slug,
      verified: false,
    })
  }

  for (const page of content.pages) {
    await record(
      'pages',
      page.sourceId,
      {
        title: page.title,
        slug: page.slug,
        section: page.section,
        excerpt: page.excerpt,
        body: page.body,
        workflowStatus: 'draft',
      },
      { draft: true },
    )
  }

  for (const stat of content.stats) {
    const row = rows.get(stat.sourceId)
    if (row) {
      row.migration_status = 'skipped'
      row.error_reason =
        'Aggregate claim without cohort, denominator or official source; verify before publishing.'
    }
  }

  await writeOutputs({ rows: manifest.rows, summary: manifest.summary })
  const failed = manifest.rows.filter((row) => row.migration_status === 'failed')
  if (failed.length > 0) {
    console.error(
      `FAILED: ${failed.length} rows could not be imported. See docs/migration/manifest.csv.`,
    )
    process.exitCode = 1
  }
}

async function main() {
  const apply = process.argv.includes('--apply')
  const check = process.argv.includes('--check')

  if (check) {
    await runCheck()
    return
  }

  if (apply) {
    await applyImport()
    return
  }

  const { html } = await readLegacy()
  const assetFiles = await listAssetFiles(assetRoot)
  const manifest = await buildManifest({
    html,
    sourceCommit: sourceCommit(),
    assetRoot,
    assetFiles,
  })
  await writeOutputs(manifest)
}

await main()
