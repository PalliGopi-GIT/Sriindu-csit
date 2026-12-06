# Legacy vs upgraded CSIT site — parity review and recovery plan

**Status:** owner review gate. No UI/UX or content implementation was performed.
**Date:** 6 December 2026
**Branch:** `upgrade/v2` at `99093d2` (WP7 changes remain uncommitted and were not altered)
**Legacy reference:** https://sriindu-csit.vercel.app/ and `legacy/` in this checkout
**Upgraded reference:** local production build on `http://localhost:3000` (`next start`, BUILD_ID `cxA32msrvb6QvN_J4hFev`, built 2026-12-06 01:14)
**Evidence:** [visual contact sheet](parity/index.html) · [capture data](parity/capture.json) · [summary](parity/summary.json) · [interaction record](parity/interactions/interactions.json)

> This is a comparison and recovery plan, not an approval to rebuild. It separates
> missing content (migration not run yet) from missing functionality (removed in the
> upgrade) so the owner can approve the right work.

---

## 1. Executive summary

The upgraded site is a **new, better-engineered shell over a content model that is still mostly empty**. The architecture, publishing workflow, security, media handling and SEO are real improvements and should be kept. But the public result is **not a faithful continuation of the department site**:

- The legacy site is **photo-led, icon-led and section-rich**. The upgraded site is text-first, system-font and largely empty.
- Legacy home has **5 content layers** (news rotator, photo hero, stats, four pillars, two leadership messages). The upgraded home has a gradient hero and new quick-links/notices/events modules, but **none of the five legacy layers**.
- The 15 legacy views had **73 images, 3 videos, 17 note subjects, 13 gallery slides, 10 faculty cards, 6 lab photos and 12 recruiter logos**. The current public site shows **synthetic test fixtures** and empty states on most routes.
- Navigation lost the **4 grouped dropdowns, the mobile hamburger and the iconography**, replacing them with 11 flat links. At 390 px the header is **173 px tall with 11 wrapped links and no menu button**.
- Page height fell sharply: home mobile **6,496 → 4,074 px**, faculty **6,021 → 1,935 px**, objectives **5,289 → 1,694 px**, gallery **4,357 → 1,891 px**, placement guide **8,076 → 2,279 px**.
- The biggest single visual loss is the **campus photography**: the legacy home hero is a five-image campus carousel; the upgraded hero is a flat brand gradient with no photograph.
- Several legacy capabilities are **not just unimported; they have no path yet**: hero/news/pillars/leadership content, structured objectives and POs, academic-calendar links, the six individual labs, gallery videos, the placement guide layout and the contact-detail layout.
- The preview also exposes **synthetic records labelled "verified"** (placement report, faculty, programme) and test records such as "Probe 3 initial draft". That must be cleaned before any shared preview, independent of the legacy work.

**Recommendation:** approve a phased **restore-not-redesign** programme. Keep the new architecture; restore the legacy identity, section order, imagery, navigation and interactions as data-driven components. Do not copy the legacy HTML/CSS wholesale, and do not re-publish unverified figures.

### Verdict by area

| Area | Legacy | Upgraded today | Verdict | Severity |
|---|---|---|---|---|
| Brand identity | Outfit/Plus Jakarta, Font Awesome, strong photography, large radii, accent colours | System font, no icon set, almost no photography, flatter cards | **Regressed** | Critical |
| Header/nav | Grouped dropdowns, icons, mobile hamburger, active states | 11 flat links, no dropdowns, no mobile menu | **Regressed** | Critical |
| Home | 5 layers, 7 images | Gradient hero + new modules, 0 legacy layers | **Replaced / content absent** | Critical |
| Core pages | 15 rich views | 15 routes, mostly empty or synthetic | **Content pending + presentation removed** | Critical |
| Footer | Logo, description, 4 columns, EAPCET code | 3 columns, no logo, no code | **Regressed** | High |
| Publishing | Git commit only | Draft → review → publish → archive + audit | **Improved** | — |
| Security | Open AI endpoints, no CMS auth | Protected IGRIS, scoped CMS roles, rate limits | **Improved** | — |
| SEO/routing | One hash document, no sitemap | Real routes, canonical, sitemap, JSON-LD | **Improved** | — |
| Media pipeline | 54 MB in Git/LFS, no variants | Re-encode, EXIF strip, caps, object storage | **Improved** | — |
| Content truthfulness | Unsourced stats/accreditation | Verification states, explicit pending labels | **Improved policy, but test fixtures undermine it** | High |
| Search | Client-side faculty/notes filters only | Site-wide search + filters | **Improved** | — |
| Accessibility | Inline handlers, no reduced motion, hover-only carousel | Skip link, landmarks, focus, reduced-motion base | **Improved foundations, but carousels/menus absent** | — |

---

## 2. What the upgrade does better (keep this)

These are not reasons to accept the visual loss; they are the parts the recovery must not break.

1. **Real routes and indexable pages.** `/#/faculty` is now `/faculty`, with canonical URLs, `sitemap.xml`, `robots.txt`, per-page metadata and breadcrumbs.
2. **Database-driven content.** Notices, faculty, facilities, resources, albums, events and placements can be edited without a developer or deploy.
3. **Publishing workflow.** Draft, in-review, published and archived states; publisher approval; version history; audit records; scoped roles.
4. **IGRIS protection.** Server-side key, request size and message limits, per-client and global usage caps, origin checks, timeouts, safe error mapping and honest disabled-state fallback. The legacy endpoints were open.
5. **Media handling.** Magic-byte type detection, re-encode, EXIF/GPS stripping, pixel and byte caps, checksums, immutable keys, reference protection and CDN delivery.
6. **Search.** Published-only site search with type grouping; legacy only had two client-side filters.
7. **Accessibility foundations.** Skip link, landmarks, one H1 per page, visible focus, reduced-motion support, semantic lists and no inline `onclick`.
8. **Honest verification.** The site can say "not verified" instead of presenting unsourced placement or accreditation claims as fact.
9. **New modules with no legacy equivalent.** Events, announcements, achievements, album detail pages, facility detail pages, faculty profiles, privacy and accessibility statements.
10. **Operational maturity.** CI configuration, tests, backups/restore runbook, upload limits and monitoring hooks.

The recovery plan below restores the legacy experience **inside** these boundaries.

---

## 3. Method and evidence

### 3.1 Sources compared

| Source | Use |
|---|---|
| `legacy/index.html`, `legacy/style.css`, `legacy/script.js` | Verbatim structure, copy, styles and interaction logic |
| https://sriindu-csit.vercel.app/ | Live visual reference and interaction capture |
| `http://localhost:3000` | Current upgraded production build |
| [content inventory](content-inventory.md) | Per-view text, cards, images, links and claims (WP0) |
| [baseline](baseline.md) | Legacy Lighthouse/HAR/header measurements (WP0) |
| [migration summary](../migration/summary.md) | What the importer can and cannot carry |

### 3.2 Capture conditions

- Playwright Chromium, fresh context per route.
- Viewports: **1440×900 desktop**, **834×1112 tablet**, **390×844 mobile**.
- Full-page JPEGs after scrolling to load lazy media, plus page metrics, headings, nav, links, buttons, forms, present landmarks, console errors and failed requests.
- **93 page captures** (45 legacy, 48 upgraded) and **11 interaction screenshots** plus the interaction record.
- Legacy live site and local upgraded build were captured on 6 December 2026 (`09:03Z`).
- The local build includes uncommitted WP7 layout/robots/upload-limit changes. That is the build the owner is reviewing; it is not the last commit.

### 3.3 Limits of this review

