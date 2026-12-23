'use client'
import { useState } from 'react'
export function SignOut() {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  return (
    <>
      <button
        className="quiet"
        disabled={busy}
        onClick={async () => {
          setBusy(true)
          setFailed(false)
          try {
            const r = await fetch('/api/users/logout', {
              method: 'POST',
              credentials: 'same-origin',
            })
            if (!r.ok && r.status !== 401) throw Error()
            window.location.replace('/staff/login')
          } catch {
            setFailed(true)
            setBusy(false)
          }
        }}
      >
        {busy ? 'Signing out…' : 'Sign out'}
      </button>
      {failed && <span role="alert">Sign-out failed. Try again.</span>}
    </>
  )
}
