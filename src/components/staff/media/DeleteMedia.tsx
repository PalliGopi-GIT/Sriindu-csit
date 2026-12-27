'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import { deleteMedia } from '../actions'

export function DeleteMedia({ id, alt }: { id: number; alt: string }) {
  const router = useRouter()
  const [confirming, setConfirming] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function remove() {
    setMessage(null)
    startTransition(async () => {
      const result = await deleteMedia({ id })
      if (result.ok) {
        router.push('/staff/media')
        router.refresh()
      } else {
        setMessage(result.error)
        setConfirming(false)
      }
    })
  }

  return (
    <section className="panel danger-zone">
      <h2>Permanent deletion</h2>
      <p className="muted">
        Deleting removes the file and its stored variants. It is refused while any faculty profile,
        album, event, resource or other record still uses the file. Archive the record or replace
        the reference first.
      </p>
      {message ? (
        <p className="notice notice-error" role="alert">
          {message}
        </p>
      ) : null}
      {confirming ? (
        <div className="notice notice-error" role="alert">
          <p>
            Permanently delete <strong>{alt}</strong>? This cannot be undone.
          </p>
          <div className="actions">
            <button type="button" className="danger" onClick={remove} disabled={pending}>
              {pending ? 'Deleting…' : 'Yes, delete permanently'}
            </button>
            <button type="button" className="secondary" onClick={() => setConfirming(false)}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="secondary" onClick={() => setConfirming(true)}>
          Delete this file
        </button>
      )}
    </section>
  )
}
