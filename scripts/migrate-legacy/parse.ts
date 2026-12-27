import { createHash } from 'node:crypto'
import { readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'

export type LegacyFaculty = {
  sourceId: string
  name: string
  slug: string
  designation: string
  qualifications?: string
  email?: string
  joinedOn?: string
  photo?: string
  displayOrder: number
}

export type LegacyStaff = {
  sourceId: string
  name: string
  slug: string
  designation: string
  role?: string
  staffId?: string
  email?: string
}

export type LegacyAlbum = {
  sourceId: string
  title: string
  slug: string
  category: string
  externalUrl: string
  cover?: string
  duplicateOf?: string
}

export type LegacyResource = {
  sourceId: string
  title: string
  slug: string
  type: 'notes' | 'question_paper' | 'previous_papers' | 'lab_manual' | 'other'
  year?: number
  semester?: number
  semesterLabel?: string
  externalUrl: string
  sourceName: string
}

export type LegacyFacility = {
  sourceId: string
  name: string
  slug: string
  category: 'laboratory' | 'classroom' | 'library' | 'seminar_hall'
  summary?: string
  features: string[]
  photos: Array<{ src: string; alt: string }>
}

export type LegacyCompany = {
  sourceId: string
  name: string
  slug: string
  logo?: string
}

export type LegacyPage = {
  sourceId: string
  title: string
  slug: string
  section: 'about' | 'academics' | 'placements' | 'resources' | 'contact' | 'policy' | 'other'
  excerpt?: string
  body: LexicalBody
}

export type LegacyStat = {
  sourceId: string
  label: string
  value: number
  suffix: string
}

export type MediaReference = {
  sourcePath: string
  alt: string
  pages: string[]
}

export type ManifestRow = {
  source_path: string
  source_commit: string
  source_id: string
  sha256: string
  source_bytes: string
  media_type: string
  target_record_id: string
  object_key: string
  variant_keys: string
  academic_year: string
  approval_status: string
  migration_status: string
  verified_at: string
  error_reason: string
}

type LexicalText = {
  type: 'text'
  text: string
  format: number
  detail: number
  mode: 'normal'
  style: string
  version: number
}

type LexicalParagraph = {
  type: 'paragraph'
  format: ''
  indent: number
  version: number
  direction: 'ltr'
  textFormat: number
  textStyle: string
  children: LexicalText[]
}

export type LexicalBody = {
  root: {
    type: 'root'
    format: ''
    indent: number
    version: number
    direction: 'ltr'
    children: LexicalParagraph[]
  }
}

const ROMAN_YEARS: Record<string, number> = { I: 1, II: 2, III: 3, IV: 4 }
const ROMAN_SEMESTERS: Record<string, number> = {
  I: 1,
  II: 2,
  III: 3,
  IV: 4,
  V: 5,
  VI: 6,
  VII: 7,
  VIII: 8,
}

export function decodeHtml(value: string): string {
  return value
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&rsquo;|&lsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
}

export function stripTags(value: string): string {
  return decodeHtml(value.replace(/<[^>]*>/g, ' '))
}

export function cleanText(value: string): string {
  return stripTags(value).replace(/\s+/g, ' ').trim()
}

export function slugify(value: string): string {
  const slug = cleanText(value)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'item'
}

function firstMatch(value: string, pattern: RegExp): string | undefined {
  const match = value.match(pattern)
  return match?.[1] ? cleanText(match[1]) : undefined
}

function matchAll(value: string, pattern: RegExp): RegExpMatchArray[] {
  return [...value.matchAll(pattern)]
}

/** Slice one `#<id>-page` view out of the single-document legacy HTML. */
export function extractPageView(html: string, id: string): string {
  const start = html.search(new RegExp(`<div id="${id}-page" class="page-view[^"]*"`))
  if (start === -1) return ''
  const rest = html.slice(start)
  const next = rest.slice(1).search(/<div id="[a-z0-9-]+-page" class="page-view/)
  return next === -1 ? rest : rest.slice(0, next + 1)
}

function splitChunks(value: string, marker: RegExp): string[] {
  return value.split(marker).slice(1)
}

export function parseFaculty(html: string): LegacyFaculty[] {
  const page = extractPageView(html, 'teaching')
  const chunks = splitChunks(page, /<div class="faculty-card">/g)
  const faculty: LegacyFaculty[] = []
  for (const chunk of chunks) {
    const name = firstMatch(chunk, /<h3>([\s\S]*?)<\/h3>/)
    if (!name) continue
    const slug = slugify(name)
    const email = firstMatch(chunk, /href="mailto:([^"]+)"/)
    const joined = firstMatch(chunk, /Joining Date:<\/strong>\s*([0-9]{1,2}\.[0-9]{1,2}\.[0-9]{4})/)
    const photo = firstMatch(chunk, /<img src="([^"]+)"/)
    const [day, month, year] = (joined ?? '').split('.')
    faculty.push({
      sourceId: `legacy:faculty:${slug}`,
      name,
      slug,
      designation:
        firstMatch(chunk, /<span class="designation-badge">([\s\S]*?)<\/span>/) ?? 'Faculty',
      qualifications: firstMatch(chunk, /<p class="qualification">([\s\S]*?)<\/p>/),
      email: email ? decodeHtml(email).toLowerCase() : undefined,
      joinedOn:
        day && month && year
          ? `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}T00:00:00.000Z`
          : undefined,
      photo,
      displayOrder: faculty.length + 1,
    })
  }
  return faculty
}

