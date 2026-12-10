# PROJECT STATUS — SRINDU-CSIT

**Last updated:** 10 December 2026 (AD-7 cleanup and upload usability verified; production **NO-GO**)
**Document role:** living implementation/handover record. The master instruction document remains authoritative; this file records what has actually been done and verified.

> The owner confirmed WP0 through WP5 complete. The latest WP7 checkpoint and remaining owner gates are at the end of this file. Earlier gate reports are historical.

---

## 1. Status (WP2–WP5 gate reports at end; following WP0 evidence is historical)

| Item                               | Value                                                                                                                   |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Project                            | Sri Indu CSIT department website upgrade                                                                                |
| Master instruction document        | Tracked repository AGENTS.md                                                                                            |
| Active work package                | Final audit complete (7 December 2026); remediation not started                                                                   |
| WP0 status                         | **COMPLETE and accepted**                                                                                               |
| WP1 status                         | **SKIPPED by owner for this pass**                                                                                      |
| WP2 status                         | **COMPLETE and owner-accepted**                                                                                         |
| WP3 status                         | **COMPLETE as engineering; gate review pending**                                                                        |
| WP4 status                         | **COMPLETE as engineering; awaiting owner gate approval**                                                               |
| WP5 status                         | **COMPLETE as engineering; awaiting owner gate approval**                                                               |
| Database                           | Neon project `sriindu-csit-wp2` claimed and durable; 10 migrations applied; PostgreSQL 17.12; 51 tables; 17.84 MiB     |
| Object storage                     | Neon Object Storage, private bucket `csit-media`; Payload S3 adapter verified                                           |
| Application code                   | WP2–WP5 app in `src/`; original site and media preserved in `legacy/`                                                   |
| Production deployment by this work | **None**                                                                                                                |
| Branch                             | `upgrade/v2`                                                                                                            |
| Base HEAD                          | `d5898de0e219ed2b556a442c3e9ee8384cfb6c31` (`Update README.md`)                                                         |
| Local `main`                       | `759c167`                                                                                                               |
| `origin/main`                      | `d5898de`                                                                                                               |
| Working tree                       | Use `git status -sb` for the current checkout.                                                                          |
| WP0 audit commit                   | `12be11b5f46f8bf5a7a0a0f6a1b5b3252dcb5e5e` (`docs(audit): record WP0 baseline, inventories and evidence`)               |
| Status/handover commits            | `b8dc02e8e6397042b8f77c5a27989b27540a1251` (adds this file), `c88f033e0d239b39fb495ad791c40cbc5dc221ef` (commit record) |
| Latest WP0 content commit          | `4c3322129e3cb29e44ce75c34d4dd40dda1217c1` (`docs: correct WP0 LFS counts and record master-doc location`)              |
| Current HEAD                       | The commit containing this status update; run `git rev-parse HEAD`                                                      |
| Push status                        | **Not pushed**                                                                                                          |

The WP0 measurements describe the legacy deployment. WP2–WP5 browser, migration and storage results are recorded below.

---

## 2. Work-package board

| Package                       | State                     | Notes                                                                                                                                                                                                                                 |
| ----------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| WP0 — Baseline & Safety Audit | **COMPLETE**              | Read-only audit, inventories, evidence and baseline report accepted by the owner.                                                                                                                                                     |
| WP1 — Approved hotfixes       | **SKIPPED**               | Owner directed this pass to WP2; no legacy hotfix was applied.                                                                                                                                                                        |
| WP2 foundation and spike      | **COMPLETE, ACCEPTED**    | CMS, roles, workflow, media and public pages pass locally. Neon Object Storage is now verified; hosted CI and owner architecture approval remain open.                                                                                |
| WP3 data, media and migration | **COMPLETE, GATE REVIEW** | Content model, media hardening, synthetic seed, fresh replay and dry-run legacy importer with manifest pass locally. Real import remains owner-gated.                                                                                 |
| WP4 public frontend           | **COMPLETE, GATE REVIEW** | All legacy views have a real route or an approved placeholder; 14 axe routes, 38 Playwright tests and warm Lighthouse runs pass locally.                                                                                              |
| WP5 admin workflows           | **COMPLETE, GATE REVIEW** | Workflow state machine, server guard, reviewer notes, audit scoping, staff preview, targeted revalidation and the acceptance workflows pass locally. Neon Object Storage is configured and verified; real import remains owner-gated. |
| WP6 IGRIS | PHASE A PASSED LOCALLY | Shared limits and both API routes implemented. Phase B requires approval. |

Sections 3-17 preserve the original WP0 handoff. The dated WP2–WP5 entries supersede its approval and implementation status.

---

## 3. Completed work

### 3.1 Repository safety

- Created `upgrade/v2` from `main` at `759c167`.
- Fetched `origin`; fast-forwarded `upgrade/v2` to `origin/main` `d5898de` before writing audit docs.
- Confirmed `d5898de` differs from `759c167` only in `README.md`.
- Confirmed the working tree had no uncommitted application changes before audit docs were created.
- Made no production deploy, domain, billing, DNS, plan, history, LFS, or media changes.
- Confirmed no stash or local modifications would be overwritten.

### 3.2 Live and deployment identity

- Verified live target `https://sriindu-csit.vercel.app/` returns `200`.
- Verified live `index.html`, `style.css`, and `script.js` match HEAD after CRLF→LF normalization.
- Verified the live HTML ETag `4ce283984ff16c75e44aec6c87f89049` stays constant while `Last-Modified` changes on CDN revalidation, so `Last-Modified` is not a build identifier.
- Captured live response headers, HTTP→HTTPS redirect, cache policy, and Vercel behavior.
- Confirmed all 70 tracked media files return `200` with `Content-Length` equal to local bytes.

### 3.3 Media inventory

- Inventoried all **70** tracked media files from real working-tree bytes.
- Total: **53,916,994 B = 53.92 MB / 51.42 MiB**.
- Recorded SHA-256, Git LFS OID, MIME, dimensions/duration, and EXIF/GPS notes per file.
- `git lfs fsck` → `Git LFS fsck OK`; 70/70 local SHA-256 values match LFS OIDs.
- Confirmed no LFS pointer files are served or present in the working tree.

### 3.4 Content inventory

- Inventoried all 15 views with markup: headings, cards, faculty, links, stats, images, videos, and buttons.
- Verified all 15 routes render their expected `.page-view` via hash navigation.
- Documented the 16th registered route `#/faculty-publications`, which has no markup and falls back to Home with a console warning.

### 3.5 Live measurements and checks

- Lighthouse: 3 mobile + 3 desktop cold-browser runs, Lighthouse 12.8.2 / Chrome 158.
- HAR: compact mobile (4 Mbps) and desktop (unthrottled) captures with bodies omitted.
- axe-core 4.14.1: all 15 views plus the fallback route at 390×844.
- HTTP probes: routes, missing paths, headers, redirects, and AI endpoint method/validation behavior.
- External links: 33 unique URLs checked with a desktop user-agent.
- Video prefetch: measured with CDP `Network.dataReceived` in a throttled run.
- Secret scan: all 4 commits and the working tree, common key/token/password patterns.
- Local reference check: every local `src`/`href` resolved; orphan media identified.

### 3.6 Documentation

- `docs/audit/baseline.md` — WP0 report, statuses, findings, before-score, gate.
- `docs/audit/media-inventory.csv` — 70-row media inventory.
- `docs/audit/content-inventory.md` — all 15 views.
- `docs/audit/evidence/` — compressed reports and machine-readable evidence.
- `PROJECT_STATUS.md` — this handover document.

---

## 4. In progress

- WP5 is implemented, verified and committed on `upgrade/v2`; the gate report is at the
  end of this file.
- The Neon project is claimed and durable, and `csit-media` is a private Neon Object
  Storage bucket. The Payload S3 adapter has been exercised against it with a private
  upload, anonymous denial, a 60-second signed redirect, checksum verification and public
  delivery after approval.
- No application, API, asset or deployment work is in progress while the WP5 gate is
  reviewed.

---

## 5. Pending work

> The WP0 table below is historical. Current pending work is owner review of the WP3–WP5
> gates, real content/media import approval, production domain/plan decisions, and WP6
> IGRIS.

| Task                                                     | Status      | Gate                                |
| -------------------------------------------------------- | ----------- | ----------------------------------- |
| Owner review of WP3, WP4 and WP5 gates                   | Pending     | Owner                               |
| Real legacy content and media import                     | Pending     | Owner approval + consent + manifest |
| Production domain, plan, billing and deployment          | Pending     | Owner                               |
| WP6 IGRIS protection and approved corpus                 | Not started | After WP5 approval                  |
| MFA, staff recovery and two institutional admins         | Pending     | Owner account decisions             |
| Least-privilege database roles and tested backup restore | Pending     | Owner / WP7                         |
| CSP/HSTS, upload rate limits and malware scanning        | Pending     | WP7                                 |
| Push `upgrade/v2` and hosted CI                          | Pending     | Owner push authorization            |

---

## 6. Blocked items

| Item                                          | Why blocked                                             | What is needed                                                        |
| --------------------------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------- |
| Real legacy content/media import              | Owner approval, consent records and source verification | Written approval, migration user and approved source documents        |
| Production deployment, domain and Vercel plan | Owner decision and billing approval                     | Written owner approval                                                |
| Hosted GitHub Actions                         | `upgrade/v2` is local and unpushed                      | Push authorization                                                    |
| CrUX/field performance and INP                | No field data or CrUX API key                           | API key/quota or owner-provided field data                            |
| Manual keyboard pass                          | Requires a human                                        | Scheduled manual test                                                 |
| Screen-reader pass                            | Requires NVDA/JAWS/VoiceOver                            | Scheduled manual test                                                 |
| Valid IGRIS completion call                   | Deliberately not run to avoid spend/abuse               | Owner authorization and a spend cap                                   |
| Load/abuse testing                            | Not authorized                                          | Owner authorization and safe environment                              |
| MFA, staff recovery and transactional email   | Account/provider decisions                              | Owner approval and a monitored sender identity                        |
| Malware scanning and upload rate limits       | Policy and tool choice                                  | WP7 hardening decision                                                |
| Full secret scanner (gitleaks/trufflehog)     | Not installed                                           | Tool installation/approval                                            |
| Content/source verification                   | No source documents in repo                             | Owner-supplied accreditation, placement, faculty, and contact sources |

---

## 7. Git state

| Item                    | Value                                                                  |
| ----------------------- | ---------------------------------------------------------------------- |
| Branch                  | `upgrade/v2`                                                           |
| Base commit             | `d5898de0e219ed2b556a442c3e9ee8384cfb6c31`                             |
| Base commit subject     | `Update README.md`                                                     |
| `main` (local)          | `759c167`                                                              |
| `origin/main`           | `d5898de`                                                              |
| Remote                  | `https://github.com/PalliGopi-GIT/Sriindu-csit.git` (public)           |
| Tracking/push           | `upgrade/v2` is local and **not pushed**                               |
| WP4 commit              | `636a7fe` (`feat(wp4): public route parity, SEO and accessible shell`) |
| WP5 commit              | The commit containing this status update; run `git rev-parse HEAD`     |
| Worktree at last update | Clean after the WP5 commit                                             |
| App-file diff vs base   | WP2–WP5 application under `src/`, `db/`, `tests/` and docs             |
| Deletions               | No legacy media deleted; the original site is preserved in `legacy/`   |

**Important:** do not run `git reset --hard`, `git clean -fdx`, `git push --force`, LFS purge, or media deletion. Confirm `git status` and `git log` before any operation.

---

## 8. Files created, modified, deleted

### 8.1 Created — audit report and inventories

| Path                              | Reason                                                             |
| --------------------------------- | ------------------------------------------------------------------ |
| `docs/audit/baseline.md`          | WP0 report: statuses, findings, before-score, gate                 |
| `docs/audit/media-inventory.csv`  | 70-file media inventory with bytes/SHA-256/LFS OID/MIME/dimensions |
| `docs/audit/content-inventory.md` | All 15 views, content blocks, links, faculty, stats, media         |
| `PROJECT_STATUS.md`               | Persistent cross-session status/handover record                    |

### 8.2 Created — evidence

| Path                                                                     | Reason                                                  |
| ------------------------------------------------------------------------ | ------------------------------------------------------- |
| `docs/audit/evidence/README.md`                                          | Methods, environment, reproduction, limitations         |
| `docs/audit/evidence/lighthouse-summary.json`                            | Six-run scores, metrics, LCP elements, failing audits   |
| `docs/audit/evidence/lighthouse/mobile-1.json.gz` … `mobile-3.json.gz`   | Full mobile Lighthouse reports                          |
| `docs/audit/evidence/lighthouse/desktop-1.json.gz` … `desktop-3.json.gz` | Full desktop Lighthouse reports                         |
| `docs/audit/evidence/har/home-mobile-4mbps.har.gz`                       | Compact mobile HAR (no bodies)                          |
| `docs/audit/evidence/har/home-mobile-4mbps-headers.json`                 | Per-request status/MIME/header/timing snapshot          |
| `docs/audit/evidence/har/home-desktop-unthrottled.har.gz`                | Compact desktop HAR (no bodies)                         |
| `docs/audit/evidence/har/home-desktop-unthrottled-headers.json`          | Per-request status/MIME/header/timing snapshot          |
| `docs/audit/evidence/axe-results.json`                                   | axe WCAG results for all views/routes                   |
| `docs/audit/evidence/http-checks.json`                                   | 19 live route/header/API probes                         |
| `docs/audit/evidence/live-assets-head.json`                              | 70 HEAD checks with live byte lengths                   |
| `docs/audit/evidence/live-identity.json`                                 | Local/live hashes for HTML/CSS/JS                       |
| `docs/audit/evidence/local-reference-check.json`                         | Local refs, orphans, missing files                      |
| `docs/audit/evidence/route-checks.json`                                  | 16 route renders, active page, titles, warnings         |
| `docs/audit/evidence/external-links.json`                                | 33 external URLs and statuses                           |
| `docs/audit/evidence/video-prefetch.json`                                | CDP-measured pre-click video bytes                      |
| `docs/audit/evidence/secret-scan.json`                                   | History/worktree regex scan result (no values recorded) |
| `docs/audit/evidence/git-lfs-fsck.txt`                                   | LFS fsck and object-size output                         |
| `docs/audit/evidence/screenshots/home-mobile-4mbps.jpg`                  | Mobile viewport evidence                                |
| `docs/audit/evidence/screenshots/home-desktop-1440.jpg`                  | Desktop viewport evidence                               |

### 8.3 Modified

- **None.** No tracked application, asset, config, or documentation file was modified before WP0 docs.
- `README.md` changes in `ef1c0a7`/`d5898de` were authored remotely/outside this WP0 work; WP0 only fast-forwarded to them.

### 8.4 Deleted

- **None.**

---

## 9. Decisions

### 9.1 Recorded/approved for WP0

- Baseline is `d5898de`; live target is `https://sriindu-csit.vercel.app/`.
- WP0 is read-only: no app changes, no deploy, no domain/billing/LFS changes.
- Media findings use real working-tree bytes, not README/audit claims.
- Account settings that cannot be read are `BLOCKED`, not guessed.
- Large evidence is stored compressed; raw HAR bodies and 10 MB captures stay outside the repo.
- `Last-Modified` is not treated as a deployment identifier because it changes during revalidation while ETag/content stay constant.
- The 15 routes with markup are treated as the real views; `#/faculty-publications` is a known missing route, not a working page.
- All unverified content claims are marked draft/unverified in the baseline.

