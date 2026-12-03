# WP0 — Baseline & Safety Audit

**Status:** WP0 complete. Baseline recorded read-only; gate awaiting owner approval. No application changes were made.

| Item | Value |
|---|---|
| Audit date | 2026-12-03 (IST) |
| Repository | `C:\Users\palli\OneDrive\Desktop\SRINDU-CSIT` |
| Branch | `upgrade/v2` |
| HEAD | `d5898de0e219ed2b556a442c3e9ee8384cfb6c31` (`Update README.md`) |
| Remote | `https://github.com/PalliGopi-GIT/Sriindu-csit` (public) |
| Live target | `https://sriindu-csit.vercel.app/` |
| Deployment | Vercel; `vercel.json` no-op build; no deployment ID or Git SHA exposed; index ETag `4ce2839…`; `Last-Modified` changes on revalidation and cannot identify the build |
| Scope | Read-only audit; media/content inventory; live measurements; security/SEO/a11y checks |

**Deliverables**

- This file: `docs/audit/baseline.md`
- Full media inventory: `docs/audit/media-inventory.csv` (70 rows with bytes, SHA-256, LFS OID, MIME, dimensions/duration)
- Full content inventory: `docs/audit/content-inventory.md` (all 15 views, headings, cards, images, videos, links, buttons, stats, faculty, external-link health)
- Evidence: `docs/audit/evidence/` (Lighthouse reports, HAR headers, HTTP probes, axe results, screenshots, live identity/asset checks, secret scan, LFS fsck, external links, video prefetch)
- Method/limitations: `docs/audit/evidence/README.md`

---

## Verdict at a glance

The site is **live, visually complete, and media-intact**: all 15 legacy views render, all 70 tracked media files resolve from Git LFS, and the live deployment serves the same app content as HEAD.

It is **not production-ready** for the v2 goals:

- Mobile Lighthouse performance **71/100**; LCP **17.19 s**; initial transfer **7.58 MB**; hero image **2.70 MB**.
- Accessibility **93/100 mobile, 94/100 desktop**; 20 axe WCAG nodes across the 15 views; no `<main>`, no skip link, two H1s per rendered page, and no `prefers-reduced-motion`.
- SEO is structurally weak: canonical points at the **old WordPress site**, real routes return **404**, `robots.txt`/`sitemap.xml` are missing, and canonical-origin OG/JSON-LD images return **404**.
- Backend protection is missing: no rate limit, origin check, concurrency cap, spend cap, or explicit upstream timeout on either AI route.
- Security headers are missing except HSTS; static responses send `Access-Control-Allow-Origin: *`.
- 13 of 33 unique external URLs return 404 (12 of 20 unique Blogspot resource URLs are dead).

**Gate:** stop here. WP1/WP2 must not start until the owner approves.

---

## 1. Safety and repository state

| Check | Status | Evidence |
|---|---|---|
| Working tree clean at audit start | **PASSED** | `git status --short --branch` was clean on `main` at `759c167`; only `docs/` is untracked after WP0 |
| Work performed on a non-`main` branch | **PASSED** | `upgrade/v2` created from `origin/main`; HEAD `d5898de` |
| No application files changed | **PASSED** | `index.html`, `script.js`, `style.css`, `api/`, `Assets/`, `vercel.json` untouched; only `docs/audit/` added |
| No production deploy, domain, billing, or plan change | **PASSED** | No Vercel CLI/token used; no DNS or billing action |
| No history rewrite, force-push, LFS purge, or media deletion | **PASSED** | No destructive Git commands; `git lfs fsck` OK; 70/70 media present |
| No secrets printed, logged, or committed | **PASSED** | Targeted scan of all commits: no `sk-…`, `Bearer …`, or literal password patterns; `.env`, `.env.local`, `.env.production` are ignored and untracked |
| Uncommitted user work preserved | **PASSED** | Tree was clean; no stashes or local modifications found |
| Vercel/GitHub account settings readable | **BLOCKED** | No `vercel` CLI, `VERCEL_TOKEN`, `gh` CLI, or GitHub token in the environment |

**Remote note:** `origin/main` advanced during the audit from `759c167` to `d5898de` via two README-only commits (`ef1c0a7`, `d5898de`). `upgrade/v2` was fast-forwarded to `d5898de` before any WP0 docs were written. No app file differs between `759c167` and `d5898de`; the change is the README live-target line only.

**Branch state at handoff:** `upgrade/v2` at `d5898de`, with `docs/audit/` to be committed as the WP0 commit. `main` and `origin/main` remain at `d5898de`.

### 1.1 Key-rotation check

| Check | Status | Evidence |
|---|---|---|
| TokenRouter key absent from tracked files/history | **PASSED** | Full-history grep found no `sk-…`, `Bearer …`, or password literal; `.env.example` contains only `your_tokenrouter_api_key_here` |
| Key kept server-side only | **PASSED** | Only `process.env.TOKENROUTER_API_KEY` is read in `api/chat/stream.js` and `api/study/chat.js`; no browser bundle contains it |
| Key not leaked in API error responses | **PASSED** | `api/_lib/http.js` maps upstream errors to generic messages; raw upstream detail is logged server-side only |
| Rotation status verified | **BLOCKED** | No Vercel/provider account access. No evidence of exposure in this repository. If the key was ever shared outside the Vercel environment (chat, export, old repo, screenshot), rotate it. Do not rotate without owner approval. |

