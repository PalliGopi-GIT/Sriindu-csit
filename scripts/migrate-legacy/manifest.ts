import { createHash } from 'node:crypto'
import path from 'node:path'

import type {
  LegacyAlbum,
  LegacyCompany,
  LegacyFaculty,
  LegacyFacility,
  LegacyPage,
  LegacyResource,
  LegacyStaff,
  LegacyStat,
  ManifestRow,
} from './parse'
import {
  detectMediaType,
  hashFile,
  parseCompanies,
  parseFacilities,
  parseFaculty,
  parseGalleryAlbums,
  parsePages,
  parsePlacementStats,
  parseResources,
  parseStaff,
} from './parse'

export type LegacyContent = {
  faculty: LegacyFaculty[]
  staff: LegacyStaff[]
  albums: LegacyAlbum[]
  resources: LegacyResource[]
  facilities: LegacyFacility[]
  companies: LegacyCompany[]
  pages: LegacyPage[]
  stats: LegacyStat[]
}

export type ManifestSummary = {
  total: number
  byKind: Record<string, number>
  byStatus: Record<string, number>
  byApproval: Record<string, number>
  mediaBytes: number
}

export type Manifest = {
  rows: ManifestRow[]
  summary: ManifestSummary
}

const textMediaType = 'text/html'

function hashRecord(value: unknown): { sha256: string; bytes: number } {
  const serialized = JSON.stringify(value)
  return {
    sha256: createHash('sha256').update(serialized).digest('hex'),
    bytes: Buffer.byteLength(serialized),
  }
}

function baseRow(input: {
  sourceId: string
  sourceCommit: string
  sha256: string
  bytes: number
  mediaType: string
  approvalStatus: string
  migrationStatus: string
  errorReason: string
  targetRecordId?: string
  academicYear?: string
}): ManifestRow {
  return {
    source_path: 'legacy/index.html',
    source_commit: input.sourceCommit,
    source_id: input.sourceId,
    sha256: input.sha256,
    source_bytes: String(input.bytes),
    media_type: input.mediaType,
    target_record_id: input.targetRecordId ?? '',
    object_key: '',
    variant_keys: '',
    academic_year: input.academicYear ?? '',
    approval_status: input.approvalStatus,
    migration_status: input.migrationStatus,
    verified_at: '',
    error_reason: input.errorReason,
  }
}

function recordRow(
  sourceId: string,
  sourceCommit: string,
  value: unknown,
  errorReason: string,
  approvalStatus = 'unverified',
): ManifestRow {
  const digest = hashRecord(value)
  return baseRow({
    sourceId,
    sourceCommit,
    sha256: digest.sha256,
    bytes: digest.bytes,
    mediaType: textMediaType,
    approvalStatus,
    migrationStatus: 'pending-apply',
    errorReason,
  })
}

export function parseLegacyContent(html: string): LegacyContent {
  return {
    faculty: parseFaculty(html),
    staff: parseStaff(html),
    albums: parseGalleryAlbums(html),
    resources: parseResources(html),
    facilities: parseFacilities(html),
    companies: parseCompanies(html),
    pages: parsePages(html),
    stats: parsePlacementStats(html),
  }
}

