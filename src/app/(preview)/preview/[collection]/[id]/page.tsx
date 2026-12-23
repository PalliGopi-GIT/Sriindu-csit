import config from '@payload-config'
import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Metadata } from 'next'
import { headers } from 'next/headers'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { getPayload } from 'payload'

import { MediaImage } from '@/components/public/MediaImage'
import { isActive, isReadOnlyViewer, type AuthUser } from '@/lib/roles'
import {
  isWorkflowCollection,
  isWorkflowStatus,
  publicPathForWorkflowDoc,
  workflowLabels,
} from '@/lib/workflow'
import type { Media } from '@/payload-types'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export const metadata: Metadata = {
  title: 'Staff preview',
  robots: { index: false, follow: false, nocache: true },
}

type PreviewField = {
  name: string
  label: string
  kind?: 'text' | 'rich' | 'media' | 'list'
}

/**
 * Fields worth showing in the staff preview. The preview is deliberately a
 * faithful summary rather than a second public template, so a reviewer can
 * confirm wording, dates, images and captions before publishing.
 */
const PREVIEW_FIELDS: Record<string, PreviewField[]> = {
  announcements: [
    { name: 'excerpt', label: 'Excerpt' },
    { name: 'body', label: 'Body', kind: 'rich' },
    { name: 'attachment', label: 'Attachment', kind: 'media' },
    { name: 'publishedAt', label: 'Publish at' },
    { name: 'expiresAt', label: 'Expires at' },
    { name: 'pinned', label: 'Pinned' },
  ],
  faculty: [
    { name: 'designation', label: 'Designation' },
    { name: 'qualifications', label: 'Qualifications' },
    { name: 'specialization', label: 'Specialisation' },
    { name: 'bio', label: 'Biography' },
    { name: 'email', label: 'Email' },
    { name: 'joinedOn', label: 'Joined on' },
    { name: 'photo', label: 'Photo', kind: 'media' },
    { name: 'verificationStatus', label: 'Verification' },
  ],
  staff: [
    { name: 'designation', label: 'Designation' },
    { name: 'role', label: 'Role' },
    { name: 'bio', label: 'Biography' },
    { name: 'photo', label: 'Photo', kind: 'media' },
    { name: 'verificationStatus', label: 'Verification' },
  ],
  events: [
    { name: 'description', label: 'Description' },
    { name: 'academicYear', label: 'Academic year' },
    { name: 'category', label: 'Category' },
    { name: 'startDate', label: 'Starts' },
    { name: 'endDate', label: 'Ends' },
    { name: 'cover', label: 'Cover', kind: 'media' },
    { name: 'gallery', label: 'Gallery', kind: 'list' },
  ],
  resources: [
    { name: 'type', label: 'Type' },
    { name: 'year', label: 'Year' },
    { name: 'semester', label: 'Semester' },
    { name: 'description', label: 'Description' },
    { name: 'file', label: 'File', kind: 'media' },
    { name: 'externalUrl', label: 'External URL' },
    { name: 'verifiedSource', label: 'Source verified' },
    { name: 'expiresAt', label: 'Expires at' },
  ],
  'gallery-albums': [
    { name: 'academicYear', label: 'Academic year' },
    { name: 'category', label: 'Category' },
    { name: 'description', label: 'Description' },
    { name: 'cover', label: 'Cover', kind: 'media' },
    { name: 'items', label: 'Photos', kind: 'list' },
  ],
  facilities: [
    { name: 'category', label: 'Category' },
    { name: 'summary', label: 'Summary' },
    { name: 'description', label: 'Description' },
    { name: 'features', label: 'Features', kind: 'list' },
    { name: 'photos', label: 'Photos', kind: 'list' },
  ],
  'placement-reports': [
    { name: 'eligibleStudents', label: 'Eligible students' },
    { name: 'placedStudents', label: 'Unique students placed' },
    { name: 'placementPercentage', label: 'Percentage (derived)' },
    { name: 'verificationStatus', label: 'Verification' },
    { name: 'sourceDocument', label: 'Source document', kind: 'media' },
  ],
  achievements: [
    { name: 'category', label: 'Category' },
    { name: 'date', label: 'Date' },
    { name: 'description', label: 'Description' },
    { name: 'recipients', label: 'Recipients', kind: 'list' },
    { name: 'media', label: 'Image', kind: 'media' },
    { name: 'verificationStatus', label: 'Verification' },
  ],
  pages: [
    { name: 'section', label: 'Section' },
    { name: 'excerpt', label: 'Excerpt' },
    { name: 'body', label: 'Body', kind: 'rich' },
    { name: 'heroImage', label: 'Hero image', kind: 'media' },
    { name: 'seoTitle', label: 'SEO title' },
    { name: 'seoDescription', label: 'SEO description' },
  ],
}

const HIDDEN_KEYS = new Set([
  'id',
  'createdAt',
  'updatedAt',
  'workflowStatus',
  'createdBy',
  'legacySourceId',
  'reviewNote',
  'slug',
  'sections',
])

function titleFor(collection: string, doc: Record<string, unknown>): string {
  const value = doc.title ?? doc.name ?? doc.academicYear
  return typeof value === 'string' && value.trim() ? value : `${collection} #${String(doc.id)}`
}

function isRichText(value: unknown): value is { root: unknown } {
  return Boolean(value && typeof value === 'object' && 'root' in (value as Record<string, unknown>))
}

