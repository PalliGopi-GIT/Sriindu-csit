# AGENTS.md — Sri Indu CSIT Department Platform (v2 upgrade)

> **Repo:** https://github.com/PalliGopi-GIT/Sriindu-csit  (owner: Palli Gopi, `PalliGopi-GIT`)
> **Live (legacy):** https://sriindu-csit.vercel.app/
> **Institution:** Sri Indu College of Engineering & Technology (SICET), Hyderabad — Dept. of Computer Science & Information Technology (CSIT)
> **Prepared:** 3 December 2026
> **Merged from:** (1) the repository/live-site audit, (2) the 14-page ZIP audit `CSIT-Website-Audit.docx` (findings F-01 to F-31), (3) the earlier planning `AGENTS.md`, (4) owner decisions below.
> **Status:** Implementation on a **branch** is authorized. Production deploy, domain change, billing and history rewrites are **not** (see §1).

<a id="documentation-authority"></a>

## Documentation authority (owner consolidation, 17 December 2026)

The owner has consolidated the repository’s project Markdown into **exactly four files**:

| File | Authority / responsibility |
|---|---|
| `AGENTS.md` | This file — project specification, permissions, owner approval boundaries, locked/default decisions and project constraints. |
| `README.md` | Concise entry point: project overview, local setup/checks and links to canonical documents. |
| `PROJECT_STATUS.md` | Single source for current state, completed/outstanding work, blockers, decisions, acceptance criteria, provisional roadmap and project history. **Part I** is the 17 December 2026 audit (formerly `PROGRESS.md`); **Part II** preserves the former `PROJECT_STATUS.md` log. |
| `PROJECT_REFERENCE.md` | Detailed architecture, ADRs, plans, audits, evidence/test records, staff portal/publishing guides, operations runbooks, migration, backup/restore, IGRIS and handoff snapshots, plus full source provenance map. |

- Do **not** create additional Markdown files (`FINAL_PLAN.md`, `CONTINUATION_PLAN.md`, `EXECUTION_PLAN.md`, new handoff/status/plan docs) without explicit owner approval. Update the canonical documents; future contributors read `PROJECT_STATUS.md` Part I and `AGENTS.md` first.
- References in this file and in archived content to former `docs/.../*.md` paths are provenance labels/original repository-plan locations. Their Markdown content is preserved in `PROJECT_REFERENCE.md` (or `PROJECT_STATUS.md`); non-Markdown evidence remains under `docs/` where present. Use the Source provenance map in `PROJECT_REFERENCE.md`.
- Where dated snapshots conflict with the 17 December 2026 audit, `PROJECT_STATUS.md` Part I governs; this file remains authoritative for instructions, permissions and constraints unless the owner records a new decision.
- Documentation consolidation is documentation-only: no application code, scripts, tests, configuration, database, migrations, secrets or Git history may be changed by it. The final four-file layout is subject to explicit owner approval before deleting/moving/renaming any original Markdown file.

---

## 0. Read this first

This project upgrades a student-built, flat-file department website into a professional, fast, maintainable engineering-college department platform. Work happens **inside the existing repository folder**. Preserve what works; replace the architecture.

**The problem in one paragraph.** All content, 70 photos and 3 videos (~51–54 MB) live in the Git repo (via Git LFS). All 15 "pages" are `<div>`s in one 2,117-line `index.html` with a hash router. There is no database and no admin, so every notice, faculty change or photo upload needs a developer and a commit. The homepage downloads about 7 MB and on a simulated 4 Mbps connection the first photo took about 16 s to appear (measured in the earlier live review; **re-measure before claiming any improvement**). The two AI endpoints are unprotected.

**The fix in one paragraph.** Content → **Neon PostgreSQL**. Media → object storage + CDN, never Git. Staff edit through an admin with roles and an approval step. Every page gets a real URL, server-rendered/cached. Keep the design tokens, the written content and the IGRIS idea. Protect IGRIS before improving it.

---

## 1. Authority and hard rules

### 1.1 Locked decisions (owner-approved; do not re-open)

| Area | Decision |
|---|---|
| Database | **Neon PostgreSQL** (locked). Not Supabase, not SQLite/D1. |
| Framework | **Next.js App Router + TypeScript (strict)** |
| Styling | **Tailwind CSS**; port existing CSS design tokens; shadcn/ui only where it helps |
| Hosting | **Vercel** (continuity). Production plan/eligibility is an owner question (§16). |
| Media bytes | **Never in Git and never in Postgres.** Object storage + CDN (see §6.3 for provider order) |
| Architecture | Single full-stack **modular monolith**. No Express service, Redis, Docker, WebSockets, microservices, or auction-style realtime. |
| Search | PostgreSQL full-text + indexed filters. No external search service without measured need. |
| CI | GitHub Actions; preview builds; protected `main` where available |
| Tests | Vitest (unit/integration), Playwright (E2E), axe, Lighthouse CI |
| Public signup | None. Staff accounts are invite-only. |

### 1.2 Default, overridable only by a recorded ADR + owner approval

| Area | Default | Gate |
|---|---|---|
| CMS + admin + auth | **Payload CMS embedded in the Next.js app**, using its PostgreSQL adapter on Neon, its built-in auth, versions/drafts, access control | Time-boxed spike (§8, WP2). Fall back to a **custom admin** (Neon + one supported auth service) only if the spike fails the listed criteria. Never both. |
| Object storage | Evaluate **Neon Object Storage** first for simplicity; **Cloudflare R2** is the long-term archive alternative | Verify public/CDN delivery, signed URLs, adapter support, limits, backup/export. R2 may require a payment method — **ask owner before enabling billing**. |
| Video | Poster + click-to-load. YouTube *unlisted* only for content approved for external publishing | Owner/department permission per video. |

### 1.3 Mandatory operating rules