- The legacy document contains all 15 views in one DOM. Document-wide counts (23 sections, 73 images) are **not** per-view counts. Per-view numbers below come from slicing `legacy/index.html`.
- The upgraded database currently holds **synthetic fixtures**, so "empty" and "synthetic" are both signs of missing real content, not proof that the rendering model is wrong.
- IGRIS is disabled locally because `TOKENROUTER_API_KEY` is absent. Its UI code exists; live answers were not tested.
- WP7 tests were not recovered in this pass; this review does not claim they are green.
- Manual screen-reader and keyboard passes were not run; the interaction script covers mouse/keyboard-basic behaviour only.
- No Lighthouse run was made against the upgraded build in this pass. Legacy baseline numbers are from WP0 and are not presented as upgraded results.

---

## 4. Global shell comparison

### 4.1 Header and navigation

| Element | Legacy | Upgraded today | Status |
|---|---|---|---|
| Brand lockup | Full college logo image + "Department of CSIT" + "Sri Indu College (Autonomous)" | Emblem + department/college text | Partial |
| Primary links | Home, Academics ▾, Infrastructure ▾, Faculty ▾, Student Corner ▾, Placement Guide, Contact | 11 flat links (Home, About, Academics, Faculty, Infrastructure, Placements, Resources, Events, Gallery, Contact, Search) | Regressed |
| Dropdowns | 4 groups with icons and sublinks (Objectives, Calendar, Labs, Classrooms, Library, Seminar, Teaching, Technical, Publications, Gallery, Placements, Notes) | None | Removed |
| Icons | Font Awesome on every nav item and many cards | None | Removed |
| Active state | `nav-active` highlight and active sublink | Hover colour only; no current-route state | Regressed |
| Mobile menu | Hamburger at ≤900 px, slide-down panel, closes on outside click | 11 links wrap into 3 rows; no menu button | Removed |
| Mobile header height | Compact bar + menu button | **173 px** at 390 px; 11 links, no overflow | Regressed |
| Keyboard | Dropdowns open with `:focus-within`; no `aria-expanded` | Simple links; no grouped menu | Different |
| Hash compatibility | Hash router | `/#/faculty` → `/faculty` redirect works | Improved |

**Evidence:** [legacy dropdown](parity/interactions/legacy-home-nav-dropdown--desktop.jpg) · [legacy mobile menu](parity/interactions/legacy-mobile-menu-open--mobile.jpg) · [upgraded mobile header](parity/interactions/upgraded-home-header--mobile.jpg).

**Recovery direction:** restore the **legacy grouping and labels**, but as accessible disclosure menus (button + `aria-expanded`, Escape, focus return). On mobile use a real drawer/dialog with focus trap. Keep new routes reachable (Events, Notices, Search) under a clearly labelled group rather than adding more top-level items.

Recommended grouping:

| Group | Items |
|---|---|
| Home | `/` |
| Academics | About / Objectives, Academic Calendar, Resources, Subjects |
| Infrastructure | Laboratories, Classrooms, Library, Seminar Hall |
| Faculty | Teaching Faculty, Technical Staff, Publications |
| Student Corner | Gallery, Placements, Notes & Resources, Events, Notices |
| Placement Guide | `/placement-guide` (restored route) |
| Contact | `/contact` |
| Utility | Search (icon/button), Staff sign-in in footer |

### 4.2 Footer

| Element | Legacy | Upgraded today | Status |
|---|---|---|---|
| Logo + description | Full logo, department description, autonomous note | Text only | Removed |
| Columns | Academics, Infrastructure, Faculty & Staff, Career Core | Announcements/Faculty/Academics/Infrastructure/Placements/Resources/Events/Gallery/Achievements/Search/Contact/IGRIS (flat) | Replaced |
| Bottom bar | Copyright + EAPCET/ICET code + "Autonomous Institution" | Copyright + "Draft preview; not for public indexing" | Regressed |
| Policies | None | Privacy, Accessibility, Staff sign-in | Improved |

**Recovery direction:** restore the four legacy columns and identity block; add the policy/sign-in links in a discreet fifth area. Only publish EAPCET code/autonomous wording after the owner confirms it.

### 4.3 Typography and iconography

- Legacy: **Outfit** display font, **Plus Jakarta Sans** body, **Poppins** fallback; heavy use of **Font Awesome 6.5**. This is a large part of the site's personality.
- Upgraded: system UI stack, no display face, no icon set. It reads as a generic admin template rather than the department site.
- **Recovery direction:** self-host **Outfit** and **Plus Jakarta Sans** (both OFL) with `next/font/local`, subset Latin, `display: swap`, only the weights actually used. Replace Font Awesome with a small inline-SVG icon component (no CDN request, no CSP exception). Preserve icon meanings in nav, stat cards, spec cards, buttons and gallery controls.

### 4.4 Colour, shape and density

- Brand blues are preserved (`#1d4ed8`, `#0f2b82`, `#172554`) and accent colours exist in tokens, but the upgraded pages rarely use cyan/amber/emerald/purple.
- Legacy radii: 8/14/20/28 px; upgraded mostly 12 px (`rounded-xl`). Legacy cards feel softer and larger.
- Legacy shadows, glow and hover lifts are largely absent; upgraded cards are flat bordered boxes.
- Legacy pages are denser: photo cards, badge pills, spec groups and section labels. Upgraded pages are sparse text blocks.
- **Recovery direction:** add radius/shadow/accent tokens to `globals.css`, then apply them through components. Do not restore decorative excess at the cost of contrast or performance.

### 4.5 Motion and feedback

| Legacy motion | Upgraded | Status |
|---|---|---|
| News item rotation + dismiss | None | Removed |
| Hero crossfade + 5 s autoplay + hover pause | None | Removed |
| Animated number counters | None (static verified values only) | Removed |
| Scroll-reveal on sections | None | Removed |
| Card hover lift, icon pulses, typing dots | Minimal hover only | Mostly removed |
| Gallery slide + video controls | None | Removed |
| Scroll-to-top after 350 px | None | Removed |

**Recovery direction:** restore the **feel**, not the inaccessible implementation. Every autoplay gets pause/play, keyboard control and `prefers-reduced-motion` disablement. Counters must render the final value server-side and only animate when a verified number exists.

### 4.6 Responsive behaviour

- Captures show no horizontal overflow at 390/834/1440 on the upgraded routes.
- The mobile header is the main failure: 11 links wrap, the header consumes 173 px and there is no compact menu.
- Legacy page heights at 390 px are much larger because content is present; the target is not to match the pixel height, but to restore the sections.
- **Recovery direction:** test every restored section at 390 px; carousels must remain swipe/keyboard operable; spec grids collapse to one column; footer stacks.

---

## 5. Page-by-page comparison

The table below is the quick matrix. Detailed notes follow.

