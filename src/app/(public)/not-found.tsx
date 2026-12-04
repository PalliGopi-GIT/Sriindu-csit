import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center">
      <p className="text-brand-700 text-sm font-semibold tracking-wide uppercase">404</p>
      <h1 className="mt-2 text-3xl font-bold">Page not found</h1>
      <p className="text-ink-muted mt-3">
        The page you asked for does not exist, or it has not been published.
      </p>
      <p className="mt-6">
        <Link
          href="/"
          className="bg-brand-600 hover:bg-brand-700 rounded-lg px-5 py-3 text-sm font-semibold text-white"
        >
          Go to the homepage
        </Link>
      </p>
    </div>
  )
}