1. **Start read-only.** Identify repo root, active branch, HEAD, working-tree changes, existing deployment config, other contributor instructions. Never overwrite or discard uncommitted work.
2. **Work on a branch** (`upgrade/v2`). Do **not** touch `main`, production, the Vercel production project, or the production domain.
3. **Do not delete media**, rewrite Git history, force-push, `git filter-repo`, or purge LFS objects. History cleanup is a separate, explicitly approved operation (the ZIP audit suggested it; it is **deferred**).
4. **No paid services**, billing changes, account-permission changes, or production data in tests without explicit owner approval. Stay on free tiers.
5. **Secrets:** never print, log, commit or screenshot secrets. `.env.example` has placeholders only. Separate dev / preview / production secrets. If the TokenRouter key was ever committed or shared, flag it for rotation (do not rotate without being asked).
6. **No invented facts.** Never invent faculty names, qualifications, placements, accreditation, awards, MoUs, emails or documents. Unverified institutional claims go in as **draft / "unverified"**, never as published data (§12).
7. **Measure before claiming.** Every check is one of: PASSED / FAILED / NOT RUN / BLOCKED, with evidence (command, output, URL, commit). A plan, mock-up or schema is not "implemented."
8. **Small vertical slices.** Smallest useful slice first, reviewable commits, a decision log, and a handoff note at the end of each work package. **Stop at each gate** in §13; do not roll into the next work package without approval.
9. Use the project's package manager after inspecting it; commit a lockfile; pin compatible stable versions; no dependency without a stated need.
10. Do not reuse AuctionArena infrastructure or load assumptions. This is a read-heavy content site.
11. Review-only and planning requests change no application files.

### 1.4 Non-goals

No ERP, LMS, attendance, grades, exam portal, payment, public social features, real-time chat, student uploads or student accounts in the baseline. Optional later: moderated contribution requests, alumni module, advanced analytics.

---

## 2. Evidence labels

| Label | Meaning |
|---|---|
| **Reported** | From an audit; recheck against current HEAD before relying on it. |
| **Owner req.** | Outcome the owner wants. |
| **Locked / Default** | See §1.1 / §1.2. |
| **Open** | Needs owner/department decision or verification. |
| **Target** | Acceptance goal, not an achieved number. |

Where the audits disagree, the **actual checkout, measured behavior and official records win.** Known discrepancy: media total ~54 MB (first audit) vs ~51.4 MB (ZIP audit) — likely MB vs MiB; remeasure from real bytes at a pinned commit. Never present the media inventory as the homepage transfer size.

---

## 3. Owner requirements

- Professional engineering-college department site; owner is willing to rebuild the architecture fully.
- Fix slow first image loads and the painful upload process; faculty/coordinators publish without Git.
- Database for all editable content; bulk faculty, campus, lab and gallery media **out of Git**.
- Preserve department history and memories across academic years ("Preserve Our CSIT Journey" becomes a dated, searchable archive).
- Better architecture, performance, UI/UX, security, accessibility, reliability, maintenance.
- Routine notice publishing by trained staff in **under 5 minutes** without a developer or deploy.

### Users

Current students (syllabus, notes, timetables, notices on mobile) · prospective students/parents (department, facilities, faculty, verified placements, contact) · faculty (own profile, events, resources) · coordinator (albums, announcements, archives) · HOD/publisher (review + approve) · technical admin (accounts, backups, security) · alumni/visitors (approved history).

---

## 4. Current system (Reported — verify at HEAD)

**Stack:** vanilla HTML/CSS/JS, Vercel static hosting, Vercel serverless/Edge `api/` for IGRIS, Git LFS for media.

**Root files seen:** `Assets/`, `api/`, `.env.example`, `.gitattributes`, `.gitignore`, `README.md`, `index.html`, `script.js`, `style.css`, `vercel.json` (earlier listings also mention `.github/workflows/` and `render.yaml`; verify). Repo had 4 commits when last viewed.

| Item | Reported |
|---|---|
| `index.html` / `style.css` / `script.js` | 2,117 (one count 2,118) / 3,429 / 1,381 lines |
| Navigation | 15 hash views (`#/faculty`, `#/notes`, `#/igris`, …) |
| Inline handlers | 66 `onclick` |
| Images | 73 `<img>`, 50 lazy, 23 not lazy, **0** with width/height |
| Videos | 3 `<video>`, no `preload`, no poster |
| Media | 70 LFS files, ~51.4–54 MB: gallery ~32–34, labs ~11.5, campus ~6.3, faculty ~1.2, logos ~0.2 |
| Hero | first hero PNG 2045×988, ~2.6–2.7 MB; 5 hero images ~6.6 MB |
| Videos size | largest ~20.7–22 MB (Traditional Day), another ~3.9 MB |
| Build/test | `vercel.json` build = `exit 0`; no linter, types or tests |
| AI | `/api/chat/stream`, `/api/study/chat` + 3 helpers; TokenRouter (OpenAI-compatible); default `meta-llama/llama-3.1-8b-instruct` via env |
| External deps | Google Fonts (3 families), Font Awesome CDN, Blogspot notes (`stucsit.blogspot.com`), Google Drive/Photos links |
| Live checks (earlier review) | `/faculty`, `/robots.txt`, `/sitemap.xml` → 404; homepage ~7 MB; first photo ~16 s on simulated 4 Mbps |

**LFS caveat:** the ZIP audit saw LFS *pointer* files (a deployment risk). The live review found real media being served, so treat pointer-serving as a **risk to verify**, not proof it is broken. LFS does not compress or resize images.

No content database and no staff CMS exist. Today the only publish path is `git commit`.

---

## 5. Audit register (all Reported; recheck, then fix)

