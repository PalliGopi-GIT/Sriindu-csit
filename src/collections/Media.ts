import { createHash, randomUUID } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import type {
  CollectionBeforeChangeHook,
  CollectionBeforeOperationHook,
  CollectionBeforeValidateHook,
  CollectionConfig,
} from 'payload'
import { APIError } from 'payload'
import sharp from 'sharp'
import type { Sharp } from 'sharp'

import { canCreateMedia, isAdmin, publicReadMedia, publisherOnlyField, updateMedia } from '@/access'
import { admitUpload, uploadCounterPool } from '@/lib/upload-limit'
import { env } from '@/lib/env'
import { legacySourceField } from '@/payload/collections/workflow'
import { preventReferencedMediaDelete } from '@/payload/hooks/preventReferencedMediaDelete'
import { revalidateDeletedMedia, revalidateMedia } from '@/payload/hooks/revalidateContent'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
// Video is already compressed, so it gets its own, much larger ceiling. It is
// still a hard refusal: the department's free storage quota is finite and a
// single raw export can be tens of megabytes.
const MAX_VIDEO_BYTES = 25 * 1024 * 1024
const MAX_IMAGE_PIXELS = 50_000_000
const MAX_IMAGE_EDGE = 12_000

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'application/pdf',
  'video/mp4',
])

/** Stored extension comes from detected bytes, never from the client filename. */
const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'application/pdf': 'pdf',
  'video/mp4': 'mp4',
}

/** Video is served as-is, so it must not be re-encoded through sharp. */
function isVideo(mime: string | null | undefined): boolean {
  return typeof mime === 'string' && mime.startsWith('video/')
}

function byteLimitFor(mime: string): number {
  return isVideo(mime) ? MAX_VIDEO_BYTES : MAX_UPLOAD_BYTES
}

/**
 * Detect the real file type from magic bytes. Client-supplied MIME types and
 * extensions are not trusted; a mismatch is rejected rather than silently
 * accepting active content.
 */
function detectMime(buffer: Buffer): string | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg'
  }
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return 'image/png'
  }
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'image/webp'
  }
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 4, 8) === 'ftyp' &&
    ['avif', 'avis'].includes(buffer.toString('ascii', 8, 12))
  ) {
    return 'image/avif'
  }
  if (buffer.length >= 5 && buffer.toString('ascii', 0, 5) === '%PDF-') {
    return 'application/pdf'
  }
  // MP4 and QuickTime both begin with an ISO base media `ftyp` box at offset 4.
  // Only the well-known video brands are accepted, so a spoofed container is
  // rejected rather than trusted on its declared MIME type.
  if (buffer.length >= 12 && buffer.toString('ascii', 4, 8) === 'ftyp') {
    const brand = buffer.toString('ascii', 8, 12)
    if (['isom', 'iso2', 'mp41', 'mp42', 'avc1', 'dash', 'M4V ', 'qt  '].includes(brand)) {
      return 'video/mp4'
    }
  }
  return null
}

/**
 * Re-encode every uploaded image. This strips EXIF/GPS metadata, applies the
 * camera orientation, enforces a pixel budget and rejects files that sharp
 * cannot decode. The sanitised bytes are what get stored and checksummed.
 */
async function sanitiseImage(buffer: Buffer, mime: string): Promise<Buffer> {
  let pipeline: Sharp
  try {
    pipeline = sharp(buffer, { limitInputPixels: MAX_IMAGE_PIXELS, failOn: 'error' }).rotate()
    const metadata = await pipeline.metadata()
    if (!metadata.width || !metadata.height) {
      throw new APIError('The image has no readable dimensions.', 400)
    }
    if (metadata.width > MAX_IMAGE_EDGE || metadata.height > MAX_IMAGE_EDGE) {
      throw new APIError(
        `Images larger than ${MAX_IMAGE_EDGE}px on either edge are not accepted.`,
        400,
      )
    }
    switch (mime) {
      case 'image/jpeg':
        pipeline = pipeline.jpeg({ quality: 82, mozjpeg: true })
        break
      case 'image/png':
        pipeline = pipeline.png({ compressionLevel: 9 })
        break
      case 'image/webp':
        pipeline = pipeline.webp({ quality: 82 })
        break
      case 'image/avif':
        pipeline = pipeline.avif({ quality: 55 })
        break
      default:
        throw new APIError('Unsupported image type.', 400)
    }
    return await pipeline.toBuffer()
  } catch (error) {
    if (error instanceof APIError) throw error
    throw new APIError(
      'The image could not be processed. Upload a valid JPEG, PNG, WebP or AVIF file.',
      400,
    )
  }
}