### 9.2 Approved architecture/content choices

- None beyond WP0 audit methodology. No WP1/WP2 architecture or content change has been approved.

### 9.3 Unresolved owner decisions

1. Is `https://sriindu-csit.vercel.app/` the intended public canonical site, a preview, or a replacement for `https://sriindu.ac.in/csit/`?
2. Which department email domain is correct: `@sriindu.ac.in`, `@srindu.edu.in`, or Gmail?
3. Should “Research & Publications” be built or removed?
4. Which accreditation/placement/student/faculty claims are approved, and what are the source documents?
5. Is media consent on file for staff photos, student group photos, and event videos?
6. Should the TokenRouter key be rotated?
7. What are the WP1 hotfix scope and deploy authorization?
8. What AI usage/spend limits are acceptable?
9. Should Git LFS remain the media store, or should media migrate to object storage/CDN?
10. Should the 5 orphan assets be deleted, archived, or kept?

---

## 10. Verified audit findings

### 10.1 Identity and media

- Live app files match HEAD after line-ending normalization: `index.html` normalized SHA-256 `2d5989e7a0de69de7cda6a19b39aa9f5d95041d08c8fcf5e0291a7c9eccf249c`; `style.css` `4ebe168c…`; `script.js` `a188c745…`.
- **70/70** application media files: live `200`, exact `Content-Length` match, no pointer files.
- Application media total **53,916,994 B / 51.42 MiB**. The WP0 docs add 2 LFS-tracked screenshots (245,766 B), so the index has **72** LFS entries; `git lfs fsck` is still OK.
- Git object DB was **84.46 KiB before the docs commit**; the docs add roughly 2.5 MiB of ordinary loose objects (evidence files).
- MIME: 41 JPEG (22.57 MB), 8 PNG (3.81 MB), 17 SVG (191 KB), 1 GIF (56.6 KB), 3 MP4 (27.28 MB).
- 7 images >1 MB; 2 images >2 MB; 3 videos total; largest is 21,709,872 B (`Traditional day Video-1.mp4`, 109.834 s).
- 25 images contain EXIF; 1 contains GPS (`Assets/Laboratories/Class Room3.jpg`).
- `Assets/Faculty/Chairman.jpg` is GIF content served with a `.jpg` extension.
- 5 orphan assets are unreferenced: `Boys Group Photo.jpeg`, `Venkat sir Invitation.jpeg`, `Bridgestone-Logo.svg`, `Hetero-Logo.svg`, `Virtusa_Logo.svg`.

### 10.2 Performance (lab, Home only)

- Mobile median: Performance **71**, Accessibility **93**, Best Practices **100**, SEO **100**; FCP **2.32 s**, LCP **17.19 s**, TBT **0 ms**, CLS **0**, Speed Index **3.82 s**, transfer **7.58 MB**, **40** requests.
- Desktop median: Performance **77**, Accessibility **94**, Best Practices **100**, SEO **100**; FCP **1.08 s**, LCP **3.17 s**, TBT **0 ms**, CLS **0.111** (2/3 runs high), transfer **7.68 MB**, **41** requests.
- LCP element: hero `<img class="hero-slide">` loading the 2,704,789 B `Assets/Campus/Main Block.png`.
- Lighthouse estimates **5,991 KiB** image savings and **1,460 ms** render-blocking savings on mobile.
- Mobile HAR: 26 image requests = **6.63 MB**; plus **623,957 B** of pre-click video prefetch measured separately (CDP), because Resource Timing reports only 300 B per video request.
- 5 hero images total ≈ **6.52 MB** and all load despite four being `lazy`, because they are stacked in the viewport.
- Videos: 3 `<video>` elements; **0** `preload`, **0** `poster`, **0** `controls`, **0** `<track>`; they issue 206 requests and buffer 0.68–1.16 s before any click.
- Cache: `public, max-age=0, must-revalidate` on HTML/CSS/JS/media; no fingerprinted immutable assets.

### 10.3 Accessibility

- Lighthouse accessibility **93 mobile / 94 desktop** vs ≥95 target.
- `.section-subtitle` contrast **4.34:1** (`#64748b` on `#f1f5f9`).
- axe: **20** WCAG nodes across the 15 real views — 19 color-contrast + 1 `scrollable-region-focusable` (`.scroll-big` on Objectives); 21 including the Home fallback for `#/faculty-publications`.
- Notes page alone: 11 contrast failures.
- No `<main>` landmark; no skip link; 16 H1s total (2 per rendered page); 0 `<label>` elements for 3 inputs/textareas.
- Hero autoplay every 5 s; pause only on `mouseenter`; no focus/touch/keyboard pause; 0 `prefers-reduced-motion` rules.
- Mobile menu `aria-expanded` is present in markup but never updated by JS; 4 dropdown triggers are `href="#"` links.
- Touch targets under 44 px: menu 33.8×42, news dismiss 28×28, gallery chips 40 px high, IGRIS actions 39 px high.
- No video captions/transcripts; 66 inline `onclick` / 69 inline `on*` handlers.
- Manual keyboard and screen-reader passes were **NOT RUN**.

### 10.4 Security

- Headers present: HSTS only (`max-age=63072000; includeSubDomains; preload`).
- Missing: CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`/`frame-ancestors`, COOP.
- Static responses send `Access-Control-Allow-Origin: *`, including HTML.
- `http://` → `https://` redirects with **308**.
- AI endpoints: `GET`/`OPTIONS` → 405; invalid/empty/oversize bodies → 400 JSON; server-side key only; type/length validation present.
- AI protection gaps: no rate limit, origin/referer check, concurrency cap, spend/quota cap, explicit upstream timeout, retry policy, usage telemetry, or grounding/citations.
- No valid paid AI completion was requested; only method/validation probes.
- Secret scan: 0 matches in 4 commits + working tree for common key/token/password shapes; `.env.example` key is a placeholder. Full entropy scanner was **NOT RUN**.
- `/admin` and `/admin/` return 404; no auth/CMS surface; no student records found; SVGs contain no active script/handlers.

### 10.5 SEO

- Canonical: `https://sriindu.ac.in/csit/` — a different, self-canonical WordPress site; this deployment is a non-canonical duplicate.
- `og:image` and JSON-LD `logo`/`image` point to `https://sriindu.ac.in/csit/Assets/...` paths that return **404**.
- `robots.txt`, `sitemap.xml`, `/favicon.ico`, and real routes (`/faculty`, `/notes`, `/placements`, etc.) return **404**; only hash routes work.
- One static `<title>`/description/canonical for every view; per-view titles update client-side only.
- Unknown paths return Vercel plain-text 404; no branded 404 page.
- 33 unique external URLs: **19 × 200, 13 × 404, 1 × 403** (LeetCode bot block).
- 20 unique Blogspot resource URLs: **8 live, 12 dead**; Notes page has 62 link occurrences.
- Academic calendar: 3 cards, 2 share one Drive URL. Gallery: 4 cards, 3 share one Google Photos URL.

### 10.6 Content and routes

- 15 views with markup; 16 registered routes; 16 H1s; 73 images; 3 videos; 62 notes links.
- Teaching faculty: 10 cards (7 photos, 3 placeholders); technical staff: 1 card.
- **Email mismatch:** Mrs. P. Manasa’s card links to `Priyanka@srindu.edu.in` (technical staff address); Priyanka’s card uses `sriinduoffice@gmail.com`.
- 17 `mailto:` occurrences: 7 `@srindu.edu.in`, 5 `@sriindu.ac.in`, 5 Gmail.
- Stats are unsourced and duplicated: Home (720+, 92%, 20 LPA, 12+); Placements (20 LPA, 45+, 92%, 180+).
- Accreditation claims (“NBA & NAAC ‘A+’”, “UGC Autonomous”, “AICTE approved”) have no scope/validity/source documents.
- With JavaScript disabled, only Home is visible; other content is unavailable and nav is hidden.
- `.env.example` `SITE_URL` points to `https://csit-igris.vercel.app`, while the audited live site is `https://sriindu-csit.vercel.app`; treat as an unverified stale-hostname risk.

---

## 11. Test results

| Check                                        | Result                 | Evidence / note                                                                           |
| -------------------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------- |
| Repository clean at start                    | **PASSED**             | Clean on `main` at `759c167`; no user work overwritten                                    |
| Non-`main` branch used                       | **PASSED**             | `upgrade/v2` at `d5898de`                                                                 |
| No application changes                       | **PASSED**             | Only `docs/` + this file added                                                            |
| No deploy/domain/billing/history/LFS changes | **PASSED**             | No destructive or production action                                                       |
| Live HTML/CSS/JS identity                    | **PASSED**             | `live-identity.json`; normalized hashes equal                                             |
| LFS integrity                                | **PASSED**             | `git-lfs-fsck.txt`; 70/70 application OIDs match; 72 LFS entries incl. 2 docs screenshots |
| Live media delivery                          | **PASSED**             | `live-assets-head.json`; 70/70 200 + exact length                                         |
| Route rendering                              | **PASSED**             | `route-checks.json`; 15/15 expected, 1 documented fallback                                |
| Media inventory                              | **PASSED**             | `media-inventory.csv`; 70 rows                                                            |
| Content inventory                            | **PASSED**             | `content-inventory.md`; 15 views                                                          |
| Local reference integrity                    | **PASSED**             | 67 refs resolved; 5 orphans listed                                                        |
| Lighthouse mobile performance                | **FAILED**             | 71 vs ≥90 target                                                                          |
| Lighthouse desktop performance               | **FAILED (reference)** | 77; master sets a mobile ≥90 target only, desktop measured for comparison                 |
| Lighthouse accessibility                     | **FAILED**             | 93/94 vs ≥95 target                                                                       |
| Lighthouse SEO score (mobile target ≥90)     | **PASSED**             | Median 100; the audit is shallow and does not prove structural SEO                        |
| Structural SEO requirements                  | **FAILED**             | Canonical/routes/robots/sitemap/OG targets fail despite the score                         |
| axe WCAG scan                                | **FAILED**             | 20 nodes across real views                                                                |
| Security headers                             | **FAILED**             | HSTS only                                                                                 |
| AI endpoint protection                       | **FAILED**             | No rate/origin/cap/timeout                                                                |
| Canonical/OG/JSON-LD/robots/sitemap          | **FAILED**             | Wrong origin, 404 image targets, missing files                                            |
| External link health                         | **FAILED**             | 13/33 404                                                                                 |
| Video pre-click prefetch                     | **FAILED**             | 3 × 206, 623,957 B before click                                                           |
| Key exposure in repo                         | **PASSED (limited)**   | 0 regex matches; not a full scanner                                                       |
| Media EXIF/privacy                           | **FAILED**             | 25 EXIF; 1 GPS                                                                            |
| GIF-as-JPG MIME mismatch                     | **FAILED**             | `Assets/Faculty/Chairman.jpg`                                                             |
| Content/source verification                  | **FAILED**             | No source documents; claims unverified                                                    |
| Manual keyboard pass                         | **NOT RUN**            | Human required                                                                            |
| Screen-reader pass                           | **NOT RUN**            | Human required                                                                            |
| CrUX/field data + INP                        | **NOT RUN**            | PSI 429; no key                                                                           |
| Valid IGRIS completion                       | **NOT RUN**            | Avoided spend/abuse                                                                       |
| Load/abuse testing                           | **NOT RUN**            | Not authorized                                                                            |
| Full secret scanner                          | **NOT RUN**            | gitleaks/trufflehog unavailable                                                           |
| Dependency vulnerability audit               | **NOT RUN**            | No dependency tree                                                                        |
| Vercel project settings                      | **BLOCKED**            | No CLI/token/project link                                                                 |
| GitHub LFS usage/bandwidth                   | **BLOCKED**            | No `gh`/token                                                                             |
| TokenRouter rotation status                  | **BLOCKED**            | No Vercel/provider access                                                                 |

### 11.1 WP4 verification (5 December 2026)

| Check                              | Result      | Evidence / note                                                                                               |
| ---------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------- |
| TypeScript                         | **PASSED**  | `npm run typecheck`                                                                                           |
| ESLint                             | **PASSED**  | `npm run lint`                                                                                                |
| Prettier                           | **PASSED**  | `npm run format:check`                                                                                        |
| Vitest                             | **PASSED**  | 51/51 across 7 files                                                                                          |
| Playwright                         | **PASSED**  | 38/38: 14 axe routes, 2 CMS workflows, 22 public-route tests                                                  |
| Production build                   | **PASSED**  | All WP4 routes compile; `/icon.png` and `/apple-icon.png` are emitted                                         |
| JS-disabled content                | **PASSED**  | Home notice and faculty directory remain visible with JavaScript off                                          |
| Legacy hash map                    | **PASSED**  | All 15 legacy views mapped; faculty and notes redirects covered by E2E                                        |
| Lighthouse warm (8 routes)         | **PASSED**  | Performance 0.90–1.00, accessibility 1.00, best practices 1.00; SEO 0.69 is the intentional preview noindex   |
| Lighthouse cold (8 routes)         | **PARTIAL** | Home 0.85 and academics 0.84 from first-request cold-start TBT; all other routes 0.92–1.00. Warm rerun passes |
| Favicon / console errors           | **PASSED**  | Approved legacy emblem served at `/icon.png`; warm Lighthouse run has no console errors                       |
| Real content import                | **BLOCKED** | Expiring Claimable database and owner approval                                                                |
| Legacy media upload                | **BLOCKED** | No provider/consent approval; videos exceed the 5 MB cap                                                      |
| Hosted GitHub Actions              | **NOT RUN** | `upgrade/v2` is local and unpushed                                                                            |
| Isolated serverless preview        | **NOT RUN** | No Vercel target identified; production untouched                                                             |
| Manual keyboard/screen-reader pass | **NOT RUN** | Human required                                                                                                |

---

## 12. Commit record and next steps

### 12.1 WP0 commit

- Base: `d5898de0e219ed2b556a442c3e9ee8384cfb6c31`.
- **WP0 audit docs commit:** `12be11b5f46f8bf5a7a0a0f6a1b5b3252dcb5e5e` (`docs(audit): record WP0 baseline, inventories and evidence`) — 27 docs/evidence files, no application files.
- **Status/handover commits:** `b8dc02e8e6397042b8f77c5a27989b27540a1251` (adds this file), `c88f033e0d239b39fb495ad791c40cbc5dc221ef` (commit record), `4c3322129e3cb29e44ce75c34d4dd40dda1217c1` (LFS counts/master-doc corrections), plus the final status refresh commit that contains this line. List them with `git log --oneline d5898de..HEAD`.
- Final state: `upgrade/v2`, clean tree, no push, no deploy.

> After the commits, verify with `git status --short --branch` and `git log --oneline -3`. If either shows application files or an unexpected branch, stop and report.

### 12.2 Exact next steps for the next agent