| ID | Sev | Finding | Remediation |
|---|---|---|---|
| F-01 | Critical | ~51 MB media in repo; photos 1–2 MB each | Baseline real sizes; WebP/AVIF variants; CDN; priority hero |
| F-02 | Critical | Raw videos, no poster/preload | Poster, source attached only on play, accessible controls |
| F-03 | High | Git LFS deploy/quota risk | Check HTTP content-types, Vercel LFS setting, GitHub LFS usage; move media off Git |
| F-04 | High | No `srcset`, modern formats, dimensions | Framework image pipeline, explicit dimensions |
| F-05 | Med | 23 images not lazy | Keep only LCP image eager |
| F-06 | Med | All views in one document | Real routes, route-level assets, cached HTML |
| F-07 | Med | Heavy fonts/Font Awesome | Self-host/subset fonts; inline SVG icons |
| F-08 | Low | No media cache policy | Immutable versioned keys; verify headers |
| F-09 | Critical | Monolithic HTML | Components, typed modules, real routes |
| F-10 | High | 66 inline handlers | Component event binding; enable CSP |
| F-11 | High | Duplicated hardcoded cards/stats ("20 LPA", "92%") | Single source of truth in DB |
| F-12 | Med | Custom hash router; `faculty-publications` placeholder | Real pages + legacy hash mapping |
| F-13 | Med | No build/lint/test | Real CI |
| F-14 | Low | Stale README | Rewrite from actual implementation |
| F-15 | Critical | No database | Neon PostgreSQL + versioned migrations |
| F-16 | Critical | No admin/roles | Invite-only CMS, scoped roles, approvals |
| F-17 | High | Notes depend on Blogspot; duplicate URLs | Inventory, verify ownership; migrate authorized resources |
| F-18 | Med | Faculty emails mix `srindu.edu.in` / `sriindu.ac.in`; dept contact is Gmail | **Confirm with each person/department; do not guess or auto-correct** |
| F-19 | Med | Unsourced stats (720+ students, 92%, 20 LPA) | Verify cohort/year/denominator/source or withhold |
| F-20 | Low | Messy filenames (`Venu sir.png`) | Opaque object keys + manifest |
| F-21 | High | Hash routes not indexable | Real crawlable paths |
| F-22 | High | Placeholder canonical/OG origin (`sriindu.ac.in/csit/`) | Owner-approved origin, configurable until decided |
| F-23 | Med | No sitemap/robots | Generate; published-only |
| F-24 | Med | Minimal JSON-LD | Organization, Person, Event, BreadcrumbList (accurate only) |
| F-25 | Low | Content needs JS | Server-render meaningful content |
| F-26 | High | **AI endpoints open to abuse** (no rate limit/origin/cap) | Do first — §10 |
| F-27 | Med | No chat memory | Bounded, short-lived, clearable |
| F-28 | Med | No grounding; 8B model may state wrong facts | Approved corpus, citations, honesty note |
| F-29 | Med | No security headers/CSP | Inspect real headers; configure and test |
| F-30 | Low | No monitoring | Privacy-safe errors/uptime/usage |
| F-31 | Low | Staff emails harvestable | Verify consent; contact form/obfuscation |

**Other observations:** placement ticker claims 92% while a sampled counter showed 37% mid-animation (animation artifact — the underlying figure still needs official evidence); two academic-calendar cards share one Drive link; differently named gallery albums share one external album URL; multiple H1s; no reduced-motion rule; hero pause is hover-only (not keyboard/touch accessible).

### Keep vs replace

| Keep / port carefully | Replace / improve |
|---|---|
| College identity, authentic approved photos | Monolithic HTML, hash router, inline handlers |
| CSS design tokens, responsive base, cards | Clutter, heavy motion, multi-MB first load |
| HOD, vision/mission, labs, library, faculty, resources content | Hardcoded/duplicated data, unverified claims |
| Department memories/albums | Git-based bulk uploads, duplicate external links |
| IGRIS concept, prompt logic, HTML-escaping and error-mapping patterns | Unprotected endpoints, duplicated handler logic (~60 lines), ungrounded answers |
| Org JSON-LD, `noscript` fallback, small SVG logos | Placeholder canonical, no sitemap, no per-route SEO |
| Git history and the live site during migration | Deploy-only publishing; single-developer dependency |

Scorecard (ZIP audit): design Good · content coverage Good · chat code quality Good · **performance Poor · architecture Poor · content management Poor · SEO Weak · backend protection Weak · maintainability Poor.**

---

## 6. Target architecture

```
Visitor ─► Vercel/CDN ─► Next.js public routes (server-rendered, cached)
Staff   ─► /admin (Payload or custom) ─► auth + roles + validation
                               │
                    Neon PostgreSQL (content, metadata, workflow, audit)
                               │
                    Object storage (media bytes) ─► CDN/optimized variants
Publish ─► revalidate affected pages (detail, lists, home, search, sitemap)
IGRIS   ─► protected API ─► rate limits ─► model provider   (separate boundary)
```

### 6.1 Principles

- Database is authoritative for editable content, status and media **metadata**; storage is authoritative for media **bytes**; Git holds code, app assets (logos/icons) and reviewed seed/migration code only.
- Server-only data access. DB credentials never reach browser bundles.
- Public pages read **published** content only through explicit public projections. No leaks of drafts via search, sitemap, metadata, cache, auto-generated APIs or private upload URLs.
- Admin/preview/auth responses are private and never cached across users.
- Meaningful content server-rendered; client components only where interactivity needs them.
- The public site must remain fully useful if IGRIS is down.
- External calls: explicit timeouts, safe retries, structured errors.

### 6.2 Neon usage rules (locked provider)

- **Pooled** connection string for serverless runtime; **direct** string for migrations only; least-privilege DB roles; separate migration credentials.
- Use Neon **branches** for dev/preview isolation. Never run tests against production data.
- Scale-to-zero can add a wake-up delay on uncached requests — **measure** it in the chosen region; rely on cached/pre-rendered public HTML so one visitor ≠ one DB connection.
- Free-plan numbers (about 1 GB Postgres, 5 GB object storage, 100 CU-hours/month as of Nov 2026) are **snapshots**; check the actual account's plan, quotas, backup/restore window and pricing before depending on them. Track `pg_database_size` and provider metrics.
- Store: text, relations, dates, workflow state, media metadata, approved stats, audit records. **Do not store** image/video/PDF binaries or unlimited chat transcripts.
- Backups: Neon point-in-time restore windows on free plans may be short. Add a scheduled logical export (`pg_dump`) to an approved, restricted location, plus a media manifest. **A DB snapshot alone does not back up files.**

### 6.3 Media provider order

1. Evaluate Neon Object Storage (simplest, co-located). Must prove: public delivery/CDN, signed URLs for drafts, supported adapter or S3-compatible API, limits, export.
2. Else Cloudflare R2 (10 GB included, no direct egress fees; subscription may need a card → owner approval).
3. Cloudinary only if transformation convenience justifies credit-based limits. Supabase Storage as last fallback. **One** object store and **one** transformation path; no duplicate paid transforms.