---

## 2. Deployment identity and configuration

| Check | Status | Evidence |
|---|---|---|
| Live site returns 200 | **PASSED** | `GET /` → 200, `text/html; charset=utf-8`, 106,049 bytes (LF); local file is 108,166 bytes (CRLF) |
| Live HTML matches HEAD app content | **PASSED** | Normalized (CRLF→LF) SHA-256 of local `index.html` equals live HTML: `2d5989e7…249c` |
| Live CSS/JS match HEAD | **PASSED** | Normalized SHA-256 identical for `style.css` and `script.js`; byte-count differences are CRLF vs LF only |
| All 70 tracked media files resolve on live | **PASSED** | 70/70 HEAD `200`; `Content-Length` equals local bytes for every file (`evidence/live-assets-head.json`) |
| Media served as real bytes, not LFS pointers | **PASSED** | Hero PNG served 2,704,789 bytes `image/png`; video served 21,709,872 bytes `video/mp4`; all 70 have matching `Content-Length` |
| Deployment config captured | **PASSED** | `vercel.json`: `buildCommand: "exit 0"`, `outputDirectory: "."`; no headers, redirects, rewrites, or build step |
| Build/test/lint/type config | **FAILED (absent)** | No `package.json`, lockfile, `.github/`, tests, lint, type-check, or CI |
| Vercel project link / env / plan | **BLOCKED** | No `.vercel/` project link and no credentials; cannot verify plan, env vars, Git integration, or LFS toggle |
| HTTP→HTTPS redirect | **PASSED** | `http://sriindu-csit.vercel.app/` → `308` to `https://…/` |
| Cache behavior | **PASSED (recorded)** | HTML/CSS/JS/media: `Cache-Control: public, max-age=0, must-revalidate`; Vercel CDN `HIT`; no fingerprinted/immutable assets |

**Live/HEAD identity:** No deployment ID or Git SHA is exposed, so the exact deployed commit cannot be proven. The live deployment's app HTML, CSS, and JS match the working tree at HEAD after line-ending normalization (`evidence/live-identity.json`), and all 70 media files have `Content-Length` values equal to their local bytes (hero PNG and video payloads sampled as real media). Because `759c167` and `d5898de` differ only in `README.md`, content equality is consistent with either commit.

---

## 3. Media inventory

Full data: `docs/audit/media-inventory.csv`.

### 3.1 Totals

| Metric | Value |
|---|---:|
| Application media files | **70** |
| Audit screenshots (docs evidence, LFS-tracked) | **2** (245,766 B) |
| LFS entries in index after WP0 docs | **72** |
| Total application media bytes | **53,916,994 B** |
| Total application media size | **53.92 MB / 51.42 MiB** |
| Git LFS usage in active app tree | **51.42 MiB** |
| Files with LFS OID matching SHA-256 | **70/70** |
| Live files with matching Content-Length | **70/70** |

| Category | Files | Bytes | MiB |
|---|---:|---:|---:|
| Campus | 7 | 6,606,259 | 6.30 |
| Faculty | 8 | 1,294,423 | 1.23 |
| Gallery | 15 | 33,767,063 | 32.20 |
| Laboratories | 23 | 12,058,051 | 11.50 |
| Logos | 17 | 191,198 | 0.18 |

| MIME | Files | Bytes | MB |
|---|---:|---:|---:|
| `image/jpeg` | 41 | 22,571,908 | 22.57 |
| `image/png` | 8 | 3,812,769 | 3.81 |
| `image/gif` | 1 | 56,613 | 0.06 |
| `image/svg+xml` | 17 | 191,198 | 0.19 |
| `video/mp4` | 3 | 27,284,506 | 27.28 |

The 70 application media files are the audit subject. The two viewport screenshots in `docs/audit/evidence/screenshots/` are documentation, not app media; they are LFS-tracked only because the repository's `.gitattributes` applies LFS patterns to all `*.jpg` paths.

### 3.2 Largest files

| Bytes | Type | Dimensions / duration | Path |
|---:|---|---|---|
| 21,709,872 | `video/mp4` | 848×480, 109.834 s, ~1.58 Mbps | `Assets/Gallery/Traditional day Video-1.mp4` |
| 4,113,158 | `video/mp4` | 1280×720, 12.119 s, ~2.72 Mbps | `Assets/Gallery/Certificate Presentation.mp4` |
| 2,704,789 | `image/png` | 2045×988 | `Assets/Campus/Main Block.png` |
| 2,071,074 | `image/jpeg` | 4160×2340 | `Assets/Gallery/2nd Csit Group Photo(M).jpeg` |
| 1,461,476 | `video/mp4` | 848×480, 7.434 s, ~1.57 Mbps | `Assets/Gallery/Traditional day Video-2.mp4` |
| 1,426,648 | `image/jpeg` | 4608×2592 | `Assets/Laboratories/Class Room3.jpg` |
| 1,381,509 | `image/jpeg` | 4000×1848 | `Assets/Gallery/Boys Group Photo.jpeg` |
| 1,302,510 | `image/jpeg` | 2296×1530 | `Assets/Laboratories/Library6.JPG` |
| 1,215,893 | `image/jpeg` | 4000×1848 | `Assets/Gallery/Group Photo 5.jpeg` |
| 1,106,973 | `image/jpeg` | 2880×1306 | `Assets/Campus/Campus3.JPG` |