1. **Read** the master instruction document first: `C:\Users\palli\OneDrive\Desktop\AGENTS (1).md` — “AGENTS.md — Sri Indu CSIT Department Platform (v2 upgrade)” (prepared 2026-12-03). It is **not tracked in this repository** at `d5898de`; do not treat this file as a substitute. If the owner has moved it, ask for the canonical location. Then read this file and `docs/audit/baseline.md`.
2. **Verify state:** `git status --short --branch`, `git rev-parse --abbrev-ref HEAD`, `git log --oneline -3`, `git rev-parse HEAD`. Expect `upgrade/v2`, clean tree, base `d5898de` plus docs commits.
3. **Do not start WP1 or WP2** until the owner explicitly approves the scope. Do not deploy.
4. If WP1 is approved, follow the master document’s WP1 scope. A proposed order (not approved) is: AI endpoint protection → security headers → canonical/robots/sitemap/404 → image/video loading → accessibility fixes. Treat each as a separate verified change.
5. Before changing anything, re-read `docs/audit/baseline.md` and the relevant evidence file. Preserve all audit artifacts; do not delete `Assets/`, rewrite history, force-push, purge LFS, or rotate keys without approval.
6. Make changes on `upgrade/v2` (or a new branch from it), never directly on `main`. Keep the app runnable and re-measure against the WP0 baseline.
7. After every significant milestone (and before context compaction/termination), update this file: status, branch/commit, files, tests, blockers, next step, timestamp.
8. At each gate, report in the master document’s §15.5 format and wait for owner approval.

### 12.3 Suggested verification commands

```powershell
git status --short --branch
git log --oneline -3
git rev-parse HEAD
git lfs fsck
git lfs ls-files | Measure-Object -Line
```

Do not run commands that modify remotes, history, LFS, or production.

### 12.4 §15.5 report template (from the master document)

```text
Work package / branch / commit(s)
Implemented (with file paths)
Checks run: PASSED / FAILED / NOT RUN / BLOCKED + evidence
Measured numbers (tool, conditions) vs baseline
Decisions made (link ADR) and assumptions
Unfinished / risks / known limits
Needs owner approval before continuing
```

Use this exact structure at every gate. Do not claim a plan or schema as implemented.

---

## 13. Evidence index

| Evidence                 | Path                                                                    |
| ------------------------ | ----------------------------------------------------------------------- |
| WP0 report               | `docs/audit/baseline.md`                                                |
| Media inventory          | `docs/audit/media-inventory.csv`                                        |
| Content inventory        | `docs/audit/content-inventory.md`                                       |
| Methods/limitations      | `docs/audit/evidence/README.md`                                         |
| Lighthouse summary       | `docs/audit/evidence/lighthouse-summary.json`                           |
| Full Lighthouse reports  | `docs/audit/evidence/lighthouse/*.json.gz`                              |
| HAR + headers            | `docs/audit/evidence/har/`                                              |
| axe results              | `docs/audit/evidence/axe-results.json`                                  |
| HTTP probes              | `docs/audit/evidence/http-checks.json`                                  |
| Live media HEAD checks   | `docs/audit/evidence/live-assets-head.json`                             |
| Live/local identity      | `docs/audit/evidence/live-identity.json`                                |
| Local reference check    | `docs/audit/evidence/local-reference-check.json`                        |
| Route checks             | `docs/audit/evidence/route-checks.json`                                 |
| External link statuses   | `docs/audit/evidence/external-links.json`                               |
| Video prefetch bytes     | `docs/audit/evidence/video-prefetch.json`                               |
| Secret scan              | `docs/audit/evidence/secret-scan.json`                                  |
| LFS fsck                 | `docs/audit/evidence/git-lfs-fsck.txt`                                  |
| WP4 Lighthouse cold run  | `docs/audit/evidence/lighthouse-wp4-cold/` (local only; ignored by Git) |
| WP4 Lighthouse warm run  | `docs/audit/evidence/lighthouse-wp4-warm/` (local only; ignored by Git) |
| WP4 Lighthouse configs   | `lighthouserc.wp4.json`, `lighthouserc.wp4-warm.json`                   |
| WP2 CMS/storage ADR      | `docs/adr/0001-wp2-cms.md`                                              |
| WP5 workflow/storage ADR | `docs/adr/0002-wp5-workflow-and-neon-storage.md`                        |
| WP5 gate report          | The end of this file                                                    |
| Screenshots              | `docs/audit/evidence/screenshots/`                                      |

---

## 14. Before-score (WP0 baseline)

The master instructions use qualitative grades, not an invented composite. Baseline dimension grades:

| Dimension          | Grade    | Basis                                                                                       |
| ------------------ | -------- | ------------------------------------------------------------------------------------------- |
| Design             | **Good** | Coherent tokens, spacing, typography, responsive cards                                      |
| Content coverage   | **Good** | 15 views, 11 staff, 70 media files, 62 notes links                                          |
| Chat code quality  | **Good** | Server-side key, escaping, friendly errors, length limit; duplicated handlers, no grounding |
| Performance        | **Poor** | Mobile 71; LCP 17.19 s; 7.58 MB initial; 2.70 MB hero                                       |
| Architecture       | **Poor** | 108 KB single HTML; hash router; no build/routes/database/CMS                               |
| Content management | **Poor** | Hardcoded content; deploy-only publishing; duplicated stats/links                           |
| SEO                | **Weak** | Canonical other origin; routes/robots/sitemap 404; broken OG/JSON-LD images                 |
| Backend protection | **Weak** | No rate limit/origin/cap/timeout                                                            |
| Maintainability    | **Poor** | No package.json/lint/types/tests/CI; 66 inline onclick                                      |
| Accessibility      | **Weak** | 93/94; 20 axe nodes; no main/skip; 2 H1s; no reduced motion; no captions                    |
| Security headers   | **Weak** | HSTS only; wildcard CORS on static HTML                                                     |
| Media/repo hygiene | **Poor** | 51.42 MiB LFS; 27.28 MB video; 5 orphans; GPS EXIF; GIF-as-JPG                              |

**One-line baseline:** a complete, visually credible legacy site with good content coverage and chat code, held back by multi-megabyte media, a monolithic hash-routed architecture, weak SEO/security headers, unprotected AI endpoints, and accessibility gaps.

---

## 15. Known bugs, technical debt, risks

### 15.1 Known bugs / content defects

- Manasa card email points to Priyanka’s address; Priyanka card uses a Gmail address.
- `#/faculty-publications` nav item has no page and falls back to Home.
- 12 of 20 Blogspot resource URLs are 404; Notes page repeats them 62 times.
- Academic calendar III/IV Year cards share one Drive file; 3 gallery cards share one Photos URL.
- `Chairman.jpg` is GIF bytes served as JPEG; adding `nosniff` without conversion could break it.
- `Class Room3.jpg` contains GPS EXIF.
- 5 orphan media files.
- 4 dead `href="#"` dropdown triggers.
- Mobile menu never updates `aria-expanded`.
- No `prefers-reduced-motion`; hero pause is hover-only.
- 3 inputs/textareas have no labels.
- No `<main>`, no skip link, 2 H1s per rendered page.
- Videos have no captions, poster, controls, or preload policy.
- Unknown paths get a plain-text 404.

### 15.2 Technical debt

- Monolithic 108 KB `index.html`; 71 KB `style.css`; 52 KB `script.js`; no build/minify/tests/CI.
- Hash router; no server-rendered routes or per-view HTML.
- 66 inline `onclick` / 69 inline `on*` handlers.
- Duplicated AI handler logic (`api/chat/stream.js`, `api/study/chat.js`).
- No image pipeline (`srcset`/`picture`/WebP/AVIF), no width/height, no poster generation.
- No CMS/content workflow; content is hardcoded.
- No structured usage metrics or AI grounding.
- Global `Access-Control-Allow-Origin: *` on static assets.

### 15.3 Risks / dependencies

- **LFS quota/bandwidth unknown** (51.42 MiB active tree); future builds or clones may hit GitHub LFS limits.
- **TokenRouter spend is uncapped** at the app layer; public endpoints can be abused.
- Live deployment can change; all measurements are timestamped lab snapshots.
- Media consent/privacy is unverified; GPS EXIF is a privacy risk.
- Content claims are unverified; publishing corrections without sources risks misinformation.
- Owner account access is required for Vercel/GitHub settings.
- No project `AGENTS.md` is tracked in the repo; the master instruction document lives outside it at `C:\Users\palli\OneDrive\Desktop\AGENTS (1).md`. Confirm/copy it into the repo for durable handoff.
- Branch is unpushed; work exists only locally and in this workspace.

---

## 16. Pending owner approvals

|   # | Approval needed                                                            | Why                                                                         |
| --: | -------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
|   1 | Accept WP0 and authorize WP1/WP2                                           | Gate before any implementation                                              |
|   2 | Canonical/public domain decision                                           | Determines canonical, OG, robots, indexing                                  |
|   3 | Deploy authorization for any fix                                           | WP0 did not deploy and must not imply deploy approval                       |
|   4 | TokenRouter key rotation (or confirmation no rotation needed)              | Exposure status cannot be verified                                          |
|   5 | Vercel LFS setting + GitHub LFS quota check                                | Delivery works, but quota/future builds unverified                          |
|   6 | Source documents for accreditation/placements/faculty/contact              | All numeric and status claims are unverified                                |
|   7 | Media consent/privacy decision (incl. GPS EXIF)                            | Staff/student photos and event videos are public                            |
|   8 | Research & Publications page: build or remove                              | Current nav lands on Home                                                   |
|   9 | Blogspot/Drive/Photos ownership and permission                             | 12 Blogspot links dead; destinations duplicated                             |
|  10 | AI usage/spend limits and abuse policy                                     | No server-side spend cap                                                    |
|  11 | Place the master `AGENTS.md` in the repo or confirm its canonical location | Current copy is external at `C:\Users\palli\OneDrive\Desktop\AGENTS (1).md` |

---

## 17. Handover checklist

- [ ] Read master instruction document at `C:\Users\palli\OneDrive\Desktop\AGENTS (1).md` (authoritative).
- [ ] Read `PROJECT_STATUS.md` and `docs/audit/baseline.md`.
- [ ] Run `git status`, `git log -3`, `git rev-parse HEAD`; confirm `upgrade/v2`.
- [ ] Confirm no app files changed by WP0.
- [ ] Confirm no push/deploy occurred.
- [ ] Confirm WP1/WP2 approval before starting.
- [ ] Preserve `docs/audit/evidence/`; do not delete media or rewrite history.
- [ ] Update this file after every milestone and before handover.
- [ ] Report at gates in §15.5 format.

---

**End of WP0 status.** Stop here until the owner approves WP1/WP2.

## WP2 continuation - 3 December 2026

Owner authorized continuation through the WP2 gate. Branch upgrade/v2 at 0d11829 has the prior uncommitted Next/Payload foundation and lockfile. Build and browser outcomes await verification. Next: inspect test isolation, check temporary Neon, then run the acceptance suite.

PASSED npm run db:check and verify:migration. Both Neon endpoints connected to Postgres 17.12 with 19 public tables and the initial migration in batch 1. Fixture counts: 3 notices, 2 faculty, 1 event, 3 media, 4 users. Runtime currently uses the owner DB role. All declared direct dependencies installed. Node 22.23.2 is below package engine 22.23.5. Existing .next/BUILD_ID found. Next: test runtime and browser.

PASSED lint, typecheck and 21 unit tests. Confirmed project sriindu-csit-wp2 (Singapore). Prior production artifact serves the public routes. Playwright exposed contact contrast and a faculty image 500. Next: fix upload naming and contact contrast, verify the browser, storage and CMS workflows.

PASSED all 10 Vitest integration tests (31.48 s). Initial browser suite: 9 passed, contact contrast failed. Neon bucket listing BLOCKED: storage requires a claimed project. Owner notified. Next: repair media, verify fresh migration and repeat browser checks.

Implemented early upload naming, restricted approval fields, removed the inaccessible contact-page footer note, and made Payload migration commands select the direct URL. Existing synthetic media bytes restored locally after validating SHA-256. Added CI with a disposable Postgres service and browser checks for image bytes, login, publication and archive. Validation in progress.

PASSED fresh npm run build (8 static pages). Created a separate wp2_replay_1796316953897 database in the synthetic project, applied the initial migration twice, verified its schema and seeded it. All four commands exited 0. All 31 Vitest checks passed on this replay. Added scope checks for private uploads, trusted staff provisioning and faculty verification. Recheck after these changes.

Browser rerun confirmed contact contrast, faculty portrait and both event images pass. The new staff test logged in but its API request lacked a same-origin header and returned 403. Retesting with the request origin used by browsers and the preview server origin configured.

Proposed architecture and outstanding hosted checks recorded in docs/adr/0001-wp2-cms.md. The free temporary project requires an owner claim for storage. WP3 remains gated.

PASSED production build after the access changes, all 32 Vitest tests on the replay database, and npm ci --dry-run against the registry. This includes private media defaults and refusing to publish unverified faculty.

PASSED Chromium 12/12 (24.6 s) against the rebuilt local production server and replay database. Staff signed in, published a draft through the authenticated REST API, viewed its public URL and archived it back to a 404. Four axe scans passed, both album originals returned images, and the faculty portrait decoded. Linkinator: 28 checked, 0 broken.

Lighthouse CI completed (one local Chromium run per route). / performance 0.89, accessibility 1; /announcements performance 0.92, accessibility 1. Home missed the 0.90 performance warning threshold. Synthetic local measurements are not comparable to the WP0 live media baseline.

Runtime dependency audit reported eight findings (3 high, 5 moderate). The high findings share the happy-dom dependency through the rich-text editor. Testing a scoped override to patched 21.0.4 with the pinned Payload version.

PASSED runtime dependency re-audit after the scoped happy-dom override: 0 critical, 0 high, 5 moderate. The remaining entries trace to the Postgres adapter migration tooling and npm reports no fix. A Lexical withDOM parse using the patched package passed. Final suite will use Node 22.23.5 from the npm cache.

Committed the WP2 implementation and prior foundation as a6ad0f0 on upgrade/v2. Verified that 74 candidate files contained no exact local credential values. Git excludes local env files, generated media and browser artifacts. Supported-runtime final verification is in progress. No remote push or deployment.

4 December continuation. Recovered the final Node 22.23.5 build marker and passed Playwright last-run report dated 22:58 IST on 3 December. Found S3 enabling extra Payload metadata fields absent from the initial schema. Made the schema independent of credentials. Next: generate and replay the additive migration and exercise S3 locally.

Owner reaffirmed standing permission for routine WP2 commands. PASSED storage migration generation, type generation and import map. Reviewed UP SQL: adds media.prefix and media._objectkey only. Neon again denied bucket access until the project is claimed. Next: apply migration to verified WP2 fixtures and run loopback S3 integration.

PASSED additive migration on both the existing synthetic dev database and its replay database. TypeScript passes. The live Neon bucket check on 4 December still returned 'storage requires a claimed project'.

Read-only Vercel project search in the connected team found only the legacy sriindu-csit project matching sriindu. No isolated WP2 preview target was identified; the serverless runtime check remains NOT RUN. The branch is local, so a hosted Actions result is also NOT RUN.

S3-enabled build PASSED. Emulator test uploaded bytes and denied anonymous access. Authenticated download returned HTTP 200 instead of a signed redirect. The installed adapter resolves signedDownloads at collection level for object-form collection config. Moved signing to media and configured private/no-store API headers. Retest pending.

PASSED on Node 22.23.5: storage-enabled Next production build, schema verifier including both media columns, and scripts/verify-storage.mjs using the actual Payload adapter against a loopback S3rver bucket. Anonymous read denied; authorized download got a 60-second signed redirect with private/no-store; exported and published bytes matched the upload SHA-256. Live Neon bucket enforcement, CDN, actual expiry and provider quotas remain BLOCKED on project claim. The emulator check did not wait for expiry.