export async function buildManifest(input: {
  html: string
  sourceCommit: string
  assetRoot: string
  assetFiles: string[]
}): Promise<Manifest> {
  const content = parseLegacyContent(input.html)
  const rows: ManifestRow[] = []

  for (const faculty of content.faculty) {
    rows.push(
      recordRow(
        faculty.sourceId,
        input.sourceCommit,
        faculty,
        'Faculty details imported from legacy HTML; qualifications, designation, email consent and joining date need verification.',
      ),
    )
  }

  for (const member of content.staff) {
    rows.push(
      recordRow(
        member.sourceId,
        input.sourceCommit,
        member,
        'Staff details imported from legacy HTML; designation, staff ID and email consent need verification.',
      ),
    )
  }

  for (const album of content.albums) {
    rows.push(
      recordRow(
        album.sourceId,
        input.sourceCommit,
        album,
        album.duplicateOf
          ? `Duplicate external album URL of ${album.duplicateOf}; merge or document before publication.`
          : 'External album ownership and media consent need verification before publication.',
        album.duplicateOf ? 'pending' : 'unverified',
      ),
    )
  }

  for (const resource of content.resources) {
    rows.push(
      recordRow(
        resource.sourceId,
        input.sourceCommit,
        resource,
        'External notes link imported from legacy HTML; ownership, permission and live link need verification.',
      ),
    )
  }

  for (const facility of content.facilities) {
    rows.push(
      recordRow(
        facility.sourceId,
        input.sourceCommit,
        facility,
        'Facility copy imported from legacy HTML; specifications and photos need verification.',
      ),
    )
  }

  for (const company of content.companies) {
    rows.push(
      recordRow(
        company.sourceId,
        input.sourceCommit,
        company,
        'Recruiter logo appeared on the legacy site; the relationship is not verified.',
      ),
    )
  }

  for (const page of content.pages) {
    rows.push(
      recordRow(
        page.sourceId,
        input.sourceCommit,
        page,
        'Page copy imported from legacy HTML; review structure, claims and links before publication.',
      ),
    )
  }

  for (const stat of content.stats) {
    const digest = hashRecord(stat)
    rows.push(
      baseRow({
        sourceId: stat.sourceId,
        sourceCommit: input.sourceCommit,
        sha256: digest.sha256,
        bytes: digest.bytes,
        mediaType: 'text/statistic',
        approvalStatus: 'not-applicable',
        migrationStatus: 'skipped',
        errorReason:
          'Aggregate claim without cohort, denominator or official source; verify before publishing.',
      }),
    )
  }

  let mediaBytes = 0
  for (const file of input.assetFiles) {
    const absolute = path.join(input.assetRoot, file)
    const digest = await hashFile(absolute)
    mediaBytes += digest.bytes
    const mediaType = detectMediaType(file)
    let approvalStatus = 'pending'
    let migrationStatus = 'pending-approval'
    let errorReason =
      'Awaiting owner approval, consent record and object-storage decision before upload.'
    if (digest.lfsPointer) {
      approvalStatus = 'missing'
      migrationStatus = 'failed'
      errorReason = 'Git LFS pointer file; the real media bytes are not present in the checkout.'
    } else if (mediaType === 'image/svg+xml') {
      approvalStatus = 'not-approved'
      migrationStatus = 'skipped'
      errorReason = 'SVG brand mark stays an app asset; the upload pipeline rejects SVG.'
    } else if (mediaType === 'video/mp4') {
      approvalStatus = 'not-approved'
      migrationStatus = 'blocked'
      errorReason =
        'Video exceeds the 5 MB upload cap; needs an approved video pipeline and poster.'
    } else if (digest.bytes > 5 * 1024 * 1024) {
      approvalStatus = 'not-approved'
      migrationStatus = 'blocked'
      errorReason = 'File exceeds the 5 MB upload cap; resize or approve a separate pipeline.'
    }
    rows.push({
      source_path: `legacy/Assets/${file}`,
      source_commit: input.sourceCommit,
      source_id: `legacy:media:${file}`,
      sha256: digest.sha256,
      source_bytes: String(digest.bytes),
      media_type: mediaType,
      target_record_id: '',
      object_key: '',
      variant_keys: '',
      academic_year: '',
      approval_status: approvalStatus,
      migration_status: migrationStatus,
      verified_at: '',
      error_reason: errorReason,
    })
  }

  const byKind: Record<string, number> = {}
  const byStatus: Record<string, number> = {}
  const byApproval: Record<string, number> = {}
  for (const row of rows) {
    const kind = row.source_id.split(':')[1] ?? 'unknown'
    byKind[kind] = (byKind[kind] ?? 0) + 1
    byStatus[row.migration_status] = (byStatus[row.migration_status] ?? 0) + 1
    byApproval[row.approval_status] = (byApproval[row.approval_status] ?? 0) + 1
  }

  return {
    rows,
    summary: {
      total: rows.length,
      byKind,
      byStatus,
      byApproval,
      mediaBytes,
    },
  }
}

export function csvEscape(value: string): string {
  if (!/[",\r\n]/.test(value)) return value
  return `"${value.replace(/"/g, '""')}"`
}

export function manifestToCsv(rows: ManifestRow[]): string {
  const columns: Array<keyof ManifestRow> = [
    'source_path',
    'source_commit',
    'source_id',
    'sha256',
    'source_bytes',
    'media_type',
    'target_record_id',
    'object_key',
    'variant_keys',
    'academic_year',
    'approval_status',
    'migration_status',
    'verified_at',
    'error_reason',
  ]
  return [
    columns.join(','),
    ...rows.map((row) => columns.map((column) => csvEscape(row[column])).join(',')),
  ].join('\n')
}

export function summaryToMarkdown(manifest: Manifest): string {
  const lines = [
    '# Legacy migration manifest summary',
    '',
    `Rows: ${manifest.summary.total}`,
    `Media bytes inventoried: ${manifest.summary.mediaBytes}`,
    '',
    '## Rows by kind',
    '',
    '| Kind | Rows |',
    '|---|---:|',
    ...Object.entries(manifest.summary.byKind)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([kind, count]) => `| ${kind} | ${count} |`),
    '',
    '## Rows by migration status',
    '',
    '| Status | Rows |',
    '|---|---:|',
    ...Object.entries(manifest.summary.byStatus)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([status, count]) => `| ${status} | ${count} |`),
    '',
    '## Rows by approval status',
    '',
    '| Approval | Rows |',
    '|---|---:|',
    ...Object.entries(manifest.summary.byApproval)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([approval, count]) => `| ${approval} | ${count} |`),
    '',
    'Every content row starts as an unverified draft. Media rows remain unuploaded until the',
    'owner approves the object-storage provider, consent records and retention policy. Nothing',
    'in this manifest is published.',
    '',
  ]
  return lines.join('\n')
}