| # | Legacy view | Upgraded route | Content | Layout | Interactions | Severity |
|---|---|---|---|---|---|---|
| 1 | Home | `/` | 5 legacy layers absent; new modules present | Replaced | News/hero/counters removed | Critical |
| 2 | Objectives | `/about` (+ `/pages/objectives`) | Vision, mission, PEO/PSO/POs not rendered | Replaced | n/a | Critical |
| 3 | Academic calendar | `/academics#calendar` | 3 year cards/links absent | Replaced | n/a | High |
| 4 | Laboratories | `/infrastructure#laboratories` | 6 labs + 9 specs absent | Consolidated | Carousel removed | Critical |
| 5 | Classrooms | `/infrastructure#classrooms` | 4 photos + 6 specs absent | Consolidated | Carousel removed | High |
| 6 | Library | `/infrastructure#library` | 9 photos + 6 specs absent | Consolidated | Carousel removed | High |
| 7 | Seminar hall | `/infrastructure#seminar-hall` | 4 photos + 6 specs absent | Consolidated | Carousel removed | High |
| 8 | Teaching faculty | `/faculty` | 10 profiles absent | Replaced | Live search removed | Critical |
| 9 | Technical staff | `/faculty#technical-staff` | 1 profile absent | Section preserved | n/a | Medium |
| 10 | Gallery | `/gallery` | 10 photos, 3 videos, 4 albums absent | Replaced | Carousel/video/filter/memory board removed | Critical |
| 11 | Placements | `/placements` | 4 stats, 12 logos absent (policy) | Replaced | Counters removed | High |
| 12 | Notes | `/resources` | 5 semesters, 17 subjects, 62 links absent | Replaced | Accordion/search/IGRIS chips removed | High |
| 13 | IGRIS | `/igris` | UI exists, disabled locally | Replaced | Subject launch/mode context removed | High |
| 14 | Placement guide | `/placements#guide` | 8 portals + 4-year roadmap absent | Removed | n/a | High |
| 15 | Contact | `/contact` | All details pending verification | Replaced | Map/hours/accreditation absent | Medium |

---

### 5.1 Home

**Legacy sections (in order):**

1. **News bar** — 6 rotating messages, dismiss button, `sessionStorage` persistence, `aria-live`.
2. **Hero** — 5 campus photos, dark overlay, accreditation tag, headline, subheadline, "Explore Academics" and "Placement Guide" buttons, prev/next arrows, 5 s autoplay, pause on hover.
3. **Stats strip** — 4 animated counters: 720+, 92%, 20 LPA, 12+.
4. **Four pillars** — AI/ML, Cloud/DevOps, Full-Stack, Cybersecurity; each with icon, copy and 4 topic tags.
5. **Leadership** — HOD and Chairman cards with photo, quote, name and title.

**Upgraded today:**

- Gradient hero with a different headline, three CTAs (announcements, academics, search).
- 8 quick-link cards.
- Latest announcements (synthetic fixtures, including "Probe 3 initial draft" and duplicate "Probe 3 published").
- Upcoming events (empty).
- Department highlights (synthetic placement report + synthetic lab).

**Evidence:** [legacy desktop](parity/legacy/home--desktop.jpg) · [legacy tablet](parity/legacy/home--tablet.jpg) · [legacy mobile](parity/legacy/home--mobile.jpg) · [upgraded desktop](parity/upgraded/home--desktop.jpg) · [upgraded mobile](parity/upgraded/home--mobile.jpg).

**Assessment:** The new modules are useful, but the home page has lost its identity. The campus photography, news, stats, pillars and leadership are the department's public face; none are present. This is **both** a content-migration gap and a presentation/feature gap. The hero/news/counters are not covered by the current importer.

**Recovery:** keep the new announcements/events/highlights, but place them after the restored legacy layers: news → hero → stats → pillars → leadership → notices/quick links → events/highlights. Source news, hero images, pillars and leadership from a new `Homepage` global (or SiteSettings groups), not hardcoded HTML.

---

### 5.2 Objectives / vision

**Legacy:** hero, institution vision and mission (IM1–IM3), department vision and mission (DM1–DM3), 3 PEOs, 3 PSOs, 12 POs, all in two-column icon cards.

**Upgraded:** `/about` has a plain page header, a list of published "pages", and a verification explanation. Objectives content is not rendered. The importer can store the objectives page as a generic rich-text page under `/pages/objectives`, but:
- `buildLexicalBody` flattens headings, lists and cards into paragraphs (60-block cap);
- the about page only lists pages in the `about` section, so the structure is not recreated;
- there is no model for vision/mission/PEO/PSO/PO blocks.

**Evidence:** [legacy desktop](parity/legacy/objectives--desktop.jpg) · [legacy mobile](parity/legacy/objectives--mobile.jpg) · [upgraded about](parity/upgraded/about--desktop.jpg).

**Assessment:** content pending import **and** presentation removed. This is critical because vision/mission/POs are core accreditation content.

**Recovery:** render a structured About page with sections (Institution Vision, Institution Mission, Department Vision, Department Mission, PEOs, PSOs, POs) driven by a typed model or a rich-text page that preserves headings/lists. Keep the verification note. Add anchors for deep links.

---

### 5.3 Academic calendar

**Legacy:** hero, 3 year cards (B.Tech II, III, IV) with calendar icons, descriptions and Google Drive buttons.

**Upgraded:** `/academics` has Programmes, Regulations, Academic Calendar and Subjects sections. The calendar section reads `academic_calendar` resources; none exist. The subject section has `<details>` accordions (a good pattern) but no data.

**Evidence:** [legacy desktop](parity/legacy/academic-calendar--desktop.jpg) · [upgraded academics](parity/upgraded/academics--desktop.jpg).

**Assessment:** content missing; the parser does **not** parse the calendar page, so the three Drive links have no migration path. Two legacy cards share one Drive link; this must be verified before import.

**Recovery:** add a calendar parser or import calendar resources as `academic_calendar` rows with year, title, link and verification flag. Restore the three year cards as a data-driven grid; open links in a new tab with `rel="noopener noreferrer"`.

---

### 5.4 Laboratories

**Legacy:** intro ("8 labs, 300+ workstations"), 6 lab photo cards (LAB-I to LAB-VI with names), 3 spec cards (Lab Scale, Hardware & AV, Software Stack) with 9 bullet items.

**Upgraded:** `/infrastructure` lists facilities by category; the detail page supports features and a photo grid. Only a synthetic lab exists. The importer collapses the entire laboratories page into **one** facility named "Department Laboratories" with 6 photos, loses the six lab names/captions, and does not attach photos on apply (media approval is separate).

**Evidence:** [legacy desktop](parity/legacy/laboratories--desktop.jpg) · [legacy mobile](parity/legacy/laboratories--mobile.jpg) · [upgraded infrastructure](parity/upgraded/infrastructure--desktop.jpg).

**Assessment:** content and structure both lost. The target model exists (Facilities + photos + features), but the import mapping is lossy.

**Recovery:** decide whether the six labs are six facility records or one page-level facility with six captioned photos. Recommended: six lab records (name, caption, photo, features) plus a page intro/spec group for the shared lab-scale/hardware/software facts. Restore the photo grid and spec cards.

---

### 5.5 Classrooms, library and seminar hall

**Legacy:**

- Classrooms: 4-photo carousel, 3 spec cards (Smart Projection, Connectivity, Ergonomics).
- Library: 9-photo carousel, 3 spec cards (Print Resources, Digital Library, Services).
- Seminar hall: 4-photo carousel, 3 spec cards (Capacity, AV, Live Streaming).

**Upgraded:** one facility per category at most; no carousels; the detail page shows a static photo grid and a bullet list. Content is absent.

**Evidence:** [classrooms](parity/legacy/classrooms--desktop.jpg) · [library](parity/legacy/library--desktop.jpg) · [seminar](parity/legacy/seminar-hall--desktop.jpg) · [upgraded](parity/upgraded/infrastructure--desktop.jpg).

**Assessment:** same consolidation issue as labs. The four legacy pages became sections of one page, which is acceptable, but the carousels and per-page intro/spec layout were not rebuilt.

**Recovery:** use a shared `PhotoCarousel` and `SpecGroup` component on facility detail pages; keep section anchors for nav. Ensure one LCP image per page, lazy-load the rest.

---

### 5.6 Teaching faculty