function asMedia(value: unknown): Media | null {
  if (!value || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  return typeof record.url === 'string' ? (record as unknown as Media) : null
}

function asString(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return null
}

function formatValue(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (typeof value === 'number') return String(value)
  if (typeof value === 'string') {
    if (/^\d{4}-\d{2}-\d{2}T/.test(value)) {
      return new Date(value).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })
    }
    return value
  }
  return null
}

function FieldValue({ field, value }: { field: PreviewField; value: unknown }) {
  if (field.kind === 'rich') {
    if (!isRichText(value)) return <p className="text-ink-muted text-sm">Not provided.</p>
    return (
      <div className="prose-csit">
        <RichText data={value as never} />
      </div>
    )
  }

  if (field.kind === 'media') {
    const media = asMedia(value)
    if (!media) return <p className="text-ink-muted text-sm">Not provided.</p>
    return (
      <MediaImage
        media={media}
        alt={media.alt ?? field.label}
        className="border-line max-h-96 w-auto rounded-xl border object-contain"
        sizes="(min-width: 768px) 50vw, 100vw"
      />
    )
  }

  if (field.kind === 'list') {
    if (!Array.isArray(value) || value.length === 0) {
      return <p className="text-ink-muted text-sm">None added.</p>
    }
    return (
      <ul className="grid gap-4 sm:grid-cols-2">
        {value.map((item, index) => {
          const record = item && typeof item === 'object' ? (item as Record<string, unknown>) : {}
          const media = asMedia(record.image ?? record.media)
          const label =
            asString(record.caption) ??
            asString(record.feature) ??
            asString(record.name) ??
            `Item ${index + 1}`
          return (
            <li key={index} className="border-line rounded-xl border p-3">
              {media ? (
                <MediaImage
                  media={media}
                  alt={label}
                  className="border-line mb-2 h-40 w-full rounded-lg border object-cover"
                  sizes="(min-width: 768px) 25vw, 50vw"
                />
              ) : null}
              <p className="text-sm">{label}</p>
              {record.role ? <p className="text-ink-muted text-xs">{String(record.role)}</p> : null}
              {record.credit ? (
                <p className="text-ink-muted text-xs">Credit: {String(record.credit)}</p>
              ) : null}
            </li>
          )
        })}
      </ul>
    )
  }

  const formatted = formatValue(value)
  if (!formatted) return <p className="text-ink-muted text-sm">Not provided.</p>
  return <p className="text-sm whitespace-pre-line">{formatted}</p>
}

type Props = { params: Promise<{ collection: string; id: string }> }

export default async function StaffPreviewPage({ params }: Props) {
  const { collection, id } = await params
  if (!isWorkflowCollection(collection)) notFound()

  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) redirect('/admin/login')
  if (!isActive(user as AuthUser)) notFound()
  if (isReadOnlyViewer(user as AuthUser)) notFound()

  let doc: Record<string, unknown>
  try {
    doc = (await payload.findByID({
      collection,
      id,
      depth: 2,
      draft: true,
      overrideAccess: false,
      user,
    })) as unknown as Record<string, unknown>
  } catch {
    notFound()
  }

  const status = isWorkflowStatus(doc.workflowStatus) ? doc.workflowStatus : 'draft'
  const fields = (PREVIEW_FIELDS[collection] ?? []).filter((field) => !HIDDEN_KEYS.has(field.name))
  const livePath = publicPathForWorkflowDoc(collection, doc)
  const title = titleFor(collection, doc)

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="border-brand-200 bg-brand-50 mb-8 rounded-2xl border p-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="bg-brand-700 rounded-full px-3 py-1 text-xs font-semibold text-white">
            Staff preview — not public
          </span>
          <span className="border-brand-300 text-brand-800 rounded-full border px-3 py-1 text-xs font-semibold">
            {workflowLabels[status]}
          </span>
          <span className="text-ink-muted text-xs">
            {collection} · #{String(doc.id)}
          </span>
        </div>
        <p className="text-ink-muted mt-3 text-sm">
          This view uses your staff session. Search engines are blocked, and this URL is never
          linked from the public site.
        </p>
        <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold">
          <Link href={`/admin/collections/${collection}/${String(doc.id)}`} className="underline">
            Back to the editor
          </Link>
          {status === 'published' && livePath ? (
            <Link href={livePath} className="underline">
              View the live page
            </Link>
          ) : null}
        </div>
      </div>

      <article>
        <h1 className="text-3xl font-bold">{title}</h1>
        {typeof doc.slug === 'string' ? (
          <p className="text-ink-muted mt-1 text-sm">Slug: {doc.slug}</p>
        ) : null}
        {typeof doc.reviewNote === 'string' && doc.reviewNote.trim() ? (
          <p className="border-amber-accent/40 bg-amber-accent/10 mt-4 rounded-xl border p-3 text-sm">
            <strong>Reviewer note:</strong> {doc.reviewNote}
          </p>
        ) : null}

        <dl className="mt-8 space-y-6">
          {fields.map((field) => (
            <div key={field.name}>
              <dt className="text-ink-muted text-xs font-semibold tracking-wide uppercase">
                {field.label}
              </dt>
              <dd className="mt-2">
                <FieldValue field={field} value={doc[field.name]} />
              </dd>
            </div>
          ))}
        </dl>
      </article>
    </div>
  )
}