### 6.4 Repository layout (in place)

Build the new app on branch `upgrade/v2`. Move legacy files with `git mv` (history preserved) so production on `main` is untouched:

```
Sriindu-csit/
├── AGENTS.md  README.md  package.json  <lockfile>  .env.example
├── .github/workflows/
├── src/
│   ├── app/
│   │   ├── (public)/ …            # route group, not a URL segment
│   │   ├── admin/                 # gated (or Payload's admin route)
│   │   ├── api/                   # only IGRIS/upload/webhook endpoints that need it
│   │   ├── layout.tsx  sitemap.ts  robots.ts  not-found.tsx
│   ├── components/{ui,layout,public,admin}/
│   ├── features/{faculty,academics,events,media,announcements,igris,auth}/
│   ├── server/{db,content,auth,storage,validation}/
│   ├── lib/  styles/  types/
├── db/{migrations,seeds}/
├── public/{logos,icons}/          # NO departmental media archive
├── scripts/{audit,migration,backup}/
├── tests/{unit,integration,e2e,fixtures}/
├── docs/{architecture,adr,audit,runbooks,handoff}/
└── legacy/                        # old index.html, script.js, style.css, api/, Assets/ (kept until verified cutover)
```

If Payload is selected, use its supported structure (collections, globals, generated types, migrations, storage adapter) instead of forcing this tree. Document the real architecture after selection. Put both source audits under `docs/audit/` (private repo location or omit internal details if the repo stays public).

---

## 7. Routes

| Path | Purpose |
|---|---|
| `/` | Overview, verified highlights, notices, quick links, featured events |
| `/about` | Overview, vision, mission, PEOs/POs/PSOs (if verified), HOD message |
| `/faculty`, `/faculty/[slug]` | Directory + profiles |
| `/academics`, `/academics/[...]` | Programs, regulations, curriculum, timetables, calendar, official results link |
| `/infrastructure`, `/infrastructure/[slug]` | Labs, library, classrooms, seminar hall |
| `/research`, `/industry` | Publications/projects/patents; MoUs/internships (extension, verified only) |
| `/placements` | Year-wise verified outcomes + recruiters |
| `/resources` | Filterable notes, question papers, lab manuals, official links |
| `/events`, `/events/[slug]` | Upcoming/past |
| `/gallery`, `/gallery/[slug]` | Academic-year archive, event albums |
| `/achievements`, `/alumni`, `/accreditation` | Extension modules, approved content only |
| `/announcements`, `/announcements/[slug]` | Notices with expiry/pin |
| `/igris`, `/search`, `/contact`, `/privacy`, `/accessibility` | Utility |
| `/sitemap.xml`, `/robots.txt`, 404 | SEO/utility |
| `/admin/...` | Private; never indexed |

Paths are proposals; keep menus grouped and manageable. **Legacy links:** hash fragments never reach the server, so ship a tiny **allowlisted** client-side map (`#/faculty` → `/faculty`, etc.) for several months. No arbitrary redirects. Keep canonical origin and base path **configurable** until the domain is decided. Cover all 15 existing views before declaring parity.

---

## 8. Data model (conceptual — finalize physical names after the CMS decision)

**Core (first release):** `department_profile`/`pages` · `faculty` · `staff` · `academic_years` · `programs`/`regulations` · `subjects` · `resources`/`academic_documents` · `announcements` · `events` · `gallery_albums` · `gallery_items` · `media_assets` · `media_variants` · `facilities` · `placement_reports` · `companies`/`placement_companies` · `achievements` · `admin_profiles`/`roles` · `content_revisions` (native CMS versions if Payload) · `audit_logs` · `site_settings` (never secrets).

**Extensions (after core is stable):** `faculty_publications`, `research_projects`, `patents`, `mous`, `alumni`, `accreditation_documents`, `clubs`, `student_projects`, optional `ai_documents`/`ai_chunks` (pgvector), `ai_sessions`/`ai_usage` (expiring, aggregate).

Key fields to respect:
- `faculty`: slug, name, designation, verified qualifications, specialization, bio, research interests, **approved** email (phone only with consent), joining year, display order, photo ref, status.
- `media_assets`: provider, bucket, immutable object key, detected MIME, bytes, **checksum**, width/height/duration, original filename, **alt text**, caption, uploader, copyright/consent/approval, visibility, processing status. `media_variants`: role, key, dimensions, format, bytes, checksum.
- `placement_reports`: academic year, eligible cohort, **unique students placed**, percentage + denominator/method, highest/avg/median only if official, currency, source document, review status. Do not count multiple offers as distinct students. Homepage stats are **computed from this table**, never typed.
- `announcements`: publish/expire timestamps, pinned, priority, attachment, status.

### Integrity rules

- UUID/stable ids; unique scoped slugs; redirect records for changed slugs; validate slug syntax and reserved routes.
- Foreign keys with explicit delete rules. **No cascade-deleting** media or academic records. A media asset referenced by a published record cannot be deleted.
- Publishable entities carry created/updated timestamps, author/review refs, status, version. Don't attach status to join tables or logs mechanically.
- Persist **UTC**; render institutional dates in `Asia/Kolkata`; day-only event dates as `date`. Validate `end >= start`, `expires > published_at`.
- Index real read paths: unique slug; status + publish date; academic year + event date; album + sort order; resource filters; FKs. Paginate; avoid N+1; check query plans before adding indexes.
- Migrations versioned and tested from empty **and** existing schemas. No automatic destructive sync in production. Seeds are synthetic or approved, never secrets or unauthorized personal data.
- Audit logs: no passwords, tokens, signed URLs, raw private documents. Ordinary staff cannot edit audit history.
- If using Postgres RLS, design policies deliberately and test with the real DB role (owner/service roles may bypass RLS). If Payload, set collection/field access explicitly and be careful with server-side Local API defaults.

---

## 9. Staff publishing, roles, auth