Fresh-chain verification PASSED on Node 22.23.5 in wp2_replay_1796406306637: applied both migrations from empty, reran with no pending work, verified the schema, seeded synthetic data, ran all five Vitest files (32/32 passed). Existing database upgrade was verified separately. No reset or deletion of preexisting data.

## WP2 gate report (5 December 2026)

### Work package / branch / commit(s)

- **Work package:** WP2 foundation, CMS/auth/storage spike.
- **Branch:** `upgrade/v2`; WP2 implementation HEAD `b642d5b` (`Keep media storage schema consistent and verify signed S3 delivery`). Gate preparation is `deda354` (formatting, audit overrides and CI guards); this report follows it.
- **Environment:** Node 22.23.5, npm 10.9.8, Next.js 16.5.0, Payload 3.94.2, PostgreSQL 17.12 (temporary Claimable Neon project), Windows local production build.
- **Production changes:** none. No push, deployment, domain, billing or LFS/history operation was performed.
- **Secrets:** no credential value was printed, committed or included in evidence. Local `.env`/`.env.local` remain ignored.

### Implemented (with paths)

- Next.js App Router, strict TypeScript, Tailwind CSS 4, ESLint, Prettier, Vitest, Playwright and Lighthouse CI: `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `lighthouserc.json`.
- Embedded Payload CMS with Neon PostgreSQL, versioned migrations and an S3-compatible adapter: `src/payload.config.ts`, `db/migrations/`, `src/collections/`.
- Roles and server-side access: `admin`, `publisher`, `editor`, `faculty`; invite-only accounts; disabled-account denial; scoped editor/faculty access: `src/access/index.ts`, `src/lib/roles.ts`, `src/collections/Users.ts`.
- Draft/review/publish/archive/rejected workflow, published-revision retention, faculty verification gate and append-only audit log: `src/payload/hooks/enforceWorkflow.ts`, `src/payload/hooks/auditWorkflowChange.ts`, `src/collections/Announcements.ts`, `src/collections/Faculty.ts`, `src/collections/Events.ts`, `src/collections/AuditLogs.ts`.
- Media contract: 5 MB limit, MIME allowlist, UUID object names, SHA-256, alt text, consent/visibility approval, variants, signed staff downloads and referenced-media delete guard: `src/collections/Media.ts`, `src/payload/hooks/preventReferencedMediaDelete.ts`.
- Public server-rendered pages with published-only projections: `src/app/(public)/`, `src/server/content.ts`.
- Preview indexing control and security headers: `src/app/robots.ts`, `src/app/sitemap.ts`, `next.config.ts`, `.env.example`.
- Synthetic seed and operational scripts: `db/seeds/seed.ts`, `scripts/`.
- Verification suites and CI: `tests/`, `.github/workflows/wp2.yml`.
- Decision and architecture records: `docs/adr/0001-wp2-cms.md`, `docs/architecture/overview.md`.

### Checks run

| Check                          | Result                         | Evidence                                                                                                                     |
| ------------------------------ | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Supported runtime              | PASSED                         | Node 22.23.5 used for the final suite                                                                                        |
| ESLint                         | PASSED                         | `npm run lint`                                                                                                               |
| Prettier                       | PASSED                         | `npm run format:check`; `AGENTS.md` and `docs/audit/` excluded to preserve byte-for-byte master/evidence files               |
| TypeScript                     | PASSED                         | `npm run typecheck`                                                                                                          |
| Unit tests                     | PASSED                         | 21/21                                                                                                                        |
| Integration tests              | PASSED                         | 11/11; roles, drafts, approval, archive/restore, private media, delete guard, audit, disabled accounts                       |
| Production build               | PASSED                         | `npm run build`; 8 pages generated, content routes dynamic                                                                   |
| Browser suite                  | PASSED                         | Playwright 12/12 in 27.7 s                                                                                                   |
| Accessibility scans            | PASSED                         | axe: home, announcements, faculty, contact; no serious/critical violations                                                   |
| Link check                     | PASSED                         | 28 links checked, 0 broken                                                                                                   |
| Lighthouse CI                  | PASSED WITH WARNING            | Accessibility 1.00; home performance 0.89 warning, announcements 0.95                                                        |
| Database connectivity          | PASSED                         | Pooled and direct Neon connections; PostgreSQL 17.12; 19 public tables                                                       |
| Schema verification            | PASSED                         | Both migrations applied; media storage fields present; 11 required tables                                                    |
| Fresh migration replay         | PASSED                         | Both migrations from empty, rerun with no pending work, seeded and 32/32 Vitest at `b642d5b`                                 |
| S3 adapter (loopback emulator) | PASSED                         | Private upload, anonymous denial, 60-second signed redirect, SHA-256 match, public download after approval; run at `b642d5b` |
| Live Neon object storage       | BLOCKED                        | `storage requires a claimed project`; owner claim required                                                                   |
| Serverless preview runtime     | NOT RUN                        | No isolated WP2 Vercel target identified; production project untouched                                                       |
| Hosted GitHub Actions          | NOT RUN                        | `upgrade/v2` is local and unpushed; every workflow step was reproduced locally                                               |
| Dependency audit               | PASSED WITH ACCEPTED MODERATES | 0 critical/high; 5 moderate runtime, 7 moderate full; no compatible fix for the remaining chains                             |

### Measured numbers (local synthetic build, not like-for-like with WP0)

| Route            | Performance | Accessibility |     LCP | CLS |  Transfer | Requests |
| ---------------- | ----------: | ------------: | ------: | --: | --------: | -------: |
| `/`              |        0.89 |          1.00 | 0.799 s |   0 | 170,211 B |       19 |
| `/announcements` |        0.95 |          1.00 | 2.213 s |   0 | 183,301 B |       27 |

Lighthouse CI 0.16.1 / Lighthouse 13.6.0, one local Chromium run per route, production build, synthetic data, no extra network/CPU throttling. SEO is 0.63 on both routes because preview indexing is deliberately disabled. These numbers are **not** comparable to the WP0 live mobile baseline (Lighthouse 71, LCP 17.19 s, 7.58 MB, 40 requests); different content, routes, network and tooling conditions apply.

### WP2 spike criteria

| Criterion                                         | Status  | Evidence                                                       |
| ------------------------------------------------- | ------- | -------------------------------------------------------------- |
| Faculty record with photo                         | PASSED  | Seed fixture; E2E portrait loads                               |
| Announcement draft and publisher approval         | PASSED  | Integration and E2E                                            |
| Event album with multiple media items             | PASSED  | Seeded event; E2E verifies both images                         |
| Editor cannot publish                             | PASSED  | Integration test                                               |
| Publisher can approve and publish                 | PASSED  | Integration and E2E                                            |
| Public page updates after publish without a build | PASSED  | E2E publish/archive flow                                       |
| Draft inaccessible publicly                       | PASSED  | Page 404 and REST draft denial                                 |
| Archive and restore                               | PASSED  | Integration test                                               |
| Reproducible migration                            | PASSED  | Fresh-chain replay and final schema verification               |
| Pooled Neon connection in serverless runtime      | PARTIAL | Pooled connectivity PASSED; actual serverless preview NOT RUN  |
| Storage adapter works                             | PARTIAL | Emulator PASSED; live provider, CDN, expiry and quotas BLOCKED |
| Architecture decision record                      | PASSED  | ADR written; owner approval pending                            |
| Green CI on branch                                | NOT RUN | Workflow committed; hosted run requires branch push            |

### §9 acceptance workflows

1. **Faculty self-edit to publisher approval:** PASSED in integration tests; public output remains unchanged until approval.
2. **Coordinator event album:** PARTIAL. Event, cover and ordered gallery fields exist and multiple images load; the full ten-photo upload/caption/preview workflow belongs to WP4/WP5 and is not yet an E2E test.
3. **Timetable PDF with regulation/semester/year/expiry:** NOT IMPLEMENTED. The media contract accepts PDFs, but the academic-documents collection and public resources route are WP3/WP4.
4. **Unauthorized publish/draft/media attempts:** PASSED. Editor publication is rejected, anonymous drafts are denied, and private media is not publicly readable.
5. **Archive/restore and referenced-media delete:** PASSED for the data layer. Cache, search and sitemap invalidation do not apply yet because those features are not implemented.

### Decisions and assumptions

- Payload 3.94.2 embedded in Next.js 16.5.0, with Neon PostgreSQL and versioned migrations. See `docs/adr/0001-wp2-cms.md`.
- Private S3-compatible storage contract; local disk for development. Neon Object Storage is the first production candidate, R2 the owner-billing fallback. No provider is approved yet.
- Media objects use opaque UUID names; original filenames remain metadata.
- Preview indexing is off by default and requires `ALLOW_INDEXING=true` to enable.
- Narrow overrides pin `dompurify` 3.5.1 and `happy-dom` 21.0.4 to clear high-severity advisories; the remaining moderate findings are recorded above.
- The temporary Claimable Neon project expires `2026-12-06T16:16:36Z`. Development data is disposable; production Neon remains owner-gated.

### Unfinished, risks and known limits

- Hosted CI, an isolated serverless preview and live object-storage/CDN/expiry/quota checks are not done.
- Staff recovery, MFA, transactional email, two institutional admins and least-privilege database roles are not configured.
- CSP/HSTS, upload rate limiting, malware scanning and verified EXIF/GPS stripping remain open.
- No caching or `revalidatePath`; public pages are dynamic. The home performance score is a 0.89 warning.
- Public route parity, real content/media migration, search, gallery/events pages, placements and IGRIS are later work packages.
- The remaining dependency moderates trace to the Payload PostgreSQL migration tooling and the dev-only link checker; npm reports no compatible fix.

### Needs owner approval before continuing

1. **Approve the CMS/auth/storage direction** in `docs/adr/0001-wp2-cms.md`.
2. **Claim the Neon project or provide account access** for live object storage, signed-URL expiry, CDN and quota checks; alternatively approve R2 and its billing requirements.
3. **Authorize pushing `upgrade/v2`** so the committed GitHub Actions workflow can produce the required green hosted run.
4. **Approve production account operations:** at least two institutional admins, recovery, MFA where supported, a monitored sender identity and least-privilege database roles.
5. **Confirm the canonical domain and indexing** before `ALLOW_INDEXING=true` or any deployment.

**Gate status:** The WP2 engineering scope is complete and verified locally. The WP2 gate remains **closed** pending owner approval, a hosted CI result and live provider storage checks. The full §9 staff workflows and public route parity remain WP4/WP5 work. **WP3 has not started.**

---

## WP3 gate report (5 December 2026)

### Work package / branch / commit(s)

- **Work package:** WP3 data model, media pipeline and migration.
- **Branch:** `upgrade/v2`. The WP3 implementation commit contains this report; run
  `git rev-parse HEAD` for the exact hash. WP2 was accepted at `fcbeeac`.
- **Environment:** Node 22.23.5, npm 10.9.8, Next.js 16.5.0, Payload 3.94.2,
  PostgreSQL 17.12 (temporary Claimable Neon project), Windows local production build.
- **Production changes:** none. No push, deployment, domain, billing or history
  operation was performed.
- **Secrets:** no credential value was printed, committed or included in evidence.

### Implemented (with paths)

- Twelve new collections: academic years, programs, regulations, subjects, companies,
  resources, gallery albums, facilities, placement reports, achievements, pages and
  staff: `src/collections/`.
- Shared workflow/access/media/verification helpers, slug validation and the
  approved-media publication guard: `src/payload/collections/workflow.ts`,
  `src/fields/slugField.ts`.
- Legacy provenance field (`legacySourceId`) on importable collections and every media
  relationship added to the referenced-media delete guard:
  `src/payload/hooks/preventReferencedMediaDelete.ts`.
- Hardened media contract: magic-byte MIME detection, sharp re-encode with EXIF/GPS
  stripping and orientation, 50 MP / 12,000 px budget, 5 MB cap, UUID names,
  checksum/dimensions, approval timestamps and private-by-default visibility:
  `src/collections/Media.ts`.
- Verification gates: resources require a verified source before publication;
  placement reports derive the percentage from unique placed / eligible students and
  require verification; achievements, staff and faculty require verification:
  `src/collections/Resources.ts`, `src/collections/PlacementReports.ts`,
  `src/collections/Achievements.ts`, `src/collections/Staff.ts`.
- Public projections for the new content, still server-only and published-only:
  `src/server/content.ts`.
- Schema migrations: `db/migrations/20261204_190336_wp3_core_content.ts` and
  `db/migrations/20261204_192312_wp3_faculty_resource_fields.ts` (four applied
  migrations in total).
- Synthetic WP3 seed covering the new collections: `db/seeds/seed.ts`.
- From-empty replay harness: `scripts/replay-migration.ts` (`npm run verify:fresh`).
- Dry-run legacy importer with parser, manifest, guard and CLI:
  `scripts/migrate-legacy/`; generated `docs/migration/manifest.csv` and
  `docs/migration/summary.md`; operating instructions in
  `docs/migration/runbook.md`.
- Tests: `tests/integration/content.test.ts` (6 tests) and
  `tests/unit/migrate-legacy.test.ts` (parser, manifest and guard).
- Architecture/data-model update: `docs/architecture/overview.md`.

### Checks run

| Check                         | Result             | Evidence                                                                                                                                            |
| ----------------------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| ESLint                        | PASSED             | `npm run lint`, 0 errors/warnings                                                                                                                   |
| Prettier                      | PASSED             | `npm run format:check`; generated manifest/summary excluded                                                                                         |
| TypeScript                    | PASSED             | `npm run typecheck`                                                                                                                                 |
| Unit tests                    | PASSED             | 34/34 across 5 files, including parser/manifest/guard                                                                                               |
| Integration tests             | PASSED             | 17/17; WP3 content acceptance adds 6                                                                                                                |
| Full Vitest suite             | PASSED             | 51/51 across 7 files                                                                                                                                |
| Production build              | PASSED             | `npm run build`; all routes compiled                                                                                                                |
| Fresh migration replay        | PASSED             | `npm run verify:fresh`: 4 migrations from empty, seed, schema verifier, 17/17 integration tests; throwaway DB dropped                               |
| Existing dev database upgrade | PASSED             | Both WP3 migrations applied; `npm run verify:migration` passes all required tables and 6 media storage fields                                       |
| Parser self-check             | PASSED             | 10 faculty, 1 staff, 4 albums (2 duplicates detected), 62 resources, 4 facilities, 12 companies, 4 stats, 6 pages                                   |
| Manifest dry run              | PASSED             | 173 rows, 53,916,994 media bytes, statuses 99 pending-apply / 50 pending-approval / 21 skipped / 3 blocked                                          |
| Browser suite                 | PASSED after rerun | First full run 11/12; the CMS workflow test timed out at 60 s in dev mode and passed on isolated rerun (52.7 s). Marked `test.slow()` for headroom. |
| Real legacy import            | BLOCKED            | Guard refuses the expiring Claimable project; owner approval and a durable Neon project are required                                                |
| Media upload of legacy assets | NOT RUN            | No provider/consent approval; importer records metadata only                                                                                        |
| Hosted GitHub Actions         | NOT RUN            | `upgrade/v2` remains local and unpushed                                                                                                             |
| Isolated serverless preview   | NOT RUN            | No WP2/WP3 Vercel target identified; production untouched                                                                                           |

### Measured numbers

- Legacy media inventory: **53,916,994 bytes** across 70 tracked files (unchanged from
  WP0).
- Manifest coverage: **173 rows** — every parsed content record and every tracked asset
  has a row with SHA-256, byte count, media type, approval and migration status.
- Test totals: **51/51** Vitest, **12/12** Playwright after the rerun.
- No public performance measurement is claimed for WP3; WP4 owns route work.

### Decisions and assumptions

- Reference data (academic years, programs, regulations, subjects) uses direct
  publisher/admin access; publishable content uses the draft/review/publish workflow.
- Media stays private until a publisher approves it; publication requires approved
  public media. Uploads are sanitised in `beforeOperation` because Payload captures the
  original file buffer before `beforeValidate`.
- Placement percentages are computed from verified counts, never typed. Legacy
  aggregate claims are skipped until a cohort, denominator and official source exist.
- Faculty emails are preserved but not approved; verification remains `unverified`.
- Duplicate legacy album URLs are flagged, not merged.
- The temporary Claimable Neon project is for synthetic development only and expires
  `2026-12-06T16:16:36Z`. Its loss is expected and must not affect the repository.

### Unfinished, risks and known limits

- Real content and media have not been imported. The importer is dry-run only until a
  durable Neon project, object storage, consent records and owner approval exist.
- Public routes for events, gallery, resources, placements, achievements and pages are
  WP4. The new collections currently have admin/API access but no public pages.
- Videos exceed the 5 MB upload cap and need an approved video pipeline; SVG logos stay
  app assets.
- The temporary database expires the day after this report. All schema and seed evidence
  is reproducible from committed migrations and seed code.
- Hosted CI, serverless preview, live object storage, MFA/recovery, least-privilege DB
  roles, CSP/HSTS, malware scanning and IGRIS integration remain open.

### Needs owner approval before continuing

1. **Accept the WP3 gate** and authorize WP4 public routes/admin workflows.
2. **Create or claim a durable Neon project** before the temporary one expires, and
   approve the real-content import when ready.
3. **Approve the object-storage provider and consent/retention policy** for legacy media.
4. **Confirm ownership/permission** for `stucsit.blogspot.com` resources and the
   duplicate Google Photos albums.
5. **Provide official source documents** for placements, accreditation, student counts
   and faculty email domains.
6. **Authorize pushing `upgrade/v2`** for hosted CI.

**Gate status:** WP3 engineering is complete and verified locally. Real data import and
media upload remain deliberately blocked. WP4 has not started.

---

## WP4 gate report (5 December 2026)

### Work package / branch / commit(s)

- **Work package:** WP4 public frontend and route parity.
- **Branch:** `upgrade/v2`. The WP4 implementation commit contains this report; run
  `git rev-parse HEAD` for the exact hash. WP2 was accepted at `fcbeeac`; WP3 is at
  `27fed5e` and remains in gate review.
- **Environment:** Node 22.23.5, npm 10.9.8, Next.js 16.5.0, Payload 3.94.2,
  PostgreSQL 17.12 (temporary Claimable Neon project), Windows local production build.
- **Production changes:** none. No push, deployment, domain, billing or history
  operation was performed.
- **Secrets:** no credential value was printed, committed or included in evidence.

### Implemented (with paths)

- Public shell, grouped navigation, footer, skip link, preview banner and approved
  emblem: `src/app/(public)/layout.tsx`, `public/logos/srindu-emblem.png`,
  `src/app/icon.png`, `src/app/apple-icon.png`.
- Home page with verified notices, upcoming events, the latest placement report and
  featured facilities: `src/app/(public)/page.tsx`.
- About index and generic published pages: `src/app/(public)/about/page.tsx`,
  `src/app/(public)/pages/[slug]/page.tsx`.
- Faculty directory and profile with Person JSON-LD:
  `src/app/(public)/faculty/page.tsx`, `src/app/(public)/faculty/[slug]/page.tsx`.
- Academics, infrastructure list/detail, placements, resources with filters:
  `src/app/(public)/academics/page.tsx`, `src/app/(public)/infrastructure/page.tsx`,
  `src/app/(public)/infrastructure/[slug]/page.tsx`,
  `src/app/(public)/placements/page.tsx`, `src/app/(public)/resources/page.tsx`.
- Events list/detail and gallery list/detail with ordered approved media:
  `src/app/(public)/events/page.tsx`, `src/app/(public)/events/[slug]/page.tsx`,
  `src/app/(public)/gallery/page.tsx`, `src/app/(public)/gallery/[slug]/page.tsx`.
- Announcements list/detail, achievements, search, contact, privacy, accessibility and
  the honest IGRIS placeholder:
  `src/app/(public)/announcements/page.tsx`,
  `src/app/(public)/announcements/[slug]/page.tsx`,
  `src/app/(public)/achievements/page.tsx`, `src/app/(public)/search/page.tsx`,
  `src/app/(public)/contact/page.tsx`, `src/app/(public)/privacy/page.tsx`,
  `src/app/(public)/accessibility/page.tsx`, `src/app/(public)/igris/page.tsx`.
- Shared presentation components: `src/components/public/` (`Breadcrumbs`,
  `PageHeader`, `EmptyState`, `MediaImage`, `RichTextBlock`, `JsonLd`,
  `LegacyHashRedirect`).
- Media and formatting helpers: `src/lib/media.ts`, `src/lib/format.ts`.
- Published-only projections, search and event helpers: `src/server/content.ts`.
- Legacy hash allowlist covering every legacy view:
  `src/components/public/LegacyHashRedirect.tsx`.
- Published-only sitemap, still gated by `ALLOW_INDEXING`: `src/app/sitemap.ts`.
- Per-route canonical URLs and accurate JSON-LD (Organization/WebSite, Person, Event,
  BreadcrumbList) on the routes that have verified data.
- Tests: `tests/e2e/public.spec.ts` (22 tests, including JS-disabled rendering and hash
  redirects) and `tests/e2e/a11y.spec.ts` (14 routes).
- Lighthouse configurations: `lighthouserc.wp4.json` (cold run) and
  `lighthouserc.wp4-warm.json` (warm run against a server already listening on 3000).
- Architecture update: `docs/architecture/overview.md`.

### Route parity

| Legacy view          | New route                      | Status                                                      |
| -------------------- | ------------------------------ | ----------------------------------------------------------- |
| Home                 | `/`                            | Implemented                                                 |
| Objectives           | `/about`                       | Implemented                                                 |
| Academic calendar    | `/academics#calendar`          | Implemented                                                 |
| Laboratories         | `/infrastructure#laboratories` | Implemented                                                 |
| Classrooms           | `/infrastructure#classrooms`   | Implemented                                                 |
| Library              | `/infrastructure#library`      | Implemented                                                 |
| Seminar hall         | `/infrastructure#seminar-hall` | Implemented                                                 |
| Faculty              | `/faculty`                     | Implemented                                                 |
| Technical staff      | `/faculty#technical-staff`     | Implemented                                                 |
| Faculty publications | `/faculty#publications`        | Placeholder section; no verified publications are published |
| Gallery              | `/gallery`                     | Implemented                                                 |
| Placements           | `/placements`                  | Implemented                                                 |
| Placement guide      | `/placements#guide`            | Implemented                                                 |
| Notes                | `/resources`                   | Implemented                                                 |
| IGRIS                | `/igris`                       | Honest placeholder until WP6 protection and corpus work     |
| Contact              | `/contact`                     | Implemented                                                 |

