'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { useUnsavedWarning } from '@/components/staff/albums/use-unsaved-warning'
import type { MediaOption } from '@/components/staff/albums/album-types'
import {
  publishMyProfile,
  saveMyProfile,
  submitMyProfile,
  type ProfileValues,
} from './profile-actions'
import type { WorkflowStatus } from '@/lib/workflow'

export function ProfileForm({
  profileId,
  updatedAt,
  status,
  verificationStatus,
  publisher,
  initial,
  photos,
}: {
  profileId: number
  updatedAt: string
  status: WorkflowStatus
  verificationStatus: string
  publisher: boolean
  initial: ProfileValues
  photos: MediaOption[]
}) {
  const router = useRouter()
  const [values, setValues] = useState({
    ...initial,
    // Keep the inputs controlled: a date input cannot hold null and a select
    // cannot resolve a null value.
    joinedOn: initial.joinedOn ?? '',
  })
  const [saved, setSaved] = useState(initial)
  const [currentUpdatedAt, setCurrentUpdatedAt] = useState(updatedAt)
  const [currentStatus, setCurrentStatus] = useState<WorkflowStatus>(status)
  const [dirty, setDirty] = useState(false)
  const [pending, setPending] = useState(false)
  const [verified, setVerified] = useState(verificationStatus === 'verified')
  const [revisionPending, setRevisionPending] = useState(false)
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)

  useUnsavedWarning(dirty)

  function set<K extends keyof ProfileValues>(key: K, value: ProfileValues[K]) {
    setValues((current) => ({ ...current, [key]: value }))
    setDirty(true)
    setMessage(null)
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setPending(true)
    setMessage(null)
    try {
      const result = await saveMyProfile({
        id: profileId,
        updatedAt: currentUpdatedAt,
        values: {
          name: values.name,
          designation: values.designation,
          qualifications: values.qualifications,
          specialization: values.specialization,
          bio: values.bio,
          joinedOn: values.joinedOn,
          photo: values.photo,
        },
      })
      if (!result.ok) {
        setMessage({ tone: 'error', text: result.error })
        return
      }
      if (result.updatedAt) setCurrentUpdatedAt(result.updatedAt)
      setSaved(values)
      setDirty(false)
      if (currentStatus === 'published') setRevisionPending(true)
      setMessage({ tone: 'ok', text: result.message ?? 'Profile draft saved.' })
      router.refresh()
    } finally {
      setPending(false)
    }
  }

  async function submitForReview() {
    setPending(true)
    setMessage(null)
    try {
      const result = await submitMyProfile({ id: profileId, updatedAt: currentUpdatedAt })
      if (!result.ok) {
        setMessage({ tone: 'error', text: result.error })
        return
      }
      if (result.updatedAt) setCurrentUpdatedAt(result.updatedAt)
      if (result.status) setCurrentStatus(result.status as WorkflowStatus)
      setRevisionPending(false)
      setMessage({ tone: 'ok', text: result.message ?? 'Sent for approval.' })
      router.refresh()
    } finally {
      setPending(false)
    }
  }

  async function publish() {
    if (!verified) {
      setMessage({
        tone: 'error',
        text: 'Confirm that the qualifications and designation have been verified before publishing.',
      })
      return
    }
    if (
      !window.confirm(
        'Publish this profile? The public faculty page changes immediately for every visitor.',
      )
    ) {
      return
    }
    setPending(true)
    setMessage(null)
    try {
      const result = await publishMyProfile({
        id: profileId,
        updatedAt: currentUpdatedAt,
        markVerified: verificationStatus !== 'verified' && verified,
      })
      if (!result.ok) {
        setMessage({ tone: 'error', text: result.error })
        return
      }
      if (result.updatedAt) setCurrentUpdatedAt(result.updatedAt)
      if (result.status) setCurrentStatus(result.status as WorkflowStatus)
      setMessage({ tone: 'ok', text: result.message ?? 'Published.' })
      router.refresh()
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="notice-form" onSubmit={submit} noValidate>
      {message ? (
        <p
          className={'notice notice-' + message.tone}
          role={message.tone === 'error' ? 'alert' : 'status'}
        >
          {message.text}
        </p>
      ) : null}

      <div className="form-grid">
        <label className="field field-wide">
          <span>Full name</span>
          <input
            value={values.name}
            onChange={(event) => set('name', event.target.value)}
            maxLength={160}
            required
          />
          <small>As it should appear on the public faculty page.</small>
        </label>

        <label className="field">
          <span>Designation</span>
          <input
            value={values.designation}
            onChange={(event) => set('designation', event.target.value)}
            maxLength={160}
            required
          />
        </label>

        <label className="field">
          <span>Joined on</span>
          <input
            type="date"
            value={values.joinedOn}
            onChange={(event) => set('joinedOn', event.target.value)}
          />
          <small>Only when an official source states the date.</small>
        </label>

        <label className="field field-wide">
          <span>Qualifications</span>
          <input
            value={values.qualifications}
            onChange={(event) => set('qualifications', event.target.value)}
            maxLength={300}
          />
          <small>Record only qualifications that have been verified.</small>
        </label>

        <label className="field field-wide">
          <span>Specialisation</span>
          <input
            value={values.specialization}
            onChange={(event) => set('specialization', event.target.value)}
            maxLength={300}
          />
        </label>

        <label className="field field-wide">
          <span>Biography</span>
          <textarea
            value={values.bio}
            onChange={(event) => set('bio', event.target.value)}
            rows={6}
            maxLength={2000}
          />
        </label>

        <label className="field">
          <span>Profile photo</span>
          <select
            value={values.photo ?? ''}
            onChange={(event) =>
              set('photo', event.target.value ? Number(event.target.value) : null)
            }
          >
            <option value="">No photo</option>
            {photos.map((media) => (
              <option key={media.id} value={media.id}>
                {media.alt}
              </option>
            ))}
          </select>
          <small>Only approved, public photos can appear on the public page.</small>
        </label>

        <div className="field">
          <span>Verification</span>
          <p className="slug-box">
            {verified ? 'Verified source on file' : 'Pending publisher verification'}
          </p>
          <small>
            Only a publisher can confirm that the qualifications and designation come from an
            official source.
          </small>
        </div>
      </div>

      <div className="actions">
        <button type="submit" className="primary" disabled={pending}>
          {pending ? 'Saving...' : 'Save profile draft'}
        </button>
        <button
          type="button"
          className="secondary"
          disabled={pending || !dirty}
          onClick={() => {
            setValues(saved)
            setDirty(false)
            setMessage(null)
          }}
        >
          Discard unsaved changes
        </button>
        {currentStatus === 'draft' ||
        currentStatus === 'rejected' ||
        (currentStatus === 'published' && revisionPending) ? (
          <button
            type="button"
            className="secondary"
            disabled={pending || dirty}
            onClick={() => void submitForReview()}
          >
            Send for approval
          </button>
        ) : null}
        {publisher && currentStatus !== 'published' ? (
          <button
            type="button"
            className="primary"
            disabled={pending}
            onClick={() => void publish()}
          >
            {pending ? 'Working...' : 'Approve and publish'}
          </button>
        ) : null}
      </div>

      {publisher && verificationStatus !== 'verified' ? (
        <label className="check-field">
          <input
            type="checkbox"
            checked={verified}
            onChange={(event) => setVerified(event.target.checked)}
          />
          <span>
            I have checked the official source and confirm this profile may be verified and
            published.
          </span>
        </label>
      ) : null}

      {dirty ? <p className="muted">Save your changes before changing the status.</p> : null}
    </form>
  )
}
