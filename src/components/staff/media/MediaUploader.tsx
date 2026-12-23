'use client'

import { useRouter } from 'next/navigation'
import { startTransition, useEffect, useRef } from 'react'

import { Uploader } from './Uploader'

/**
 * The media library uploads in place. Refresh the list shortly after the last
 * accepted file so new rows appear without a manual page reload.
 */
export function MediaUploader() {
  const router = useRouter()
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  function refreshSoon() {
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      timer.current = null
      // A router refresh from a timer is not an event handler; marking it as a
      // transition lets React apply the new server payload to the page.
      startTransition(() => router.refresh())
    }, 900)
  }

  return (
    <Uploader
      onUploaded={refreshSoon}
      onDone={() => router.refresh()}
      doneLabel="Refresh the list"
    />
  )
}