### Checks run

| Check                              | Result  | Evidence                                                                                               |
| ---------------------------------- | ------- | ------------------------------------------------------------------------------------------------------ |
| TypeScript                         | PASSED  | `npm run typecheck`                                                                                    |
| ESLint                             | PASSED  | `npm run lint`, 0 errors/warnings                                                                      |
| Prettier                           | PASSED  | `npm run format:check`                                                                                 |
| Full Vitest suite                  | PASSED  | 51/51 across 7 files                                                                                   |
| Full Playwright suite              | PASSED  | 38/38; 14 axe routes, 2 CMS workflows and 22 public-route tests                                        |
| Production build                   | PASSED  | All public, admin and API routes compile; `/icon.png` and `/apple-icon.png` emitted                    |
| JS-disabled content                | PASSED  | Home notice and faculty directory visible with JavaScript disabled                                     |
| Legacy hash redirects              | PASSED  | `#/faculty` → `/faculty`; `#/notes` → `/resources`                                                     |
| Lighthouse warm, 8 routes          | PASSED  | Performance 0.90–1.00, accessibility 1.00, best practices 1.00; SEO 0.69 from the intentional noindex  |
| Lighthouse cold, 8 routes          | PARTIAL | Home 0.85, academics 0.84 from first-request cold-start TBT; other routes 0.92–1.00. Warm rerun passes |
| Favicon / console errors           | PASSED  | Approved emblem at `/icon.png`; no console errors in the warm Lighthouse run                           |
| Real legacy import                 | BLOCKED | Guard refuses the expiring Claimable project; owner approval and a durable Neon project required       |
| Legacy media upload                | BLOCKED | No provider/consent approval; videos exceed the 5 MB cap                                               |
| Hosted GitHub Actions              | NOT RUN | `upgrade/v2` remains local and unpushed                                                                |
| Isolated serverless preview        | NOT RUN | No WP2/WP3/WP4 Vercel target identified; production untouched                                          |
| Manual keyboard/screen-reader pass | NOT RUN | Human required                                                                                         |
| CrUX field data / INP              | NOT RUN | No field data or API key                                                                               |

### Measured numbers

- Warm Lighthouse home: performance **1.00**, LCP **0.9 s**, TBT **40 ms**, CLS **0**,
  total transfer **207 KiB** across 35 requests. The synthetic media fixture is much
  smaller than the legacy archive, so this is **not** a like-for-like replacement for
  the WP0 ~7 MB homepage measurement.
- Warm Lighthouse route range: performance **0.90–1.00**, accessibility **1.00**,
  best practices **1.00**; placements was exactly 0.90 with TBT 400 ms.
- Cold Lighthouse home: performance **0.85**, LCP 1.1 s, TBT 360 ms. The first request
  after `next start` also took about 4.3 s in a separate curl check before the server
  was warm. This is a server/Neon warm-up cost, not a content-layout problem; WP7 owns
  caching and cold-start tuning.
- The warm run still shows one same-URL **307** on the first navigation per origin.
  Payload's `withPayload` adds `Accept-CH`/`Critical-CH: Sec-CH-Prefers-Color-Scheme`
  for the admin theme, so Chrome retries once with the hint. Measured warm cost was
  about 0.5 s; repeat navigation does not redirect.
- WP0 baseline for comparison: mobile performance **71**, accessibility **93/94**,
  homepage ~7 MB, first photo ~16 s on simulated 4 Mbps. Those conditions and the
  synthetic WP4 content differ, so compare directionally, not as a controlled A/B.

### Decisions and assumptions

- Public pages use `overrideAccess: false` and explicit published projections; a failed
  query degrades to an empty section rather than a 500 page.
- Events visibility includes future published events; upcoming/past split happens in
  the presentation layer so a published future event is not hidden.
- Search uses simple Payload `like` queries across published collections. No external
  search service is introduced.
- IGRIS remains disabled in the public preview; `/igris` is an honest placeholder until
  WP6 implements rate limits, spend caps, approved corpus and citations.
- Indexing stays disabled (`ALLOW_INDEXING !== 'true'`): sitemap is empty and robots
  disallows all crawling. The Lighthouse SEO score is therefore intentionally low.
- The approved legacy emblem is copied to `public/logos/` and used for the header and
  app icons; no new logo was invented.
- Next.js 16 uses `preload` rather than the deprecated `priority` prop for the first
  above-the-fold image. Other images stay lazy with explicit dimensions.
- No ISR, cache tags or `revalidatePath` yet; WP5 adds targeted revalidation after
  publish/archive.

### Unfinished, risks and known limits

- Real content and media are still not imported. The importer remains dry-run only
  until a durable Neon project, object storage, consent records and owner approval
  exist.
- The temporary Claimable Neon project expires `2026-12-06T16:16:36Z`. Losing it is
  expected; migrations and seed data are reproducible from the repository.
- No production object storage, CDN, signed-URL expiry test, malware scanning or
  least-privilege database roles.
- No MFA, staff recovery, transactional email or two named institutional admins.
- No CSP/HSTS; security headers are the four configured in `next.config.ts`.
- No manual keyboard or screen-reader pass; axe results are not proof of WCAG 2.2 AA.
- No CrUX field data, INP measurement or authorized load/abuse testing.
- Hosted CI and a non-indexable serverless preview remain unverified because the branch
  is local and unpushed.
- Cold-start and first-visit client-hint costs remain; WP7 owns caching, keep-warm and
  edge tuning.

### Needs owner approval before continuing

1. **Accept the WP4 gate** and authorize WP5 admin workflows.
2. **Review the WP3 gate** if it has not already been accepted; WP4 builds on it.
3. **Create or claim a durable Neon project** before the temporary one expires.
4. **Approve the object-storage provider and consent/retention policy** for legacy
   media, and confirm video handling.
5. **Provide official source documents** for placements, accreditation, student counts
   and faculty email domains.
6. **Authorize pushing `upgrade/v2`** for hosted CI and a non-indexable preview.
7. **Confirm the final domain/origin** so canonical URLs and JSON-LD can move off the
   configurable preview origin.

**Gate status:** WP4 engineering is complete and verified locally. Real data import,
media upload and production deployment remain deliberately blocked. WP5 has not started.

---

## WP5 gate report (5 December 2026)

### Work package / branch / commit(s)

- **Work package:** WP5 admin workflows, durable Neon project and Neon Object Storage.
- **Branch:** `upgrade/v2`. The WP5 implementation commit contains this report; run
  `git rev-parse HEAD` for the exact hash. WP4 is at `636a7fe`.
- **Environment:** Node 22.23.5 (cached supported runtime), npm 10.9.8, Next.js 16.5.0,
  Payload 3.94.2, PostgreSQL 17.12 on Neon (`aws-ap-southeast-1`), Windows local build.
- **Production changes:** none. No push, deployment, domain, billing or history operation
  was performed.
- **Secrets:** no credential value was printed, committed or included in evidence. `.env`
  remains ignored; `.env.local` now holds only Neon branch metadata.

### Infrastructure continuation

- The Neon project `sriindu-csit-wp2` is claimed and durable. `npm run db:check` passed on
  the pooled and direct URLs: PostgreSQL 17.12, database `neondb`, 46 public tables.
- Five migrations are applied: the four WP2/WP3 migrations plus
  `20261204_211909_wp5_review_note`. `npm run verify:migration` passes every required
  table and the media storage fields.
- `neon.ts` declares one private bucket, `csit-media`, and seven-day expiry for new
  non-default branches. `neon config plan` reports **no changes** for `main` and lists
  Postgres plus Object Storage; `neon bucket list` shows `csit-media` as **private**.
- `.env` is the single source of truth for `DATABASE_URL`, `DATABASE_URL_UNPOOLED`,
  `PAYLOAD_SECRET`, `SEED_PASSWORD`, `S3_BUCKET`, `S3_FORCE_PATH_STYLE` and the Neon
  `AWS_*` values. `.env.local` was reduced to `NEON_BRANCH` and `NEON_BRANCH_ID`; stale
  database/AWS copies were removed.
- `neon env pull -s object-storage` populated `AWS_ACCESS_KEY_ID`,
  `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3` and `AWS_REGION`. The Payload adapter
  prefers `S3_*` when present, falls back to `AWS_*`, and uses path-style addressing when
  a custom endpoint is configured.
- `npm run verify:storage` passed against the real bucket: private upload, anonymous
  denial, a 302 to a 60-second signed URL, no-store on the redirect, checksum equality
  between the downloaded object and the stored record, and public delivery after
  publisher approval. The check asserts `X-Amz-Expires=60`; it does not wait for expiry.
