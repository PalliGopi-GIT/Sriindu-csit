/* AUTO-GENERATED from legacy/index.html by scripts/parity/build-legacy-views.mjs.
   The markup, class names and copy mirror the legacy view exactly so the
   public site keeps its original presentation. Regenerate with
   `npm run parity:views`; do not hand-edit. */
import type { ReactNode } from 'react'

export function HomeView({ slots }: { slots?: ReactNode[] }) {
  return (
    <div id="home-page" className="page-view active-page">
        
        <section className="news-bar" id="newsBar" aria-label="Department News">
          <div className="news-badge">
            <i className="fa-solid fa-bolt"></i> Latest News
          </div>
          <div className="news-rotator" id="newsRotator" role="status" aria-live="polite">{slots ? slots[0] : <>
            <span className="news-item active">Admissions Open for Academic Year 2026-27</span>
            <span className="news-item">Congratulations to Final Year CSIT Students for 92% Campus Placement Success</span>
            <span className="news-item">Department Faculty Published 14+ Research Papers in IEEE & Springer International Journals</span>
            <span className="news-item">Technical Workshop on Generative AI & Cloud Architecture Scheduled Next Month</span>
            <span className="news-item">Campus Placement Drive with Top Tier MNCs Underway</span>
            <span className="news-item">EAPCET Code: INDU</span>
          </>}</div>
          <button className="news-dismiss-btn" id="newsDismiss" aria-label="Dismiss announcement bar">
            <i className="fa-solid fa-xmark"></i>
          </button>
        </section>
    
        
        <section className="hero-wrapper">
          <div className="hero-slider-bg">
            <img src="/Assets/Campus/Main Block.png" className="hero-slide active" alt="Sri Indu Main Block Campus"
              loading="eager" />
            <img src="/Assets/Campus/Campus2.JPG" className="hero-slide" alt="Campus Quadrangle Exterior" loading="lazy" />
            <img src="/Assets/Campus/Campus3.JPG" className="hero-slide" alt="Academic Building Facilities" loading="lazy" />
            <img src="/Assets/Campus/Campus4.JPG" className="hero-slide" alt="Department Campus Pathway" loading="lazy" />
            <img src="/Assets/Campus/Campus5.JPG" className="hero-slide" alt="Campus Architecture Elevation" loading="lazy" />
          </div>
          <div className="hero-overlay"></div>
    
          <div className="hero-container">
            <div className="hero-content">
              <div className="hero-tag">
                <i className="fa-solid fa-award"></i> Autonomous | NBA & NAAC 'A+' Accredited | EAPCET: INDU
              </div>
              <h1 className="hero-headline">
                Department of <br />
                <span className="text-gradient">Computer Science & IT</span>
              </h1>
              <p className="hero-subheadline">
                Pioneering excellence in software engineering, artificial intelligence, and cutting-edge computing. We
                empower aspiring engineers with modern curricula, hands-on lab ecosystems, and stellar global career
                pathways.
              </p>
              <div className="hero-actions">
                <button className="btn-primary-hero" data-nav="/objectives">
                  <i className="fa-solid fa-compass"></i> Explore Academics
                </button>
                <button className="btn-secondary-hero" data-nav="/placement-guide">
                  <i className="fa-solid fa-book-bookmark"></i> Placement Guide
                </button>
              </div>
            </div>
          </div>
    
          <div className="hero-controls">
            <button className="hero-arrow-btn" id="heroPrev" aria-label="Previous Slide"><i
                className="fa-solid fa-arrow-left"></i></button>
            <button className="hero-arrow-btn" id="heroNext" aria-label="Next Slide"><i
                className="fa-solid fa-arrow-right"></i></button>
          </div>
        </section>
    
        
        <div className="stats-banner">
          <div className="stats-grid">
            <div className="stat-card-modern">
              <div className="stat-icon-circle stat-icon-blue"><i className="fa-solid fa-user-graduate"></i></div>
              <div className="stat-info">
                <div className="stat-number count-number" data-count="720" data-suffix="+">720+</div>
                <div className="stat-label">Students Enrolled</div>
              </div>
            </div>
            <div className="stat-card-modern">
              <div className="stat-icon-circle stat-icon-green"><i className="fa-solid fa-chart-pie"></i></div>
              <div className="stat-info">
                <div className="stat-number count-number" data-count="92" data-suffix="%">92%</div>
                <div className="stat-label">Placement Success</div>
              </div>
            </div>
            <div className="stat-card-modern">
              <div className="stat-icon-circle stat-icon-amber"><i className="fa-solid fa-trophy"></i></div>
              <div className="stat-info">
                <div className="stat-number count-number" data-count="20" data-suffix=" LPA">20 LPA</div>
                <div className="stat-label">Highest Package</div>
              </div>
            </div>
            <div className="stat-card-modern">
              <div className="stat-icon-circle stat-icon-purple"><i className="fa-solid fa-handshake"></i></div>
              <div className="stat-info">
                <div className="stat-number count-number" data-count="12" data-suffix="+">12+</div>
                <div className="stat-label">Industry MoUs & Labs</div>
              </div>
            </div>
          </div>
        </div>
    
        
        <section className="section-wrapper">
          <div className="section-header-center">
            <span className="section-tag">Core Competencies</span>
            <h2 className="section-title">Program Specializations & Learning Pillars</h2>
            <p className="section-subtitle">Our dynamic curriculum is engineered to align with global industry demands,
              preparing students to lead in next-generation computing fields.</p>
          </div>
    
          <div className="pillars-grid">
            <div className="pillar-card">
              <div className="pillar-icon"><i className="fa-solid fa-brain"></i></div>
              <h3>Artificial Intelligence & ML</h3>
              <p>Deep dive into neural networks, machine learning pipelines, natural language processing, and computer
                vision frameworks.</p>
              <div className="pillar-topics">
                <span>PyTorch</span>
                <span>TensorFlow</span>
                <span>LLMs</span>
                <span>Data Science</span>
              </div>
            </div>
    
            <div className="pillar-card">
              <div className="pillar-icon"><i className="fa-solid fa-cloud-arrow-up"></i></div>
              <h3>Cloud Computing & DevOps</h3>
              <p>Architect scalable, fault-tolerant cloud infrastructure, microservices, containerization, and automated
                CI/CD deployment pipelines.</p>
              <div className="pillar-topics">
                <span>AWS / Azure</span>
                <span>Docker</span>
                <span>Kubernetes</span>
                <span>CI/CD</span>
              </div>
            </div>
    
            <div className="pillar-card">
              <div className="pillar-icon"><i className="fa-solid fa-code"></i></div>
              <h3>Full-Stack Web Engineering</h3>
              <p>Master end-to-end modern software development using industry-standard frontend and backend frameworks with
                robust database design.</p>
              <div className="pillar-topics">
                <span>React / Node</span>
                <span>TypeScript</span>
                <span>PostgreSQL</span>
                <span>GraphQL</span>
              </div>
            </div>
    
            <div className="pillar-card">
              <div className="pillar-icon"><i className="fa-solid fa-shield-halved"></i></div>
              <h3>Cybersecurity & Networks</h3>
              <p>Analyze network protocols, implement defense architectures, cryptosystems, penetration testing, and
                enterprise data security.</p>
              <div className="pillar-topics">
                <span>Network Security</span>
                <span>Cryptography</span>
                <span>Ethical Hacking</span>
                <span>SOC</span>
              </div>
            </div>
          </div>
        </section>
    
        
        <section className="section-wrapper" style={{ background: 'var(--bg-subtle)', borderRadius: 'var(--radius-xl)' }}>
          <div className="section-header-center">
            <span className="section-tag">Leadership Vision</span>
            <h2 className="section-title">Messages from Our Mentors</h2>
            <p className="section-subtitle">Guiding the department towards academic distinction, continuous innovation, and
              ethical engineering excellence.</p>
          </div>
    
          <div className="leadership-grid">
            
            <div className="leadership-card">
              <div className="leader-photo-wrapper">
                <img src="/Assets/Faculty/HOD SIR.jpeg" alt="Dr. T. Charan Singh - HOD CSIT" className="leader-photo"
                  loading="lazy" />
                <span className="leader-badge">Head of Department</span>
              </div>
              <div className="leader-content">
                <i className="fa-solid fa-quote-left leader-quote-icon"></i>
                <p className="leader-message">
                  "Our department strives to bridge theoretical computer science with transformative real-world software
                  engineering. We empower students with problem-solving acumen, industry readiness, and research curiosity
                  to excel globally."
                </p>
                <h4 className="leader-name">Dr. T. Charan Singh</h4>
                <span className="leader-title">M.Tech., Ph.D. | Associate Professor & HOD, CSIT</span>
              </div>
            </div>
    
            
            <div className="leadership-card">
              <div className="leader-photo-wrapper">
                <img src="/Assets/Faculty/Chairman.jpg" alt="Sri R. Venkat Rao - Chairman" className="leader-photo"
                  loading="lazy" />
                <span className="leader-badge">Chairman</span>
              </div>
              <div className="leader-content">
                <i className="fa-solid fa-quote-left leader-quote-icon"></i>
                <p className="leader-message">
                  "We are steadfast in providing world-class infrastructure, distinguished faculty mentorship, and holistic
                  career platforms that nurture ambitious engineers into societal leaders and innovators."
                </p>
                <h4 className="leader-name">Sri. R. Venkat Rao</h4>
                <span className="leader-title">M.A., B.Ed. | Chairman, Sri Indu Group of Institutions</span>
              </div>
            </div>
          </div>
        </section>
      </div>
  )
}