/**
 * Sanitise the upload before Payload builds its file metadata and write list.
 * Payload captures the original buffer during `generateFileData`, which runs
 * before `beforeValidate`, so replacing the bytes later would store the
 * unsanitised file.
 */
const prepareUpload: CollectionBeforeOperationHook = async ({ req, operation }) => {
  if (!req.file || !['create', 'update', 'updateByID'].includes(operation)) return

  if (req.user && !(await admitUpload(uploadCounterPool(), Number(req.user.id)))) {
    throw new APIError('Upload limit reached. Try again next minute.', 429)
  }

  const input = Buffer.isBuffer(req.file.data) ? req.file.data : Buffer.from(req.file.data)
  if (input.length > MAX_VIDEO_BYTES) {
    throw new APIError('File is larger than the 25 MB upload limit.', 400)
  }

  const detected = detectMime(input)
  if (!detected || !ALLOWED_MIME_TYPES.has(detected)) {
    throw new APIError(
      'Unsupported file type. Upload JPEG, PNG, WebP, AVIF, PDF or MP4. SVG, HTML and other video containers are not accepted.',
      400,
    )
  }
  if (input.length > byteLimitFor(detected)) {
    throw new APIError(
      isVideo(detected)
        ? 'Video is larger than the 25 MB upload limit.'
        : 'File is larger than the 5 MB upload limit.',
      400,
    )
  }

  let stored = input
  let dimensions: { width?: number; height?: number } = {}
  if (detected.startsWith('image/')) {
    stored = await sanitiseImage(input, detected)
    if (stored.length > MAX_UPLOAD_BYTES) {
      throw new APIError('The processed image is larger than the 5 MB upload limit.', 400)
    }
    const metadata = await sharp(stored).metadata()
    dimensions = { width: metadata.width, height: metadata.height }
  }

  req.context.originalFilename = req.file.name
  req.context.uploadChecksum = createHash('sha256').update(stored).digest('hex')
  req.context.uploadWidth = dimensions.width
  req.context.uploadHeight = dimensions.height
  req.file.data = stored
  req.file.size = stored.length
  req.file.mimetype = detected
  req.file.name = randomUUID() + '.' + EXTENSIONS[detected]
}

const normaliseUpload: CollectionBeforeValidateHook = ({ data, req }) => {
  if (!req.file || !data) return data
  data.originalFilename = req.context.originalFilename ?? req.file.name
  if (typeof req.context.uploadChecksum === 'string') {
    data.checksum = req.context.uploadChecksum
  }
  if (typeof req.context.uploadWidth === 'number') data.width = req.context.uploadWidth
  if (typeof req.context.uploadHeight === 'number') data.height = req.context.uploadHeight
  data.processingStatus = 'ready'
  return data
}

const annotateStorage: CollectionBeforeChangeHook = ({ data, req, operation }) => {
  if (!data) return data
  const provider = env.S3_BUCKET ? 's3' : 'local'
  data.storageProvider = provider
  data.bucket = env.S3_BUCKET ?? 'local'
  const storedFilename = data.filename ?? req.file?.name
  if (storedFilename) {
    data.objectKey = provider === 's3' ? `media/${storedFilename}` : storedFilename
  }
  if (operation === 'create' && req.user) {
    data.uploadedBy = (req.user as { id: number | string }).id
  }
  if (data.consentStatus === 'approved' && data.visibility === 'public') {
    if (!data.approvedAt) data.approvedAt = new Date().toISOString()
    if (!data.approvedBy && req.user) data.approvedBy = (req.user as { id: number | string }).id
  }
  return data
}

/**
 * Video may only become public with an approved poster and a captions note.
 * Without a poster the browser must fetch video bytes to paint a frame, which
 * breaks the "zero video requests before play" rule; without captions the media
 * fails the accessibility policy.
 */
const requireVideoAccessibility: CollectionBeforeChangeHook = async ({
  data,
  originalDoc,
  req,
}) => {
  if (!data) return data
  const isVisible = data.visibility === 'public' && data.consentStatus === 'approved'
  if (!isVisible) return data
  if (originalDoc?.mimeType !== 'video/mp4' && !isVideo(req.file?.mimetype as string)) return data

  const poster = data.poster ?? originalDoc?.poster
  if (!poster) {
    throw new APIError('Add an approved poster image before making this video public.', 400)
  }
  const captionsNote = data.captionsNote ?? originalDoc?.captionsNote
  if (!captionsNote?.trim()) {
    throw new APIError(
      'Record where captions or a transcript are available before making this video public.',
      400,
    )
  }
  return data
}