**Legacy:** hero, live search box, "Department Leadership & Associate Professors" (HOD), "Assistant Professors" (9 cards). Each card: photo or initials, name, qualification, designation badge, joining date, email. 10 cards total; 7 photos.

**Upgraded:** flat list of synthetic faculty, plus a technical-staff section and a publications placeholder. Profiles are rich (qualification, joining date, email) and are a genuine upgrade. But:
- no live search;
- no leadership/assistant grouping;
- cards are compact horizontal rows, not the legacy photo cards;
- photos and real records are not imported;
- email consent and domain inconsistencies are unresolved.

**Evidence:** [legacy desktop](parity/legacy/faculty--desktop.jpg) · [legacy search](parity/interactions/legacy-faculty-search--desktop.jpg) · [upgraded](parity/upgraded/faculty--desktop.jpg).

**Assessment:** content pending import + search/grouping removed. Search is a well-understood client-side enhancement; grouping can be a display field or derived from designation.

**Recovery:** restore the two groups and the photo-card grid; add a client-side filter over name/qualification/designation/email with a no-JS fallback (all cards visible). Keep profile pages and link cards to them. Do not publish emails until approved.

---

### 5.7 Technical staff

**Legacy:** hero, one card (name, staff ID, designation badge, role, email). **Upgraded:** a technical-staff section with a synthetic record. **Assessment:** content pending import; layout is acceptable but should match the faculty card system. **Recovery:** import the record; show staff ID/role only if verified; use the same card component.

---

### 5.8 Gallery

**Legacy:**

- 10-photo carousel with captions/alt text.
- 3-video carousel (loop, ±10 s skip, mute toggle, no poster/controls).
- 4 filter chips (All, Cultural, Fests, Workshops).
- 4 external Google Photos album cards (duplicate links exist).
- "Preserve Our CSIT Journey" memory board + contribution email.

**Upgraded:** `/gallery` has year/category filters and synthetic album cards; album detail shows grid photos and an external album link. No photo/video carousel, no videos, no memory board, no filter chips (server-side selects instead).

**Evidence:** [legacy desktop](parity/legacy/gallery--desktop.jpg) · [legacy mobile](parity/legacy/gallery--mobile.jpg) · [legacy filter](parity/interactions/legacy-gallery-filter--desktop.jpg) · [upgraded](parity/upgraded/gallery--desktop.jpg).

**Assessment:** content pending (photos/albums) **and** capability removed (videos, carousel, memory board). Videos are a hard blocker: the Media collection accepts JPEG/PNG/WebP/AVIF/PDF only, with a 5 MB cap; all 3 legacy MP4s exceed it.

**Recovery:** restore the photo carousel and filter chips; add a video carousel with poster, click-to-play, native controls, captions/transcript where available, and **zero video requests before play**. Host/transcode videos externally or add an approved video pipeline. Keep external album cards and flag duplicate URLs. Restore the memory board with a moderated contact route, not an open upload.

---

### 5.9 Placements

**Legacy:** 4 stat boxes (20 LPA, 45+ companies, 92%, 180+ offers), 12 recruiter logos, no cohort/denominator/source.

**Upgraded:** a synthetic "verified" report (100 eligible, 80 placed, 80%, 90 offers, ₹20/6.5/6 LPA), a synthetic recruiter, and an honest placement-guide "being reviewed" state.

**Evidence:** [legacy desktop](parity/legacy/placements--desktop.jpg) · [upgraded](parity/upgraded/placements--desktop.jpg).

**Assessment:** the old figures are unverified and must not be published as fact. The design (counter strip + recruiter grid) can be restored with approved data. The synthetic report currently carries a **"Verified source on file"** badge — a contradiction that must be fixed.

**Recovery:** restore the counter/grid layout; drive every number from an approved report with cohort/denominator/source; if not approved, show a neutral "figures pending verification" block rather than a counter. Recruiter logos only with a verified relationship; otherwise text list or omit. Remove "verified" status from seeds.

---

### 5.10 Notes / resources

**Legacy:** 5 semester accordions (I, II, III, IV, V&VI), 17 subject rows, each with Notes / Lab Manual / Q-Bank / Previous Papers links and an "Ask IGRIS" button; live search filters subjects and hides empty semesters.

**Upgraded:** `/resources` has a server-side filter form (year, semester, type, query) and one synthetic resource card. `/academics` has subject `<details>` but no resources linked. No semester accordions, no subject rows, no IGRIS launch.

**Evidence:** [legacy desktop](parity/legacy/notes--desktop.jpg) · [legacy search](parity/interactions/legacy-notes-search--desktop.jpg) · [upgraded](parity/upgraded/resources--desktop.jpg).

**Assessment:** content pending (62 links, unverified Blogspot ownership) **and** interaction/layout removed. The data model supports resources linked to subjects/year/semester; the parser does not create Subject rows, so grouping must be rebuilt.

**Recovery:** restore semester accordions and subject rows; group resources by year/semester/subject; keep the server filter as a fallback; add client-side search and IGRIS chips. All external links must be verified before public display. The accordion must work without JS (`<details>` is a good base).

---

### 5.11 IGRIS

**Legacy:** subject badge, Study/Exam mode indicator and toggle, chat transcript, input, quick cards (Study, Exam, Source Citations), "Back to Notes". Subject context is launched from a notes chip (e.g. "Matrices & Calculus (I Year - Semester I)").

**Upgraded:** a modern chat component exists with optional subject input, mode toggle, safety notice and streaming. Locally it shows "IGRIS is not enabled in this environment" and **zero form inputs** because the key is absent. The notes-to-IGRIS launch is missing; there is no subject badge on the page.

**Evidence:** [legacy subject context](parity/interactions/legacy-igris-subject-context--desktop.jpg) · [upgraded disabled state](parity/interactions/upgraded-igris-form--desktop.jpg) · [upgraded page](parity/upgraded/igris--desktop.jpg).

**Assessment:** backend preserved and improved; UI identity and integration removed. The disabled state is honest and should remain.

**Recovery:** add `?subject=&year=&semester=` (or a small client store) so notes chips open IGRIS with a badge and a pre-filled first message; add "Back to notes"; keep the mode toggle; keep the disabled state when no key. Do not expose new model access or bypass rate limits.

---

### 5.12 Placement guide

**Legacy:** hero, "Top Free Coding & Preparation Portals" (8 resource cards with logos), "The Engineering Placement Roadmap" (4 year cards), external links.

**Upgraded:** `/placements#guide` shows "The placement guide is being reviewed" and a link to resources. The importer stores the guide as a generic page (`/pages/placement-guide`), but nothing links to it and the layout is flattened.

**Evidence:** [legacy desktop](parity/legacy/placement-guide--desktop.jpg) · [legacy mobile](parity/legacy/placement-guide--mobile.jpg) · [upgraded placements](parity/upgraded/placements--desktop.jpg).

**Assessment:** content imported only as an orphan page; the dedicated experience is removed. One external logo (`aixploria.com`) is hotlink-blocked on the live legacy site, so it must not be copied as-is.

**Recovery:** make `/placement-guide` a real route (or a full section with anchor and nav entry), render the 8 portal cards and 4 year roadmap from structured data; validate every external URL; self-host permitted logos or use text links.

---

### 5.13 Contact

**Legacy:** hero, two panels: address, 3 phone numbers, EAPCET code, Google Maps button; 4 emails (department Gmail, principal, admissions, placement), working hours, accreditation credentials, email button.

**Upgraded:** four definition rows reading SiteSettings, all "Pending department confirmation"; no map, hours, code or accreditation.

**Evidence:** [legacy desktop](parity/legacy/contact--desktop.jpg) · [upgraded](parity/upgraded/contact--desktop.jpg).