| Capability | Tech admin | HOD/publisher | Editor/coordinator | Faculty | Public |
|---|---|---|---|---|---|
| Manage accounts/roles | Yes | If delegated | No | No | No |
| Read published | Yes | Yes | Yes | Yes | Yes |
| Create/edit drafts | Yes | Yes | Scoped | Own profile / assigned | No |
| Upload media | Yes | Yes | Scoped | Scoped | No |
| Submit for review | Yes | Yes | Yes | Yes | No |
| Publish/unpublish/archive | If granted | Yes | If delegated | No | No |
| Restore | If granted | Yes | No | No | No |
| Permanent delete | Controlled | If granted | No | No | No |
| View audit | Restricted | Relevant | Limited | Own status | No |

Final policy needs department approval. At least **two** institution-controlled administrators for recovery/handover. Do not give every faculty member `admin`.

```
DRAFT → IN_REVIEW → PUBLISHED → ARCHIVED
  ↑        │            │           │
  └─ REJECTED (with reason)         └─ restore → DRAFT/REVIEW
PUBLISHED + edit ⇒ new draft revision; the published version stays live until approved
```

- Publishing checks authorization, state, required fields, approved media, verification flag, and stale-version conflicts. Concurrent edits detect conflicts, never silently overwrite.
- Expired notices drop out of lists/search via query + cache policy (test across expiry). Archive first; permanent delete needs confirmation, reference check, audit record.
- Staff can replace photos, reorder cards/gallery, pick covers, set academic year, attach files and edit alt text **without code**.

**Auth requirements:** invite-only named accounts; a mature library/service (never hand-roll password crypto or sessions); session expiry/revocation; MFA for privileged users where supported (document a contingency if not); strong account recovery; email domain alone is **not** authorization; deactivated staff are denied immediately even with old sessions. Enforce access **server-side per action and per object** — UI hiding and middleware alone are insufficient. One auth source of truth.

**CMS spike pass criteria (WP2, on isolated dev data):** a faculty record with photo; an announcement draft; an event album with multiple media items; an editor who cannot publish; a publisher who can approve; public page updates after publish with no deploy; draft inaccessible publicly; archive/restore; reproducible migration; Neon pooled connection works in serverless; storage adapter works. Record an ADR comparing complexity, dependencies, roles, uploads, backup/export, cost.

### Acceptance workflows

1. Faculty edits own profile draft → submits; public unchanged → publisher approves → public updates, no deploy.
2. Coordinator creates an event, uploads ten authorized photos, picks cover, edits captions/order, previews, submits → publisher approves → gallery and home update.
3. Editor uploads a timetable PDF with regulation/semester/year/expiry → public gets only the published version.
4. Unauthorized user tries to publish, read another's draft, or request a private media key → denied and safely logged.
5. Admin archives a record → caches/search/sitemap stop exposing it → restores as draft. A referenced media object can't be deleted until references are resolved.

---

## 10. IGRIS study assistant — protect first, then improve

**Reported positives to preserve:** key from server env; `.env` ignored; friendly upstream errors; user/model text HTML-escaped; markdown formatter escapes before markup; input length limits; streaming UX. No XSS found (does not prove security).

### Phase A — protect (do this early; applies to legacy too if owner approves a legacy hotfix)

- One shared server handler for validation, provider call, timeout, error mapping, metrics; keep streaming; keep endpoint compatibility until the replacement is tested (merge the ~60 duplicated lines behind a streaming flag).
- Limit request size, message length, concurrency, per-client rate, and **global daily/monthly usage**. Use an edge/WAF limiter or an **atomic shared store** (a small Neon table with atomic upserts is acceptable). In-memory counters are insufficient on serverless. Don't trust arbitrary forwarded-IP headers. Add Redis/Upstash **only** if a measured need appears (and with owner approval).
- Origin check + restrictive CORS (not a substitute for rate limits). Bot challenge only if needed and accessible.
- Token/output limits, deadlines, cancellation; handle upstream 429/5xx, broken streams, malformed output. Provider spend cap where supported. Fail closed/disable safely on quota exhaustion. One user must not drain the department's budget.
- Never render model HTML; validate links; defend against prompt injection; the model gets **no** access to CMS write tools or private staff data.
- Privacy-safe telemetry: counts, duration, errors, token totals, optional thumbs. Do not log chat contents or keep IPs longer than necessary.

### Phase B — IGRIS 2.0 (only after core CMS + media launch is stable)

Bounded last-N-message context with short expiry and "clear history"; approved corpus (syllabus, FAQs, notes) with provenance and versions; start with simple retrieval, pgvector only if evaluation shows value; show **real** source chips (the UI's sources area is currently always empty); say when evidence is missing; separate general explanation from official policy; visible "answers can be wrong" note; fallback model for rate limits; model changes require quality/cost evaluation. Test with known questions, conflicting dates, out-of-scope input, prompt injection, timeouts, quota exhaustion.

---

## 11. Media system and department memories

### 11.1 Storage layout (logical keys; provider syntax may differ)

```
private/uploads/<asset-id>/<version>/original
private/previews/<asset-id>/<version>/<variant>.<ext>
published/faculty/<asset-id>/<version>/<variant>.<ext>
published/campus/…   published/facilities/…
published/events/<academic-year>/<album-id>/<asset-id>/<version>/<variant>.<ext>
published/documents/<asset-id>/<version>/document.pdf
published/videos/<asset-id>/<version>/poster.webp
```

Never use user filenames as paths or auth identifiers. Store the immutable key (not a temporary signed URL); derive delivery URLs via a small provider abstraction. Drafts use short-lived signed URLs or authenticated delivery; make sure caches can't leak private media. Public approved media may be CDN-cached (an already-cached/downloaded public photo cannot be fully recalled — don't promise it).

### 11.2 Upload contract

