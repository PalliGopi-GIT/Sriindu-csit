/**
 * Browser-side upload preparation.
 *
 * The server re-checks and re-encodes every file; this pass exists so staff
 * uploads stay inside the 4.5 MB hosted request limit and so a phone photo does
 * not spend a minute travelling at full resolution. Orientation is applied
 * before resizing, and no metadata survives the canvas re-encode.
 */

const MAX_EDGE = 2560
// Vercel Functions accept 4.5 MB request bodies. Stay below that with room for
// the multipart envelope and the metadata fields.
const REQUEST_TARGET = 4 * 1024 * 1024

export type PreparedUpload = {
  blob: Blob
  name: string
  size: number
  type: string
  width?: number
  height?: number
}

const HEIC_TYPES = new Set([
  'image/heic',
  'image/heif',
  'image/heic-sequence',
  'image/heif-sequence',
])

let webpSupport: Promise<boolean> | null = null

function canEncodeWebp(): Promise<boolean> {
  if (webpSupport) return webpSupport
  webpSupport = new Promise((resolve) => {
    try {
      const canvas = document.createElement('canvas')
      canvas.width = 2
      canvas.height = 2
      canvas.toBlob((blob) => resolve(blob?.type === 'image/webp'), 'image/webp', 0.8)
    } catch {
      resolve(false)
    }
  })
  return webpSupport
}

function replaceExtension(name: string, extension: string): string {
  const dot = name.lastIndexOf('.')
  const stem = dot > 0 ? name.slice(0, dot) : name
  return stem + extension
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('The browser could not prepare this image.'))
      },
      type,
      quality,
    )
  })
}

async function prepareImage(file: File): Promise<PreparedUpload> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    try {
      bitmap = await createImageBitmap(file)
    } catch {
      throw new Error(
        'This photo could not be opened. HEIC photos must be converted to JPEG first; check the camera format setting or export the photo again.',
      )
    }
  }

  try {
    const webp = await canEncodeWebp()
    const outputType = webp ? 'image/webp' : 'image/jpeg'
    const extension = webp ? '.webp' : '.jpg'
    let scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
    let quality = 0.85

    for (let attempt = 0; attempt < 7; attempt++) {
      const width = Math.max(1, Math.round(bitmap.width * scale))
      const height = Math.max(1, Math.round(bitmap.height * scale))
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const context = canvas.getContext('2d')
      if (!context) throw new Error('The browser could not prepare this image.')
      if (!webp) {
        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, width, height)
      }
      context.drawImage(bitmap, 0, 0, width, height)
      const blob = await toBlob(canvas, outputType, quality)
      if (blob.size <= REQUEST_TARGET) {
        return {
          blob,
          name: replaceExtension(file.name, extension),
          size: blob.size,
          type: outputType,
          width,
          height,
        }
      }
      if (quality > 0.62) quality -= 0.12
      else scale *= 0.8
    }
  } finally {
    bitmap.close()
  }

  throw new Error(
    'This photo is still over 4 MB after resizing. Choose a smaller export and try again.',
  )
}

export async function prepareUpload(file: File): Promise<PreparedUpload> {
  const name = file.name || 'upload'
  if (HEIC_TYPES.has(file.type) || /\.(heic|heif)$/i.test(name)) {
    throw new Error(
      'HEIC photos cannot be read in this browser. In the phone camera settings choose "Most Compatible", or export the photo as JPEG, then try again.',
    )
  }
  if (file.type.startsWith('image/') || /\.(jpe?g|png|webp|avif)$/i.test(name)) {
    return prepareImage(file)
  }
  if (file.type === 'application/pdf' || /\.pdf$/i.test(name)) {
    if (file.size > REQUEST_TARGET) {
      throw new Error(
        'PDFs must be 4 MB or smaller through this screen. The server accepts up to 5 MB, but the hosted request limit is 4.5 MB.',
      )
    }
    return { blob: file, name, size: file.size, type: 'application/pdf' }
  }
  if (file.type === 'video/mp4' || /\.mp4$/i.test(name)) {
    if (file.size > REQUEST_TARGET) {
      throw new Error(
        'Video must be 4 MB or smaller through this screen. The server accepts up to 25 MB, but the hosted request limit is 4.5 MB; larger video needs the separate direct-to-storage work.',
      )
    }
    return { blob: file, name, size: file.size, type: 'video/mp4' }
  }
  throw new Error('Choose a JPEG, PNG, WebP, AVIF, PDF or MP4 file. HEIC must be converted to JPEG.')
}

export const uploadLimits = {
  image: REQUEST_TARGET,
  document: REQUEST_TARGET,
  video: REQUEST_TARGET,
  maxEdge: MAX_EDGE,
}