export function parseStaff(html: string): LegacyStaff[] {
  const page = extractPageView(html, 'non-teaching')
  const chunks = splitChunks(page, /<div class="faculty-card">/g)
  const staff: LegacyStaff[] = []
  for (const chunk of chunks) {
    const name = firstMatch(chunk, /<h3>([\s\S]*?)<\/h3>/)
    if (!name) continue
    const slug = slugify(name)
    const qualification = firstMatch(chunk, /<p class="qualification">([\s\S]*?)<\/p>/)
    const email = firstMatch(chunk, /href="mailto:([^"]+)"/)
    staff.push({
      sourceId: `legacy:staff:${slug}`,
      name,
      slug,
      designation:
        firstMatch(chunk, /<span class="designation-badge">([\s\S]*?)<\/span>/) ??
        'Technical staff',
      role: firstMatch(chunk, /Role:<\/strong>\s*([\s\S]*?)<\/p>/),
      staffId: qualification?.replace(/^Staff ID:\s*/i, ''),
      email: email ? decodeHtml(email).toLowerCase() : undefined,
    })
  }
  return staff
}

export function parseGalleryAlbums(html: string): LegacyAlbum[] {
  const page = extractPageView(html, 'gallery')
  const albums: LegacyAlbum[] = []
  const seen = new Map<string, string>()
  for (const chunk of splitChunks(page, /<a\s+href="/g)) {
    const card = chunk.slice(0, chunk.indexOf('</a>') === -1 ? undefined : chunk.indexOf('</a>'))
    if (!card.includes('drive-album-card')) continue
    const href = decodeHtml(card.slice(0, card.indexOf('"'))).trim()
    const title = firstMatch(card, /<div class="album-card-label">([\s\S]*?)<\/div>/)
    if (!href || !title) continue
    const slug = slugify(title)
    const duplicateOf = seen.get(href)
    if (!duplicateOf) seen.set(href, `legacy:gallery-album:${slug}`)
    albums.push({
      sourceId: `legacy:gallery-album:${slug}`,
      title,
      slug,
      category: firstMatch(card, /data-category="([^"]+)"/) ?? 'other',
      externalUrl: href,
      cover: firstMatch(card, /<img src="([^"]+)"/),
      duplicateOf,
    })
  }
  return albums
}

const RESOURCE_TYPES: Record<string, LegacyResource['type']> = {
  notes: 'notes',
  qbank: 'question_paper',
  'prev-papers': 'previous_papers',
  manual: 'lab_manual',
}

