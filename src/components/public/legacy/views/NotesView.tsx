/* AUTO-GENERATED from legacy/index.html by scripts/parity/build-legacy-views.mjs.
   The markup, class names and copy mirror the legacy view exactly so the
   public site keeps its original presentation. Regenerate with
   `npm run parity:views`; do not hand-edit. */
import type { ReactNode } from 'react'

export function NotesView({ slots }: { slots?: ReactNode[] }) {
  return (
    <div id="notes-page" className="page-view active-page">
        <section className="notes-dashboard-section">
          <div className="notes-main-title">
            <h1>Academic Resources & Notes Portal</h1>
            <p>Instant access to official lecture notes, lab manuals, question banks, and previous university exam question
              papers.</p>
          </div>
    
          <div className="notes-search-box">
            <i className="fa-solid fa-magnifying-glass"></i>
            <input type="text" id="notesSearch" className="notes-search-input"
              placeholder="Search subject name, code, or resource..." />
          </div>
    
          <div className="semester-dashboard-grid">
            
            <div className="semester-accordion-card active">
              <div className="sem-card-trigger" data-accordion="sem1-panel">
                <div className="sem-trigger-left">
                  <i className="fa-solid fa-book-bookmark"></i>
                  <div>
                    <h3>Semester I</h3>
                    <span>B.Tech I Year - 1st Sem</span>
                  </div>
                </div>
                <i className="fa-solid fa-chevron-down arrow-toggle"></i>
              </div>
    
              <div className="sem-expandable-panel" id="sem1-panel" style={{ maxHeight: '1200px' }}>{slots ? slots[0] : <>
                <div className="subject-row-entry">
                  <h4>Matrices & Calculus (M1)</h4>
                  <div className="resource-badge-chips-row">
                    <a href="https://stucsit.blogspot.com/p/matrices-and-calculus-m1-notes.html" target="_blank"
                      className="chip-link notes" rel="noreferrer"><i className="fa-solid fa-file-powerpoint"></i> Notes</a>
                    <a href="https://stucsit.blogspot.com/p/matrices-and-calculus-m1-notes.html" target="_blank"
                      className="chip-link qbank" rel="noreferrer"><i className="fa-solid fa-graduation-cap"></i> Q-Bank</a>
                    <a href="https://stucsit.blogspot.com/2025/07/1-1-and-1-2-pyq-of-bee-pps-m12-edc.html" target="_blank"
                      className="chip-link prev-papers" rel="noreferrer"><i className="fa-solid fa-paste"></i> Prev Papers</a>
                    <button data-igris-year="I Year" data-igris-semester="Semester I" data-igris-subject="Matrices & Calculus" className="chip-link igris"><i className="fa-solid fa-robot"></i> Ask IGRIS</button>
                  </div>
                </div>
    
                <div className="subject-row-entry">
                  <h4>Basic Electrical Engineering (BEE)</h4>
                  <div className="resource-badge-chips-row">
                    <a href="https://stucsit.blogspot.com/p/basic-electrical-engineering-bee-notes.html" target="_blank"
                      className="chip-link notes" rel="noreferrer"><i className="fa-solid fa-file-powerpoint"></i> Notes</a>
                    <a href="https://stucsit.blogspot.com/p/basic-electrical-engineering-bee-notes.html" target="_blank"
                      className="chip-link manual" rel="noreferrer"><i className="fa-solid fa-code"></i> Lab Manual</a>
                    <a href="https://stucsit.blogspot.com/p/basic-electrical-engineering-bee-notes.html" target="_blank"
                      className="chip-link qbank" rel="noreferrer"><i className="fa-solid fa-graduation-cap"></i> Q-Bank</a>
                    <a href="https://stucsit.blogspot.com/2025/07/1-1-and-1-2-pyq-of-bee-pps-m12-edc.html" target="_blank"
                      className="chip-link prev-papers" rel="noreferrer"><i className="fa-solid fa-paste"></i> Prev Papers</a>
                    <button data-igris-year="I Year" data-igris-semester="Semester I" data-igris-subject="Basic Electrical Engineering" className="chip-link igris"><i className="fa-solid fa-robot"></i> Ask IGRIS</button>
                  </div>
                </div>
    
                <div className="subject-row-entry">
                  <h4>Programming for Problem Solving (PPS)</h4>
                  <div className="resource-badge-chips-row">
                    <a href="https://stucsit.blogspot.com/p/pps.html" target="_blank" className="chip-link notes" rel="noreferrer"><i
                        className="fa-solid fa-file-powerpoint"></i> Notes</a>
                    <a href="https://stucsit.blogspot.com/p/pps.html" target="_blank" className="chip-link manual" rel="noreferrer"><i
                        className="fa-solid fa-code"></i> Lab Manual</a>
                    <a href="https://stucsit.blogspot.com/p/pps.html" target="_blank" className="chip-link qbank" rel="noreferrer"><i
                        className="fa-solid fa-graduation-cap"></i> Q-Bank</a>
                    <a href="https://stucsit.blogspot.com/2025/07/1-1-and-1-2-pyq-of-bee-pps-m12-edc.html" target="_blank"
                      className="chip-link prev-papers" rel="noreferrer"><i className="fa-solid fa-paste"></i> Prev Papers</a>
                    <button data-igris-year="I Year" data-igris-semester="Semester I" data-igris-subject="Programming for Problem Solving" className="chip-link igris"><i className="fa-solid fa-robot"></i> Ask IGRIS</button>
                  </div>
                </div>
    
                <div className="subject-row-entry">
                  <h4>Engineering Chemistry (EC)</h4>
                  <div className="resource-badge-chips-row">
                    <a href="https://stucsit.blogspot.com/p/ec-engineering-chemistry-notes.html" target="_blank"
                      className="chip-link notes" rel="noreferrer"><i className="fa-solid fa-file-powerpoint"></i> Notes</a>
                    <a href="https://stucsit.blogspot.com/p/ec-engineering-chemistry-notes.html" target="_blank"
                      className="chip-link manual" rel="noreferrer"><i className="fa-solid fa-code"></i> Lab Manual</a>
                    <a href="https://stucsit.blogspot.com/p/ec-engineering-chemistry-notes.html" target="_blank"
                      className="chip-link qbank" rel="noreferrer"><i className="fa-solid fa-graduation-cap"></i> Q-Bank</a>
                    <a href="https://stucsit.blogspot.com/2025/07/1-1-and-1-2-pyq-of-bee-pps-m12-edc.html" target="_blank"
                      className="chip-link prev-papers" rel="noreferrer"><i className="fa-solid fa-paste"></i> Prev Papers</a>
                    <button data-igris-year="I Year" data-igris-semester="Semester I" data-igris-subject="Engineering Chemistry" className="chip-link igris"><i className="fa-solid fa-robot"></i> Ask IGRIS</button>
                  </div>
                </div>
              </>}</div>
            </div>
    
            
            <div className="semester-accordion-card">
              <div className="sem-card-trigger" data-accordion="sem2-panel">
                <div className="sem-trigger-left">
                  <i className="fa-solid fa-book-bookmark"></i>
                  <div>
                    <h3>Semester II</h3>
                    <span>B.Tech I Year - 2nd Sem</span>
                  </div>
                </div>
                <i className="fa-solid fa-chevron-down arrow-toggle"></i>
              </div>
    
              <div className="sem-expandable-panel" id="sem2-panel">{slots ? slots[1] : <>
                <div className="subject-row-entry">
                  <h4>Ordinary Differential Equations (M2)</h4>
                  <div className="resource-badge-chips-row">
                    <a href="https://stucsit.blogspot.com/p/m2-ode.html" target="_blank" className="chip-link notes" rel="noreferrer"><i
                        className="fa-solid fa-file-powerpoint"></i> Notes</a>
                    <a href="https://stucsit.blogspot.com/p/m2-ode.html" target="_blank" className="chip-link qbank" rel="noreferrer"><i
                        className="fa-solid fa-graduation-cap"></i> Q-Bank</a>
                    <a href="https://stucsit.blogspot.com/2025/07/1-1-and-1-2-pyq-of-bee-pps-m12-edc.html" target="_blank"
                      className="chip-link prev-papers" rel="noreferrer"><i className="fa-solid fa-paste"></i> Prev Papers</a>
                    <button data-igris-year="I Year" data-igris-semester="Semester II" data-igris-subject="Ordinary Differential Equations" className="chip-link igris"><i className="fa-solid fa-robot"></i> Ask IGRIS</button>
                  </div>
                </div>
    
                <div className="subject-row-entry">
                  <h4>Applied Physics (AP)</h4>
                  <div className="resource-badge-chips-row">
                    <a href="https://stucsit.blogspot.com/p/ap-applied-physics.html" target="_blank"
                      className="chip-link notes" rel="noreferrer"><i className="fa-solid fa-file-powerpoint"></i> Notes</a>
                    <a href="https://stucsit.blogspot.com/p/ap-applied-physics.html" target="_blank"
                      className="chip-link manual" rel="noreferrer"><i className="fa-solid fa-code"></i> Lab Manual</a>
                    <a href="https://stucsit.blogspot.com/p/ap-applied-physics.html" target="_blank"
                      className="chip-link qbank" rel="noreferrer"><i className="fa-solid fa-graduation-cap"></i> Q-Bank</a>
                    <a href="https://stucsit.blogspot.com/2025/07/1-1-and-1-2-pyq-of-bee-pps-m12-edc.html" target="_blank"
                      className="chip-link prev-papers" rel="noreferrer"><i className="fa-solid fa-paste"></i> Prev Papers</a>
                    <button data-igris-year="I Year" data-igris-semester="Semester II" data-igris-subject="Applied Physics" className="chip-link igris"><i className="fa-solid fa-robot"></i> Ask IGRIS</button>
                  </div>
                </div>
    
                <div className="subject-row-entry">
                  <h4>Engineering Workshop & IT Workshop (EWS)</h4>
                  <div className="resource-badge-chips-row">
                    <a href="https://stucsit.blogspot.com/p/ewsengineering-workshop-it-workshop.html" target="_blank"
                      className="chip-link notes" rel="noreferrer"><i className="fa-solid fa-file-powerpoint"></i> Notes</a>
                    <a href="https://stucsit.blogspot.com/p/ewsengineering-workshop-it-workshop.html" target="_blank"
                      className="chip-link manual" rel="noreferrer"><i className="fa-solid fa-code"></i> Lab Manual</a>
                    <a href="https://stucsit.blogspot.com/p/ewsengineering-workshop-it-workshop.html" target="_blank"
                      className="chip-link qbank" rel="noreferrer"><i className="fa-solid fa-graduation-cap"></i> Q-Bank</a>
                    <a href="https://stucsit.blogspot.com/2025/07/1-1-and-1-2-pyq-of-bee-pps-m12-edc.html" target="_blank"
                      className="chip-link prev-papers" rel="noreferrer"><i className="fa-solid fa-paste"></i> Prev Papers</a>
                    <button data-igris-year="I Year" data-igris-semester="Semester II" data-igris-subject="Engineering Workshop & IT Workshop" className="chip-link igris"><i className="fa-solid fa-robot"></i> Ask IGRIS</button>
                  </div>
                </div>
              </>}</div>
            </div>
    
            
            <div className="semester-accordion-card">
              <div className="sem-card-trigger" data-accordion="sem3-panel">
                <div className="sem-trigger-left">
                  <i className="fa-solid fa-book-bookmark"></i>
                  <div>
                    <h3>Semester III</h3>
                    <span>B.Tech II Year - 1st Sem</span>
                  </div>
                </div>
                <i className="fa-solid fa-chevron-down arrow-toggle"></i>
              </div>
    
              <div className="sem-expandable-panel" id="sem3-panel">{slots ? slots[2] : <>
                <div className="subject-row-entry">
                  <h4>Data Structures (DS)</h4>
                  <div className="resource-badge-chips-row">
                    <a href="https://stucsit.blogspot.com/p/data-structures-ds-notes.html" target="_blank"
                      className="chip-link notes" rel="noreferrer"><i className="fa-solid fa-file-powerpoint"></i> Notes</a>
                    <a href="https://stucsit.blogspot.com/p/data-structures-ds-notes.html" target="_blank"
                      className="chip-link manual" rel="noreferrer"><i className="fa-solid fa-code"></i> Lab Manual</a>
                    <a href="https://stucsit.blogspot.com/p/data-structures-ds-notes.html" target="_blank"
                      className="chip-link qbank" rel="noreferrer"><i className="fa-solid fa-graduation-cap"></i> Q-Bank</a>
                    <a href="https://stucsit.blogspot.com/2025/07/2-1-and-2-2-pyq-of-ds-ade-coa-oops-coi.html"
                      target="_blank" className="chip-link prev-papers" rel="noreferrer"><i className="fa-solid fa-paste"></i> Prev Papers</a>
                    <button data-igris-year="II Year" data-igris-semester="Semester III" data-igris-subject="Data Structures" className="chip-link igris"><i className="fa-solid fa-robot"></i> Ask IGRIS</button>
                  </div>
                </div>
    
                <div className="subject-row-entry">
                  <h4>Analog and Digital Electronics (ADE)</h4>
                  <div className="resource-badge-chips-row">
                    <a href="https://stucsit.blogspot.com/p/ade-analog-and-digital-electronics.html" target="_blank"
                      className="chip-link notes" rel="noreferrer"><i className="fa-solid fa-file-powerpoint"></i> Notes</a>
                    <a href="https://stucsit.blogspot.com/p/ade-analog-and-digital-electronics.html" target="_blank"
                      className="chip-link manual" rel="noreferrer"><i className="fa-solid fa-code"></i> Lab Manual</a>
                    <a href="https://stucsit.blogspot.com/p/ade-analog-and-digital-electronics.html" target="_blank"
                      className="chip-link qbank" rel="noreferrer"><i className="fa-solid fa-graduation-cap"></i> Q-Bank</a>
                    <a href="https://stucsit.blogspot.com/2025/07/2-1-and-2-2-pyq-of-ds-ade-coa-oops-coi.html"
                      target="_blank" className="chip-link prev-papers" rel="noreferrer"><i className="fa-solid fa-paste"></i> Prev Papers</a>
                    <button data-igris-year="II Year" data-igris-semester="Semester III" data-igris-subject="Analog and Digital Electronics" className="chip-link igris"><i className="fa-solid fa-robot"></i> Ask IGRIS</button>
                  </div>
                </div>
    
                <div className="subject-row-entry">
                  <h4>Computer Organization and Architecture (COA)</h4>
                  <div className="resource-badge-chips-row">
                    <a href="https://stucsit.blogspot.com/p/coa-computer-organization-and.html" target="_blank"
                      className="chip-link notes" rel="noreferrer"><i className="fa-solid fa-file-powerpoint"></i> Notes</a>
                    <a href="https://stucsit.blogspot.com/p/coa-computer-organization-and.html" target="_blank"
                      className="chip-link qbank" rel="noreferrer"><i className="fa-solid fa-graduation-cap"></i> Q-Bank</a>
                    <a href="https://stucsit.blogspot.com/2025/07/2-1-and-2-2-pyq-of-ds-ade-coa-oops-coi.html"
                      target="_blank" className="chip-link prev-papers" rel="noreferrer"><i className="fa-solid fa-paste"></i> Prev Papers</a>
                    <button data-igris-year="II Year" data-igris-semester="Semester III" data-igris-subject="Computer Organization and Architecture" className="chip-link igris"><i className="fa-solid fa-robot"></i> Ask IGRIS</button>
                  </div>
                </div>
    
                <div className="subject-row-entry">
                  <h4>Object Oriented Programming through Java (OOPs)</h4>
                  <div className="resource-badge-chips-row">
                    <a href="https://stucsit.blogspot.com/p/oops-through-java-notes.html" target="_blank"
                      className="chip-link notes" rel="noreferrer"><i className="fa-solid fa-file-powerpoint"></i> Notes</a>
                    <a href="https://stucsit.blogspot.com/p/oops-through-java-notes.html" target="_blank"
                      className="chip-link manual" rel="noreferrer"><i className="fa-solid fa-code"></i> Lab Manual</a>
                    <a href="https://stucsit.blogspot.com/p/oops-through-java-notes.html" target="_blank"
                      className="chip-link qbank" rel="noreferrer"><i className="fa-solid fa-graduation-cap"></i> Q-Bank</a>
                    <a href="https://stucsit.blogspot.com/2025/07/2-1-and-2-2-pyq-of-ds-ade-coa-oops-coi.html"
                      target="_blank" className="chip-link prev-papers" rel="noreferrer"><i className="fa-solid fa-paste"></i> Prev Papers</a>
                    <button data-igris-year="II Year" data-igris-semester="Semester III" data-igris-subject="Object Oriented Programming through Java" className="chip-link igris"><i className="fa-solid fa-robot"></i> Ask IGRIS</button>
                  </div>
                </div>
              </>}</div>
            </div>
    
            
            <div className="semester-accordion-card">
              <div className="sem-card-trigger" data-accordion="sem4-panel">
                <div className="sem-trigger-left">
                  <i className="fa-solid fa-book-bookmark"></i>
                  <div>
                    <h3>Semester IV</h3>
                    <span>B.Tech II Year - 2nd Sem</span>
                  </div>
                </div>
                <i className="fa-solid fa-chevron-down arrow-toggle"></i>
              </div>
    
              <div className="sem-expandable-panel" id="sem4-panel">{slots ? slots[3] : <>
                <div className="subject-row-entry">
                  <h4>Database Management Systems (DBMS)</h4>
                  <div className="resource-badge-chips-row">
                    <a href="https://stucsit.blogspot.com/p/dbms-database-management-system-notes.html" target="_blank"
                      className="chip-link notes" rel="noreferrer"><i className="fa-solid fa-file-powerpoint"></i> Notes</a>
                    <a href="https://stucsit.blogspot.com/p/dbms-database-management-system-notes.html" target="_blank"
                      className="chip-link manual" rel="noreferrer"><i className="fa-solid fa-code"></i> Lab Manual</a>
                    <a href="https://stucsit.blogspot.com/p/dbms-database-management-system-notes.html" target="_blank"
                      className="chip-link qbank" rel="noreferrer"><i className="fa-solid fa-graduation-cap"></i> Q-Bank</a>
                    <a href="https://stucsit.blogspot.com/2025/07/2-1-and-2-2-pyq-of-ds-ade-coa-oops-coi.html"
                      target="_blank" className="chip-link prev-papers" rel="noreferrer"><i className="fa-solid fa-paste"></i> Prev Papers</a>
                    <button data-igris-year="II Year" data-igris-semester="Semester IV" data-igris-subject="Database Management Systems" className="chip-link igris"><i className="fa-solid fa-robot"></i> Ask IGRIS</button>
                  </div>
                </div>
    
                <div className="subject-row-entry">
                  <h4>Operating Systems (OS)</h4>
                  <div className="resource-badge-chips-row">
                    <a href="https://stucsit.blogspot.com/p/os-operating-system-notes.html" target="_blank"
                      className="chip-link notes" rel="noreferrer"><i className="fa-solid fa-file-powerpoint"></i> Notes</a>
                    <a href="https://stucsit.blogspot.com/p/os-operating-system-notes.html" target="_blank"
                      className="chip-link manual" rel="noreferrer"><i className="fa-solid fa-code"></i> Lab Manual</a>
                    <a href="https://stucsit.blogspot.com/p/os-operating-system-notes.html" target="_blank"
                      className="chip-link qbank" rel="noreferrer"><i className="fa-solid fa-graduation-cap"></i> Q-Bank</a>
                    <a href="https://stucsit.blogspot.com/2025/07/2-1-and-2-2-pyq-of-ds-ade-coa-oops-coi.html"
                      target="_blank" className="chip-link prev-papers" rel="noreferrer"><i className="fa-solid fa-paste"></i> Prev Papers</a>
                    <button data-igris-year="II Year" data-igris-semester="Semester IV" data-igris-subject="Operating Systems" className="chip-link igris"><i className="fa-solid fa-robot"></i> Ask IGRIS</button>
                  </div>
                </div>
    
                <div className="subject-row-entry">
                  <h4>Software Engineering (SE)</h4>
                  <div className="resource-badge-chips-row">
                    <a href="https://stucsit.blogspot.com/p/se-software-engineering.html" target="_blank"
                      className="chip-link notes" rel="noreferrer"><i className="fa-solid fa-file-powerpoint"></i> Notes</a>
                    <a href="https://stucsit.blogspot.com/p/se-software-engineering.html" target="_blank"
                      className="chip-link qbank" rel="noreferrer"><i className="fa-solid fa-graduation-cap"></i> Q-Bank</a>
                    <a href="https://stucsit.blogspot.com/2025/07/2-1-and-2-2-pyq-of-ds-ade-coa-oops-coi.html"
                      target="_blank" className="chip-link prev-papers" rel="noreferrer"><i className="fa-solid fa-paste"></i> Prev Papers</a>
                    <button data-igris-year="II Year" data-igris-semester="Semester IV" data-igris-subject="Software Engineering" className="chip-link igris"><i className="fa-solid fa-robot"></i> Ask IGRIS</button>
                  </div>
                </div>
              </>}</div>
            </div>
    
            
            <div className="semester-accordion-card">
              <div className="sem-card-trigger" data-accordion="sem5-panel">
                <div className="sem-trigger-left">
                  <i className="fa-solid fa-book-bookmark"></i>
                  <div>
                    <h3>Semester V & VI</h3>
                    <span>B.Tech III Year</span>
                  </div>
                </div>
                <i className="fa-solid fa-chevron-down arrow-toggle"></i>
              </div>
    
              <div className="sem-expandable-panel" id="sem5-panel">{slots ? slots[4] : <>
                <div className="subject-row-entry">
                  <h4>Computer Networks (CN)</h4>
                  <div className="resource-badge-chips-row">
                    <a href="https://stucsit.blogspot.com/p/computer-networks-cn-notes.html" target="_blank"
                      className="chip-link notes" rel="noreferrer"><i className="fa-solid fa-file-powerpoint"></i> Notes</a>
                    <a href="https://stucsit.blogspot.com/p/computer-networks-cn-notes.html" target="_blank"
                      className="chip-link manual" rel="noreferrer"><i className="fa-solid fa-code"></i> Lab Manual</a>
                    <a href="https://stucsit.blogspot.com/p/computer-networks-cn-notes.html" target="_blank"
                      className="chip-link qbank" rel="noreferrer"><i className="fa-solid fa-graduation-cap"></i> Q-Bank</a>
                    <a href="https://stucsit.blogspot.com/2026/03/3-2-pyq.html" target="_blank"
                      className="chip-link prev-papers" rel="noreferrer"><i className="fa-solid fa-paste"></i> Prev Papers</a>
                    <button data-igris-year="III Year" data-igris-semester="Semester V & VI" data-igris-subject="Computer Networks" className="chip-link igris"><i className="fa-solid fa-robot"></i> Ask IGRIS</button>
                  </div>
                </div>
    
                <div className="subject-row-entry">
                  <h4>Design & Analysis of Algorithms (DAA)</h4>
                  <div className="resource-badge-chips-row">
                    <a href="https://stucsit.blogspot.com/p/daa-notes.html" target="_blank" className="chip-link notes" rel="noreferrer"><i
                        className="fa-solid fa-file-powerpoint"></i> Notes</a>
                    <a href="https://stucsit.blogspot.com/p/daa-notes.html" target="_blank" className="chip-link qbank" rel="noreferrer"><i
                        className="fa-solid fa-graduation-cap"></i> Q-Bank</a>
                    <a href="https://stucsit.blogspot.com/2026/03/3-2-pyq.html" target="_blank"
                      className="chip-link prev-papers" rel="noreferrer"><i className="fa-solid fa-paste"></i> Prev Papers</a>
                    <button data-igris-year="III Year" data-igris-semester="Semester V & VI" data-igris-subject="Design & Analysis of Algorithms" className="chip-link igris"><i className="fa-solid fa-robot"></i> Ask IGRIS</button>
                  </div>
                </div>
    
                <div className="subject-row-entry">
                  <h4>Automata Theory & Compiler Design</h4>
                  <div className="resource-badge-chips-row">
                    <a href="https://stucsit.blogspot.com/p/atcd.html" target="_blank" className="chip-link notes" rel="noreferrer"><i
                        className="fa-solid fa-file-powerpoint"></i> Notes</a>
                    <a href="https://stucsit.blogspot.com/p/atcd.html" target="_blank" className="chip-link qbank" rel="noreferrer"><i
                        className="fa-solid fa-graduation-cap"></i> Q-Bank</a>
                    <a href="https://stucsit.blogspot.com/2026/03/3-2-pyq.html" target="_blank"
                      className="chip-link prev-papers" rel="noreferrer"><i className="fa-solid fa-paste"></i> Prev Papers</a>
                    <button data-igris-year="III Year" data-igris-semester="Semester V & VI" data-igris-subject="Automata Theory & Compiler Design" className="chip-link igris"><i className="fa-solid fa-robot"></i> Ask IGRIS</button>
                  </div>
                </div>
              </>}</div>
            </div>
          {slots?.[5]}</div>
        </section>
      </div>
  )
}