- All seven Neon skills are up to date. The OpenCode config already lists the remote Neon
  MCP server (`https://mcp.neon.tech/mcp`) as enabled; it was not exercised in this
  session and no credential value was read.

### Implemented (with paths)

- Shared workflow state machine and labels: `src/lib/workflow.ts`.
- Server-side transition and publication guard, including publisher/admin checks,
  draft-revision behavior and the internal system context: `src/payload/hooks/enforceWorkflow.ts`.
- Workflow fields, reviewer note, media-reference and verification gates, admin panel
  wiring: `src/payload/collections/workflow.ts`, `src/collections/`.
- Admin workflow buttons, confirmation prompts and reviewer-note form:
  `src/components/admin/WorkflowActions.tsx`.
- Session-gated staff preview of the latest draft:
  `src/app/(preview)/preview/[collection]/[id]/page.tsx`.
- Audit scoping (admin/publisher all, editor/faculty own):
  `src/collections/AuditLogs.ts`.
- Targeted revalidation after content, media and site-settings changes:
  `src/lib/revalidate-paths.ts`, `src/payload/hooks/revalidateContent.ts`.
- Reviewer-note migration: `db/migrations/20261204_211909_wp5_review_note.ts` and
  `db/migrations/index.ts`.
- Neon bucket/branch config: `neon.ts`; storage environment schema:
  `src/lib/env.ts`; adapter fallback and path-style logic: `src/payload.config.ts`.
- Storage verification: `scripts/verify-storage.mjs`; test isolation keeps Vitest on
  local disk: `tests/setup.ts`.
- Tests: `tests/integration/wp5.test.ts` (9), `tests/unit/workflow-policy.test.ts`,
  `tests/e2e/wp5.spec.ts` (2) and updates to `tests/unit/workflow.test.ts`.

### Checks run

| Check                              | Result   | Evidence                                                                                                |
| ---------------------------------- | -------- | ------------------------------------------------------------------------------------------------------- |
| TypeScript                         | PASSED   | `npm run typecheck`                                                                                     |
| ESLint                             | PASSED   | `npm run lint`, 0 errors/warnings                                                                       |
| Prettier                           | PASSED   | `npm run format:check`                                                                                  |
| Unit tests                         | PASSED   | 52/52 across 6 files                                                                                    |
| Integration tests                  | PASSED   | 26/26 across 3 files (167.09 s); WP5 adds 9                                                             |
| Full Vitest                        | PASSED   | 78/78 combined (52 unit + 26 integration)                                                               |
| Playwright                         | PASSED   | 40/40 (5.8 m): 14 axe routes, 2 CMS, 22 public-route and 2 WP5 workflow/preview tests                   |
| Production build                   | PASSED   | `npm run build`; all routes compile                                                                     |
| Database connectivity              | PASSED   | `npm run db:check`; pooled and direct, PostgreSQL 17.12, 46 tables                                      |
| Schema verification                | PASSED   | `npm run verify:migration`; 5 migrations applied, media storage fields present                          |
| Neon config                        | PASSED   | `neon config plan`: no changes; Postgres + Object Storage                                               |
| Bucket privacy                     | PASSED   | `neon bucket list`: `csit-media` private                                                                |
| Storage adapter (real Neon)        | PASSED   | `npm run verify:storage`: private upload, anonymous denial, signed 60 s redirect, checksum, public read |
| Neon skills                        | PASSED   | 7/7 up to date                                                                                          |
| Dependency audit (production)      | ACCEPTED | 0 critical/high, 5 moderate via `drizzle-kit`/`esbuild`; no compatible fix                              |
| Dependency audit (full tree)       | ACCEPTED | 0 critical/high, 10 moderate; adds dev-only `@lhci/cli`/`glob`/`minimatch`; force fix would downgrade   |
| Real legacy import                 | BLOCKED  | Owner approval, consent records and source verification required                                        |
| Hosted GitHub Actions              | NOT RUN  | `upgrade/v2` is local and unpushed                                                                      |
| Isolated serverless preview        | NOT RUN  | No Vercel target identified; production untouched                                                       |
| Manual keyboard/screen-reader pass | NOT RUN  | Human required                                                                                          |
| CrUX field data / INP              | NOT RUN  | No field data or API key                                                                                |

`npm run test:integration`, `npm run verify:migration` and `npm run db:check` exit with
code 1 under PowerShell because the `pg` SSL-mode warning is written to stderr even when
the operation succeeds. Vitest reports 26/26 passed and the schema/connectivity checks
print PASSED for both URLs.

### WP5 acceptance workflows

1. **Faculty edits own profile → publisher approves:** PASSED in integration tests; the
   public record stays on the approved revision until approval.
2. **Coordinator event album with ten photos:** PASSED at the data/API level (ten approved
   images, cover, captions and order, publisher approval, public event read). Browser
   upload of a ten-photo album is not automated; the WP5 browser test covers the notice
   workflow and staff preview. Marked **PARTIAL** for full UI coverage.
3. **Timetable PDF with regulation/semester/year/expiry:** PASSED in integration tests.
   The file starts private, a publisher approves it, publication is refused until
   `verifiedSource` is true, then the resource becomes public.
4. **Unauthorized publish/draft/media attempts:** PASSED. Editor publication returns 403;
   anonymous and other-staff draft previews are denied; private media is not publicly
   readable.
5. **Archive/restore and referenced-media delete:** PASSED. Archive removes the public
   URL and sitemap entry; restore returns a draft; referenced media deletion is refused
   until references are resolved.

### Measured numbers

- Playwright: **40/40** in **5.8 minutes**, one worker, local Chromium.
- Vitest: **26/26** integration in **167.09 s**; **52/52** unit; **78/78** combined.
- Database: **46** public tables, **5** applied migrations, PostgreSQL **17.12**.
- Storage verification: private upload, anonymous denial, signed redirect, checksum
  equality and approved public download all passed against the real Neon bucket.
- No public performance measurement is claimed for WP5. WP4 Lighthouse numbers remain
  the latest local lab evidence and are not field data.

### Decisions and assumptions

- Workflow transitions are shared by the admin UI and the server hook; the server hook is
  authoritative and runs for Local API calls too. See
  `docs/adr/0002-wp5-workflow-and-neon-storage.md`.
- Neon Object Storage is the configured private provider. Public delivery goes through
  Payload's media route, not a public bucket URL.
- `S3_*` variables override Neon's `AWS_*` values; path-style addressing defaults to true
  when a custom endpoint is set.
- Vitest uses local disk so integration fixtures do not write into the shared bucket; the
  browser and `verify:storage` checks use Neon.
- `.env` is the source of truth; `.env.local` holds only branch metadata.
- The remaining moderate advisories are documented rather than fixed with a forced
  dependency downgrade.
- Real legacy content/media import remains deliberately deferred until the owner approves
  it and consent/source records exist.

### Unfinished, risks and known limits

- Real content and media are still not imported. The dev database contains synthetic
  fixtures, including media records left by storage verification; they are not
  institutional data.
- Public media is served through the Next.js route, not a CDN. Provider quota/backup
  limits, actual signed-URL expiry and malware scanning remain unverified.
- No MFA, staff recovery, transactional email, two named institutional admins or
  least-privilege database roles.
- No CSP/HSTS, upload rate limiting, manual keyboard/screen-reader pass, CrUX/INP data,
  hosted CI or isolated serverless preview.
- The system Node is 22.23.2, below the project's `>=22.23.5` engine; all final checks used
  the cached 22.23.5 runtime.
- The browser suite prints `The destination stream errored while writing data` during
  image-heavy routes; it does not fail the tests. This should be investigated during WP7
  hardening.

### Needs owner approval before continuing

1. **Accept the WP5 gate** and authorize WP6 IGRIS protection.
2. **Approve the real content/media import** with consent records, a migration user and
   source verification; the durable database and private bucket are ready.
3. **Decide the production domain, Vercel plan/billing and deployment window.**
4. **Authorize pushing `upgrade/v2`** so the hosted GitHub Actions workflow can run.
5. **Approve production account operations:** two institutional admins, recovery, MFA
   where supported, a monitored sender identity and least-privilege database roles.
6. **Approve backup/restore, CDN/edge caching and malware-scanning policy** before public
   launch.

**Gate status:** WP5 engineering is complete and verified locally. Real content import,
media publication, hosted CI and production deployment remain deliberately blocked. WP6
has not started.

## WP6 continuation - 5 December 2026
Owner authorized WP6 at 528be7c. Existing uncommitted API, UI, migration and tests recovered. Checking quota lifecycle and running synthetic-provider tests. No resource provisioning.

Fixed non-atomic token admission and proxy-header trust. Day and month allowances now reserve together before upstream calls, including streams without usage. Origin matches configured SITE_ORIGIN. Unit, integration and build verification pending.

PASSED additive WP6 migration on the configured development database. All 99 tests across 12 unit and IGRIS Postgres integration files passed, including concurrent token reservations. Next: lint, production build, disabled-site browser and endpoint checks.

Added the IGRIS operations guide and staff notice training exercise under docs/runbooks. Added a baseline content security policy and browser assertions for both disabled API routes. The production build and browser suite are in progress.
PASSED local optimized production build including TypeScript and both IGRIS routes. Final Vitest run passed 99/99 across 12 files, including the Neon store tests. Chromium is running 41 browser checks against the local production build. Added the technical handover guide.

### WP6 Phase A gate report

Branch `upgrade/v2` builds on WP5 commit `528be7c`. PASSED the local production build and TypeScript checks with Node 22.23.5. PASSED 99 Vitest cases across 12 unit and IGRIS development-database integration files. Coverage includes input size, request count, concurrent leases and atomic day/month token reservations.

PASSED all 41 Chromium tests on the local production build in 2.5 minutes, including 14 axe route scans, staff publishing, draft isolation and both disabled IGRIS endpoints returning 503 while resources returned 200. PASSED a separate enabled mobile Chromium check at 375 x 812: keyboard submission displayed the streamed answer, the JSON endpoint returned its answer, and exactly two requests reached a loopback provider stub. No live AI service was used.

**Gate decision needed.** Accept WP6 Phase A to proceed through WP7. The owner must approve Phase B and a verified corpus separately. No provider billing ceiling, live provider behavior or hosted preview was verified. The existing production site still runs its prior release.

**WP7 handover.** Baseline CSP, staff publishing guide and one-page technical handover are in this commit. Remaining checks include a manual assistive-technology review, cold-load performance tuning, a timed staff exercise and a database plus media restore rehearsal. For recovery, obtain an approved restricted destination and retention policy before exporting data, then restore into an isolated target and compare records and media checksums. Content migration, push and production cutover require separate owner authorization.

## WP7 production hardening
Owner accepted WP6 Phase A at 99093d2 and authorized WP7. Starting a synthetic-only recovery rehearsal and targeted security, accessibility and mobile performance checks. Real content and production changes remain gated.

Reviewed the npm production lockfile. Five moderate advisories, zero high or critical. Added a staff upload limiter before image processing, canonical extensions from detected media type, same-origin form submission policy, private admin cache headers, a focusable skip target and smaller home queries. Migration and browser verification pending.

PASSED additive upload-limit migration on the verified development database. The first build found incompatible pg pool type declarations; narrowed the helper interface to its single query operation. Isolated PostgreSQL 17.12 recovery rehearsal running.
PASSED production build with the new migration, account concurrency check, 320px keyboard skip/search and admin/API/preview header assertions. Starting three fresh-browser Lighthouse runs per route. Windows pg_ctl inherited an output pipe during the first restore rehearsal; rerunning with an isolated process.

## 6 December - restored public site and CMS integration
Resumed the OpenCode working tree on upgrade/v2 at 99093d2. Existing parity evidence contains 45 route/viewport comparisons and 51 passing interaction assertions. The gallery detail route and CMS already support ordered photos and covers. Connecting publisher-selected albums to the existing index grid, preserving legacy markup when none are selected. The earlier PostgreSQL 17.12 rehearsal passed draft state, published relationship and media SHA-256 in 2.007 seconds.

Applied the campus gallery migration and generated Payload types. The first production build passed. A synthetic upload succeeded through the native staff form. The subsequent multipart test lacked the same-origin header required for staff sessions and correctly received 403; corrected the test client. Added separate admin switches for approved notices, faculty, technical staff and semester resources using the restored layout. Existing switch defaults preserve the parity baseline.
PASSED Chromium campus-gallery workflow (1.4 min) on the development database and private object store: editor native form upload, nine additional multipart uploads, private draft, refused premature publication, publisher approval, category filter, ten-photo detail view, archive and anonymous 404. Temporary records from the passing test were removed. The second additive migration also passed on development. Next: final build, section binding tests and fresh parity captures.
PASSED the final local production build and TypeScript with CMS bindings. Both additive migrations are applied on development. Staff instructions are in docs/runbooks/campus-gallery.md. Fresh parity comparisons write to a separate temporary folder; the original OpenCode evidence is preserved.

PASSED 107/107 Vitest checks across 14 files and 51/51 fresh interaction parity comparisons. Visual collection timed out on a navigation while the concurrent verification jobs were busy. Reusing the original 45 legacy reference screenshots and capturing the final upgraded routes separately.

## WP7 upload limiter, video media and memories (6 December)

**Fixed the upload-limiter pool deadlock.** The staff limiter called `admitUpload` on `payload.db.pool` from a `beforeOperation` hook. Payload opens the upload transaction before that hook runs, so the counter query waited for a second connection while the surrounding transaction held the first. Twelve concurrent uploads against the default pool of ten blocked until the 60 s test timeout. The counter now uses its own bounded pool (`max: 4`, `connectionTimeoutMillis: 5000`, `idleTimeoutMillis: 10000`, `allowExitOnIdle`), which keeps the atomic upsert on separate connections from the upload transaction. That separation is also what lets a rejected file still consume an attempt. Still one atomic `INSERT ... ON CONFLICT` per attempt, so neither the pool size nor concurrency can over-admit. Authorization is unchanged and still enforced by `create: isStaff`; the redundant anonymous check inside the hook was removed because access control already covers it.

PASSED `tests/integration/upload-concurrency.test.ts` (5 cases): 12 simultaneous uploads complete in 2.1 s, per-minute allowance rejects the 31st attempt, a rejected file still increments the counter, the window resets, and anonymous uploads are refused. PASSED `tests/integration/upload-limit.test.ts`. The previously failing `wp5`, `content` and `workflow` suites now pass; their earlier failures were the deadlock plus one non-idempotent faculty fixture left by the interrupted run.

**Fixed a wrong media extension.** Detected `image/jpeg` was stored as `.jpeg` by slicing the MIME type, which broke the `.jpg` contract. Extensions now come from an explicit detected-type map.

**Fixed an admin hydration race.** The workflow buttons are server-rendered, so a click before React attached its handler did nothing at all: no request, no error, badge stayed "In review". Reproduced deterministically (immediate click sends no PATCH; a 3 s wait sends it). Buttons now stay disabled until hydration via `useSyncExternalStore`, which avoids the cascading-render lint error a `useEffect` setter produced. Added a browser regression test that asserts the panel hydrates and its actions enable.

