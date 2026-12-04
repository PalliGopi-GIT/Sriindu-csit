import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { describe, expect, it } from 'vitest'

import { legacyImportGuard } from '../../scripts/migrate-legacy/guard'
import {
  buildManifest,
  manifestToCsv,
  parseLegacyContent,
} from '../../scripts/migrate-legacy/manifest'
import {
  buildLexicalBody,
  listAssetFiles,
  parseGalleryAlbums,
  parseMediaReferences,
  parsePages,
  parseResources,
  slugify,
} from '../../scripts/migrate-legacy/parse'

const legacyRoot = path.resolve(process.cwd(), 'legacy')
const htmlPath = path.join(legacyRoot, 'index.html')
const assetRoot = path.join(legacyRoot, 'Assets')

async function readHtml() {
  return readFile(htmlPath, 'utf8')
}

describe('legacy HTML parser', () => {
  it('extracts every faculty and staff card with its stated details', async () => {
    const content = parseLegacyContent(await readHtml())
    expect(content.faculty).toHaveLength(10)
    expect(content.staff).toHaveLength(1)

    const hod = content.faculty[0]
    expect(hod.name).toBe('Dr. T. Charan Singh')
    expect(hod.designation).toContain('Head of Department')
    expect(hod.qualifications).toBe('M.Tech., Ph.D.')
    expect(hod.joinedOn).toBe('2018-06-12T00:00:00.000Z')
    expect(hod.email).toBe('drtcharansingh@sriindu.ac.in')
    expect(hod.sourceId).toBe('legacy:faculty:dr-t-charan-singh')

    expect(content.staff[0].name).toBe('Yedulla Priyanka')
    expect(content.staff[0].staffId).toBe('INDU2244')
    expect(content.staff[0].role).toBe('Laboratory Operations & System Admin')
  })

  it('detects duplicate gallery album URLs instead of silently merging them', async () => {
    const albums = parseGalleryAlbums(await readHtml())
    expect(albums).toHaveLength(4)
    expect(albums.filter((album) => album.duplicateOf)).toHaveLength(2)
    expect(albums[3].title).toBe('National Level Coding Hackathon')
    expect(albums[3].duplicateOf).toBe(albums[0].sourceId)
  })

  it('maps every subject chip to a resource with the right year and semester', async () => {
    const resources = parseResources(await readHtml())
    expect(resources).toHaveLength(62)
    expect(new Set(resources.map((resource) => resource.type))).toEqual(
      new Set(['notes', 'question_paper', 'previous_papers', 'lab_manual']),
    )
    const m2 = resources.find((resource) =>
      resource.title.startsWith('Ordinary Differential Equations'),
    )
    expect(m2).toMatchObject({ year: 1, semester: 2, semesterLabel: 'Semester II' })
    const atcd = resources.find((resource) => resource.title.startsWith('Automata Theory'))
    expect(atcd).toMatchObject({ year: 3, semester: 5, semesterLabel: 'Semester V & VI' })
    expect(
      resources.every((resource) =>
        resource.externalUrl.startsWith('https://stucsit.blogspot.com/'),
      ),
    ).toBe(true)
  })

  it('extracts the four facility pages and their specification lists', async () => {
    const content = parseLegacyContent(await readHtml())
    expect(content.facilities.map((facility) => facility.category)).toEqual([
      'laboratory',
      'classroom',
      'library',
      'seminar_hall',
    ])
    expect(content.facilities[0].features.length).toBeGreaterThanOrEqual(6)
    expect(content.facilities[0].photos.length).toBeGreaterThan(0)
  })

  it('extracts recruiter names and the unverified placement statistics separately', async () => {
    const content = parseLegacyContent(await readHtml())
    expect(content.companies.map((company) => company.name)).toContain('Amazon')
    expect(content.companies).toHaveLength(12)
    expect(content.stats.map((stat) => stat.label)).toEqual([
      'Highest Package',
      'Recruiting Companies',
      'Placement Ratio',
      'Job Offers Issued',
    ])
  })

  it('builds draft page bodies and avoids importing the same text twice', async () => {
    const pages = parsePages(await readHtml())
    expect(pages.map((page) => page.slug)).toEqual([
      'home',
      'objectives',
      'placements',
      'placement-guide',
      'contact',
      'igris',
    ])
    const body = buildLexicalBody(
      '<p>First paragraph with enough text.</p><p>First paragraph with enough text.</p>',
    )
    expect(body.root.children).toHaveLength(1)
    expect(body.root.children[0].children[0].text).toBe('First paragraph with enough text.')
  })

  it('collects local media references and ignores remote images', async () => {
    const references = parseMediaReferences(await readHtml())
    expect(references.length).toBe(64)
    expect(references.every((reference) => !reference.sourcePath.startsWith('http'))).toBe(true)
    expect(references.map((reference) => reference.sourcePath)).toContain(
      'Assets/Faculty/HOD SIR.jpeg',
    )
  })

  it('creates URL-safe slugs without dropping names', () => {
    expect(slugify('Mrs. P. Soujanya')).toBe('mrs-p-soujanya')
    expect(slugify('Automata Theory & Compiler Design')).toBe('automata-theory-and-compiler-design')
    expect(slugify('  ')).toBe('item')
  })
})