### 3.3 Integrity and anomalies

| Check | Status | Evidence |
|---|---|---|
| LFS integrity | **PASSED** | `git lfs fsck` → `Git LFS fsck OK`; 70/70 application media OIDs match SHA-256. The WP0 docs add 2 LFS-tracked screenshots (245,766 B), so `git lfs ls-files` now reports 72 entries. |
| LFS pointer content in working tree | **PASSED (none)** | Every file is real bytes; no pointer files |
| Live media delivery | **PASSED** | 70/70 HEAD 200 with exact local `Content-Length`; hero PNG and videos sampled as real payloads |
| File-extension/MIME consistency | **FAILED (1 file)** | `Assets/Faculty/Chairman.jpg` contains **GIF** bytes (`image/gif`, 300×300, 56,613 B); live serves it as `image/jpeg` because of the `.jpg` extension. Adding `X-Content-Type-Options: nosniff` in WP1 must not break it — rename/convert first. |
| EXIF privacy | **FAILED (1 GPS image)** | `Assets/Laboratories/Class Room3.jpg` contains GPS EXIF. 25 images contain EXIF overall. No EXIF stripping pipeline exists. |
| Orphan media | **FAILED (5 files)** | `Assets/Gallery/Boys Group Photo.jpeg` (1.38 MB), `Assets/Gallery/Venkat sir Invitation.jpeg` (95 KB), `Assets/Logos/Bridgestone-Logo.svg`, `Hetero-Logo.svg`, `Virtusa_Logo.svg` are not referenced by HTML/CSS |
| Images >1 MB | **FAILED (7)** | 7 images exceed 1 MB; 2 exceed 2 MB; no responsive variants, `srcset`, or `<picture>` |
| Responsive image markup | **FAILED** | 0 `srcset`, 0 `<picture>`, 0 width/height attributes on 73 `<img>` elements |
| Video metadata/accessibility | **FAILED** | 3 `<video>`; 0 `preload`, 0 `poster`, 0 native `controls`, 0 `<track>` captions; autoplay muted when active |

---

## 4. Content inventory

Full data: `docs/audit/content-inventory.md`.

### 4.1 Document and view counts

| Item | Count |
|---|---:|
| `.page-view` sections | **15** |
| Registered routes in `PAGE_ROUTES` | **16** |
| Routes with actual markup | **15** |
| `<h1>` elements | **16** (1 global brand + 1 per view) |
| `<img>` elements | **73** |
| Images with `loading="lazy"` / `eager` / none | **50 / 1 / 22** |
| Images with width and height | **0** |
| `<video>` elements | **3** |
| Videos with `preload` / `poster` / `controls` / `<track>` | **0 / 0 / 0 / 0** |
| Inline `onclick` handlers | **66** |
| All inline `on*` handlers | **69** |
| `<main>` landmarks / skip links | **0 / 0** |
| Inputs/textareas with a visible `<label>` | **0 of 3** (all rely on placeholder) |

All 15 routes render the expected view when navigated by hash (`#/objectives`, `#/faculty`, `#/notes`, etc.; `evidence/route-checks.json`). The 16th route, `#/faculty-publications`, has **no markup** and falls back to Home with a console warning. The visible nav item **"Research & Publications"** therefore lands on Home.

### 4.2 Faculty and staff

| Page | Cards | Notes |
|---|---:|---|
| Teaching faculty (`#/faculty`) | **10** | 7 have photos; 3 use initials/placeholders |
| Technical staff (`#/technical-staff`) | **1** | Yedulla Priyanka, Lab Programmer & Technical Assistant |
| Total | **11** | Names/qualifications/designations are as marked; none are backed by source documents in the repo |

**Content error found:** the card for **Mrs. P. Manasa** links to `Priyanka@srindu.edu.in` — the technical staff member’s address. Priyanka’s own card uses `sriinduoffice@gmail.com`. This is almost certainly a copy/paste error and should be treated as unverified until corrected.

**Email domains:** 17 `mailto:` occurrences (15 unique) across the site: **7 × `@srindu.edu.in`, 5 × `@sriindu.ac.in`, 5 × Gmail**. The correct department domain is an owner decision (master open question F-18).

### 4.3 Key content and duplication