**Added video media and academic-year memories.** Media accepts MP4 detected from the `ftyp` brand (accepted brands only; other containers refused) with a separate 25 MB ceiling, no sharp re-encode, and new `poster`, `durationSeconds` and `captionsNote` fields. A video cannot become public without an approved poster and a captions note, because a missing poster forces the browser to fetch video bytes to paint a frame. Gallery albums gained an ordered `videos` array included in the `requireApprovedMedia` publication gate. The album page renders poster-first videos through `AlbumVideo`: the `<video>` element is not created until play, so a page view costs one poster and zero video bytes. Album cards expose `data-academic-year`, and `academicYear` is preserved through publication for the memories archive. Two additive migrations applied on development; the version-table id needed `serial` to match Payload's insert shape.

PASSED local production build (19 routes), TypeScript and ESLint. PASSED 138/138 Vitest checks across 47 files, including the new video suite (MP4 accepted, spoofed brand refused, publication refused without poster, publication allowed with poster and captions, album stays private until its video is approved). PASSED the previously verified ten-photo campus-gallery browser workflow (1.4 min) after the hydration fix, and both WP5 browser flows. The 45 legacy reference screenshots and the 51 interaction parity assertions are unchanged; no public markup or copy changed in this pass.

**Still open:** the real content and media import, a manual assistive-technology review, hosted Lighthouse/CI, and the deployment cutover all remain gated on the owner.

## WP7 accessibility, staff entry point and parity re-verification (6 December)

### Accessibility: all 14 public routes clean

An axe probe across all 14 routes (`scripts/audit/axe-probe.mjs`, WCAG 2.0/2.1/2.2 A and AA tags) found three root causes, all fixed:

1. **Brand link accessible-name mismatch (14 routes).** `nav-brand` carried `aria-label="Department of CSIT — home"`, which replaced the visible text and broke WCAG 2.5.3. The label was removed so the visible text is the accessible name. Markup otherwise unchanged.
2. **Scrollable region not keyboard reachable (`/about`, `/academics`).** `.objective-content.scroll-big` scrolls inside a 450 px box with no focusable child. It is now `tabIndex={0}` with `role="region"` and a descriptive label. Height unchanged (delta 0 at every viewport).
3. **Contrast below threshold (4 routes).** Five body-size rules were 3.35–4.21:1 and one large-text rule 2.53:1. Each colour was darkened only enough to pass, keeping the hue; size, weight, spacing and layout untouched. Full table in `docs/audit/wp7-parity-verification.md`.

PASSED: 14/14 routes report zero serious or critical violations. Recorded in `tests/e2e/a11y.spec.ts`, which now passes 14/14.

### Approved addition: Staff Login link

The only visible addition to the restored design. A lock icon and "Staff Login" sit at the foot of the Contact view inside the existing contact section, linking to `/admin`. Not in the global navigation and not in the shared footer, so no other page changes. It reuses the existing muted text colour, body font, weight and radius tokens. Verified: exactly one instance, renders inside `.contact-section`, reachable by keyboard with a visible focus ring, icon hidden from screen readers, zero axe violations.

The plus 63 px height delta on Contact at all three viewports is this one line and its margin. Every other view is unchanged.

### Parity re-verification

Reproduced from the preserved legacy reference screenshots and the live legacy server:

- **Visual: 45/45.** 42 comparisons byte-identical (`heightDelta: 0`, `meanPixelDelta < 0.7`). The only differences are `contact` at desktop/tablet/mobile, accounted for by the Staff Login line above.
- **Interaction: 51/51 matched, 0 differed.** News rotator (dismiss, storage, reload), hero carousel, navigation menus, gallery filters, faculty and notes search, IGRIS composer, video controls and back-to-top produce the same observable outcomes.

Evidence: `docs/audit/wp7-parity-verification.md`, `test-results/parity-wp7/summary.json`, `test-results/parity-wp7/interactions.json`.

### Reported asset issues resolved

Both were investigated against the legacy reference and were **not** regressions; both also occurred there.

- **Gallery MP4s.** The three videos are real and playable: HTTP `206` with `accept-ranges`, `content-type: video/mp4`, and in Chromium `readyState 4`, durations 109.8 / 7.4 / 12.1 s, frames 848x480 and 1280x720, `play()` resolves, no media error. The `net::ERR_ABORTED` entries are the browser cancelling an in-flight range request when the carousel advances; the legacy site emits the same. The parity harness now records these as `upgradedAbortedMedia` rather than as failures, so a genuinely broken video still fails.
- **Aixploria logo.** The vendor host now blocks cross-origin embedding, and the image already had `naturalWidth: 0` on the legacy reference. It is served from the new self-hosted `/Assets/Logos/Aixploria.svg`, matching every other logo on that page. All eight logos load, no failed requests, same 40x40 box, position and alt text.

Both fixes live in the view generator (`scripts/parity/build-legacy-views.mjs`), so a regeneration cannot silently drop them; the generator throws if a target is missing.

The parity summary now reports **zero `upgradedProblems` across all 45 comparisons**.

### Verification summary for this pass

| Check | Result |
| --- | --- |
| axe, 14 public routes | PASSED, 0 violations |
| Authentication and roles (`scripts/audit/verify-auth.mjs`) | PASSED 35/35 |
| Video delivery (`scripts/audit/verify-video.mjs`) | PASSED 25/25 |
| Storage round-trip incl. video (`npm run verify:storage`) | PASSED |
| Visual parity | PASSED 45/45 (3 approved deltas) |
| Interaction parity | PASSED 51/51 |
| Full browser suite | PASSED 44/44 (7.1 min), final run `status: passed` |
| Vitest | PASSED 138/138 across 47 files |
| Production build, TypeScript, ESLint | PASSED (19 routes) |
| Migration verification on development | PASSED, all tables and both new columns |
| Isolated restore rehearsal | PASSED, 2 523 ms, draft state and media SHA-256 verified |
| Fixes survive regeneration | PASSED 5/5, byte-identical |
| Legacy gallery video playback | PASSED 3/3, real durations and frames |

Authentication coverage: login for all four roles, role claim in session, `httpOnly` and `SameSite=Lax` session cookie, logout clearing the session, wrong password and unknown account rejected, anonymous `/admin` and collection routes rendering only the login form with zero rows and no record leakage, editors unable to publish, archive or create accounts, publishers able to publish and archive, faculty unable to create profiles, and audit logs scoped to the actor unless the user can publish.

**Still open:** the real content and media import, a manual assistive-technology review, hosted Lighthouse/CI, and the deployment cutover all remain gated on the owner.

## Final comprehensive audit (7 December 2026)

### Work package / branch / commit(s)

- **Work package:** final product, admin, feature and production-readiness audit (documentation only; no application feature changes).
- **Branch:** `upgrade/v2`.
- **Audit commit:** the commit containing this section; previous HEAD `17d5dba`.
- **Scope:** public site (all routes, all 15 legacy views), Payload admin, roles and workflow, database/schema, object storage, IGRIS, security, performance, accessibility, SEO, tests/CI, operations and readiness.
- **Constraints observed:** no push, deploy, billing, domain change, history rewrite, real content import, or deletion of existing media. Synthetic records created for probes were removed.

### Deliverables (all under `docs/audit/`)

| Document | Purpose |
| --- | --- |
| `FINAL-COMPREHENSIVE-AUDIT.md` | Executive summary, scope/method, architecture, route/parity, CMS wiring, DB, storage, IGRIS, security, performance, a11y/SEO, 52-item findings register, owner acceptance checklist, remediation order |
| `ADMIN-PORTAL-AUDIT.md` | Annotated admin walkthrough, four role dashboards, permission matrix, every collection/global, gallery and media deep dives, auth/recovery, mobile, UX/security findings |
| `ADMIN-USER-GUIDE.md` | Staff-facing role-based guide: login, notices, approvals, gallery albums, media, faculty profiles, archive/restore, troubleshooting |
| `FEATURE-INVENTORY.md` | VERIFIED / IMPLEMENTED / PARTIAL / MISSING / BLOCKED classification for every route, legacy view, collection, global, API and protection |
| `PRODUCTION-READINESS.md` | Go/no-go gates, environment checklist, deployment/rollback plan, risk register, owner decisions, DoD mapping |
| `final-evidence/` | New JSON evidence, 53 screenshots, rerun test outputs, parity copies and `README.md` index |

### Checks run

| Check | Result | Evidence |
| --- | --- | --- |
| Vitest | **PASSED** 138/138 across 19 files, 229.60 s | `final-evidence/vitest-final.txt` |
| TypeScript | **PASSED** `tsc --noEmit`, exit 0 | `final-evidence/typecheck-final.txt` |
| ESLint | **PASSED** `eslint .`, exit 0 | `final-evidence/eslint-final.txt` |
| Playwright | **PASSED** 44/44 (recovered final run) | `test-results/.last-run.json`, `playwright-report/` |
| axe | **PASSED** 14 routes, 0 serious/critical | `tests/e2e/a11y.spec.ts`, `docs/audit/wp7-parity-verification.md` |
| Visual parity | **PASSED** 45/45 (42 byte-identical, 3 approved contact deltas) | `final-evidence/parity-wp7/summary.json` |
| Interaction parity | **PASSED** 51/51 | `docs/audit/parity-r1/interactions.json` |
| Auth boundary | **PASSED** 35/35 + fresh negative probes | `scripts/audit/verify-auth.mjs`, `final-evidence/auth-boundary.json` |
| Video | **PASSED** 25/25 | `scripts/audit/verify-video.mjs` |
| Database | **PASSED** 51 tables, 10 migrations, 17.84 MiB, 691 columns, 163 constraints, 427 indexes | `final-evidence/database-inventory.json` |
| Storage | **PASSED** `csit-media` reachable, 18 objects, 13,455 bytes | `final-evidence/storage-inventory.json` |
| Restore rehearsal | **PASSED** 2,523 ms (recovered) | WP7 report above |
| HTTP/SEO probe | **FAILED** findings: 2 H1s per page, no JSON-LD on home/lists, localhost canonicals, all public pages `noindex` + `no-store`, sitemap 0 URLs | `final-evidence/http-probe.json` |
| Page weight | **FAILED** against targets: home 6,487 KiB images with 2,641 KiB eager hero; gallery 7,451 KiB images | `final-evidence/page-weight.json` |
| IGRIS boundaries | **PASSED** 503/403/415/413/400/405 | `final-evidence/http-probe.json` |
| `npm audit` | **FAILED (moderate only)** 10 moderate, 5 production, 0 high/critical | run 7 December 2026; HTML preserved locally |
| Hosted CI / Lighthouse / link check | **NOT RUN** | branch not pushed |
| Current production-build Lighthouse | **NOT RUN** | no deployment after 6 December restoration |
| Manual screen-reader pass | **NOT RUN** | requires real users |
| Real content/media import | **BLOCKED** | owner authorization required |

### Measured numbers (current state)

- Public pages: **2 H1 elements each**; **0 JSON-LD** on home and list routes; canonicals `http://localhost:3000`; every public page `Cache-Control: no-store`.
- Home: 9 `<img>`, 6 lazy, 1 eager, **0 `width`/`height`/`srcset`**; 6,487 KiB images; hero `/Assets/Campus/Main Block.png` = 2,641 KiB.
- Gallery: 16 `<img>`, 3 `<video>`; 7,451 KiB images; largest 2,023 KiB; legacy MP4s up to 21.7 MB, no poster/preload.
- Database: synthetic only — 32 announcements (4 public), 1 event, 1 achievement, 1 faculty, 1 facility, 1 gallery album, 1 page, 1 placement report, 8 media, 547 audit entries.
- Public API: 15 collections anonymous-readable; `users`/`audit-logs` 403.
- Media delivery: public rows return `private, no-store` + `X-Robots-Tag: noindex, nofollow`.
- Admin: four roles; editor publish/archive/delete 403; faculty album create 403; disabled token loses protected access; logout does not revoke the JWT.

### Decisions and assumptions

- The audit is documentation-only. Existing passing evidence was preserved and cited rather than regenerated wholesale; current HEAD was re-verified for tests, types, lint, HTTP/SEO, boundaries, DB/storage and page weight.
- WP4 Lighthouse scores (home 0.85, others 0.98–1.00) are recorded as **historical** because the 6 December restoration replaced the React home/gallery with legacy markup and raw `/Assets` images. They are not current results.
- Legacy visual parity is accepted as continuity evidence with the approved Staff Login line; it is not accepted as a performance or UX outcome.
- Synthetic fixtures were used for all probes; temporary accounts and albums were deleted.
- Performance is judged from current page weight because no current production-build Lighthouse run exists.

### Unfinished / risks / known limits

- **Production verdict: NO-GO.** Launch blockers are content truth (synthetic public records, unverified claims, no real import), media performance, public caching, SEO/origin/indexing, transactional email/MFA/revocation, backups/monitoring and deploy-time asset generation.
- Public home news, faculty, technical staff, resources and placements are not CMS-driven; four Site Settings switches are off and `/placements` ignores `placement-reports`.
- Public pages are `force-dynamic` with `no-store`; revalidation hooks have no cached entry to act on.
- Password recovery is non-functional without an email adapter; `/admin/forgot` shows a generic confirmation.
- Admin sidebar exposes every collection/global to every role; read-only album forms are unexplained.
- Faculty self-service workflow is not verified end-to-end due to no linked synthetic profile.
- No approved backup destination/schedule, monitoring/alerts/RUM, CDN, malware scanning, MFA, or named institutional admins.
- Hosted CI/Lighthouse, manual AT review and real content migration remain blocked on push/owner authorization.

### Needs owner approval before continuing

1. Accept this audit and the **NO-GO** production verdict.
2. Authorize a P0 remediation sprint covering content, media performance, caching, SEO/origin, identity/email, backups/monitoring and deploy integrity.
3. Answer the 16 decisions in `docs/audit/PRODUCTION-READINESS.md` §6 (domain, plan/budget, approver, admins, email, backup, CDN, scanning, import, consent, MFA, IGRIS, indexing, cutover, design, training).
4. Authorize a push to a private remote so hosted CI/Lighthouse/link check can run.
5. Do not enable indexing or import real content until the gates in `docs/audit/PRODUCTION-READINESS.md` pass.

## 8 December - staff portal AD-0 and AD-1
Branched staff/portal-redesign from ce503d8. Moved the owner plan to docs/plans/ADMIN-PORTAL-MASTER-PLAN.md and verified its SHA-256. AD-1 screenshots require owner review before AD-2. Preparing isolated test infrastructure and the staff-only routes.
Created the private staff-portal-ad-dev bucket on the verified free development project and migrated a fresh loopback PostgreSQL 17 cluster. The first fixture run returned 403. A deliberate change from published to draft is a restricted unpublish action. The revision spike now edits only album content with draft=true. Rechecking isolation before claiming a pass.
AD-0 PASSED the isolated private image upload, publisher consent/public visibility update and editor revision of an already-published album. Anonymous reads kept the published title; authenticated draft reads returned the revised title. No collection or access rule was changed.

**AD-1 PASSED and approved (8 December).** The final isolated run passed 6/6 browser tests in 4.6 minutes, including disabled and locked accounts, editor and faculty scope, keyboard and breakpoint checks, and public leakage. Public parity remains 45/45 visuals (0 height deltas, maximum mean pixel delta 0.24) and 51/51 interaction assertions. TypeScript, ESLint and 138 unit/integration tests passed. Screenshots for login, wrong password, disabled and locked accounts at desktop and mobile were reviewed. Full evidence and limitations are in `docs/audit/ADMIN-REDESIGN-VERIFICATION.md`. The normal shared-database test run left 21 audit rows and 3 upload-limit counters; no content, media, S3 objects or local media were added. Nothing was deleted.

