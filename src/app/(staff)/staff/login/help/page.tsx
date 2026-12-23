import Link from 'next/link'
export default function Help() {
  return (
    <main className="help-card">
      <h1>Password help</h1>
      <p>
        Contact the department’s technical administrator to reset your staff password. Email
        recovery is currently unavailable.
      </p>
      <Link prefetch={false} href="/staff/login">
        Back to sign in
      </Link>
    </main>
  )
}