**Assessment:** content withheld **by policy**, not lost by accident. The layout is also simplified. The owner must verify each detail; the legacy Gmail and mixed email domains are open questions.

**Recovery:** restore the two-panel layout and map/hours/accreditation fields, each with a verification flag. Publish only confirmed values; keep the honest pending state for the rest. Add the map link only after confirming it.

---

### 5.14 New routes with no legacy equivalent

`/events`, `/announcements`, `/announcements/[slug]`, `/achievements`, `/search`, `/privacy`, `/accessibility`, faculty profiles, facility details and album details are genuine improvements. Keep them and link them from the restored navigation/footer. They should not be used as an argument to drop legacy sections.

---

## 6. Feature and interaction matrix

| Feature | Legacy evidence | Upgraded today | Classification | Recovery priority |
|---|---|---|---|---|
| News rotator | 6 messages, `aria-live`, dismiss persists in session; [shot](parity/interactions/legacy-home-news-dismissed--desktop.jpg) | None | Removed | P1 |
| Hero carousel | 5 slides, autoplay 5 s, arrows, hover pause; next slide verified | None | Removed | P1 |
| Animated stat counters | 4 counters reach 720+/92%/20 LPA/12+ | Static/synthetic report only | Removed (and unsafe without verification) | P1 with data gate |
| Nav dropdowns | 4 groups, icons, focus-within; verified visible | None | Removed | P0 |
| Mobile hamburger | Opens `nav-links.active`; verified visible at 390 px | None; 11 wrapped links | Removed | P0 |
| Active nav state | `nav-active` / active sublink | Hover only | Removed | P0 |
| Faculty live search | 11 cards → 1 for "Sumanjali" | None | Removed | P1 |
| Notes accordions | 5 cards; panel 0 → 242 px | None (resources list) | Removed | P1 |
| Notes live search | 5 cards → 1 for "DBMS" | Server-side filter | Replaced | P1 |
| IGRIS subject launch | Badge "Matrices & Calculus (I Year - Semester I)" + intro; mode toggles to Exam | Optional subject field only; no launch | Removed | P1 |
| Gallery photo carousel | 13 slides incl. videos; next slide verified | Album grids only | Removed | P1 |
| Gallery videos | 3 MP4s, ±10 s, mute, loop | None; Media rejects video | Blocked | P2 |
| Gallery filter chips | 4 chips; workshops → 1 album | Server selects | Replaced | P2 |
| External album cards | 4 Drive/Photos cards; duplicates exist | Album model supports external URL | Pending content | P2 |
| Memory board | "Preserve Our CSIT Journey" + email | None | Removed | P2 |
| Scroll reveal | `.reveal-on-scroll` + IntersectionObserver | None | Removed | P3 |
| Scroll-to-top | Appears after 350 px; verified `display:flex` | None | Removed | P2 |
| Site search | None | 8 grouped results for "synthetic"; verified | **New / improved** | Keep |
| Hash redirects | Hash router | `/#/faculty` → `/faculty`; verified | **New / improved** | Keep |
| IGRIS disabled fallback | n/a | Clear "not enabled" state; verified | **New / improved** | Keep |
| Accordion a11y | Div/onclick, no ARIA | `<details>` on academics; no notes UI | Mixed | P1 |
| Reduced motion | Not implemented | Base CSS rule exists | **Improved base** | Use in every new motion |

### 6.1 Interaction evidence summary

- News: 6 messages; dismiss sets `sessionStorage` and survives reload.
- Hero: 5 slides; next changes "Sri Indu Main Block Campus" → "Campus Quadrangle Exterior".
- Nav: dropdown visibility becomes `visible`; mobile menu opens with class `nav-links active`.
- Counters: after animation, `["720+","92%","20 LPA","12+"]`.
- Faculty: 11 cards in the document; search "Sumanjali" leaves 1 visible.
- Notes: 5 semester cards, 17 subject rows; search "DBMS" leaves 1 card; panel 0 → 242 px.
- Gallery: 13 slides, 3 videos; next changes the slide; filter "workshops" leaves 1 album.
- IGRIS: subject badge and intro update; mode changes Study → Exam.
- Scroll-top: `display:flex` after scrolling 1,200 px.
- Upgraded hash redirect, search results and mobile header measured (173 px, 11 links, no menu button).

---

## 7. Content migration vs functionality removal

### 7.1 Already inventoried by the importer (not published)

From `docs/migration/summary.md` (173 rows, 54.0 MB media):

| Kind | Rows | Status / caveat |
|---|---:|---|
| Faculty | 10 | `pending-apply`; photos separate; email consent unresolved |
| Staff | 1 | `pending-apply` |
| Gallery albums | 4 | `pending-apply`; external URLs preserved; duplicate URLs flagged |
| Resources | 62 | `pending-apply`; Blogspot ownership/permission unverified |
| Facilities | 4 | `pending-apply`; whole pages collapsed to one record each; photos not attached on apply |
| Companies | 12 | `pending-apply`; logo files separate; relationship unverified |
| Pages | 6 | `pending-apply`; flattened rich text; some are orphaned |
| Media | 70 | 50 raster `pending-approval`; 3 MP4 `blocked`; 17 SVG `skipped` |
| Stats | 4 | `skipped`; no source/cohort/denominator |

Totals: **99 pending-apply, 50 pending-approval, 21 skipped, 3 blocked**. Nothing is published. Applying the migration now would create **drafts without most photos/covers/logos**, because media approval is a separate step.

### 7.2 Content the importer does not cover, or covers lossily

| Legacy content | Current path | Gap |
|---|---|---|
| Home news messages | None | No model/parser |
| Home hero images | Media possible | No homepage model; 5 photos unmapped |
| Home stats | `stats` rows skipped | No approved values; design model absent |
| Home pillars | None | No model/parser |
| Home leadership messages | None | No model/parser |
| Objectives vision/mission/PEO/PSO/POs | Page rich text | Headings/lists flattened; no structured layout |
| Academic calendar links | None | Calendar page not parsed |
| Six lab identities + captions | One facility | Lab names/captions lost; photos not attached |
| Classrooms/library/seminar photo carousels | Four facilities | Photos not attached; no carousel model |
| Gallery videos | Media | Video type rejected; no poster/captions/transcode |
| Gallery memory board | None | No model; contribution workflow absent |
| Placement guide structure | Generic page | No route/nav; portal/roadmap cards flattened |
| Contact details | Generic page + settings | Contact page does not read the imported page; fields missing for map/hours/code/accreditation |
| Faculty email domains/consent | Faculty rows | Unverified; some addresses are known to be inconsistent |
| Recruiter logos | Company rows | Logo relationship not set; relationship unverified |
| External portal logos | Media | Hotlink-blocked source; rights unclear |

### 7.3 Functionality removed (independent of data)

These need code/components regardless of whether content is imported:

- Grouped nav dropdowns, mobile drawer, active states.
- Hero slider, news rotator, counters, scroll reveal, scroll-to-top.
- Faculty live search.
- Notes semester accordions, subject rows, notes search, IGRIS chips.
- Gallery carousel, video player, filter chips, memory board.
- Placement counter/grid presentation.
- IGRIS subject badge/launch and mode context.
- Inner-page gradient hero (PageHeader is a plain border header).
- Footer identity columns.
- Display typography and icon system.

### 7.4 Environment-blocked, not removed

- **IGRIS form**: hidden when no `TOKENROUTER_API_KEY`; the component and protected handler exist. Re-test with a key before calling parity done.
- **Synthetic fixtures**: the public pages show test data because the dev DB is seeded; this is not evidence that real content cannot render.
- **Preview banner**: environment-only; remove/disable for a production build.

