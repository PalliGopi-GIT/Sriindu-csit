/* AUTO-GENERATED from legacy/index.html by scripts/parity/build-legacy-views.mjs.
   The markup, class names and copy mirror the legacy view exactly so the
   public site keeps its original presentation. Regenerate with
   `npm run parity:views`; do not hand-edit. */
import type { ReactNode } from 'react'

export function NonTeachingView({ slots }: { slots?: ReactNode[] }) {
  return (
    <div id="non-teaching-page" className="page-view active-page">
        <section className="faculty-hero">
          <h1>Technical & Laboratory Support Staff</h1>
          <p>Our dedicated technical and laboratory support team ensuring seamless computing operations and lab hardware
            upkeep.</p>
        </section>
    
        <section className="faculty-section" id="programmers">
          <div className="faculty-heading">
            <h2><i className="fa-solid fa-users-gear"></i> Technical Staff (CSIT)</h2>
            <div className="line"></div>
          </div>
    
          <div className="faculty-grid">{slots ? slots[0] : <>
            <div className="faculty-card">
              <div className="faculty-img-box">
                <div className="faculty-avatar-placeholder">YP</div>
              </div>
              <h3>Yedulla Priyanka</h3>
              <p className="qualification">Staff ID: INDU2244</p>
              <span className="designation-badge">Lab Programmer & Technical Assistant</span>
              <div className="faculty-details">
                <p><strong>Role:</strong> Laboratory Operations & System Admin</p>
                <a href="mailto:sriinduoffice@gmail.com"><i className="fa-solid fa-envelope"></i> sriinduoffice@gmail.com</a>
              </div>
            </div>
          </>}</div>
        </section>
      </div>
  )
}
