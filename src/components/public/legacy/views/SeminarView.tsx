/* AUTO-GENERATED from legacy/index.html by scripts/parity/build-legacy-views.mjs.
   The markup, class names and copy mirror the legacy view exactly so the
   public site keeps its original presentation. Regenerate with
   `npm run parity:views`; do not hand-edit. */
export function SeminarView() {
  return (
    <div id="seminar-page" className="page-view active-page">
        <section className="infra-section">
          <div className="infra-title">
            <h1>Auditorium & Seminar Halls</h1>
            <p>State-of-the-art auditorium and departmental seminar halls hosting international conferences, guest lectures,
              hackathons, and technical symposiums.</p>
          </div>
    
          <div className="gallery-carousel-container medium-carousel">
            <div className="gallery-slider medium-slider" id="semSlider">
              <img src="/Assets/Laboratories/Seminar Hall1.JPG" className="sem-slide active" alt="Seminar Hall Stage"
                loading="lazy" />
              <img src="/Assets/Laboratories/Seminar Hall2.JPG" className="sem-slide" alt="Auditorium Seating" loading="lazy" />
              <img src="/Assets/Laboratories/Seminar Hall3.JPG" className="sem-slide" alt="Presentation Screen" loading="lazy" />
              <img src="/Assets/Laboratories/Seminar Hall4.JPG" className="sem-slide" alt="Conference Facility" loading="lazy" />
            </div>
            <button className="gallery-arrow-btn left-arrow" id="semPrev" aria-label="Previous Seminar Slide"><i
                className="fa-solid fa-arrow-left"></i></button>
            <button className="gallery-arrow-btn right-arrow" id="semNext" aria-label="Next Seminar Slide"><i
                className="fa-solid fa-arrow-right"></i></button>
          </div>
    
          <div className="infra-specs-grid">
            <div className="spec-card-box">
              <div className="spec-header" style={{ color: 'var(--primary)' }}><i className="fa-solid fa-users"></i>
                <h3>Capacity</h3>
              </div>
              <ul className="spec-list-items">
                <li>500+ seat fully air-conditioned main auditorium</li>
                <li>120+ seat dedicated CSIT Department seminar hall</li>
              </ul>
            </div>
    
            <div className="spec-card-box">
              <div className="spec-header" style={{ color: 'var(--accent-emerald)' }}><i className="fa-solid fa-volume-high"></i>
                <h3>Audio & Visuals</h3>
              </div>
              <ul className="spec-list-items">
                <li>JBL professional surround sound with wireless lapel microphones</li>
                <li>Ultra-high lumen Laser Projectors with 4K HDMI presentation matrix</li>
              </ul>
            </div>
    
            <div className="spec-card-box">
              <div className="spec-header" style={{ color: 'var(--accent-amber)' }}><i className="fa-solid fa-video"></i>
                <h3>Live Streaming</h3>
              </div>
              <ul className="spec-list-items">
                <li>High-definition PTZ cameras for live webinar broadcasting</li>
                <li>Dedicated low-latency streaming pipeline for virtual keynotes</li>
              </ul>
            </div>
          </div>
        </section>
      </div>
  )
}
