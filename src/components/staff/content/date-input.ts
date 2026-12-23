/**
 * Pure date helpers shared by staff portal forms and their server components.
 *
 * This module has no `'use client'` or `'use server'` directive: it must be
 * importable from both, because the page renders the initial value on the
 * server and the form edits it on the client. Exports from a `'use client'`
 * module are client references and cannot be called during server rendering.
 */

/** `datetime-local` value for a stored timestamp, in the viewer's timezone. */
export function toLocalInput(value: string | null | undefined): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const offset = date.getTime() - date.getTimezoneOffset() * 60000
  return new Date(offset).toISOString().slice(0, 16)
}

/** `date` input value for a stored timestamp. */
export function toDateInput(value: string | null | undefined): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 10)
}