describe('migration manifest', () => {
  it('accounts for every content record and asset with the required columns', async () => {
    const html = await readHtml()
    const assetFiles = await listAssetFiles(assetRoot)
    const manifest = await buildManifest({
      html,
      sourceCommit: 'test-commit',
      assetRoot,
      assetFiles,
    })

    expect(manifest.rows).toHaveLength(173)
    expect(manifest.summary.byKind).toMatchObject({
      faculty: 10,
      staff: 1,
      'gallery-album': 4,
      resource: 62,
      facility: 4,
      company: 12,
      page: 6,
      stat: 4,
      media: 70,
    })
    expect(manifest.summary.mediaBytes).toBe(53_916_994)
    expect(manifest.summary.byStatus).toMatchObject({
      'pending-apply': 99,
      'pending-approval': 50,
      blocked: 3,
      skipped: 21,
    })

    const csv = manifestToCsv(manifest.rows)
    const header = csv.split('\n')[0]
    expect(header).toBe(
      'source_path,source_commit,source_id,sha256,source_bytes,media_type,target_record_id,object_key,variant_keys,academic_year,approval_status,migration_status,verified_at,error_reason',
    )
    expect(csv).toContain('legacy:media:Faculty/HOD SIR.jpeg')
    expect(csv).not.toContain('still-credit')
  })

  it('keeps media rows unuploaded and placement claims unpublished', async () => {
    const manifest = await buildManifest({
      html: await readHtml(),
      sourceCommit: 'test-commit',
      assetRoot,
      assetFiles: await listAssetFiles(assetRoot),
    })
    const media = manifest.rows.filter((row) => row.source_id.startsWith('legacy:media:'))
    expect(media.every((row) => row.object_key === '' && row.target_record_id === '')).toBe(true)
    expect(media.filter((row) => row.migration_status === 'blocked')).toHaveLength(3)
    const stats = manifest.rows.filter((row) => row.source_id.startsWith('legacy:stat:'))
    expect(stats.every((row) => row.migration_status === 'skipped')).toBe(true)
  })
})

describe('legacy import guard', () => {
  it('refuses the temporary claimable database even with every flag set', () => {
    expect(
      legacyImportGuard({
        LEGACY_IMPORT_CONFIRM: 'durable-non-expiring-database',
        LEGACY_IMPORT_ALLOW_REAL_DATA: 'true',
        DATABASE_URL: 'postgres://user:pass@ep-still-credit-87970086.aws.neon.tech/neondb',
      }),
    ).toMatch(/temporary claimable/)
  })

  it('requires both explicit owner flags', () => {
    expect(legacyImportGuard({})).toMatch(/LEGACY_IMPORT_CONFIRM/)
    expect(
      legacyImportGuard({
        LEGACY_IMPORT_CONFIRM: 'durable-non-expiring-database',
      }),
    ).toMatch(/LEGACY_IMPORT_ALLOW_REAL_DATA/)
  })

  it('allows a durable database only when both flags are present', () => {
    expect(
      legacyImportGuard({
        LEGACY_IMPORT_CONFIRM: 'durable-non-expiring-database',
        LEGACY_IMPORT_ALLOW_REAL_DATA: 'true',
        DATABASE_URL: 'postgres://user:pass@ep-durable-123.aws.neon.tech/neondb',
      }),
    ).toBeNull()
  })
})