1. Authenticated server action authorizes uploader + target, checks quota, issues a constrained signed upload. Large files go **directly to storage**, not through a serverless body.
2. Client shows progress/retry/cancel. File starts **private and untrusted**.
3. Finalize only after verifying existence, owner/key, bytes, sniffed content-type/signature. Reject unsafe types, oversize dimensions/files, active content, decompression bombs. Don't trust client MIME/extension/size. Re-encode images; no untrusted SVG/HTML. Define a document malware-scan policy.
4. Generate variants, **strip EXIF/GPS**, store sizes/checksums, record processing status. Pick the simplest processing path proven on this deployment; don't claim background-job reliability until tested.
5. Editor must supply alt text (informative media), caption, year, event and consent/permission status; preview before submit.
6. Publish promotes verified media; public pages reference only approved variants. Failures leave recoverable drafts, never broken public records.
7. Idempotent retries and compensating cleanup (storage ↔ DB is not one transaction). Track abandoned uploads/orphans; reconcile only after a grace period and reference check.
8. Upload policy: size cap per image (e.g. 5 MB), allowed types, alt text required.

### 11.3 Delivery targets

| Media | Target |
|---|---|
| Hero | One priority image; mobile ≲200 KB; others deferred; dimensions set |
| Faculty | ~400 px square, 30–80 KB |
| Gallery | ~400 px thumbs (30–100 KB), ~1,200 px display; full-size only on user action; no decoding whole album at once |
| Campus/facilities | Responsive WebP/AVIF + fallback; max 1600 px wide |
| Logos | Small SVG/raster (may stay in Git) |
| PDFs | Open/download on demand with size/date/year metadata |
| Video | Poster; **zero** video/player requests before deliberate play; keyboard controls; captions/transcripts |

Use `width`/`height`/aspect ratio + `sizes` to prevent layout shift. Lazy-load below the fold; never lazy-load the LCP image. Versioned keys + long immutable cache headers. If using Next image optimization, allowlist narrow remote hosts and check optimizer quotas; pre-generated variants are acceptable if transformation quotas bite.

### 11.4 Memories archive

Events grouped by academic year/category/date; stable shareable album URLs with cover, captions, ordering, credits. Search/filter by year/type/title; paginate — never load the whole archive on the homepage or gallery index. Editors can correct dates/descriptions/duplicate links. Duplicate detection by checksum + optional perceptual review — **never blindly delete** similar photos. Per-album/year usage, object counts, total bytes, quota tracking, admin export. Confirm consent/retention for identifiable people and external media rights; unlisted YouTube is **not** private. No student personal records or unauthorized footage. Anonymous uploads stay off; any future student contribution flow is moderated and private-intake.

---

## 12. Institutional content standard

Look like an engineering-college department, not a generic SaaS template. Keep approved logos/identity. Colors, navigation and mock-ups are **not approved yet** — propose, don't assume.

**Homepage order:** header (logo/name, official links) → accessible grouped nav + search → optimized hero + concise intro (no unsupported stats) → latest notices + quick links (faculty, timetables, syllabus, resources) → overview, HOD message, verified highlights → featured facilities/events/achievements (bounded media) → footer with official contact, policies, copyright.

**Content rules:**
- **Accreditation (NBA/NAAC/AICTE, "UGC Autonomous", "NAAC A+")**: do not present as verified just because the old site says so. Distinguish institution-level vs program-level; show document, scope, validity dates. Unverified → draft/flagged.
- **Statistics/placements:** only verified cohort/year/denominator/source; show "unavailable" rather than a guess. One central dataset for home and detail.
- **Faculty:** verified names/designations/qualifications only; publish emails/phones only with consent; confirm the correct email domain (F-18). Consider a contact form for individuals.
- **Contact:** verify address, phone (+91-93473 63999 as on the old site), department email (currently Gmail `csitdeptsriindu@gmail.com`; prefer an official college-domain address if the college provides one), map link, EAPCET/ICET code `INDU`. Add a contact form only with spam protection, privacy notice and a monitored recipient.
- **Resources/notes:** inventory Blogspot links; verify who owns them; migrate only authorized content; link out to approved external resources where rights don't allow copying.
- **Policies:** department-approved privacy + accessibility statements; explain chat usage; no unnecessary trackers.
- No fabricated alumni, testimonials, awards or placeholders presented as fact.

### Design and accessibility (WCAG 2.2 AA)

Consistent type scale, readable widths, spacing tokens, 4.5:1 body contrast, one H1 per page and logical headings, landmarks, skip link, visible focus, keyboard-operable menus/tabs/accordions/dialogs/carousels, accessible names, accessible form errors, meaningful alt text, captions/transcripts, ≥44 px touch targets, `prefers-reduced-motion` honored (counters, scroll reveals, sliders), carousels/hero with pause controls usable by keyboard and touch, no hover-only controls. axe/Lighthouse scores are **not** proof of compliance — add manual keyboard and screen-reader passes.

---

## 13. Work packages and gates

Stop after each work package, report (§15), and wait for owner approval to continue. Rough effort is for one part-time developer.

