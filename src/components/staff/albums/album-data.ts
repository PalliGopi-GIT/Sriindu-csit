import 'server-only'

import type { Payload } from 'payload'

import type { User } from '@/payload-types'
import type { GalleryAlbum, Media } from '@/payload-types'
import { canPublish } from '@/lib/roles'
import { staffMediaSrc } from '@/components/staff/media/format'
import {
  albumReadiness,
  idOf,
  type AlbumPhoto,
  type AlbumVideoEntry,
  type MediaOption,
} from './album-types'

type AlbumInput = Pick<GalleryAlbum, 'title' | 'items' | 'videos' | 'cover' | 'externalAlbumUrl'>

export type AlbumMediaBundle = {
  photos: AlbumPhoto[]
  videos: AlbumVideoEntry[]
  mediaById: Map<number, Media>
  readiness: ReturnType<typeof albumReadiness>
  pendingMedia: Media[]
}

/**
 * Load every media record an album points at, map it into the flat shapes the
 * wizard uses, and calculate the same readiness rules the submit and publish
 * actions enforce. One request for media keeps the step fast.
 */
export async function loadAlbumMedia(
  payload: Payload,
  user: User,
  album: AlbumInput,
): Promise<AlbumMediaBundle> {
  const posterIds = new Set<number>()
  for (const entry of album.videos ?? []) {
    const video = typeof entry.video === 'object' ? entry.video : null
    const posterId = idOf(video?.poster)
    if (posterId) posterIds.add(posterId)
  }

  const ids = new Set<number>()
  for (const entry of album.items ?? []) {
    const id = idOf(entry.image)
    if (id) ids.add(id)
  }
  for (const entry of album.videos ?? []) {
    const id = idOf(entry.video)
    if (id) ids.add(id)
  }
  const coverId = idOf(album.cover)
  if (coverId) ids.add(coverId)
  for (const id of posterIds) ids.add(id)

  const mediaById = new Map<number, Media>()
  if (ids.size) {
    const found = await payload.find({
      collection: 'media',
      where: { id: { in: [...ids] } },
      limit: ids.size,
      depth: 0,
      pagination: false,
      user,
      overrideAccess: false,
    })
    for (const media of found.docs as Media[]) mediaById.set(media.id, media)
  }

  const publisher = canPublish(user)
  const photos: AlbumPhoto[] = [...(album.items ?? [])]
    .map((entry) => {
      const mediaId = idOf(entry.image)
      if (!mediaId) return null
      const media = mediaById.get(mediaId)
      return {
        itemId: entry.id ?? null,
        mediaId,
        alt: media?.alt ?? '',
        caption: entry.caption ?? '',
        credit: entry.credit ?? '',
        order: entry.order ?? 0,
        consentNotes: media?.consentNotes ?? '',
        consentStatus: media?.consentStatus ?? 'pending',
        visibility: media?.visibility ?? 'private',
        mimeType: media?.mimeType ?? null,
        thumb: staffMediaSrc(media, 'thumbnail'),
        width: media?.width ?? null,
        height: media?.height ?? null,
        canEditMedia:
          publisher ||
          Boolean(media && media.visibility === 'private' && idOf(media.uploadedBy) === user.id),
      } satisfies AlbumPhoto
    })
    .filter((entry): entry is AlbumPhoto => entry !== null)
    .sort((left, right) => left.order - right.order)
    .map((photo, index) => ({ ...photo, order: index }))

  const videos: AlbumVideoEntry[] = [...(album.videos ?? [])]
    .map((entry) => {
      const mediaId = idOf(entry.video)
      if (!mediaId) return null
      const media = mediaById.get(mediaId)
      const posterId = idOf(media?.poster)
      const poster = posterId ? mediaById.get(posterId) : null
      return {
        itemId: entry.id ?? null,
        mediaId,
        title: entry.title ?? '',
        caption: entry.caption ?? '',
        order: entry.order ?? 0,
        alt: media?.alt ?? '',
        captionsNote: media?.captionsNote ?? '',
        consentNotes: media?.consentNotes ?? '',
        posterId,
        posterThumb: staffMediaSrc(poster, 'thumbnail'),
        posterApproved: Boolean(
          poster && poster.consentStatus === 'approved' && poster.visibility === 'public',
        ),
        consentStatus: media?.consentStatus ?? 'pending',
        visibility: media?.visibility ?? 'private',
        mimeType: media?.mimeType ?? null,
        canEditMedia:
          publisher ||
          Boolean(media && media.visibility === 'private' && idOf(media.uploadedBy) === user.id),
      } satisfies AlbumVideoEntry
    })
    .filter((entry): entry is AlbumVideoEntry => entry !== null)
    .sort((left, right) => left.order - right.order)
    .map((video, index) => ({ ...video, order: index }))

  const readiness = albumReadiness({
    title: album.title,
    externalAlbumUrl: album.externalAlbumUrl ?? '',
    photos,
    videos,
    coverId: coverId ?? null,
  })
  const referenced = new Set<number>([
    ...photos.map((photo) => photo.mediaId),
    ...videos.map((video) => video.mediaId),
    ...videos.map((video) => video.posterId).filter((id): id is number => id !== null),
  ])
  const pendingMedia = [...mediaById.values()].filter(
    (media) =>
      referenced.has(media.id) &&
      (media.consentStatus !== 'approved' || media.visibility !== 'public'),
  )

  return { photos, videos, mediaById, readiness, pendingMedia }
}

/** Media the picker can offer: images and video only, newest first. */
export async function loadMediaOptions(
  payload: Payload,
  user: User,
  limit = 160,
): Promise<MediaOption[]> {
  const result = await payload.find({
    collection: 'media',
    where: {
      or: [{ mimeType: { like: 'image/' } }, { mimeType: { like: 'video/' } }],
    },
    limit,
    depth: 0,
    sort: '-createdAt',
    user,
    overrideAccess: false,
  })
  return (result.docs as Media[]).map((media) => ({
    id: media.id,
    alt: media.alt,
    mimeType: media.mimeType ?? null,
    consentStatus: media.consentStatus,
    visibility: media.visibility,
    thumb: staffMediaSrc(media, 'thumbnail'),
  }))
}

/** Approved public images that may be used as a video poster. */
export async function loadPosterOptions(
  payload: Payload,
  user: User,
  limit = 100,
): Promise<MediaOption[]> {
  const result = await payload.find({
    collection: 'media',
    where: {
      and: [
        { mimeType: { like: 'image/' } },
        { consentStatus: { equals: 'approved' } },
        { visibility: { equals: 'public' } },
      ],
    },
    limit,
    depth: 0,
    sort: 'alt',
    user,
    overrideAccess: false,
  })
  return (result.docs as Media[]).map((media) => ({
    id: media.id,
    alt: media.alt,
    mimeType: media.mimeType ?? null,
    consentStatus: media.consentStatus,
    visibility: media.visibility,
    thumb: staffMediaSrc(media, 'thumbnail'),
  }))
}