### 7.5 Synthetic data and integrity risks

Visible on the local preview:

- "Synthetic Faculty Record A", "Synthetic Lab Assistant (test data)".
- "Synthetic published notice (test data)" plus "Probe 3 initial draft" and duplicate "Probe 3 published" in the public announcements list.
- "Synthetic B.Tech CSIT Programme", "Synthetic Data Structures notes", "Synthetic campus album", "Synthetic Computing Lab", "Synthetic event album", "Synthetic achievement", "Synthetic about page".
- Placement report: 100 eligible / 80 placed / 80% / 90 offers / ₹20 LPA highest, with a green **"Verified source on file"** badge and source note "Synthetic figures for testing only".
- Synthetic recruiter under **"Verified recruiters"**.

**Risk:** the preview banner says figures are synthetic, but status badges say "verified". That is contradictory and could mislead a reviewer or be captured in a screenshot as evidence. Fix the seed (`verificationStatus: 'pending'` for synthetic records) or use a distinct "test fixture" label; do not publish synthetic records to any shared preview.

---

## 8. Design regression detail

| Dimension | Legacy | Upgraded | Effect |
|---|---|---|---|
| Photography | Campus hero, faculty portraits, labs, library, gallery, videos | Emblem + one synthetic lab placeholder on home | Loses the department's visual identity |
| Display type | Outfit 700–900 for headings | System UI | Generic, less distinctive |
| Body type | Plus Jakarta Sans | System UI | Loses the soft, modern reading texture |
| Icons | Font Awesome across nav/cards/specs | None | Fewer scanning cues, plainer cards |
| Section labels | Gradient tag pills, centred headings | Small uppercase eyebrows, left-aligned | Less ceremonial, more admin-like |
| Cards | Vertical photo cards, badges, metadata | Compact rows and flat bordered boxes | Lower emotional impact |
| Accents | Cyan/amber/emerald/purple used in stats/specs | Tokens exist but mostly unused | Flat colour experience |
| Hero | Full-bleed photo + dark overlay + tag/CTAs | Flat brand gradient | Biggest above-the-fold regression |
| Footer | Logo + 4 columns + code | Text + 3 columns | Loses institutional closure |
| Motion | Carousels, counters, reveal, hover | Static | Feels unfinished |

**Quantified page height at 390 px (legacy → upgraded):**

| View | Legacy | Upgraded | Difference |
|---|---:|---:|---:|
| Home | 6,496 | 4,074 | −2,422 |
| Objectives / About | 5,289 | 1,694 | −3,595 |
| Laboratories / Infrastructure | 4,528 | 1,611 | −2,917 |
| Faculty | 6,021 | 1,935 | −4,086 |
| Gallery | 4,357 | 1,891 | −2,466 |
| Placements | 4,836 | 2,279 | −2,557 |
| Notes / Resources | 3,330 | 1,863 | −1,467 |
| Placement guide / Placements | 8,076 | 2,279 | −5,797 |
| Contact | 3,126 | 1,533 | −1,593 |

Height is not a target by itself, but the scale of the drop matches the missing sections and media.

---

## 9. Recovery plan

### 9.1 Principles

1. **Restore identity, not the old implementation.** Rebuild the legacy look with components, tokens and data; do not copy 2,117 lines of HTML or 3,429 lines of CSS.
2. **Keep the new platform.** Neon, Payload, workflow, IGRIS protection, media pipeline and SEO stay.
3. **No invented facts.** Restore layout and copy only when the content is approved; otherwise show the existing honest pending states.
4. **No performance regression.** The legacy baseline was 7.58 MB / 17.19 s LCP on mobile; restored heroes and galleries must use responsive, lazy media and one priority image.
5. **Accessible by construction.** Carousels pause, accordions use buttons/`<details>`, menus trap focus, reduced motion is honored.
6. **Server-render the meaning.** News, counts, accordions and gallery captions must be present without JS; JS adds convenience.

### 9.2 Phases and effort

| Phase | Scope | Effort (one developer) | Risk | Depends on |
|---|---|---:|---|---|
| **R1 — Identity shell** | Fonts, tokens, header/nav/dropdowns, mobile drawer, footer, icons, scroll-top, inner-page hero | 2–3 days | Medium — navigation and layout churn; font weight; overlaps the uncommitted WP7 files | Owner approval |
| **R2 — Home restoration** | News, hero, stats, pillars, leadership, section order | 2–3 days | High — unverified claims and heavy hero media can regress performance or truthfulness | R1; homepage content model |
| **R3 — Core page templates** | About/objectives, academics calendar, infrastructure, faculty directory, contact | 3–4 days | High — migration gaps and consent/verification block real content | R1; content model |
| **R4 — Media-rich pages** | Gallery carousel/videos/albums/memory board, placements counters/recruiters, resources accordions/IGRIS chips, placement guide | 3–4 days | High — video hosting/consent, external link rot and logo rights | R1; media/video decision |
| **R5 — Data and media migration** | Structured import, photo/logo/caption attachment, video pipeline, fixture cleanup, verification | 3–5 days | High — owner approvals, rights, destructive-sync mistakes | Owner approvals/consent |
| **R6 — Verification** | 3-viewport recapture, interaction tests, a11y/keyboard, Lighthouse, before/after report | 1–2 days | Low — measurement only, but lab numbers can be over-claimed | R1–R5 |

**Total:** roughly **14–21 development days**, plus owner/department verification time. This is a part-time effort of 3–5 weeks, not a one-day reskin.

### 9.3 Work items, files and acceptance criteria

#### R1 — Identity shell (P0)

| ID | Work | Files | Acceptance |
|---|---|---|---|
| R1.1 | Self-host Outfit + Plus Jakarta Sans; map display/body tokens | `src/styles/globals.css`, `src/app/(public)/layout.tsx`, `src/app/fonts/*` (new) | No Google Fonts request; headings use Outfit; body uses Plus Jakarta; CLS < 0.1 |
| R1.2 | Restore header groups, dropdowns, active state, icons | `src/app/(public)/layout.tsx`, `src/components/public/SiteHeader.tsx` (new), `Icon.tsx` (new) | 4 groups + direct links; keyboard opens/closes; `aria-expanded`; current route highlighted; 390 px uses a menu button |
| R1.3 | Mobile drawer | `src/components/public/MobileNav.tsx` (new) | Opens/closes with button, Escape and backdrop; focus trap; scroll lock; 44 px targets; no horizontal overflow |
| R1.4 | Footer identity + columns | `src/components/public/SiteFooter.tsx` (new), `src/globals/SiteSettings.ts` | Logo, description, 4 legacy columns, policy/sign-in, copyright; EAPCET/autonomous only when approved; stacks at 390 px |
| R1.5 | Inner-page gradient hero | `src/components/public/PageHero.tsx` (new); all public page headers | Gradient band, centred/contained H1, eyebrow and intro; no duplicated H1; used consistently |
| R1.6 | Scroll-to-top | `src/components/public/ScrollToTop.tsx` (new) | Appears after 350 px; keyboard focusable; respects reduced motion |
| R1.7 | Radius/shadow/accent tokens | `src/styles/globals.css` | Legacy-like 14/20/28 px radii, card shadows, accent tokens used in components; contrast unchanged |

#### R2 — Home (P0/P1)

