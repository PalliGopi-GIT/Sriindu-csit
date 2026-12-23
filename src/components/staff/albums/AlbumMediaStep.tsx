'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useRef, useState } from 'react'

import { Uploader } from '@/components/staff/media/Uploader'
import { addMediaToAlbum } from './album-actions'
import { AlbumPicker } from './AlbumPicker'
import type { MediaOption } from './album-types'

/**
 * Step 2 of the album wizard. Uploads go straight into this album after the
 * server confirms each file, one batch at a time, so two completed uploads can
 * never overwrite each other's array. The library picker below handles files
 * that were uploaded earlier.
 */
export function AlbumMediaStep({
  albumId,
  options,
  linkedIds,
}: {
  albumId: number
  options: MediaOption[]
  linkedIds: number[]
}) {
  const router = useRouter()
  const queue = useRef<number[]>([])
  const running = useRef(false)
  const [count, setCount] = useState(linkedIds.length)
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)

  // A server refresh may arrive with the new count. Show the higher value so a
  // slow refresh can never make just-uploaded files appear to vanish again.
  const shownCount = Math.max(count, linkedIds.length)

  const drainQueue = useCallback(async () => {
    if (running.current) return
    running.current = true
    try {
      while (queue.current.length) {
        const batch = queue.current.splice(0, 30)
        const result = await addMediaToAlbum({ albumId, mediaIds: batch })
        if (!result.ok) {
          setMessage({ tone: 'error', text: result.error })
          break
        }
        setCount((current) => current + (result.added ?? 0))
        setMessage({
          tone: 'ok',
          text:
            result.message ??
            (result.added ?? 0) +
              ' uploaded file' +
              ((result.added ?? 0) === 1 ? '' : 's') +
              ' added to this album.',
        })
        router.refresh()
      }
    } finally {
      running.current = false
    }
  }, [albumId, router])

  const enqueue = useCallback(
    (mediaId: number) => {
      queue.current.push(mediaId)
      void drainQueue()
    },
    [drainQueue],
  )

  return (
    <>
      <p className="muted">
        {shownCount} file{shownCount === 1 ? '' : 's'} in this album. New uploads are added
        automatically. Files stay private and consent-pending until a publisher approves them.
      </p>
      <Uploader
        onUploaded={(mediaId) => enqueue(mediaId)}
        doneHref={'/staff/albums/' + albumId + '?step=2'}
        doneLabel="Refresh the album"
      />
      {message ? (
        <p
          className={'notice notice-' + message.tone}
          role={message.tone === 'error' ? 'alert' : 'status'}
        >
          {message.text}
        </p>
      ) : null}
      <AlbumPicker albumId={albumId} options={options} linkedIds={linkedIds} />
    </>
  )
}