export function parseResources(html: string): LegacyResource[] {
  const page = extractPageView(html, 'notes')
  const resources: LegacyResource[] = []
  for (const semesterChunk of splitChunks(page, /<div class="semester-accordion-card[^"]*">/g)) {
    const semesterLabel = firstMatch(semesterChunk, /<h3>(Semester[^<]*)<\/h3>/)
    const yearLabel = firstMatch(semesterChunk, /<span>(B\.Tech[^<]*)<\/span>/)
    const year = yearLabel
      ? ROMAN_YEARS[yearLabel.match(/B\.Tech\s+(IV|III|II|I)/)?.[1] ?? '']
      : undefined
    const semester = semesterLabel
      ? ROMAN_SEMESTERS[semesterLabel.match(/Semester\s+(VIII|VII|VI|V|IV|III|II|I)/)?.[1] ?? '']
      : undefined
    for (const subjectChunk of splitChunks(semesterChunk, /<div class="subject-row-entry">/g)) {
      const subject = firstMatch(subjectChunk, /<h4>([\s\S]*?)<\/h4>/)
      if (!subject) continue
      const subjectSlug = slugify(subject)
      for (const link of matchAll(
        subjectChunk,
        /<a\s+[^>]*href="([^"]+)"[^>]*class="chip-link\s+([a-z-]+)"/g,
      )) {
        const type = RESOURCE_TYPES[link[2] ?? '']
        if (!type) continue
        const label =
          type === 'previous_papers'
            ? 'Previous papers'
            : link[2] === 'qbank'
              ? 'Question bank'
              : type === 'lab_manual'
                ? 'Lab manual'
                : 'Notes'
        resources.push({
          sourceId: `legacy:resource:${subjectSlug}-${type}`,
          title: `${subject} — ${label}`,
          slug: `${subjectSlug}-${type}`,
          type,
          year,
          semester,
          semesterLabel,
          externalUrl: decodeHtml(link[1] ?? ''),
          sourceName: 'stucsit.blogspot.com',
        })
      }
    }
  }
  return resources
}

export function parseFacilities(html: string): LegacyFacility[] {
  const definitions: Array<{
    id: string
    category: LegacyFacility['category']
  }> = [
    { id: 'laboratories', category: 'laboratory' },
    { id: 'classrooms', category: 'classroom' },
    { id: 'library', category: 'library' },
    { id: 'seminar', category: 'seminar_hall' },
  ]
  const facilities: LegacyFacility[] = []
  for (const definition of definitions) {
    const page = extractPageView(html, definition.id)
    const name = firstMatch(page, /<h1[^>]*>([\s\S]*?)<\/h1>/)
    if (!name) continue
    const slug = slugify(name)
    const features: string[] = []
    for (const spec of splitChunks(page, /<div class="spec-card-box">/g)) {
      const heading = firstMatch(spec, /<h3>([\s\S]*?)<\/h3>/)
      for (const item of matchAll(spec, /<li>([\s\S]*?)<\/li>/g)) {
        const text = cleanText(item[1] ?? '')
        if (text) features.push(heading ? `${heading}: ${text}` : text)
      }
    }
    const photos: Array<{ src: string; alt: string }> = []
    const seen = new Set<string>()
    for (const image of matchAll(page, /<img\s+src="([^"]+)"[^>]*alt="([^"]*)"/g)) {
      const src = image[1] ?? ''
      if (!src || seen.has(src)) continue
      seen.add(src)
      photos.push({ src, alt: decodeHtml(image[2] ?? '') })
    }
    facilities.push({
      sourceId: `legacy:facility:${slug}`,
      name,
      slug,
      category: definition.category,
      summary: firstMatch(page, /<div class="infra-title">[\s\S]*?<p>([\s\S]*?)<\/p>/),
      features,
      photos,
    })
  }
  return facilities
}

export function parseCompanies(html: string): LegacyCompany[] {
  const page = extractPageView(html, 'placements')
  const companies: LegacyCompany[] = []
  for (const match of matchAll(
    page,
    /class="logo-badge"[\s\S]*?<img src="([^"]+)" alt="([^"]*)"/g,
  )) {
    const name = cleanText(match[2] ?? '')
    if (!name) continue
    const slug = slugify(name)
    if (companies.some((company) => company.slug === slug)) continue
    companies.push({
      sourceId: `legacy:company:${slug}`,
      name,
      slug,
      logo: match[1],
    })
  }
  return companies
}

export function parsePlacementStats(html: string): LegacyStat[] {
  const page = extractPageView(html, 'placements')
  const stats: LegacyStat[] = []
  for (const chunk of splitChunks(page, /<div class="placement-stat-box[^"]*">/g)) {
    const label = firstMatch(chunk, /<p class="stat-label">([\s\S]*?)<\/p>/)
    const value = firstMatch(chunk, /data-count="([0-9]+)"/)
    const suffix = firstMatch(chunk, /data-suffix="([^"]*)"/)
    if (!label || !value) continue
    stats.push({
      sourceId: `legacy:stat:${slugify(label)}`,
      label,
      value: Number(value),
      suffix: suffix ?? '',
    })
  }
  return stats
}

function lexicalParagraph(text: string): LexicalParagraph {
  return {
    type: 'paragraph',
    format: '',
    indent: 0,
    version: 1,
    direction: 'ltr',
    textFormat: 0,
    textStyle: '',
    children: [
      {
        type: 'text',
        text,
        format: 0,
        detail: 0,
        mode: 'normal',
        style: '',
        version: 1,
      },
    ],
  }
}