| ID | Work | Files | Acceptance |
|---|---|---|---|
| R2.1 | Homepage content model | `src/globals/Homepage.ts` (new) or SiteSettings groups; `db/migrations/*` | News messages, hero images/captions, stats references, pillars, leaders editable in admin; no hardcoded copy |
| R2.2 | News rotator | `src/components/public/home/NewsBar.tsx` (new); home page | 6 approved messages; 6 s rotation; dismiss persists per session; pause on hover/focus; `aria-live="polite"`; reduced motion disables rotation |
| R2.3 | Hero slider | `HeroSlider.tsx` (new); home page | 5 approved campus images; first preloaded with `fetchPriority="high"`; others lazy; overlay/copy/CTAs; prev/next; pause/play; keyboard/swipe; no layout shift |
| R2.4 | Stat strip | `StatsBanner.tsx` (new) + approved data | 4 values only when verified; server-rendered final values; counters animate once; reduced motion shows static values; no unverified claims |
| R2.5 | Pillars | `PillarGrid.tsx` (new) | 4 pillars with icon, copy, 4 tags; responsive 1/2/4 columns |
| R2.6 | Leadership | `LeadershipMessages.tsx` (new) | HOD + Chairman photo, quote, name, title; photos optimized; no invented titles |
| R2.7 | Section order | `src/app/(public)/page.tsx` | News → hero → stats → pillars → leadership → notices/quick links → events/highlights; new modules retained |

#### R3 — Core page templates (P1)

| ID | Work | Files | Acceptance |
|---|---|---|---|
| R3.1 | Structured About/objectives | `src/app/(public)/about/page.tsx`, `src/app/(public)/pages/[slug]/page.tsx`, `RichTextBlock.tsx`, migration | Vision/mission/PEO/PSO/PO sections with headings/lists preserved; anchors; draft/unverified handling |
| R3.2 | Academic calendar cards | `src/app/(public)/academics/page.tsx`, `AcademicYears.ts`, `Resources.ts`, parser | 3 year cards with approved links; open in new tab; expired/unverified hidden |
| R3.3 | Infrastructure layout | `src/app/(public)/infrastructure/page.tsx`, `[slug]/page.tsx`, `PhotoCarousel.tsx` (new), `SpecGroup` | 6 labs/classrooms/library/seminar content; photo carousel; spec cards; captions; one LCP image |
| R3.4 | Faculty directory | `src/app/(public)/faculty/page.tsx`, `FacultyDirectory.tsx` (new), `[slug]/page.tsx` | 10 teaching + 1 staff; groups; photo cards; live search; no-JS fallback; profile links; approved emails only |
| R3.5 | Contact layout | `src/app/(public)/contact/page.tsx`, `SiteSettings.ts` | Two panels; verified address/phones/emails/map/hours/accreditation; pending labels otherwise; `rel` on map link |

#### R4 — Media-rich pages (P1/P2)

| ID | Work | Files | Acceptance |
|---|---|---|---|
| R4.1 | Gallery photo carousel + chips | `src/app/(public)/gallery/page.tsx`, `GalleryCarousel.tsx` (new), `GalleryAlbums.ts` | 10 approved photos; captions; filter chips; keyboard/swipe; no-JS grid fallback |
| R4.2 | Video carousel/player | `VideoCarousel.tsx`/`VideoPlayer.tsx` (new), `Media.ts` or external video fields | Poster only before play; zero video requests before click; native controls; ±10 s; captions/transcript where available; mobile data warning |
| R4.3 | External albums + memory board | Gallery pages, `GalleryAlbums.ts`, `SiteSettings.ts` | 4 album cards; duplicate links flagged; memory contribution contact moderated; no open upload |
| R4.4 | Placements counters/recruiters | `src/app/(public)/placements/page.tsx`, `CountUp.tsx` (new), `PlacementReports.ts`, `Companies.ts` | Counters only from verified report; recruiter logos only with verified relationship; no "verified" badge on fixtures |
| R4.5 | Resources accordions + IGRIS chips | `src/app/(public)/resources/page.tsx`, `ResourceDirectory.tsx` (new), `Subjects.ts` | 5 accordions/17 subjects; live search; chips; Ask IGRIS opens subject context; no-JS all visible |
| R4.6 | Placement guide route | `src/app/(public)/placement-guide/page.tsx` (new), parser/data | 8 portal cards + 4 year roadmap; validated external links; nav/footer entry; no hotlinked blocked logos |

#### R5 — Data and media migration (owner-gated)

| ID | Work | Files | Acceptance |
|---|---|---|---|
| R5.1 | Structured import v2 | `scripts/migrate-legacy/parse.ts`, `manifest.ts`, `index.ts`, `db/migrations/*` | Faculty/staff/photos, six labs or captioned lab photos, albums/covers, companies/logos, resources/subjects, objectives headings, calendar links, guide sections |
| R5.2 | Media approval/attach | `src/collections/Media.ts`, migration | 50 raster images approved; alt text; captions; covers; logos; checksum/reference checks |
| R5.3 | Video decision/pipeline | `Media.ts`/external hosting, docs | 3 videos playable with poster/captions; no >5 MB upload bypass without approval; consent recorded |
| R5.4 | Fixture cleanup | `db/seeds/seed.ts`, reset script | No synthetic/Probe records on any shared preview; synthetic `verified` status removed |
| R5.5 | Content verification | Owner/department | Every published claim has a source/approval; contact/emails/consent confirmed; Blogspot rights confirmed |

#### R6 — Verification (P0 before calling parity done)

- Re-run `scripts/audit/parity-capture.mjs` and `parity-interactions.mjs`; archive before/after.
- Compare every legacy section in the page table; record each as present/approved or consciously dropped with a reason.
- Manual keyboard pass: header, drawer, dropdowns, carousels, accordions, filters, search, IGRIS.
- Screen-reader spot checks (NVDA or VoiceOver) on home, faculty, notes, gallery.
- Lighthouse mobile/desktop on home, faculty, gallery, resources; compare with the WP0 baseline without claiming field data.
- Confirm no security regressions: IGRIS limits intact, no new inline handlers, CSP-compatible code, external hosts allowlisted.
- Update `PROJECT_STATUS.md` with the measured results and remaining exceptions.

### 9.4 Sequencing recommendation

1. **R1 first** — it fixes the most visible identity issues and unblocks every page.
2. **R2 next** — home is the public face; it proves the new content model.
3. **R3 and R4 in parallel** where possible — templates and media-rich pages are independent after R1.
4. **R5 can start in parallel** with R1–R3 for data parsing, but the **publication/consent step** waits for owner approval.
5. **R6 only after R1–R4 are visually complete**, so screenshots measure the final state.

### 9.5 What not to do

- Do not restore the 2.70 MB hero PNG, 21.7 MB video or 73 unoptimized images as-is.
- Do not re-publish 92%/20 LPA/720+/12+/accreditation claims without confirmation.
- Do not bring back Font Awesome from a CDN or inline `onclick` handlers; they conflict with the CSP/security direction.
- Do not build a second CMS or a parallel data model for the home page; extend the existing Payload config.
- Do not call the migration "complete" until photos/covers/logos are attached and every row is verified.

### 9.6 Risk register

