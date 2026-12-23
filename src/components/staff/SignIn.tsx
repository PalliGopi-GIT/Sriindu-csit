'use client'

import Link from 'next/link'

import { useState, type FormEvent } from 'react'

export function SignIn() {
  const [visible, show] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const data = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/users/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: data.get('email'), password: data.get('password') }),
      })
      if (response.ok) {
        window.location.replace('/staff')
        return
      }
      const body = (await response.json().catch(() => null)) as {
        message?: unknown
        errors?: Array<{ message?: unknown }>
      } | null
      const message = [body?.message, body?.errors?.[0]?.message].find(
        (value): value is string => typeof value === 'string',
      )
      const locked =
        response.status === 423 ||
        response.status === 429 ||
        (response.status === 401 && /locked/i.test(message ?? ''))
      setError(
        locked
          ? 'Sign-in is temporarily locked. Try again in ten minutes.'
          : response.status === 403
            ? 'Access is unavailable. Contact your technical administrator.'
            : response.status >= 500
              ? 'Sign-in is unavailable. Please try again.'
              : 'Sign-in failed. Check your email and password or contact your administrator.',
      )
    } catch {
      setError('Connection interrupted. Check your connection and try again.')
    }
    setBusy(false)
  }
  return (
    <form onSubmit={submit}>
      <label htmlFor="staff-email">Email address</label>
      <input autoComplete="username" id="staff-email" type="email" name="email" required />
      <label htmlFor="staff-password">Password</label>
      <div className="password-line">
        <input
          autoComplete="current-password"
          id="staff-password"
          type={visible ? 'text' : 'password'}
          name="password"
          required
        />
        <button type="button" aria-pressed={visible} onClick={() => show(!visible)}>
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
      <Link prefetch={false} href="/staff/login/help" className="help-link">
        Forgot password?
      </Link>
      {error && (
        <p role="alert" className="sign-in-error">
          {error}
        </p>
      )}
      <button className="primary sign-in" disabled={busy}>
        {busy ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  )
}