| Item | Finding |
|---|---|
| Notes | 17 subject rows, **62 links**, 20 unique Blogspot URLs; 12 of 20 return 404 |
| Academic calendar | 3 cards; B.Tech III and IV Year cards share the **same** Google Drive file; II Year PDF returns 200 |
| Gallery albums | 4 cards; 3 cards share the **same** Google Photos album URL; 1 card has a distinct URL |
| Stats (Home) | 720+ students, 92% placement, 20 LPA highest package, 12+ MoUs & labs |
| Stats (Placements) | 20 LPA highest package, 45+ recruiting companies, 92% placement ratio, 180+ job offers |
| News bar | 5 rotating claims (admissions 2026-27, 92% placement, 14+ papers, GenAI workshop “next month”, MNC drive “underway”); no dates, sources, or links |
| Accreditation | “NBA & NAAC ‘A+’ Accredited”, “UGC Autonomous”, “AICTE approved” presented without scope, validity dates, or source documents |
| Policies | No privacy statement, accessibility statement, or IGRIS usage/data-handling explanation |

**Unverified content:** all numeric placement/student/MoU/research claims, accreditation status, faculty qualifications/designations, joining dates, staff ID, contact details, and email addresses. The repository contains no source documents. These are **draft/unverified**, not proven facts.

### 4.4 Content rendering without JavaScript

- The router hides all views except Home by default; with JavaScript disabled, only the Home view is visible and the nav is `display:none`.
- A `<noscript>` banner tells visitors the site needs JavaScript and gives a phone/email contact.
- Meaningful content for Faculty, Labs, Notes, Placements, etc. is **not available without JavaScript**; there is no server-rendered route.

---

## 5. Live performance baseline

**Tool/conditions:** Lighthouse 12.8.2, headless Chrome 158.0.8127.37, Windows, route `/` (Home), fresh profile per run. Mobile: 412×823, DPR 1.75, simulated Slow 4G (`1.474 Mbps` down, `675 kbps` up, 150 ms RTT, 4× CPU). Desktop: 1350×940, DPR 1, simulated desktop (`10.24 Mbps`, 40 ms RTT, no CPU slowdown). Browser cache cold; Vercel CDN warm (`X-Vercel-Cache: HIT`). **Lab data, not field data.**

### 5.1 Mobile — 3 runs

| Run | Perf | A11y | Best practices | SEO | FCP | LCP | TBT | CLS | Speed Index | Transfer | Requests |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 69 | 93 | 100 | 100 | 2.96 s | 16.48 s | 0 ms | 0 | 3.25 s | 7.40 MB | 40 |
| 2 | 71 | 93 | 100 | 100 | 2.32 s | 17.19 s | 0 ms | 0 | 3.82 s | 7.58 MB | 40 |
| 3 | 71 | 93 | 100 | 100 | 2.24 s | 17.25 s | 0 ms | 0 | 3.83 s | 7.63 MB | 40 |
| **Median** | **71** | **93** | **100** | **100** | **2.32 s** | **17.19 s** | **0 ms** | **0** | **3.82 s** | **7.58 MB** | **40** |

LCP element in all runs: `div#home-page > section.hero-wrapper > div.hero-slider-bg > img.hero-slide` — the 2.70 MB `Main Block.png` hero image. Lighthouse estimates **5.99 MB** of image-delivery savings and **1.46 s** of render-blocking savings.

### 5.2 Desktop — 3 runs

| Run | Perf | A11y | Best practices | SEO | FCP | LCP | TBT | CLS | Speed Index | Transfer | Requests |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 72 | 94 | 100 | 100 | 1.10 s | 3.37 s | 0 ms | 0.113 | 2.05 s | 7.68 MB | 41 |
| 2 | 77 | 94 | 100 | 92 | 1.05 s | 3.17 s | 0 ms | 0.111 | 1.17 s | 7.08 MB | 41 |
| 3 | 80 | 94 | 100 | 100 | 1.08 s | 3.11 s | 0 ms | 0.012 | 1.18 s | 7.97 MB | 41 |
| **Median** | **77** | **94** | **100** | **100** | **1.08 s** | **3.17 s** | **0 ms** | **0.111** | **1.18 s** | **7.68 MB** | **41** |

Desktop CLS was unstable: 0.113, 0.111, 0.012. In the high-shift runs the culprit is the footer brand logo (`footer .footer-brand img.logo`, rendered 151×48, no width/height); it loads late and shifts the page. Desktop-2’s SEO 92 was caused by `robots.txt` returning 404; the other runs did not surface it, but the file is missing.

### 5.3 Why the mobile number is so bad

| Cause | Evidence |
|---|---|
| 5-image hero slider loads all five campus images | First is `eager`; four are `lazy` but stacked in the viewport, so all load: 2.70 + 0.81 + 1.11 + 1.00 + 0.90 MB ≈ **6.52 MB** |
| Hero is a full-size PNG | 2045×988, 2,704,789 B; no WebP/AVIF, no responsive variant, no `fetchpriority` |
| No image dimensions | 0/73 images have width/height; desktop CLS 0.111 |
| Third-party render-blocking CSS | Google Fonts (two requests) + Font Awesome + `style.css`; Lighthouse estimates 1.46 s mobile |
| Videos start before click | 3 `<video>` elements issue 206 requests on load and buffer 0.68–1.16 s before any click: **229,500 + 229,500 + 164,957 = 623,957 B (~624 KB)** in a throttled 390×844 run (`evidence/video-prefetch.json`). Resource Timing reports only 300 B per request for media, so the HAR total omits these bytes. |
| No cache policy for repeat visits | `max-age=0, must-revalidate` on all assets; no immutable/fingerprinted files |
| No build/minification | Source files are `style.css` 71,684 B and `script.js` 52,080 B (live LF versions 68,255 B / 50,699 B); no minifier or bundler, Brotli on the wire |