| WP | Scope | Gate / acceptance |
|---|---|---|
| **0 Baseline & safety** (read-only, ~0.5 day) | Repo state, branch, HEAD, deployment config. Inventory all tracked media with **real bytes**, SHA-256, MIME, dimensions/duration (resolve LFS pointers vs real files). Content inventory of all 15 views: every card, heading, faculty, link, stat. Capture Lighthouse/PageSpeed, HAR and response headers (mobile + desktop, cold cache; record tool, version, commit, run count). Check Vercel LFS setting and GitHub LFS usage. Flag key-rotation need. | `PROJECT_REFERENCE.md` WP0 baseline section (anchor `#src-docs-audit-baseline-md`, originally `docs/audit/baseline.md`) with PASSED/FAILED/NOT RUN/BLOCKED and a before-score. No app changes. |
| **1 Legacy stabilization** (optional, 2–4 days, **owner approval to deploy**) | On a hotfix branch of the old site: protect both AI routes (§10 Phase A), fix canonical/OG origin config, add basic security headers, add `preload="none"` + posters + width/height + correct lazy/eager, compress/convert images and move large videos to click-to-load — **originals preserved**. | Preview shows measurable improvement vs baseline; nothing deleted; production deploy only when owner says so. |
| **2 Foundation + spike** (4–7 days) | `git mv` legacy into `legacy/`; scaffold Next.js/TS/Tailwind; ESLint, Prettier, TS, Vitest, Playwright; GitHub Actions (lint, types, build, tests, link check, Lighthouse CI); Neon dev branch + pooled/direct URLs; **CMS/auth/storage spike** with §9 criteria; ADR; `.env.example`; port design tokens. | ADR + owner approval of CMS/auth/storage choice. CI green on branch. |
| **3 Data + media + migration** (4–7 days) | Schemas/migrations, seed data, media pipeline (§11), idempotent migration scripts with dry-run + manifest (§14). Import existing content as **drafts**. | Manifest shows every approved item imported/skipped/pending/failed with reasons. Restore test from empty. |
| **4 Public frontend** (10–15 days) | Layout, header/footer, home, about, faculty list/profile, infrastructure, placements, gallery/albums, events, announcements, resources, contact, legacy hash map, SEO components, JSON-LD (accurate only). | All 15 legacy views have parity or a documented reason. JS-disabled check passes for meaningful content. Perf/a11y targets measured vs baseline. |
| **5 Admin workflows** (with/after WP4) | Roles, draft→review→publish→archive, revalidation, audit log, upload UI, staff-friendly forms. | All five §9 acceptance workflows PASSED on preview, including negative/authorization tests. |
| **6 IGRIS** (5–8 days) | Phase A protection on the new app; port UI; monitoring. Phase B only when approved. | Abuse tests (rate/size/concurrency/spend cap) PASSED; site works with IGRIS disabled. |
| **7 Quality + hardening** (4–6 days) | Manual a11y pass, CSP rollout, headers, backups + **tested restore**, performance tuning, staff training doc, one-page handover guide. | §15 Definition of Done met or exceptions documented. |
| **8 Cutover** (**owner-gated**) | Domain/hosting/plan decision, staff acceptance, signed-off migration report, verified backups, rollback plan, redirects/hash map, Search Console (owner action), two-week monitoring. | Written owner approval. Old site archived, not deleted. |
| **9 Extensions** (5–8 days) | Research, MoUs, alumni, achievements, accreditation, advanced search, legal pages — only with verified content/ownership. | Per-module approval. |

---

## 14. Migration plan

**Keep the legacy site live** (and shielded from contributor changes) while building and testing the new one on an isolated, **non-indexable** preview. Apply only owner-approved urgent fixes to the old site, on their own reviewed branch. Coordinate a content freeze or incremental sync with staff to avoid lost updates.

**Import:**
- Idempotent scripts: dry-run, explicit source/target env, stable source ids, mapping manifest, checksums, retryable batches.
- Parse current HTML/data where feasible; handle repeated/ambiguous elements manually; keep enough context for human approval.
- Everything arrives as **drafts**. Don't invent missing descriptions, dates or credentials.
- Upload media to approved storage, generate variants, verify bytes and references, then link entities; confirm each image/video opens and attaches to the right person/event.
- Don't copy copyrighted notes/videos without permission; link to approved external resources instead.
- Standardize names (lowercase, hyphens) for display; real storage keys are opaque.

**Manifest columns:**

```text
source_path,source_commit,source_id,sha256,source_bytes,media_type,
target_record_id,object_key,variant_keys,academic_year,approval_status,
migration_status,verified_at,error_reason
```

Summary report: discovered / imported / skipped / duplicate / failed / pending-approval, by content type and media, with exact unresolved rows. Validate referential integrity, public rendering, legacy links, permissions, restoration.

**No source deletion** until every approved asset is accounted for **and** a backup is validated. Keep a verified backup of original media outside the public repo (Git history may not contain LFS object contents).

