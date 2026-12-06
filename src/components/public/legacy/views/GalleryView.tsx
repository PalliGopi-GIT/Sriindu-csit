/* AUTO-GENERATED from legacy/index.html by scripts/parity/build-legacy-views.mjs.
   The markup, class names and copy mirror the legacy view exactly so the
   public site keeps its original presentation. Regenerate with
   `npm run parity:views`; do not hand-edit. */
import type { ReactNode } from 'react'

export function GalleryView({ children }: { children?: ReactNode }) {
  return (
    <div id="gallery-page" className="page-view active-page">
        <section className="infra-section">
          <div className="infra-title">
            <h1>Campus Moments & Media Gallery</h1>
            <p>Explore vibrant moments captured from our departmental technical symposiums, hackathons, guest workshops, and
              campus celebrations.</p>
          </div>
    
          <div className="gallery-carousel-container">
            <div className="gallery-slider" id="galSlider">
              <img src="/Assets/Gallery/Freshers Decoration.jpeg" className="gal-slide active" alt="Department Celebrations"
                loading="lazy" />
              <img src="/Assets/Gallery/Group Photo 2.jpeg" className="gal-slide" alt="Student Group Batch" loading="lazy" />
              <img src="/Assets/Gallery/Group Photo 3.jpeg" className="gal-slide" alt="Technical Event Group" loading="lazy" />
              <img src="/Assets/Gallery/Group Photo 4.jpeg" className="gal-slide" alt="Workshop Participants" loading="lazy" />
              <img src="/Assets/Gallery/Faculty Group Photo.jpeg" className="gal-slide" alt="Faculty Group Photo" loading="lazy" />
              <img src="/Assets/Gallery/Faculty AO.jpeg" className="gal-slide" alt="Department Coordination" loading="lazy" />
              <img src="/Assets/Gallery/Hod Invitation.jpeg" className="gal-slide" alt="HOD Inauguration" loading="lazy" />
              <img src="/Assets/Gallery/2nd Csit Group Photo(M).jpeg" className="gal-slide" alt="CSIT Batch Gathering"
                loading="lazy" />
              <img src="/Assets/Gallery/Boys Group Photo(M).jpeg" className="gal-slide" alt="Campus Life" loading="lazy" />
              <img src="/Assets/Gallery/Group Photo 5.jpeg" className="gal-slide" alt="Annual Gathering" loading="lazy" />
    
              
              <div className="gal-slide video-slide-container">
                <video loop playsInline>
                  <source src="/Assets/Gallery/Traditional day Video-1.mp4" type="video/mp4" />
                </video>
                <div className="video-skip-controls">
                  <button className="skip-btn backward" data-video-skip="-10"><i className="fa-solid fa-backward"></i>
                    -10s</button>
                  <button className="skip-btn forward" data-video-skip="10"><i className="fa-solid fa-forward"></i>
                    +10s</button>
                </div>
                <button className="volume-toggle-btn" data-video-audio aria-label="Toggle Audio"><i
                    className="fa-solid fa-volume-xmark"></i></button>
              </div>
    
              
              <div className="gal-slide video-slide-container">
                <video loop playsInline>
                  <source src="/Assets/Gallery/Traditional day Video-2.mp4" type="video/mp4" />
                </video>
                <div className="video-skip-controls">
                  <button className="skip-btn backward" data-video-skip="-10"><i className="fa-solid fa-backward"></i>
                    -10s</button>
                  <button className="skip-btn forward" data-video-skip="10"><i className="fa-solid fa-forward"></i>
                    +10s</button>
                </div>
                <button className="volume-toggle-btn" data-video-audio aria-label="Toggle Audio"><i
                    className="fa-solid fa-volume-xmark"></i></button>
              </div>
    
              
              <div className="gal-slide video-slide-container">
                <video loop playsInline>
                  <source src="/Assets/Gallery/Certificate Presentation.mp4" type="video/mp4" />
                </video>
                <div className="video-skip-controls">
                  <button className="skip-btn backward" data-video-skip="-10"><i className="fa-solid fa-backward"></i>
                    -10s</button>
                  <button className="skip-btn forward" data-video-skip="10"><i className="fa-solid fa-forward"></i>
                    +10s</button>
                </div>
                <button className="volume-toggle-btn" data-video-audio aria-label="Toggle Audio"><i
                    className="fa-solid fa-volume-xmark"></i></button>
              </div>
            </div>
    
            <button className="gallery-arrow-btn left-arrow" id="galPrev" aria-label="Previous Slide"><i
                className="fa-solid fa-arrow-left"></i></button>
            <button className="gallery-arrow-btn right-arrow" id="galNext" aria-label="Next Slide"><i
                className="fa-solid fa-arrow-right"></i></button>
          </div>
    
          
          <div className="gallery-filter-chips-row">
            <button className="filter-chip active" data-filter="all">All Albums</button>
            <button className="filter-chip" data-filter="traditional">Cultural & Traditional Day</button>
            <button className="filter-chip" data-filter="fests">Technical Fests & Hackathons</button>
            <button className="filter-chip" data-filter="workshops">Workshops & Seminars</button>
          </div>
    
          
          <div className="drive-links-grid" id="driveLinksGrid">{children}
            <a href="https://photos.app.goo.gl/zBYYXAuqBh8TJwnV8" target="_blank" className="drive-album-card"
              data-category="fests" rel="noreferrer">
              <div className="album-image-box">
                <img src="/Assets/Campus/Campus3.JPG" alt="Campus Life Albums" loading="lazy" />
                <div className="drive-hover-overlay"><i className="fa-solid fa-arrow-up-right-from-square"></i></div>
              </div>
              <div className="album-card-label">Sri Indu Campus Life Album</div>
            </a>
    
              <a href="https://photos.app.goo.gl/zBYYXAuqBh8TJwnV8" target="_blank" className="drive-album-card"
              data-category="workshops" rel="noreferrer">
              <div className="album-image-box">
                <img src="/Assets/Laboratories/LAB-I.jpeg" alt="AI Workshops" loading="lazy" />
                <div className="drive-hover-overlay"><i className="fa-solid fa-arrow-up-right-from-square"></i></div>
              </div>
              <div className="album-card-label">AI & Deep Learning Workshop</div>
            </a>
    
            <a href="https://photos.app.goo.gl/yxMgRu1By8AqQ8jK6" target="_blank" className="drive-album-card"
              data-category="traditional" rel="noreferrer">
              <div className="album-image-box">
                <img src="/Assets/Laboratories/Lab-II.JPG" alt="Traditional Day Gallery" loading="lazy" />
                <div className="drive-hover-overlay"><i className="fa-solid fa-arrow-up-right-from-square"></i></div>
              </div>
              <div className="album-card-label">Traditional Day Celebrations</div>
            </a>
    
            <a href="https://photos.app.goo.gl/zBYYXAuqBh8TJwnV8" target="_blank" className="drive-album-card"
              data-category="fests" rel="noreferrer">
              <div className="album-image-box">
                <img src="/Assets/Campus/Campus2.JPG" alt="Hackathon" loading="lazy" />
                <div className="drive-hover-overlay"><i className="fa-solid fa-arrow-up-right-from-square"></i></div>
              </div>
              <div className="album-card-label">National Level Coding Hackathon</div>
            </a>
    
          <div className="memory-contribution-board">
            <div className="memory-board-icon">
              <i className="fa-solid fa-heart-pulse"></i>
            </div>
            <h2>Preserve Our CSIT Journey</h2>
            <p>
              College life is defined by the memories we create together.
              From intense coding debugging crunches to the vibrant
              celebrations on Traditional Day, every moment matters.
           </p>
          <div className="memory-callout-box">
          <p>
           Have cool photos, group pictures, technical fest reels, or
           classroom memory videos you want to share? If you feel
           comfortable, send your campus captures to us at:
          </p>
          <a
            href="mailto:csitdeptsriindu@gmail.com"
            className="memory-email-btn">
            <i className="fa-solid fa-envelope"></i>
            csitdeptsriindu@gmail.com
          </a>
          <span>
             Let's build a timeless memory wall for our department! ✨
          </span>
      </div>
    </div>
          </div>
          </section></div>
        
      
  )
}