export function buildLexicalBody(html: string, limit = 60): LexicalBody {
  const blocks: string[] = []
  for (const match of matchAll(html, /<(h1|h2|h3|p|li)[^>]*>([\s\S]*?)<\/\1>/g)) {
    const text = cleanText(match[2] ?? '')
    if (text.length < 8) continue
    if (blocks[blocks.length - 1] === text) continue
    blocks.push(text)
    if (blocks.length >= limit) break
  }
  return {
    root: {
      type: 'root',
      format: '',
      indent: 0,
      version: 1,
      direction: 'ltr',
      children: blocks.map(lexicalParagraph),
    },
  }
}

export function parsePages(html: string): LegacyPage[] {
  const definitions: Array<{
    id: string
    section: LegacyPage['section']
  }> = [
    { id: 'home', section: 'other' },
    { id: 'objectives', section: 'about' },
    { id: 'placements', section: 'placements' },
    { id: 'placement-guide', section: 'resources' },
    { id: 'contact', section: 'contact' },
    { id: 'igris', section: 'other' },
  ]
  const pages: LegacyPage[] = []
  for (const definition of definitions) {
    const page = extractPageView(html, definition.id)
    const title = firstMatch(page, /<h1[^>]*>([\s\S]*?)<\/h1>/)
    if (!title) continue
    const slug = definition.id
    const excerpt = firstMatch(
      page,
      /<div class="(?:hero-content|infra-title|placements-title)[^"]*">[\s\S]*?<p>([\s\S]*?)<\/p>/,
    )
    pages.push({
      sourceId: `legacy:page:${slug}`,
      title,
      slug,
      section: definition.section,
      excerpt,
      body: buildLexicalBody(page),
    })
  }
  return pages
}

export function parseMediaReferences(html: string): MediaReference[] {
  const references = new Map<string, MediaReference>()
  for (const tag of matchAll(html, /<img\b[^>]*>/g)) {
    const sourcePath = firstMatch(tag[0], /\bsrc="([^"]+)"/)
    if (!sourcePath || /^https?:/i.test(sourcePath)) continue
    const alt = firstMatch(tag[0], /\balt="([^"]*)"/) ?? ''
    const existing = references.get(sourcePath)
    if (existing) {
      existing.pages.push('unknown')
      continue
    }
    references.set(sourcePath, { sourcePath, alt: decodeHtml(alt), pages: [] })
  }
  for (const tag of matchAll(html, /<source\b[^>]*>/g)) {
    const sourcePath = firstMatch(tag[0], /\bsrc="([^"]+)"/)
    if (!sourcePath || /^https?:/i.test(sourcePath)) continue
    if (!references.has(sourcePath)) {
      references.set(sourcePath, { sourcePath, alt: '', pages: [] })
    }
  }
  return [...references.values()]
}

export function detectMediaType(filePath: string): string {
  const extension = path.extname(filePath).toLowerCase()
  switch (extension) {
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg'
    case '.png':
      return 'image/png'
    case '.webp':
      return 'image/webp'
    case '.avif':
      return 'image/avif'
    case '.svg':
      return 'image/svg+xml'
    case '.mp4':
      return 'video/mp4'
    case '.pdf':
      return 'application/pdf'
    default:
      return 'application/octet-stream'
  }
}

export async function hashFile(
  filePath: string,
): Promise<{ sha256: string; bytes: number; lfsPointer: boolean }> {
  const buffer = await readFile(filePath)
  const lfsPointer = buffer
    .subarray(0, 64)
    .toString('utf8')
    .startsWith('version https://git-lfs.github.com/spec/v1')
  return {
    sha256: createHash('sha256').update(buffer).digest('hex'),
    bytes: buffer.length,
    lfsPointer,
  }
}

export async function listAssetFiles(root: string): Promise<string[]> {
  const results: string[] = []
  async function walk(directory: string) {
    const entries = await readdir(directory, { withFileTypes: true })
    for (const entry of entries) {
      const absolute = path.join(directory, entry.name)
      if (entry.isDirectory()) {
        await walk(absolute)
      } else if (entry.isFile()) {
        results.push(path.relative(root, absolute).split(path.sep).join('/'))
      }
    }
  }
  const info = await stat(root)
  if (!info.isDirectory()) throw new Error(`Asset root is not a directory: ${root}`)
  await walk(root)
  return results.sort()
}
