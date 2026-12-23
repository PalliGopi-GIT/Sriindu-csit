import { NextResponse } from 'next/server'

import { session } from '@/components/staff/session'
import { canUploadMedia, publishesOnUpload } from '@/lib/roles'
import type { Media } from '@/payload-types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const IMAGE_OR_DOCUMENT_LIMIT = 5 * 1024 * 1024
const VIDEO_LIMIT = 25 * 1024 * 1024
const REQUEST_LIMIT = 4.5 * 1024 * 1024

function text(form: FormData, name: string, max: number): string | null {
  const value = form.get(name)
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed) return null
  return trimmed.slice(0, max)
}

function errorMessage(error: unknown): string {
  const value = error as { message?: unknown; status?: unknown }
  if (typeof value?.message === 'string' && value.message.trim()) return value.message
  return 'The upload failed. Try again.'
}

function statusOf(error: unknown): number {
  const value = error as { status?: unknown }
  return typeof value?.status === 'number' ? value.status : 500
}

export async function POST(request: Request) {
  const staff = await session()
  if (!staff) {
    return NextResponse.json(
      { ok: false, error: 'Your session has expired. Sign in again.' },
      { status: 401 },
    )
  }
  if (!canUploadMedia(staff.user)) {
    return NextResponse.json(
      { ok: false, error: 'Your role cannot upload media.' },
      { status: 403 },
    )
  }

  const origin = request.headers.get('origin')
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json(
      { ok: false, error: 'This request came from another site.' },
      { status: 403 },
    )
  }

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return NextResponse.json(
      { ok: false, error: 'The upload could not be read. The request may be too large.' },
      { status: 413 },
    )
  }

  const file = form.get('file')
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ ok: false, error: 'Choose a file to upload.' }, { status: 400 })
  }

  const alt = text(form, 'alt', 300)
  if (!alt) {
    return NextResponse.json(
      { ok: false, error: 'Alt text is required. Describe the image for screen-reader users.' },
      { status: 400 },
    )
  }

  const uploadKey = String(form.get('uploadKey') ?? '')
  if (!/^[a-z0-9]{8,32}$/.test(uploadKey)) {
    return NextResponse.json(
      { ok: false, error: 'The upload could not be identified.' },
      { status: 400 },
    )
  }

  const isVideo = file.type === 'video/mp4' || /\.mp4$/i.test(file.name)
  const ceiling = isVideo ? VIDEO_LIMIT : IMAGE_OR_DOCUMENT_LIMIT
  if (file.size > ceiling) {
    return NextResponse.json(
      {
        ok: false,
        error: isVideo
          ? 'Video is larger than the 25 MB server limit.'
          : 'File is larger than the 5 MB server limit.',
      },
      { status: 413 },
    )
  }
  if (file.size > REQUEST_LIMIT) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'This file is over the 4.5 MB hosted request limit. The direct-to-storage upload path is not enabled yet.',
      },
      { status: 413 },
    )
  }

  const { payload, user } = staff
  const dot = file.name.lastIndexOf('.')
  const stem = dot > 0 ? file.name.slice(0, dot) : file.name
  const extension = dot > 0 ? file.name.slice(dot) : ''
  // Stable across retries, unique per selected file. It lets the server return
  // the record created by a request whose response was lost instead of
  // creating a duplicate.
  const storedName = stem + '~' + uploadKey + extension

  // An administrator's own photo goes live straight away, so the department can
  // post a photo without a second approval round. Video is the exception and
  // lands pending for everyone; see `publishesOnUpload`.
  const approvalState = publishesOnUpload(user, isVideo)
    ? { consentStatus: 'approved' as const, visibility: 'public' as const }
    : { consentStatus: 'pending' as const, visibility: 'private' as const }

  try {
    const existing = await payload.find({
      collection: 'media',
      where: {
        and: [{ originalFilename: { equals: storedName } }, { uploadedBy: { equals: user.id } }],
      },
      user,
      overrideAccess: false,
      depth: 0,
      limit: 1,
    })
    if (existing.docs[0]) {
      const media = existing.docs[0]
      return NextResponse.json({
        ok: true,
        duplicate: true,
        id: media.id,
        alt: media.alt,
        filesize: media.filesize,
        width: media.width,
        height: media.height,
        mimeType: media.mimeType,
        published: media.visibility === 'public',
      })
    }

    const bytes = Buffer.from(await file.arrayBuffer())
    const media = (await payload.create({
      collection: 'media',
      data: {
        alt,
        caption: text(form, 'caption', 300),
        credit: text(form, 'credit', 200),
        copyright: text(form, 'copyright', 200),
        consentNotes: text(form, 'consentNotes', 1000),
        academicYear: text(form, 'academicYear', 20),
        ...approvalState,
      },
      file: {
        name: storedName,
        mimetype: file.type || 'application/octet-stream',
        size: bytes.length,
        data: bytes,
      },
      user,
      overrideAccess: false,
    })) as unknown as Media

    return NextResponse.json({
      ok: true,
      duplicate: false,
      id: media.id,
      alt: media.alt,
      filesize: media.filesize,
      width: media.width,
      height: media.height,
      mimeType: media.mimeType,
      published: media.visibility === 'public',
    })
  } catch (error) {
    const status = statusOf(error)
    const message = errorMessage(error)
    if (status === 429) {
      return NextResponse.json(
        {
          ok: false,
          error: 'The upload limit was reached. Uploads paused so the queue can resume safely.',
          retryAfter: 60,
        },
        { status: 429 },
      )
    }
    return NextResponse.json(
      { ok: false, error: message },
      { status: status >= 400 ? status : 500 },
    )
  }
}