Network composition (mobile HAR, 4 Mbps, browser cache disabled): 26 image requests = **6.63 MB**, document 20 KB, fonts/CSS/JS ≈ 0.2 MB; **6.75 MB** across 37 requests, of which the four video requests are counted at only 300 B each. Add the separately measured **~624 KB** of video prefetch → **≈7.37 MB** on the wire. Lighthouse’s simulated total is 7.58 MB / 40 requests.

### 5.4 Target/reference comparison (lab baseline)

| Metric | Target / reference | Baseline | Gap |
|---|---|---|---|
| Mobile Lighthouse performance | ≥90 | **71** | −19 |
| Mobile LCP | ≤2.5 s field target; lab reference | **17.19 s** | ~6.9× |
| Mobile CLS | ≤0.1 | **0.00** | Pass |
| Desktop LCP | CWV reference ≤2.5 s | **3.17 s** | ~1.3× |
| Desktop CLS | CWV reference ≤0.1 | **0.111 median** (2/3 runs) | Fail |
| Mobile accessibility | ≥95 | **93** | −2 |
| Desktop accessibility | ≥95 | **94** | −1 |
| Initial transfer, cold browser cache | ≤~1 MB | **7.58 MB** | ~7.6× |
| Hero on mobile | ≲200 KB | **2.70 MB** | ~13.5× |
| Video requests before click | 0 | **3 requests / ~624 KB** | Fail |
| Media in Git active tree | 0 MB after migration | **51.42 MiB LFS** | Not yet migrated |

**Field data:** not measured. PageSpeed Insights API returned HTTP 429; no CrUX API key was used. No INP field value exists for this site in the audit. TBT 0 ms is **not** INP and does not prove good interaction latency.

---

## 6. Accessibility baseline

### 6.1 Automated results

| Check | Status | Evidence |
|---|---|---|
| Lighthouse accessibility | **FAILED (target)** | 93 mobile / 94 desktop vs ≥95 |
| Lighthouse color contrast | **FAILED** | `.section-subtitle` #64748b on #f1f5f9 = **4.34:1** (needs 4.5:1); also note/resource chips |
| Lighthouse heading order | **FAILED** | `h4.leader-name` follows an `h2` without an `h3` in the leadership section |
| axe WCAG 2.2 AA scan, 15 views | **FAILED** | 20 unique nodes: 19 color-contrast + 1 `scrollable-region-focusable` (`.scroll-big` on Objectives); 21 including the Home fallback for the missing route |
| axe on Notes | **FAILED** | 11 contrast failures in subject/resource chips |
| Images have `alt` | **PASSED (presence)** | Lighthouse image-alt passes; alt quality was not manually reviewed |
| Focus-visible CSS | **PASSED (base)** | `:focus-visible` rule exists at `style.css:127`; not verified on every control |
| Keyboard-operable menus/carousels | **PARTIAL** | Native buttons are used for hero/carousel arrows and gallery filters; dropdown triggers are links; no full keyboard pass was run |
| Manual keyboard pass | **NOT RUN** | Requires a human pass; no claim of conformance |
| Screen-reader pass | **NOT RUN** | Requires NVDA/JAWS/VoiceOver; no claim of conformance |

### 6.2 Verified structural/manual issues

| Issue | Evidence |
|---|---|
| No `<main>` landmark | 0 `<main>` / 0 `role="main"`; the nav and news bar are explicitly labelled, but there is no main landmark |
| No skip link | 0 skip links; keyboard users must traverse the nav on every view |
| Two H1s per rendered page | 1 global brand `<h1>` outside the views + 1 `<h1>` inside every view = 16 total |
| Hero auto-advances every 5 s with no accessible pause | `setInterval(nextHeroSlide, 5000)`; pause is `mouseenter` only (`script.js:464`); no focus/touch/keyboard pause control |
| Mobile menu state not announced | `#menu-btn` has `aria-expanded="false"` in markup, but JS toggles only the class (`script.js:218–221`); `aria-expanded` is never updated |
| Dropdown triggers not buttons | `<a href="#">Faculty</a>` etc.; no `aria-expanded`/`aria-haspopup`; 4 dead `href="#"` triggers |
| No reduced-motion support | 0 `prefers-reduced-motion` rules; counters, reveals, and the hero slider animate |
| Videos lack captions/transcripts | 0 `<track>` elements; videos autoplay muted when their slide is active; custom volume/skip buttons exist but no captions |
| Inputs rely on placeholder only | `#facultySearch`, `#notesSearch`, `#igrisInput` have no `<label>` or `aria-label` |
| Touch targets under 44 px | Menu button 33.8×42; news dismiss 28×28; gallery filter chips 40 px high; IGRIS action buttons 39 px high (390×844 viewport) |
| Inline `onclick` / handlers | 66 / 69; keyboard behavior depends on native elements and global handlers, not a component model |

