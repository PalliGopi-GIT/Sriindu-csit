import Link from 'next/link'
import Image from 'next/image'
import { redirect } from 'next/navigation'
import { session } from '@/components/staff/session'
import { SignIn } from '@/components/staff/SignIn'

export default async function Login() {
  if (await session()) redirect('/staff')
  return (
    <main className="login-page">
      <aside className="campus-panel">
        <Image
          src="/staff/main-block.webp"
          alt="Sri Indu main campus building"
          width={1100}
          height={620}
          priority
          unoptimized
        />
        <div>
          <strong>Sri Indu College of Engineering &amp; Technology</strong>
          <p>Department of Computer Science &amp; Information Technology</p>
        </div>
      </aside>
      <section className="login-side">
        <div className="login-form">
          <Image
            src="/staff/emblem.webp"
            alt="Sri Indu College"
            width={56}
            height={56}
            unoptimized
          />
          <h1>Staff sign in</h1>
          <p className="muted">Use your invited department account.</p>
          <SignIn />
          <Link prefetch={false} className="back" href="/">
            ← Back to department website
          </Link>
        </div>
      </section>
    </main>
  )
}
