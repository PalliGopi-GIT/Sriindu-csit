/* AUTO-GENERATED from legacy/index.html by scripts/parity/build-legacy-views.mjs.
   The markup, class names and copy mirror the legacy view exactly so the
   public site keeps its original presentation. Regenerate with
   `npm run parity:views`; do not hand-edit. */
export function ClassroomsView() {
  return (
    <div id="classrooms-page" className="page-view active-page">
        <section className="infra-section">
          <div className="infra-title">
            <h1>Classrooms & Smart Learning Spaces</h1>
            <p>Acoustically designed, ergonomically furnished smart lecture halls equipped with modern interactive
              projection technology.</p>
          </div>
    
          <div className="gallery-carousel-container medium-carousel">
            <div className="gallery-slider medium-slider" id="classSlider">
              <img src="/Assets/Laboratories/Class Room1.JPG" className="class-slide active" alt="Smart Lecture Hall 1"
                loading="lazy" />
              <img src="/Assets/Laboratories/Class Room2.JPG" className="class-slide" alt="Smart Lecture Hall 2" loading="lazy" />
              <img src="/Assets/Laboratories/Class Room3.jpg" className="class-slide" alt="Interactive Display Classroom"
                loading="lazy" />
              <img src="/Assets/Laboratories/Class Room4.JPG" className="class-slide" alt="Seminar Classroom" loading="lazy" />
            </div>
            <button className="gallery-arrow-btn left-arrow" id="classPrev" aria-label="Previous Classroom"><i
                className="fa-solid fa-arrow-left"></i></button>
            <button className="gallery-arrow-btn right-arrow" id="classNext" aria-label="Next Classroom"><i
                className="fa-solid fa-arrow-right"></i></button>
          </div>
    
          <div className="infra-specs-grid">
            <div className="spec-card-box">
              <div className="spec-header" style={{ color: 'var(--primary)' }}><i className="fa-solid fa-chalkboard"></i>
                <h3>Smart Projection</h3>
              </div>
              <ul className="spec-list-items">
                <li>High-resolution digital interactive projectors in every lecture hall</li>
                <li>Motorized projection screens with wide-angle visibility</li>
              </ul>
            </div>
    
            <div className="spec-card-box">
              <div className="spec-header" style={{ color: 'var(--accent-emerald)' }}><i className="fa-solid fa-wifi"></i>
                <h3>Campus Connectivity</h3>
              </div>
              <ul className="spec-list-items">
                <li>Campus-wide Wi-Fi 6 wireless access points for digital learning</li>
                <li>Hybrid teaching capabilities with high-fidelity audio capture</li>
              </ul>
            </div>
    
            <div className="spec-card-box">
              <div className="spec-header" style={{ color: 'var(--accent-amber)' }}><i className="fa-solid fa-chair"></i>
                <h3>Ergonomics</h3>
              </div>
              <ul className="spec-list-items">
                <li>Tiered seating configuration ensuring unobstructed sightlines</li>
                <li>Natural light optimization and acoustic wall dampening</li>
              </ul>
            </div>
          </div>
        </section>
      </div>
  )
}