**Note:** Lighthouse only audits the active Home view. The axe scan extends coverage to all 15 views, but neither replaces a manual keyboard/screen-reader pass.

---

## 7. Security baseline

### 7.1 Deployed headers (`GET /`)

| Header | Value | Assessment |
|---|---|---|
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` | Present |
| `Content-Security-Policy` | absent | **FAILED** |
| `X-Content-Type-Options` | absent | **FAILED** |
| `Referrer-Policy` | absent | **FAILED** |
| `Permissions-Policy` | absent | **FAILED** |
| `X-Frame-Options` / `frame-ancestors` | absent | **FAILED** (clickjacking not restricted) |
| `Cross-Origin-Opener-Policy` | absent | **FAILED** (hardening) |
| `Access-Control-Allow-Origin` | `*` on static HTML/CSS/JS/media | **FAILED** (unnecessary wildcard on HTML) |
| `Cache-Control` | `public, max-age=0, must-revalidate` | Weak cache policy, not a security issue |
| `Server` | `Vercel` | Information disclosure (low) |

`http://` → `https://` redirects with **308**. HSTS is present. No CSP report-only or enforced policy exists.

### 7.2 AI endpoints

| Check | Status | Evidence |
|---|---|---|
| Method handling | **PASSED** | `GET`/`OPTIONS` → 405 JSON on both `/api/chat/stream` and `/api/study/chat` |
| Malformed JSON handling | **PASSED** | `POST` invalid JSON → 400 `{"error":"Invalid request body."}` |
| Empty message handling | **PASSED** | `POST {"message":""}` → 400 `{"error":"Please enter a message."}` |
| Message length limit | **PASSED** | 2,500-char message → 400; `MAX_MESSAGE_LENGTH = 2000` |
| Key server-side only | **PASSED** | `process.env.TOKENROUTER_API_KEY`; no client bundle exposure |
| Rate limiting | **FAILED (absent)** | No rate-limit code or headers; no per-IP/session/global limit |
| Origin/referer check | **FAILED (absent)** | Any client can POST directly; CORS does not prevent server-side abuse |
| Concurrency cap | **FAILED (absent)** | No queue, semaphore, or per-user in-flight limit |
| Spend/quota cap | **FAILED (absent)** | No daily/monthly token or dollar cap; `max_tokens: 1024` per request only |
| Upstream timeout/deadline | **FAILED (absent)** | `fetch` has no `AbortController`/timeout; relies on platform limits |
| Retry/backoff | **FAILED (absent)** | No safe retry policy; upstream 429 is relayed to the user |
| Telemetry/usage logging | **FAILED (absent)** | Only `console.error` for upstream errors; no structured usage/abuse metrics |
| Session persistence | **NOT IMPLEMENTED** | `sessionId` is generated/echoed but no server-side memory; client sends one turn per request |
| Grounding/citations | **FAILED (absent)** | `sources: []` is always empty; no retrieval/knowledge base |
| Valid completion path | **NOT RUN** | Deliberately not called to avoid spend/abuse; method/validation only |

The two handlers duplicate ~60 lines of validation/fetch/relay logic. `api/_lib/http.js` logs raw upstream error text server-side; it does not expose it to clients.

### 7.3 Other security observations

| Check | Status | Evidence |
|---|---|---|
| No secret in repo history | **PASSED (targeted)** | Full-history grep patterns; `.env` files untracked |
| Full secret scanner (gitleaks/trufflehog) | **NOT RUN** | Not installed; targeted grep is not a complete secret scan |
| Dependency vulnerabilities | **NOT RUN** | No `package.json`/lockfile; no dependency tree to audit (Google Fonts/Font Awesome are CDN-only) |
| Admin surface | **PASSED (none)** | `/admin` and `/admin/` → 404; no auth/CMS in this app |
| Student personal data | **PASSED (none found)** | No forms, database, or student records; IGRIS input is transient |
| SVG active content | **PASSED** | No `<script>`, `onload=`, `onerror=`, or `javascript:` in the 17 SVGs |

---

## 8. SEO baseline