export const Media: CollectionConfig = {
  slug: 'media',
  admin: {
    useAsTitle: 'filename',
    defaultColumns: [
      'filename',
      'alt',
      'consentStatus',
      'visibility',
      'processingStatus',
      'updatedAt',
    ],
    group: 'Content',
    description:
      'Uploads start private and unapproved. A publisher must approve consent and visibility before the file can be published.',
  },
  upload: {
    bulkUpload: true,
    staticDir: path.resolve(dirname, '../../media'),
    mimeTypes: [...ALLOWED_MIME_TYPES],
    imageSizes: [
      { name: 'thumbnail', width: 400, height: 400, position: 'centre' },
      { name: 'card', width: 800 },
      { name: 'hero', width: 1600 },
    ],
    adminThumbnail: 'thumbnail',
    focalPoint: true,
  },
  access: {
    read: publicReadMedia,
    create: canCreateMedia,
    update: updateMedia,
    delete: isAdmin,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
      admin: { description: 'Describe the image for screen-reader users. Required.' },
    },
    { name: 'caption', type: 'text' },
    { name: 'credit', type: 'text' },
    { name: 'copyright', type: 'text' },
    {
      name: 'consentStatus',
      access: { create: publisherOnlyField, update: publisherOnlyField },
      type: 'select',
      required: true,
      defaultValue: 'pending',
      options: [
        { label: 'Approved', value: 'approved' },
        { label: 'Pending', value: 'pending' },
        { label: 'Denied', value: 'denied' },
      ],
      index: true,
      admin: { description: 'Only approved media may be published.' },
    },
    {
      name: 'consentNotes',
      type: 'textarea',
      admin: { description: 'Who consented, for what, and where is the record kept?' },
    },
    {
      name: 'visibility',
      access: { create: publisherOnlyField, update: publisherOnlyField },
      type: 'select',
      required: true,
      defaultValue: 'private',
      options: [
        { label: 'Public', value: 'public' },
        { label: 'Private', value: 'private' },
      ],
      index: true,
    },
    {
      name: 'processingStatus',
      type: 'select',
      defaultValue: 'pending',
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Ready', value: 'ready' },
        { label: 'Failed', value: 'failed' },
      ],
      index: true,
      admin: { readOnly: true },
    },
    { name: 'academicYear', type: 'text', index: true },
    {
      name: 'poster',
      type: 'relationship',
      relationTo: 'media',
      admin: {
        description:
          'Required for video. An approved still shown before anyone plays the video, so no video bytes load on page view.',
      },
    },
    {
      name: 'durationSeconds',
      type: 'number',
      min: 0,
      admin: {
        description: 'Optional running time in seconds, shown next to the video.',
      },
    },
    {
      name: 'captionsNote',
      type: 'text',
      admin: {
        description:
          'Where the transcript or captions can be obtained. Required by the accessibility policy before publishing video.',
      },
    },
    { name: 'originalFilename', type: 'text', admin: { readOnly: true } },
    { name: 'checksum', type: 'text', admin: { readOnly: true } },
    {
      name: 'storageProvider',
      type: 'select',
      defaultValue: 'local',
      options: [
        { label: 'Local development disk', value: 'local' },
        { label: 'S3-compatible object storage', value: 's3' },
        { label: 'Neon object storage', value: 'neon' },
      ],
      admin: { readOnly: true },
    },
    { name: 'bucket', type: 'text', admin: { readOnly: true } },
    { name: 'objectKey', type: 'text', admin: { readOnly: true } },
    {
      name: 'approvedAt',
      type: 'date',
      admin: { readOnly: true, position: 'sidebar' },
    },
    {
      name: 'approvedBy',
      type: 'relationship',
      relationTo: 'users',
      admin: { readOnly: true, position: 'sidebar' },
    },
    {
      name: 'uploadedBy',
      type: 'relationship',
      relationTo: 'users',
      access: { update: () => false },
      admin: { readOnly: true },
    },
    legacySourceField,
  ],
  hooks: {
    beforeOperation: [prepareUpload],
    beforeValidate: [normaliseUpload],
    beforeChange: [annotateStorage, requireVideoAccessibility],
    afterChange: [revalidateMedia],
    beforeDelete: [preventReferencedMediaDelete],
    afterDelete: [revalidateDeletedMedia],
  },
  timestamps: true,
}
