/* AUTO-GENERATED from legacy/index.html by scripts/parity/build-legacy-views.mjs.
   The markup, class names and copy mirror the legacy view exactly so the
   public site keeps its original presentation. Regenerate with
   `npm run parity:views`; do not hand-edit. */
import type { ReactNode } from 'react'

export function TeachingView({ slots }: { slots?: ReactNode[] }) {
  return (
    <div id="teaching-page" className="page-view active-page">
        <section className="faculty-hero">
          <h1>Department Faculty Directory</h1>
          <p>Our experienced teaching faculty bring a blend of profound academic research, technical expertise, and industry
            mentorship to nurture world-class engineers.</p>
    
          <div className="faculty-search-wrapper">
            <i className="fa-solid fa-magnifying-glass"></i>
            <input type="text" id="facultySearch" className="faculty-search-bar"
              placeholder="Search faculty by name, qualification, or email..." />
          </div>
        </section>
    
        
        <section className="faculty-section" id="professors">
          <div className="faculty-heading">
            <h2><i className="fa-solid fa-user-tie"></i> Department Leadership & Associate Professors</h2>
            <div className="line"></div>
          </div>
    
          <div className="faculty-grid">{slots ? slots[0] : <>
            <div className="faculty-card">
              <div className="faculty-img-box">
                <img src="/Assets/Faculty/HOD SIR.jpeg" alt="Dr. T. Charan Singh Profile" loading="lazy" width={413} height={531} />
              </div>
              <h3>Dr. T. Charan Singh</h3>
              <p className="qualification">M.Tech., Ph.D.</p>
              <span className="designation-badge">Associate Professor & Head of Department</span>
              <div className="faculty-details">
                <p><strong>Joining Date:</strong> 12.06.2018</p>
                <a href="mailto:drtcharansingh@sriindu.ac.in"><i className="fa-solid fa-envelope"></i>
                  drtcharansingh@sriindu.ac.in</a>
              </div>
            </div>
          </>}</div>
        </section>
    
        
        <section className="faculty-section" id="assistant-professors">
          <div className="faculty-heading">
            <h2><i className="fa-solid fa-users"></i> Assistant Professors</h2>
            <div className="line"></div>
          </div>
    
          <div className="faculty-grid">{slots ? slots[1] : <>
            
            <div className="faculty-card">
              <div className="faculty-img-box">
                <picture><source type="image/avif" srcSet={"/media-optimized/faculty-sudha-maam-240.7253a11f22.avif 240w"} sizes="110px" /><source type="image/webp" srcSet={"/media-optimized/faculty-sudha-maam-240.414eddf6f1.webp 240w"} sizes="110px" /><img src="/media-optimized/faculty-sudha-maam-240.95e2b316db.jpg" alt="Mrs. M. Suda Rani" loading="lazy" srcSet={"/media-optimized/faculty-sudha-maam-240.95e2b316db.jpg 240w"} sizes="110px" width={240} height={293} /></picture>
              </div>
              <h3>Mrs. M. Suda Rani</h3>
              <p className="qualification">M.Tech.</p>
              <span className="designation-badge">Assistant Professor</span>
              <div className="faculty-details">
                <p><strong>Joining Date:</strong> 13.10.2023</p>
                <a href="mailto:Medarametlasudarani@sriindu.ac.in"><i className="fa-solid fa-envelope"></i>
                  Medarametlasudarani@sriindu.ac.in</a>
              </div>
            </div>
    
            
            <div className="faculty-card">
              <div className="faculty-img-box">
                <picture><source type="image/avif" srcSet={"/media-optimized/faculty-sumanjali-maam-240.1eb2abba9b.avif 240w"} sizes="110px" /><source type="image/webp" srcSet={"/media-optimized/faculty-sumanjali-maam-240.238ce0abc2.webp 240w"} sizes="110px" /><img src="/media-optimized/faculty-sumanjali-maam-240.a4f651f6ef.jpg" alt="Ms. M. Sumanjali" loading="lazy" srcSet={"/media-optimized/faculty-sumanjali-maam-240.a4f651f6ef.jpg 240w"} sizes="110px" width={240} height={294} /></picture>
              </div>
              <h3>Ms. M. Sumanjali</h3>
              <p className="qualification">M.Tech.</p>
              <span className="designation-badge">Assistant Professor & Coordinator</span>
              <div className="faculty-details">
                <p><strong>Joining Date:</strong> 01.03.2024</p>
                <a href="mailto:Sumanjali@srindu.edu.in"><i className="fa-solid fa-envelope"></i> Sumanjali@srindu.edu.in</a>
              </div>
            </div>
    
            
            <div className="faculty-card">
              <div className="faculty-img-box">
                <picture><source type="image/avif" srcSet={"/media-optimized/faculty-venu-sir-240.c6d93802af.avif 240w"} sizes="110px" /><source type="image/webp" srcSet={"/media-optimized/faculty-venu-sir-240.36747ac728.webp 240w"} sizes="110px" /><img src="/media-optimized/faculty-venu-sir-240.633c6af74e.jpg" alt="Mr. A. Venu" loading="lazy" srcSet={"/media-optimized/faculty-venu-sir-240.633c6af74e.jpg 240w"} sizes="110px" width={240} height={236} /></picture>
              </div>
              <h3>Mr. A. Venu</h3>
              <p className="qualification">M.Tech.</p>
              <span className="designation-badge">Assistant Professor</span>
              <div className="faculty-details">
                <p><strong>Joining Date:</strong> 19.12.2016</p>
                <a href="mailto:VENU@srindu.edu.in"><i className="fa-solid fa-envelope"></i> VENU@srindu.edu.in</a>
              </div>
            </div>
    
            
            <div className="faculty-card">
              <div className="faculty-img-box">
                <picture><source type="image/avif" srcSet={"/media-optimized/faculty-glory-maam-240.4bd1fa54f9.avif 240w"} sizes="110px" /><source type="image/webp" srcSet={"/media-optimized/faculty-glory-maam-240.5617ceb640.webp 240w"} sizes="110px" /><img src="/media-optimized/faculty-glory-maam-240.1ed1bd6c3c.jpg" alt="Ms. T. Glory" loading="lazy" srcSet={"/media-optimized/faculty-glory-maam-240.1ed1bd6c3c.jpg 240w"} sizes="110px" width={240} height={275} /></picture>
              </div>
              <h3>Ms. T. Glory</h3>
              <p className="qualification">M.Tech.</p>
              <span className="designation-badge">Assistant Professor</span>
              <div className="faculty-details">
                <p><strong>Joining Date:</strong> 02.01.2024</p>
                <a href="mailto:Glory@srindu.edu.in"><i className="fa-solid fa-envelope"></i> Glory@srindu.edu.in</a>
              </div>
            </div>
    
            
            <div className="faculty-card">
              <div className="faculty-img-box">
                <picture><source type="image/avif" srcSet={"/media-optimized/faculty-manasa-maam-240.0e2a895a36.avif 240w"} sizes="110px" /><source type="image/webp" srcSet={"/media-optimized/faculty-manasa-maam-240.6ea6d2d76d.webp 240w"} sizes="110px" /><img src="/media-optimized/faculty-manasa-maam-240.76498b2e81.jpg" alt="Mrs. P. Manasa" loading="lazy" srcSet={"/media-optimized/faculty-manasa-maam-240.76498b2e81.jpg 240w"} sizes="110px" width={240} height={355} /></picture>
              </div>
              <h3>Mrs. P. Manasa</h3>
              <p className="qualification">M.Tech.</p>
              <span className="designation-badge">Assistant Professor</span>
              <div className="faculty-details">
                <p><strong>Joining Date:</strong> 12.04.2023</p>
                <a href="mailto:Priyanka@srindu.edu.in"><i className="fa-solid fa-envelope"></i> Priyanka@srindu.edu.in</a>
              </div>
            </div>
    
            
            <div className="faculty-card">
              <div className="faculty-img-box">
                <picture><source type="image/avif" srcSet={"/media-optimized/faculty-soujanya-ma-am-240.aed8259cab.avif 240w"} sizes="110px" /><source type="image/webp" srcSet={"/media-optimized/faculty-soujanya-ma-am-240.48b08e903d.webp 240w"} sizes="110px" /><img src="/media-optimized/faculty-soujanya-ma-am-240.1bf69e8e0b.jpg" alt="Mrs. P. Soujanya" loading="lazy" srcSet={"/media-optimized/faculty-soujanya-ma-am-240.1bf69e8e0b.jpg 240w"} sizes="110px" width={240} height={288} /></picture>
              </div>
              <h3>Mrs. P. Soujanya</h3>
              <p className="qualification">M.Tech.</p>
              <span className="designation-badge">Assistant Professor</span>
              <div className="faculty-details">
                <p><strong>Joining Date:</strong> 17.01.2020</p>
                <a href="mailto:SOUJANYA@sriindu.ac.in"><i className="fa-solid fa-envelope"></i> SOUJANYA@sriindu.ac.in</a>
              </div>
            </div>
    
            
            <div className="faculty-card">
              <div className="faculty-img-box">
                <div className="faculty-avatar-placeholder">RA</div>
              </div>
              <h3>Mrs. Rumandla Anusha</h3>
              <p className="qualification">M.Tech.</p>
              <span className="designation-badge">Assistant Professor</span>
              <div className="faculty-details">
                <p><strong>Joining Date:</strong> 17.04.2021</p>
                <a href="mailto:RUMANDLAANUSHA@srindu.edu.in"><i className="fa-solid fa-envelope"></i>
                  RUMANDLAANUSHA@srindu.edu.in</a>
              </div>
            </div>
    
            
            <div className="faculty-card">
              <div className="faculty-img-box">
                <div className="faculty-avatar-placeholder">SM</div>
              </div>
              <h3>Mrs. Sharada Mandaloju</h3>
              <p className="qualification">M.Tech.</p>
              <span className="designation-badge">Assistant Professor</span>
              <div className="faculty-details">
                <p><strong>Joining Date:</strong> 01.07.2021</p>
                <a href="mailto:MANDALOJU@srindu.edu.in"><i className="fa-solid fa-envelope"></i> MANDALOJU@srindu.edu.in</a>
              </div>
            </div>
    
            
            <div className="faculty-card">
              <div className="faculty-img-box">
                <div className="faculty-avatar-placeholder">PR</div>
              </div>
              <h3>Mrs. Pothupally Ramya</h3>
              <p className="qualification">M.Tech.</p>
              <span className="designation-badge">Assistant Professor</span>
              <div className="faculty-details">
                <p><strong>Joining Date:</strong> 20.09.2023</p>
                <a href="mailto:POTHUPALLYRAMYA@srindu.edu.in"><i className="fa-solid fa-envelope"></i>
                  POTHUPALLYRAMYA@srindu.edu.in</a>
              </div>
            </div>
          </>}</div>
        </section>
      </div>
  )
}