| Check | Status | Evidence |
|---|---|---|
| Canonical URL | **FAILED** | `https://sriindu.ac.in/csit/` — a different, self-canonical WordPress site (200). This Vercel page is a non-canonical duplicate. If Vercel is meant to be public, this is wrong; if it is a preview, it should be `noindex`. |
| OG image | **FAILED** | `https://sriindu.ac.in/csit/Assets/Campus/Main%20Block.png` → **404** |
| JSON-LD images | **FAILED** | `logo` and `image` use the same canonical-origin paths; both → **404** |
| JSON-LD type/data | **PARTIAL** | One `EducationalOrganization`; no `sameAs`, no department/program graph; contact data unverified |
| `robots.txt` | **FAILED** | `https://sriindu-csit.vercel.app/robots.txt` → 404 |
| `sitemap.xml` | **FAILED** | `https://sriindu-csit.vercel.app/sitemap.xml` → 404 |
| Real routes | **FAILED** | `/faculty`, `/notes`, `/placements`, etc. → 404 `text/plain`; only hash routes work |
| Per-view title/description | **PARTIAL** | Client-side titles are unique, but crawlers receive one static `<title>`/description/canonical for every view |
| 404 page | **FAILED** | Unknown paths return Vercel’s plain-text 404; no branded/helpful page |
| Favicon | **PARTIAL** | `/favicon.ico` → 404, but `<link rel="icon">` points to a working PNG (`Assets/Campus/Srindulogo.png`) |
| Canonical-origin robots | **PASSED (external)** | `https://sriindu.ac.in/robots.txt` → 200; not this deployment |
| Indexability of Vercel page | **FAILED (risk)** | No `noindex`; canonical points elsewhere; it can be indexed as a duplicate/preview |
| Internal linking | **PARTIAL** | Hash routes only; no real URLs; one visible “Research & Publications” nav item falls back to Home |
| External link health | **FAILED** | 13/33 unique external URLs return 404; see §9 |
| Search Console / domain verification | **BLOCKED** | Owner-only action; not attempted |

Lighthouse SEO scored 100 on most runs because its audit is shallow: it checks for a title, description, crawlability, and a valid robots.txt *when present*. It does not catch a canonical pointing to another origin or real routes returning 404.

---

## 9. External link health

33 unique external URLs were checked on 2026-12-03 with a desktop browser user-agent:

| Result | Count | Notes |
|---|---:|---|
| 200 | 19 | Includes Google Drive/Photos, Maps, NeetCode, LearnApart, college PDF |
| 404 | 13 | 12 unique Blogspot URLs + 1 Overleaf template |
| 403 | 1 | LeetCode study plan (bot protection; likely valid in a browser, marked unverified) |
| **Total** | **33** | |

**Blogspot resources:** 20 unique URLs; **8 live, 12 dead (404)**. The Notes page has 62 link occurrences, so the dead URLs are repeated across subject rows. This is a content-ownership/migration issue: do not copy content until ownership and permission are confirmed.

**Duplicated destinations:** two academic-calendar cards share one Google Drive file (III/IV Year); three gallery cards share one Google Photos album URL. The labels imply distinct resources, so at least two labels are misleading.

---

## 10. Consolidated checks

| # | Check | Status |
|---:|---|---|
| 1 | Repository state, branch, HEAD, remote captured | **PASSED** |
| 2 | Working tree clean; no user work overwritten | **PASSED** |
| 3 | No application changes; docs only | **PASSED** |
| 4 | No deploy/domain/billing/history changes | **PASSED** |
| 5 | HEAD/live app-content identity | **PASSED** |
| 6 | Deployment config captured | **PASSED** |
| 7 | Media inventory with real bytes, SHA-256, MIME, dimensions/duration | **PASSED** |
| 8 | LFS integrity and pointer resolution | **PASSED** |
| 9 | All 70 live media Content-Length values match local | **PASSED** |
| 10 | Content inventory of all 15 views | **PASSED** |
| 11 | Faculty/link/stat inventory | **PASSED** |
| 12 | Lighthouse mobile, 3 cold-cache runs | **PASSED** |
| 13 | Lighthouse desktop, 3 cold-cache runs | **PASSED** |
| 14 | HAR + response headers, mobile and desktop | **PASSED** |
| 15 | axe scan of all views | **PASSED** |
| 16 | Local asset reference check | **PASSED** (67/67 refs exist) |
| 17 | External link health | **FAILED** (13/33 404) |
| 18 | Vercel LFS project setting | **BLOCKED** |
| 19 | GitHub LFS usage/bandwidth | **BLOCKED** (public repo API reports 73 KB; LFS quota not readable) |
| 20 | Vercel plan/env/domain settings | **BLOCKED** |
| 21 | Key exposure in repository | **PASSED (targeted scan)** |
| 22 | Key rotation status | **BLOCKED** |
| 23 | Deployed security headers | **FAILED** (HSTS only) |
| 24 | AI endpoint protection | **FAILED** (no rate/origin/cap/timeout) |
| 25 | robots.txt / sitemap.xml / real routes | **FAILED** (all 404) |
| 26 | Canonical / OG / JSON-LD image targets | **FAILED** (canonical other origin; images 404) |
| 27 | Automated accessibility | **FAILED** (LH 93/94; 20 axe nodes) |
| 28 | Manual keyboard and screen-reader pass | **NOT RUN** |
| 29 | Field performance / CrUX / INP | **NOT RUN** (PSI 429; no key) |
| 30 | Valid AI completion call | **NOT RUN** (avoid spend/abuse) |
| 31 | Load/abuse testing | **NOT RUN** (not authorized) |
| 32 | Full secret scanner / dependency audit | **NOT RUN** |
| 33 | Content source verification (claims, faculty, emails, accreditation) | **FAILED** (no source documents; multiple unverified claims) |
| 34 | Media originals preserved | **PASSED** (70/70 present; no deletion) |

