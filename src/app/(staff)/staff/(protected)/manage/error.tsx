'use client'

export default function ManagementError({ reset }: { reset: () => void }) {
  return (
    <main className="desk">
      <h1>Records unavailable</h1>
      <p role="alert">The records could not be loaded.</p>
      <button onClick={reset}>Try again</button>
    </main>
  )
}
