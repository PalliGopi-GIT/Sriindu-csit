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
  const [added, setAdded] = useState(0)
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)

  const drainQueue = useCallback(async () => {
    if (running.current) return
    running.current = true
    let accepted = 0
    try {
      while (queue.current.length) {
        const batch = queue.current.splice(0, 30)
        const result = await addMediaToAlbum({ albumId, mediaIds: batch })
        if (!result.ok) {
          setMessage({ tone: 'error', text: result.error })
          break
        }
        accepted += result.added ?? 0
        setAdded((current) => current + (result.added ?? 0))
        if (result.added) {
          setMessage({
            tone: 'ok',
            text:
              result.added +
              ' uploaded file' +
              (result.added === 1 ? '' : 's') +
              ' added to this album.',
          })
        }
        router.refresh()
      }
    } finally {
      running.current = false
      if (accepted) router.refresh()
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
      <Uploader
        onUploaded={(mediaId) => enqueue(mediaId)}
        doneHref={'/staff/albums/' + albumId + '?step=2'}
        doneLabel="Refresh the album"
      />
      {added || message ? (
        <p
          className={'notice notice-' + (message?.tone ?? 'ok')}
          role={message?.tone === 'error' ? 'alert' : 'status'}
        >
          {message?.text ?? added + ' files added to this album.'}
        </p>
      ) : null}
      <AlbumPicker albumId={albumId} options={options} linkedIds={linkedIds} />
    </>
  )
}