| Risk | Likelihood / impact | Mitigation | Responsible |
|---|---|---|---|
| Restoring figures, accreditation or emails as fact | Medium / High | Keep verification flags; publish only owner-confirmed values; no counter when the number is unverified | Owner |
| Hero/gallery media reintroduces multi-megabyte loads | High / High | Per-role size budgets; responsive AVIF/WebP; one priority image; lazy-load the rest; re-measure every phase | Dev |
| Video consent, copyright and hosting cost | High / High | Decide external unlisted vs transcoded storage; record consent; poster + click-to-play only; no request before play | Owner |
| Lossy or duplicate migration | High / High | Parser v2 with per-lab/album/subject records; dry-run manifest; checksums; duplicate URL report; no source deletion | Dev + owner |
| Synthetic/Probe fixtures reach a shared preview | Medium / High | Purge fixtures; seed guard; preview `noindex`; never mark synthetic rows as verified | Dev |
| Navigation rewrite breaks deep links or accessibility | Medium / Medium | Keep every current route; add redirects; disclosure buttons with `aria-expanded`; keyboard/focus tests | Dev |
| R1 conflicts with uncommitted WP7 layout changes | Medium / Medium | Treat WP7 as a checkpoint first: recover its test results, then commit it (owner approval) or isolate R1 in a separate worktree/branch | Owner |
| External links rot or block hotlinking | Medium / Medium | Validate URLs; self-host only permitted logos; otherwise text links; `rel="noopener noreferrer"` | Dev |
| Accessibility regressions from carousels/menus | Medium / High | Shared accessible patterns; pause/play; reduced-motion; no-JS fallbacks; manual keyboard pass per phase | Dev |
| Font/icon licensing or CSP conflict | Low / Low | Self-host OFL fonts; inline SVG icons; no CDN and no inline handlers | Dev |
| Scope drifts into a full redesign | Medium / High | Fixed legacy reference and phase list; compare screenshots after each phase; owner sign-off at gates | Owner + dev |

---

## 10. Acceptance criteria for "parity restored"

### Visual

- At 1440, 834 and 390 px, every legacy section in the page table is present or a documented, owner-approved omission.
- Header shows the legacy groups; mobile has a menu button and drawer; footer shows the identity block and four columns.
- Home has news, photo hero, stats (verified only), four pillars and two leadership messages.
- Inner pages use the gradient page hero and legacy-like cards/typography/icons.
- No horizontal overflow or broken images in the recapture.

### Content

- Every published legacy item is accounted for: imported, verified and published, or explicitly withheld with a reason.
- No synthetic/Probe fixture is visible on a shared preview.
- No unverified figure, accreditation, email or recruiter is presented as fact.
- All images have alt text; all gallery items have captions/credits where known.

### Interaction

- News dismiss persists; hero arrows/keyboard/pause work; counters reach the approved value; faculty/notes search filters; notes accordions open/close; gallery next/filter works; scroll-top appears; IGRIS opens with subject context; mobile menu opens/closes.
- Every interactive element is keyboard operable and has an accessible name.
- `prefers-reduced-motion` disables autoplay/reveal/counter animation.

### Performance

- Mobile lab LCP ≤ 2.5 s on the representative home route (target; re-measure, do not assume).
- Hero ≤ ~200 KB on mobile; no video request before deliberate play.
- Ordinary route initial transfer ≤ ~1 MB (state what is included).
- No CLS from media without dimensions.

### Security/quality

- IGRIS rate/size/spend limits still pass their tests.
- No new inline event handlers; CSP-compatible.
- Lint, typecheck, build and E2E pass (recover WP7 results first; this review does not claim they do).
- `PROJECT_STATUS.md` records the actual results.

---

## 11. Decisions needed from the owner

1. **Approve the phased recovery plan** (R1–R6) and the order. No UI changes will start before this.
2. **Content truth:** can the legacy text/figures be treated as approved publication content? If yes, which figures/accreditation/contact details are approved, and by whom? If not, the recovery keeps neutral "pending" states.
3. **Videos:** external host (YouTube unlisted) vs transcode + object storage; who approves consent/captions? The current Media pipeline cannot accept the 3 MP4s.
4. **Fonts:** approve self-hosting Outfit + Plus Jakarta Sans (OFL).
5. **Hero/faculty/gallery photos:** confirm consent and preferred originals; the old files include GPS EXIF and one mislabeled GIF.
6. **Contact details:** confirm the department email (Gmail vs college domain), phones, address, map link, hours and accreditation wording.
7. **Notes:** confirm ownership/permission for `stucsit.blogspot.com`; otherwise link out only.
8. **Placement guide:** keep as a standalone route or a section; confirm external portal links/logos.
9. **Synthetic fixtures:** approve a reset/purge of test records from the preview DB.
10. **Scope trade-off:** if time is limited, approve **R1 + R2 first** (identity shell + home), then R3/R4. R1 alone will already fix the "generic template" impression.

---

## 12. Appendix

### A. Route map

| Legacy hash | Legacy view | Upgraded route | Notes |
|---|---|---|---|
| `#/` | Home | `/` | All legacy layers to restore |
| `#/objectives` | Objectives | `/about` + `/pages/objectives` | Structure needed |
| `#/academic-calendar` | Calendar | `/academics#calendar` | Parser gap |
| `#/laboratories` | Labs | `/infrastructure#laboratories` | 6 labs |
| `#/classrooms` | Classrooms | `/infrastructure#classrooms` | Carousel |
| `#/library` | Library | `/infrastructure#library` | Carousel |
| `#/seminar-hall` | Seminar | `/infrastructure#seminar-hall` | Carousel |
| `#/faculty` | Teaching | `/faculty` | Search/groups |
| `#/technical-staff` | Technical | `/faculty#technical-staff` | 1 profile |
| `#/gallery` | Gallery | `/gallery` | Carousel/videos/albums |
| `#/placements` | Placements | `/placements` | Counters/recruiters |
| `#/notes` | Notes | `/resources` | Accordions/chips |
| `#/igris` | IGRIS | `/igris` | Subject launch |
| `#/placement-guide` | Guide | `/placement-guide` (restore) | Currently orphan page |
| `#/contact` | Contact | `/contact` | Verification |

New routes to keep: `/events`, `/announcements`, `/achievements`, `/search`, `/privacy`, `/accessibility`, detail pages, `/admin`.

### B. Evidence files

- `docs/audit/parity/index.html` — side-by-side contact sheet, all 93 captures.
- `docs/audit/parity/summary.json` — compact per-route metrics.
- `docs/audit/parity/capture.json` — full capture records (headings, nav, links, console errors).
- `docs/audit/parity/interactions/` — 11 interaction screenshots + `interactions.json`.
- `docs/audit/content-inventory.md` — verbatim legacy inventory.
- `docs/audit/baseline.md` — WP0 baseline (Lighthouse, HAR, headers).
- `docs/migration/summary.md` — 173-row migration manifest summary.
- `docs/migration/manifest.csv` — row-level manifest.
- `docs/migration/runbook.md` — import procedure and approval rules.

### C. Reproduction commands

```bash
# page captures (legacy live + local upgraded build)
node scripts/audit/parity-capture.mjs

# interaction captures
node scripts/audit/parity-interactions.mjs

# rebuild summary + contact sheet
node scripts/audit/parity-report-data.mjs

# per-view legacy source counts
node scripts/audit/legacy-inventory.mjs
```

The scripts are read-only against the public UI; they do not submit IGRIS messages, write application data or deploy anything.

### D. Limitations of the numbers

- Legacy page heights include all sections in the active view only, but the DOM still contains the other views; image counts are from the source slice, not `document.images`.
- The upgraded build uses synthetic fixtures; some empty states would render differently with real data.
- Tablet captures are Chromium viewport emulation, not physical-device testing.
- Lighthouse numbers are lab data; no CrUX field data was available.
- The WP7 uncommitted changes mean the local build is slightly ahead of `99093d2`.

---

**Bottom line:** the new site is a stronger platform but a weaker public website. The recovery should keep the platform and restore the legacy **identity, content structure, navigation, imagery and interactions** as accessible, data-driven components. No UI work starts until the owner approves the scope and the content/verification decisions above.
