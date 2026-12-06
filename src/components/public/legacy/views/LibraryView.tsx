/* AUTO-GENERATED from legacy/index.html by scripts/parity/build-legacy-views.mjs.
   The markup, class names and copy mirror the legacy view exactly so the
   public site keeps its original presentation. Regenerate with
   `npm run parity:views`; do not hand-edit. */
export function LibraryView() {
  return (
    <div id="library-page" className="page-view active-page">
        <section className="infra-section">
          <div className="infra-title">
            <h1>Central Library & Knowledge Center</h1>
            <p>A sprawling 2,500 sq. meter digital and physical knowledge repository spanning three floors with extensive
              IEEE, Springer, and ACM digital library access.</p>
          </div>
    
          <div className="gallery-carousel-container medium-carousel">
            <div className="gallery-slider medium-slider" id="libSlider">
              <img src="/Assets/Laboratories/Library1.JPG" className="lib-slide active" alt="Central Library Entrance"
                loading="lazy" />
              <img src="/Assets/Laboratories/Library2.JPG" className="lib-slide" alt="Library Reading Hall" loading="lazy" />
              <img src="/Assets/Laboratories/Library3.jpg" className="lib-slide" alt="Digital Library Systems" loading="lazy" />
              <img src="/Assets/Laboratories/Library4.JPG" className="lib-slide" alt="Book Stacks" loading="lazy" />
              <img src="/Assets/Laboratories/Library5.jpg" className="lib-slide" alt="Periodicals Section" loading="lazy" />
              <img src="/Assets/Laboratories/Library6.JPG" className="lib-slide" alt="Study Hall" loading="lazy" />
              <img src="/Assets/Laboratories/Library7.JPG" className="lib-slide" alt="Research Archives" loading="lazy" />
              <img src="/Assets/Laboratories/Library8.jpg" className="lib-slide" alt="Circulation Desk" loading="lazy" />
              <img src="/Assets/Laboratories/Library9.JPG" className="lib-slide" alt="Digital Hub" loading="lazy" />
            </div>
            <button className="gallery-arrow-btn left-arrow" id="libPrev" aria-label="Previous Library Slide"><i
                className="fa-solid fa-arrow-left"></i></button>
            <button className="gallery-arrow-btn right-arrow" id="libNext" aria-label="Next Library Slide"><i
                className="fa-solid fa-arrow-right"></i></button>
          </div>
    
          <div className="infra-specs-grid">
            <div className="spec-card-box">
              <div className="spec-header" style={{ color: 'var(--primary)' }}><i className="fa-solid fa-book-open"></i>
                <h3>Print Resources</h3>
              </div>
              <ul className="spec-list-items">
                <li>50,000+ volumes covering CS, IT, AI, Mathematics, and Humanities</li>
                <li>120+ National and International print journal subscriptions</li>
              </ul>
            </div>
    
            <div className="spec-card-box">
              <div className="spec-header" style={{ color: 'var(--accent-emerald)' }}><i className="fa-solid fa-laptop"></i>
                <h3>Digital Library</h3>
              </div>
              <ul className="spec-list-items">
                <li>50 dedicated multimedia workstations for journal research</li>
                <li>Subscribed access to IEEE Xplore, DELNET, NPTEL, and SpringerLink</li>
              </ul>
            </div>
    
            <div className="spec-card-box">
              <div className="spec-header" style={{ color: 'var(--accent-purple)' }}><i className="fa-solid fa-clock"></i>
                <h3>Services</h3>
              </div>
              <ul className="spec-list-items">
                <li>Automated barcode book lending and OPAC catalog search</li>
                <li>Quiet air-conditioned reading halls open extended hours during exams</li>
              </ul>
            </div>
          </div>
        </section>
      </div>
  )
}