**Cutover/rollback:** known-good app + compatible DB state; never blindly roll data back over staff edits; verify headers, CDN, storage and AI limits post-cutover; archive (don't delete) the old app; remove bulk media from the active app tree only when verified and authorized.

---

## 15. Quality bar, reporting and Definition of Done

### 15.1 Targets (Target, not achieved)

| Metric | Target |
|---|---|
| Mobile LCP / INP / CLS (field p75 when available; lab reported separately) | ≤2.5 s / ≤200 ms / ≤0.1 |
| Lighthouse mobile (repeated controlled runs, representative routes) | Performance ≥90, Accessibility ≥95, SEO ≥90 |
| Initial transfer, ordinary public route, cold cache | ≤~1 MB (state exactly what's included) |
| Hero on mobile | ≲200 KB |
| Video requests before click | 0 |
| Media in Git repo (active tree) | 0 MB (after verified migration) |
| Routine notice publish | <5 min by trained staff, no developer or deploy |
| Indexed pages | Every public page; none of admin/drafts |
| Content migration | 100% of approved inventory accounted for |

Record device/viewport, network and CPU throttling, browser + tool version, cold/warm cache, run count, route, commit, deployment. Compare before/after like-for-like. Don't claim field scores you don't have. No high-volume load tests against live systems without authorization.

### 15.2 Security checklist

HTTPS; HSTS only after domain/HTTPS are right; CSP (staged rollout, compatible with Next and approved hosts), `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, frame restrictions — **verify actual deployed headers**. Parameterized queries; schema validation on every mutation; sanitized rich text; allowlisted media/redirect hosts (SSRF). CSRF protection suited to the session model; least-privilege credentials; scoped storage keys. Rate limits on login, upload, chat. Dependency lockfile + vulnerability review; Dependabot/auto-update policy agreed with owner; CI never exposes privileged secrets to untrusted PRs. Data minimization; privacy docs; no student personal data collected unnecessarily. Test normal and adversarial paths.

### 15.3 Availability and backups

Starting point to discuss (not an approved SLA): content RPO 24 h, RTO one working day. Backups: scheduled DB export + media manifest + object backup, stored encrypted in an approved location; **restore tested in isolation**; verify checksums/references. Monitor route availability, errors, publish/cache failures, storage growth, orphan uploads, Neon compute/storage, quotas, IGRIS failures/usage. Minimal structured logs; no sensitive data. Incident basics: pause uploads/AI, roll back code, restore carefully, verify.

### 15.4 SEO

Real routes; unique title/description/canonical per page generated from DB; published-only `sitemap.xml`; `robots.txt` with noindex on preview/private (auth still mandatory); per-page Open Graph images (optimized); accurate Organization/Person/Event/BreadcrumbList; stable URLs; meaningful 404; internal links between labs/faculty/events; verify live status codes and canonical origin after deploy. Search Console submission needs owner authorization and confirmed domain ownership.

### 15.5 Report format for every work package

```
Work package / branch / commit(s)
Implemented (with file paths)
Checks run: PASSED / FAILED / NOT RUN / BLOCKED + evidence
Measured numbers (tool, conditions) vs baseline
Decisions made (link ADR) and assumptions
Unfinished / risks / known limits
Needs owner approval before continuing
```

### 15.6 Definition of Done (whole project)

All of: new app live on the approved domain after owner sign-off; every approved content and media item migrated and verified; staff can complete the five §9 workflows unaided; targets in §15.1 met or exceptions documented with evidence; admin and draft content demonstrably not public; backups restored successfully at least once; IGRIS protected with a spend cap and works-or-degrades gracefully; docs (the canonical `AGENTS.md`, `README.md`, `PROJECT_STATUS.md` and `PROJECT_REFERENCE.md`) match what exists; at least two institutional admins can operate and recover the system; old site archived, not deleted.

---

## 16. Open questions — owner / department must answer (do not guess)

1. **Final domain:** college domain (e.g. `sriindu.ac.in/csit/`) or Vercel? Affects canonical, OG, redirects.
2. **Vercel plan:** Hobby is for personal/non-commercial use — is an officially adopted departmental site eligible, or does the college need a Pro/org plan?
3. **Monthly budget** for storage, DB, AI; card/billing availability (R2 and some Neon options may need a payment method).
4. **Who approves** published content (HOD/principal) and **who maintains** it day to day; two named institutional admins.
5. **Notes:** keep on Blogspot or migrate into the site? Who owns `stucsit.blogspot.com`?
6. **Official source documents** for accreditation, placement figures, student counts, faculty qualifications and corrected emails.
7. **Written consent** for staff photos, emails, phone numbers and for identifiable people in gallery media.
8. **Original-quality retention policy** (keep originals forever vs optimized only).
9. Is a **college-domain department email** available to replace the Gmail contact?
10. Approval to **hotfix the legacy site** (WP1) and to **rotate** the TokenRouter key if needed.

---

## 17. Quick start

> **Historical bootstrapping note:** this section records the original 3 December 2026 WP0 start. The project is far past WP0; current status, evidence and next actions are in `PROJECT_STATUS.md` Part I.

1. Read this file fully, then `README.md` and `PROJECT_STATUS.md` Part I.
2. Check `git status`, branch and HEAD; confirm you are not on `main`.
3. Follow the setup and verification guidance in `README.md` for an isolated/synthetic environment only.
4. Report work using §15.5. Wait for owner approval before starting the next work package.

*Neon is locked. Everything else marked Default stays default until an ADR and the owner say otherwise. When facts are missing, mark them unverified — never fabricate.*

<a id="consolidated-operating-rules"></a>

## 18. Consolidated operating rules (17 December 2026 audit — binding until owner revises)

Source: former `PROGRESS.md` §20.10, now preserved in `PROJECT_STATUS.md` Part I. These supplement §1–§17; current document locations use the four-file layout above.

1. **Source of truth:** `PROJECT_STATUS.md` Part I (the 17 December 2026 audit) is the only current status/roadmap entry point. Historical audit/AD snapshots (`PROJECT_REFERENCE.md`, `PROJECT_STATUS.md` Part II) are dated evidence, not current status. Do not create additional planning/handover/status Markdown files without owner approval; update the canonical documents.
2. **Changes require approval:** do not commit, push, open PRs, deploy, change billing, rotate secrets, alter DNS, delete/move/rename docs or files, or run database/application writes without explicit owner approval and an approved work package.
3. **Protect the working tree:** never reset, stash, overwrite or discard uncommitted changes; inspect before editing; commit only owner-approved coherent slices.
4. **Never touch operational data:** do not run seeds, migrations, integration/e2e tests or scripts with write side effects against operational Neon (`main`) or shared object storage unless a work package explicitly authorises a backed-up, transactional operation. Always verify the target environment first; use an isolated Neon branch/scratch DB and separate bucket.
5. **Secrets:** never print, log, commit, screenshot or paste secrets/env values; `.env.example` stays placeholders; report masked identifiers only.
6. **Evidence discipline:** claim PASS only with command/output/route/date/commit and scope; distinguish implementation, verification and deployment; do not cite stale docs or plan text as proof; re-run affected checks after changes.
7. **Institutional integrity:** never invent faculty, stats, accreditation, placements, emails, documents, consent or testimonials. Unverified data stays draft/unpublished; escalate content questions to the owner. Do not auto-correct email domains.
8. **Preserve architecture and approved decisions:** Neon, Next.js App Router + strict TypeScript, Payload, Tailwind, modular monolith, no Express/Redis/Docker/microservices, invite-only staff accounts, media out of Git/Postgres end-state. Any change to locked/default decisions needs recorded owner approval + ADR; no new paid service or dependency without stated need and owner approval.
9. **Legacy media:** never delete `legacy/Assets` or LFS objects, never rewrite history/force-push/filter-repo; keep originals until verified backup + approved migration/cutover. `prepare-deploy.mjs` mutates tracked generated views — be aware and do not revert generated changes blindly.
10. **Security/incident priority:** any work must first ensure operational fixtures/synthetic records are not exposed when sharing previews; do not repeat the root cause (tests/seeds on `main`). Treat upload/reference/audit gaps as release-blocking until the owner decides scope.
11. **Expected command discipline (when authorised, with pinned Node 22.23.5):** `npm run check:node` → `lint` → `format:check` → `typecheck` → `test` (isolated DB) → `build` → `verify:prod` in enforced preview/production mode → `verify:runtime` / `verify:invalidation` / `verify:content` → E2E/staff/Lighthouse → backup/restore rehearsal. Never run destructive steps without explicit approval.
12. **Status updates:** after each approved work package, update only the relevant sections of `PROJECT_STATUS.md` Part I (status/evidence/roadmap) and preserve superseded decisions in its Decision Ledger/history; do not create parallel status logs. Report in the §15.5 format (work package/branch/commits, implemented paths, checks with PASSED/FAILED/NOT RUN/BLOCKED, measured numbers vs baseline, decisions/assumptions, risks, approval needed next).
