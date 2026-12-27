'use client'

export default function SettingsError({ reset }: { reset: () => void }) {
  return (
    <main className="desk">
      <h1>Settings unavailable</h1>
      <p role="alert">
        Site settings could not be loaded. Try again, or report the problem to a technical
        administrator.
      </p>
      <button onClick={reset}>Try again</button>
    </main>
  )
}