---

## 11. Before-score

The master instructions use the ZIP audit’s qualitative vocabulary (`Good`, `Weak`, `Poor`), not a single numeric composite. The baseline is therefore recorded as dimension grades plus the measured lab numbers above. No invented composite score is used.

| Dimension | Grade | Basis |
|---|---|---|
| Design | **Good** | Coherent tokens, spacing, typography, responsive cards; consistent visual language |
| Content coverage | **Good** | All 15 views populated; 11 staff; 70 media files; 62 resource links |
| Chat code quality | **Good** | Server-side key, HTML/markdown escaping, friendly error mapping, 2,000-char limit; duplicated handlers, no grounding |
| Performance | **Poor** | Mobile LH 71; LCP 17.19 s; 7.58 MB initial; 2.70 MB hero; 6.6 MB of images |
| Architecture | **Poor** | 108 KB single HTML file; hash router; no build, routes, database, or CMS |
| Content management | **Poor** | Hardcoded content; deploy-only publishing; duplicated stats/links; no workflow |
| SEO | **Weak** | Canonical to another origin; real routes 404; no robots/sitemap; broken OG/JSON-LD images |
| Backend protection | **Weak** | No rate limit, origin check, concurrency cap, spend cap, or timeout |
| Maintainability | **Poor** | No `package.json`, lint, types, tests, CI, or component structure; 66 inline `onclick` |
| Accessibility | **Weak** | LH 93/94; 20 axe nodes; no main/skip; two H1s; no reduced motion; hover-only pause; no captions |
| Security headers | **Weak** | HSTS only; no CSP/XCTO/Referrer-Policy/Permissions-Policy/frame restriction; wildcard CORS on static HTML |
| Media/repo hygiene | **Poor** | 51.42 MiB in LFS; 27.28 MB video; 2.70 MB hero; 5 orphans; 1 GPS EXIF; GIF-as-JPG mismatch |

**Baseline in one line:** a complete, visually credible legacy site with good content coverage and chat code, held back by multi-megabyte media, a monolithic hash-routed architecture, weak SEO/security headers, unprotected AI endpoints, and accessibility gaps.

---

## 12. Owner actions and decisions needed

1. **Approve or reject WP1/WP2.** Do not start either until you say so.
2. **Confirm the canonical domain** (master open question 1): is `https://sriindu-csit.vercel.app/` the intended public site, or a preview of `https://sriindu.ac.in/csit/`? This decides canonical/OG/robots/indexing.
3. **Check Vercel Git LFS setting** (Project → Settings → Git → Git LFS) and **GitHub LFS usage** (Billing → Git LFS Data). Both were BLOCKED here. Live delivery works, but quota/bandwidth and future builds are unverified.
4. **Rotate the TokenRouter key if it was ever shared outside Vercel** (chat, export, old repo, screenshot). No exposure was found in this repository; do not rotate without approval.
5. **Supply source documents** for accreditation (NBA/NAAC/UGC/AICTE, scope and validity), placement/student figures, faculty qualifications/designations, and the correct department email domain.
6. **Correct the Manasa/Priyanka email mismatch** and confirm consent for staff photos, names, emails, and gallery media.
7. **Confirm ownership/permission for the Blogspot notes** and Google Drive/Photos albums; 12 Blogspot URLs are dead and several destinations are duplicated.
8. **Decide whether “Research & Publications” should be built or removed**; it currently navigates to Home.
9. **Authorize WP1 hotfix scope** (AI protection, headers, canonical, images/video loading) before any deploy. WP1 still requires a separate owner approval to deploy.

---

## 13. Measurement record and limitations

| Item | Record |
|---|---|
| Commit | `d5898de0e219ed2b556a442c3e9ee8384cfb6c31` (`upgrade/v2`) |
| Live URL | `https://sriindu-csit.vercel.app/` |
| Route measured | `/` (Home view) only for Lighthouse/HAR; all 15 views content-inventoried and axe-scanned |
| Lighthouse runs | 3 mobile + 3 desktop, fresh headless Chrome each |
| HAR runs | 1 mobile 4 Mbps + 1 desktop unthrottled, cache disabled |
| Browser/tool | Chrome 158.0.8127.37; Lighthouse 12.8.2; Playwright 1.65.2; axe-core 4.14.1 |
| Cache state | Browser cold; Vercel CDN warm (`X-Vercel-Cache: HIT`) |
| Field data | **None**; PSI API 429, no CrUX key |
| AI calls | No valid completion requested; validation probes only |
| Load tests | None |
| Vercel/GitHub account settings | Not accessible (BLOCKED) |

**Known limits:** the live deployment may change after this audit; external links may change; Lighthouse lab scores are not field scores; axe is not a manual accessibility pass; the CDN was warm; only Home was performance-tested; content claims remain unverified.

---

## 14. Gate

WP0 is complete. The baseline is recorded, the application is untouched, and the branch is ready for a docs-only commit. **Stop and wait for owner approval before WP1 or WP2.**