**AD-2 PASSED verification (8 December).** The combined isolated run passed 11/11 browser tests (6 AD-1 + 5 AD-2) in 5.6 minutes with a fresh database and the dedicated bucket. It covered a lost upload response without a duplicate, a real rate-limit pause and resume, publisher bulk approval with an individually failed video, editor denial on the review screen and API, and admin deletion blocked by an album reference. TypeScript, ESLint, axe and the 390 px overflow checks passed; all 10 AD-2 screenshots were inspected. The first full `npm test` run reported 138/138 assertions but exited 1 because Neon terminated a pooled connection during `wp5` teardown; the immediate retry exited 0 with 138/138, and standalone `wp5` passed 9/9. The failure, retry and leftover rows are recorded in the verification document. No application data or media were deleted.

## 8 December - staff portal AD-4 (announcements, events, faculty self-service)

**Commits:** AD-3 is `470bce4`. The subsequent AD-4 checkpoint is `28ccf82` on `staff/portal-redesign`.

**Delivered and passing.** Five AD-4 browser tests pass on isolated resources (21 s, exit 0):
notices list, create, submit, publish and public rich-text rendering; notice revision isolation
and post-approval visibility; event create, submit, publish and public listing; faculty
self-service edit, submit and publisher approval; and faculty refusal of the review queue,
notices and publish. Screenshots and findings are in `docs/audit/staff-ad4/`.

**A real server/client boundary defect was found and fixed.** `toLocalInput()` and
`toDateInput()` were exported from `'use client'` modules but called by Server Components, so
the pages crashed at runtime. Both now live in the plain module
`src/components/staff/content/date-input.ts`, and every importer was repointed. A scan of all
21 staff Server Components now reports zero boundary violations. No test was changed to hide
the crash.

**Other defects fixed in AD-4:** a published faculty profile could not have its draft revision
submitted, because the submit action only appeared for draft/rejected; the profile form now
offers it while a revision is pending. Two AD-1/AD-2-era test fixtures attempted publisher-only
writes as an editor, and the event fixture owned by a publisher was invisible to the editor.

**Known limit recorded, not hidden:** the raw Payload bulk update is last-write-wins; the portal
guards with its own version token, and that asymmetry is asserted in the stale-save test.

### 9 December — AD-4 verification in progress

Verified the checkpoint before editing. Only the untracked `.commandcode/` directory was present.
The checkpoint records 5/5 browser tests in 21 seconds, five findings and nine committed PNGs.
The dashboard now opens the portal notice form and role-appropriate activity links. Notice saves
preserve an existing attachment, unchanged rich text and unchanged timestamps. Notice and event
editors use the returned workflow status and only offer publication controls to publishers/admins.
TypeScript and ESLint passed on the working tree. The first isolated harness was interrupted before
producing build evidence. The next gate is the production build and the new notice preservation
browser regression using `tests/staff/verify-release.ps1 -Specs ad4-preservation.spec.ts`, then
screenshot review, documentation and the AD-4 local commit. AD-5 and AD-6 remain pending.

**AD-4 release verification passed.** The isolated production build completed on Node
22.23.5 after ten migrations. The new Playwright regression passed 1/1 in 4.4 seconds,
exit 0. All nine original AD-4 screenshots were personally inspected. The owner accepted
the historical `.gitignore` and handoff-file scope exceptions. Next is AD-5, beginning with
the schema-backed management screens, account administration and scoped audit reader.

## 9 December - staff portal AD-5 (Release 2 management screens, WIP)

**Commit:** this section is part of the AD-5 WIP checkpoint on `staff/portal-redesign`.
Its parent is the verified AD-4 commit `898e9c4`.

**Status: implemented, NOT verified.** No AD-5 typecheck, lint, production build, browser
test, screenshot review or capability inventory has been run on this code. AD-5 is not
complete and must not be reported as passing.

**Implemented in this checkpoint**

- `/staff/manage/[collection]/[[...record]]` provides list, text search, 25-row pagination,
  create and edit for 14 collections: faculty, staff, achievements, pages, facilities,
  resources, academic-years, programs, regulations, subjects, companies, placement-reports,
  users and audit-logs. Non-publishers see only their own records where the collection is
  versioned.
- Fields are derived from the Payload collection definitions. System fields are hidden, and
  publisher-only fields (`verificationStatus`, `verifiedSource`, `emailApproved`, the faculty
  `user` link and `verified`) are never offered to editors.
- Staff accounts are limited to name, email, role, status and password. The role defaults to
  `faculty`, a one-line explanation of every role is shown, and only administrators can open
  or change accounts.
- Saves carry an `updatedAt` version token and refuse a stale overwrite. Workflow actions use
  the existing role rules and offer submit, archive and restore only when permitted.
- Permanent deletion is administrator-only, blocks self-deletion, and checks every collection
  and draft version for an outstanding relationship before deleting.
- Arrays add and remove rows. Relationships use a searchable remote picker. Rich text exposes
  paragraphs and bold/italic and preserves other Lexical nodes.
- `/staff/settings` edits the identity and contact fields plus the four published-content
  switches. It uses a version token, warns with a required confirmation before enabling a
  switch whose collection is empty, and does not offer the unused canonical URL field.
- The shell has a "Manage records" disclosure built from the same catalog and access rules,
  with a Site settings link for administrators. Dashboard activity links now open the portal
  management screen instead of the native CMS.
- The manage route has loading and error boundaries.

**Changed files**

- Modified: `src/app/(staff)/portal.css`, `src/app/(staff)/staff/page.tsx`,
  `src/components/staff/Frame.tsx`.
- New routes: `src/app/(staff)/staff/manage/[collection]/[[...record]]/page.tsx`,
  `src/app/(staff)/staff/manage/loading.tsx`, `src/app/(staff)/staff/manage/error.tsx`,
  `src/app/(staff)/staff/settings/page.tsx`.
- New components: `src/components/staff/manage/{catalog.ts,fields.ts,actions.ts,RecordForm.tsx,
  RelationField.tsx,RichTextField.tsx,settings.ts,SettingsForm.tsx}`.

**Unfinished AD-5 requirements**

1. No AD-5 verification has run: typecheck, lint, production build, browser tests, screenshot
   review and 390 px checks are all NOT RUN.
2. The written capability inventory required by the plan's AD-5 exit does not exist.
3. The audit log is a read-only list with search and pagination only. There is no detail view
   and there are no actor, action or date filters.
4. The generic list has text search and fixed newest-first sorting, not the per-collection
   filters and sort named in the plan.
5. The relationship picker calls the public REST API. Private/draft media and the scoped users
   list have not been confirmed in a real staff session.
6. The rich-text editor must be verified against every rich-text record in use; links, lists and
   other nodes are preserved as read-only placeholders.
7. The settings save, stale-version conflict and empty-collection warning have not been exercised
   in a browser.
8. Settings has no route-level loading/error boundary; state coverage must be reviewed screen by
   screen in AD-6.
9. The faculty directory and technical-staff capability is served by the generic management list.
   Confirm that it satisfies the capability map or add dedicated screens.

**Verification status:** NOT RUN for AD-5. The last verified state is AD-4 `898e9c4`. No test
suite was run for this checkpoint. `NEXT_AGENT_HANDOFF.md` records the exact continuation work.

## 9 December - AD-5 verification passed

**Status: PASSED.** The AD-5 checkpoint work is now verified on the isolated harness and ready
for local commit. The public application, access rules, hooks, migrations and dependencies were
not modified.

**Checks, in order**

| Check | Result |
| --- | --- |
| `npm run typecheck` | **PASSED**, exit 0 |
| `npm run lint` | **PASSED**, exit 0 |
| Production build in `tests/staff/focus.ps1` | **PASSED**, Next.js 16.5.0 |
| Authenticated route smoke | **PASSED**, all staff routes including manage, users, audit and settings |
| AD-5 browser suite | **PASSED**, 8/8 tests in 1.0 minute, exit 0 |
| Screenshot review | **PASSED**, 16 images at 1440/390 px inspected |
| axe (serious/critical) | **PASSED**, no blocking violations on captured screens |
| Capability inventory | **Written**, `docs/audit/staff-ad5/capability-inventory.md` |

**What the suite proves:** role-scoped menus and direct URLs plus direct API denial; faculty
create/edit/submit/publisher approve/public render; technical-staff publisher-only access and
private-media isolation in the relationship picker; least-privilege account creation and sign-in;
reference-checked deletion; collection search/filter/sort/empty states; audit detail plus
action/collection/actor/date filters and scope; rich-text preservation of heading, formatting,
link, list and appended paragraph; settings validation, stale-version conflict, empty-collection
confirmation and clearing an optional value.

**Source fixes during verification:** direct publish is refused outside `/staff/review`; slug
derivation runs only on create; placement reports are publisher/admin only; link-styled buttons
have explicit readable foreground colours; optional settings clear with `null`; nested editor
fieldsets can shrink on narrow screens. Test corrections were limited to real causes and did not
weaken assertions.

**Known limits:** personal screen-reader testing, the lockout unlock UI, adding new rich-text
links/embeds and true concurrent-write atomicity remain outstanding or accepted; the canonical
URL stays intentionally absent from settings.

**Next:** AD-6 security, accessibility, regression, documentation and final scope inventory.
`NEXT_AGENT_HANDOFF.md` records the exact continuation work.

## 10 December - staff portal AD-6 (security, accessibility, regression, documentation)

**Status: PASSED — ready for owner acceptance.** The AD-6 commit is on
`staff/portal-redesign`; its parent is the verified AD-5 commit `7d7733d`. Nothing was pushed,
merged, deployed or deleted. The public application, collections, access rules, hooks,
migrations, Payload config, `next.config.ts` and dependencies are unchanged. The protected
`scripts/parity/*.mjs` files are byte-identical to the starting commit `ce503d8`, and
`NEXT_AGENT_HANDOFF.md` (outside the authorized locations) was not modified.

**Checks, in order**

| Check | Result |
| --- | --- |
| `npm run typecheck` | **PASSED**, exit 0 |
| `npm run lint` | **PASSED**, exit 0 |
| Section 10 acceptance on the final source | **PASSED**, 1/1 in 2.9 minutes; 25 photos, return note, publication, edit isolation, archive/restore and faculty revision |
| Staff regression, fresh database and production build | **PASSED**, 34/34 in 8.3 minutes |
| Vitest on an isolated database and local media | **PASSED**, 19 files / 138 tests, exit 0 in 58.6 seconds |
| Public baseline parity, original harness and thresholds | **PASSED**, 51/51 interactions, 45/45 visuals, every height delta 0, largest pixel delta 0.24 |
| Role and API permission matrix | **PASSED**, anonymous, editor, faculty, publisher, administrator, disabled and locked accounts |
| Public staff-code leakage | **PASSED**, no staff stylesheet, image or portal class on five public views |
| axe and keyboard traversal | **PASSED**, 41 signed-in and 2 anonymous screens; focus trace recorded |
| Acceptance screenshots | **PASSED**, five images inspected at desktop and mobile |
| Scope inventory | **PASSED**, every changed path inside the authorized locations; `.gitignore` is the approved `e0bf8ff` exception |
| Manual screen-reader testing | **NOT RUN / BLOCKED**, no assigned performer |

**What the suite proves:** editors, faculty, publishers and administrators can use every
capability their role allows; direct URLs and direct API calls outside that role are denied;
editors cannot publish from any screen; disabled accounts lose access and locked accounts are
refused; anonymous staff and native CMS routes require sign-in. The complete 25-photo album
workflow and the linked faculty profile passed end to end on isolated resources. Public pages
render identically to the approved WP7 baseline at desktop, tablet and mobile, and load no
staff code.

**Corrections during AD-6:** the skip link is a native anchor so focus reaches the workspace;
date/time controls keep a visible focus ring with `:focus-within`; the bulk-review thumbnail
wait allows 30 seconds for up to 60 full-size previews with the same all-loaded assertion; the
keyboard traversal separates signed-in and anonymous stop floors without weakening the outline
assertion. A temporary edit to the protected parity harness was reverted unshipped; the
committed harness passed the clean-baseline gate.

**Known limits (accepted, unchanged):** no email recovery, MFA or session revocation; no lockout
unlock UI; per-file rather than per-album media approval and no media audit entry; no album-level
event date; no new rich-text links/embeds; uploads bounded by the hosting request limit; editor
submissions cannot set consent or visibility; non-administrators see only themselves in the
users API.

**Evidence:** `docs/audit/ADMIN-REDESIGN-VERIFICATION.md` (AD-6 result and Section 11 table),
`docs/audit/staff-ad6/` (acceptance report, five screenshots, keyboard trace, findings, scope),
`docs/audit/staff-ad1/public-parity.json` (45 visuals and 51 interactions),
`docs/audit/staff-ad5/capability-inventory.md` (capability map).

**Next:** owner acceptance of AD-6. Production cutover, deployment, domain, billing and real
content migration remain separate owner decisions.


## 10 December - AD-7 synthetic-data cleanup, accounts and upload usability

**Status: PASSED locally — ready for owner acceptance.** Work is on `staff/portal-redesign`;
the AD-6 parent is `bb75027`. Nothing was pushed, merged, deployed or billed. The public design,
collections, access rules, hooks, migrations, Payload config and dependencies were not changed.

**What changed**

- Deleted 73 positively identified synthetic/test content rows through the Payload Local API in
  dependency order; deleted the remaining 13 inspected test-only bucket objects. Storage is now
  empty: 0 objects / 0 bytes.
- Cleared test sessions, upload limits, IGRIS counters, preferences and stale locks. Preserved
  668 audit rows, 10 migrations, site settings and all 9 user rows.
- Reduced to exactly two active accounts: `palligopi1924@gmail.com` (admin) and
  `faculty@csit.web` (editor). The seven `@example.test` accounts are disabled, not deleted.
- Fixed the confirmed upload defects: media-library auto-refresh, working Include checkbox,
  alt-text gate with inline guidance, per-file status labels, simplified copy, retry, album
  count that updates immediately, and the public Staff Login link now opens `/staff/login`.
- Disclosed the uploader's actual editor permissions: create/edit draft albums, announcements
  and events; upload and edit own private media; submit for review; cannot publish, approve,
  delete, manage users or change settings.

**Checks**

| Check | Result |
| --- | --- |
| `npm run typecheck` | **PASSED**, exit 0 |
| `npm run lint` | **PASSED**, exit 0 |
| Production build | **PASSED** |
| Vitest unit | **PASSED**, 96/96 |
| Vitest integration on restored scratch DB | **PASSED**, 42/42 |
| Full upload → review → publish workflow | **PASSED**; public page 200 with 4 images |
| Faculty publish/consent API attempts | **PASSED** denials, 403 |
| Final focused upload check | **PASSED**, count and status correct, no console errors |
| Clean-database public routes | **PASSED**, all key routes 200 without errors |
| Final DB/storage | Only audit/migrations/settings/users; storage 0 objects |

**Evidence:** `docs/audit/staff-ad7/AD7-REPORT.md`, `tests/docs/audit/ad7-*` (inventories,
outputs and screenshots). Backups remain at `%TEMP%\csit-ad7-backup` and
`%TEMP%\csit-ad7-backup-current`; both dumps were restore-verified.

**Known limits:** the operational database is intentionally empty and needs owner-approved real
content; the uploader uses the editor role and can also draft announcements/events; per-file
media approval remains; no MFA, email recovery or session revocation; AD-7 passwords entered in
the session transcript must be rotated before production.
