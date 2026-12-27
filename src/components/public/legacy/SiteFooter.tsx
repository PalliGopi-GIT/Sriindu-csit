import Link from 'next/link'

/** Footer ported from legacy/index.html, unchanged apart from real routes. */
export function SiteFooter() {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/Assets/Campus/Sri indu logo.png" className="logo" alt="Sri Indu Logo" />
          <h2>Department of CSIT</h2>
          <p>
            Sri Indu College of Engineering and Technology (Autonomous). Committed to fostering
            academic distinction, cutting-edge research, and top global career placement.
          </p>
        </div>

        <div className="footer-box">
          <h3>Academics</h3>
          <Link href="/objectives">Objectives &amp; Vision</Link>
          <Link href="/academics/calendar">Academic Calendar</Link>
          <Link href="/resources">Notes &amp; Q-Banks</Link>
        </div>

        <div className="footer-box">
          <h3>Infrastructure</h3>
          <Link href="/infrastructure/laboratories">Computing Labs</Link>
          <Link href="/infrastructure/classrooms">Smart Classrooms</Link>
          <Link href="/infrastructure/library">Central Library</Link>
          <Link href="/infrastructure/seminar-hall">Auditorium</Link>
        </div>

        <div className="footer-box">
          <h3>Faculty &amp; Staff</h3>
          <Link href="/faculty">Teaching Faculty</Link>
          <Link href="/faculty/technical-staff">Technical Support</Link>
          <Link href="/contact">Office Directory</Link>
        </div>

        <div className="footer-box">
          <h3>Career Core</h3>
          <Link href="/placement-guide">Placement Guide</Link>
          <Link href="/placements">Placement Records</Link>
          <Link href="/gallery">Campus Gallery</Link>
          <Link href="/contact">Contact Us</Link>
        </div>
      </div>

      <div className="footer-bottom">
        <div>
          © 2026 Department of Computer Science &amp; Information Technology, Sri Indu College of
          Engineering and Technology. All rights reserved.
        </div>
        <div>
          EAPCET / ICET Code: <strong>INDU</strong> | Autonomous Institution
        </div>
      </div>
    </footer>
  )
}
