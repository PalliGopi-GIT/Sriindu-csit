# Feature inventory — Sri Indu CSIT department platform

**Audit date:** 7 December 2026  
**Branch / commit:** `upgrade/v2` / `17d5dba`  
**Purpose:** a complete, evidence-backed classification of every delivered feature. No percentage estimates. Each item carries exactly one status and a short justification.

**Classification key**

| Status | Meaning |
| --- | --- |
| **VERIFIED** | Exercised end-to-end against the running product at this commit, with a test, probe, screenshot or captured output. |
| **IMPLEMENTED** | Code, schema and wiring exist and pass build/type/lint, but the specific end-to-end path was not exercised in this audit (often because only synthetic data exists). |
| **PARTIAL** | Delivered but with a material gap: a switch is off, a public page ignores the data, a flow is one-directional, or only part of the requirement is met. |
| **MISSING** | Not built. |
| **BLOCKED** | Built but cannot be used or validated without an owner decision, credential, service or authorization. |

**Evidence shortcuts**

- `PE` — [`final-evidence/`](final-evidence/) JSON and captured outputs
- `SS` — [`final-evidence/screenshots/`](final-evidence/screenshots/)
- `WP7` — [`wp7-parity-verification.md`](wp7-parity-verification.md)
- `FC` — [`FINAL-COMPREHENSIVE-AUDIT.md`](FINAL-COMPREHENSIVE-AUDIT.md)
- `ADMIN` — [`ADMIN-PORTAL-AUDIT.md`](ADMIN-PORTAL-AUDIT.md)

---

## 1. Public routes

### 1.1 Core and departmental pages

| Route | Status | Evidence / justification |
| --- | --- | --- |
| `/` | **PARTIAL** | VERIFIED render and parity (PE `parity-wp7/summary.json`; WP7). Not CMS-driven: home news rotator is static, `usePublishedNews=false`. Heavy legacy media (PE `page-weight.json`): 6,487 KiB images, 2,641 KiB eager hero, no `srcset`/dimensions. Two H1s. No JSON-LD. Hero has no keyboard/touch pause. |
| `/objectives` | **VERIFIED** | Legacy parity capture byte-identical; static content renders; axe scan 0 serious/critical. |
| `/about` | **VERIFIED** | 307 redirect to `/objectives`; HTTP probe expected 200 after redirect. |
| `/academics` | **PARTIAL** | 307 → `/objectives`. Works, but the destination is not an academics hub; semantically wrong. |
| `/academics/calendar` | **VERIFIED** | Legacy parity; external Drive/college links preserved. Not in sitemap when indexing is enabled. |
| `/faculty` | **PARTIAL** | Renders and parity passes, but `usePublishedFaculty=false`: the directory is static legacy markup, not the published `faculty` collection. Two H1s. Unverified emails mixed domains. |
| `/faculty/[slug]` | **IMPLEMENTED** | Reads published `faculty` with `overrideAccess:false`; Person + BreadcrumbList JSON-LD; only a synthetic profile exists. Full faculty-review path not exercised. |
| `/faculty/technical-staff` | **PARTIAL** | Static legacy staff markup; `usePublishedStaff=false`. |
| `/faculty/publications` | **MISSING** | Legacy placeholder; 307 → `/`. No publications module. |
| `/infrastructure` | **VERIFIED** | 307 → `/infrastructure/laboratories`. |
| `/infrastructure/laboratories` | **VERIFIED** | Legacy parity byte-identical. |
| `/infrastructure/classrooms` | **VERIFIED** | Legacy parity byte-identical. |
| `/infrastructure/library` | **VERIFIED** | Legacy parity byte-identical. |
| `/infrastructure/seminar-hall` | **VERIFIED** | Legacy parity byte-identical. |
| `/infrastructure/[slug]` | **IMPLEMENTED** | Reads published `facilities`; Place JSON-LD; one synthetic facility. Four static infrastructure pages remain the primary experience. |
| `/placements` | **PARTIAL** | Static legacy view; does **not** call `getPublishedPlacementReports`. Unverified "92%", "20 LPA", "720+" claims remain. |
| `/placement-guide` | **VERIFIED** | Legacy parity byte-identical. Omitted from sitemap when indexing enabled. |
| `/resources` | **PARTIAL** | Static legacy notes view; `usePublishedResources=false`; no `/resources/[slug]` detail route. |
| `/events` | **IMPLEMENTED** | DB-backed published list; only a synthetic event; no legacy fallback when empty. |
| `/events/[slug]` | **IMPLEMENTED** | Published-only detail with Event + BreadcrumbList JSON-LD; synthetic record. |
| `/gallery` | **PARTIAL** | Legacy four-card grid + DB albums only when `listOnCampusGallery=true`. Synthetic album is public by direct URL but absent from grid. 7,451 KiB images, 3 raw MP4s. |
| `/gallery/[slug]` | **IMPLEMENTED** | Published-only album detail; synthetic album with 2 images, 0 videos; ImageGallery JSON-LD; poster/play gate for CMS videos. |
| `/achievements` | **IMPLEMENTED** | Published + verified list; one synthetic achievement. |
| `/announcements` | **IMPLEMENTED** | Published/unexpired list. Works end-to-end, but the four visible records are synthetic/probe data. |
| `/announcements/[slug]` | **IMPLEMENTED** | Published-only detail; expiry enforced; synthetic content. |
| `/contact` | **VERIFIED** | Legacy parity except approved Staff Login line (+63 px, all viewports). Gmail contact and mixed email domains remain unverified. |
| `/igris` | **BLOCKED** | UI renders and explains the disabled state; no provider key, `IGRIS_ENABLED=false`. |
| `/search` | **IMPLEMENTED** | PostgreSQL `LIKE` search over published collections; works against synthetic corpus; no ranking, no full-text index yet. |
| `/privacy` | **VERIFIED** | Static policy renders; not in sitemap. |
| `/accessibility` | **VERIFIED** | Static policy renders; not in sitemap. |
| `/pages/[slug]` | **IMPLEMENTED** | Published `pages`; one synthetic page; not linked from navigation; WebPage/WebSite JSON-LD. |
| `/sitemap.xml` | **PARTIAL** | Generated, but 0 URLs while indexing is off; when enabled it includes redirecting routes and omits several real ones (FC §4.3). |
| `/robots.txt` | **VERIFIED** | Correctly `Disallow: /` while indexing is disabled. |
| 404 (`not-found`) | **VERIFIED** | Unknown routes return a meaningful 404 with one H1. |
| Legacy hash map | **VERIFIED** | `LegacyHashRedirect` allowlist covers all 15 legacy views; `faculty-publications` maps to `/faculty/publications` → `/`. Interaction parity 51/51 (WP7). |

### 1.2 Original 15 legacy views — parity matrix

| # | Legacy view | New route | Parity | Status |
| --- | --- | --- | --- | --- |
| 1 | `#/` home | `/` | Byte-identical | **VERIFIED** (parity) / **PARTIAL** (performance, CMS) |
| 2 | `#/objectives` | `/objectives` | Byte-identical | **VERIFIED** |
| 3 | `#/academic-calendar` | `/academics/calendar` | Byte-identical | **VERIFIED** |
| 4 | `#/faculty` | `/faculty` | Byte-identical | **VERIFIED** (parity) / **PARTIAL** (CMS wiring) |
| 5 | `#/technical-staff` | `/faculty/technical-staff` | Byte-identical | **VERIFIED** (parity) / **PARTIAL** (CMS wiring) |
| 6 | `#/laboratories` | `/infrastructure/laboratories` | Byte-identical | **VERIFIED** |
| 7 | `#/classrooms` | `/infrastructure/classrooms` | Byte-identical | **VERIFIED** |
| 8 | `#/library` | `/infrastructure/library` | Byte-identical | **VERIFIED** |
| 9 | `#/seminar-hall` | `/infrastructure/seminar-hall` | Byte-identical | **VERIFIED** |
| 10 | `#/placements` | `/placements` | Byte-identical | **VERIFIED** (parity) / **PARTIAL** (data source) |
| 11 | `#/placement-guide` | `/placement-guide` | Byte-identical | **VERIFIED** |
| 12 | `#/notes` | `/resources` | Byte-identical | **VERIFIED** (parity) / **PARTIAL** (CMS wiring) |
| 13 | `#/gallery` | `/gallery` | Byte-identical | **VERIFIED** (parity) / **PARTIAL** (archive UX) |
| 14 | `#/igris` | `/igris` | Byte-identical | **VERIFIED** (parity) / **BLOCKED** (assistant) |
| 15 | `#/contact` | `/contact` | +63 px (Staff Login) | **VERIFIED** |
| — | `#/faculty-publications` | `/faculty/publications` → `/` | Placeholder removed | **MISSING** (no module) |

**Parity totals:** 45 comparisons; 42 byte-identical; 3 contact deltas from the approved Staff Login line; max mean pixel delta 25.01; 0 `upgradedProblems`. Interaction parity 51/51 (PE `parity-wp7/summary.json`, WP7).

---

## 2. Public behaviours

| Feature | Status | Evidence / justification |
| --- | --- | --- |
| Server-rendered content | **VERIFIED** | Pages return meaningful HTML without client JS; WP4 JS-disabled check and route probes. |
| Header/nav/skip link | **VERIFIED** | Keyboard skip link, focusable main target, visible focus; axe 0 serious/critical across 14 routes. |
| Legacy hero carousel | **PARTIAL** | Auto-advance every 5 s, prev/next buttons; no keyboard/touch pause; `prefers-reduced-motion` disables CSS transitions but not the JS timer. WCAG 2.2.2 risk. |
| News rotator | **PARTIAL** | Legacy static notices; not connected to `announcements`. |
| Gallery filters | **VERIFIED** | All/Cultural/Technical/Workshop filters work; interaction parity matched. |
| Gallery legacy videos | **PARTIAL** | Play in browser; raw MP4, no poster/preload; 21.7 MB largest; no captions. New CMS videos use poster/play gate. |
| Search | **IMPLEMENTED** | LIKE search over published rows; works but no ranking/full-text; synthetic corpus only. |
| IGRIS composer UI | **VERIFIED** (UI) / **BLOCKED** (service) | Composer, escaping, streaming UI preserved; endpoint returns 503 while disabled. |
| Contact Staff Login link | **VERIFIED** | Renders, keyboard reachable, axe-clean; the only approved public visual delta. |
| Back-to-top | **VERIFIED** | Interaction parity matched. |
| Responsive layout | **VERIFIED** | Parity at desktop/tablet/mobile viewports; axe at mobile width. |
| Reduced motion | **PARTIAL** | CSS transitions disabled; carousel JS timer unaffected. |
| Public API read scoping | **VERIFIED** | 15 collections return 200 published/synthetic rows anonymously; `users` and `audit-logs` 403. |

---

## 3. Admin portal

### 3.1 Authentication and accounts

| Feature | Status | Evidence / justification |
| --- | --- | --- |
| Staff login | **VERIFIED** | Desktop/mobile; invalid credentials; empty submit (SS 03–05; ADMIN §3). |
| Session cookie | **VERIFIED** | `payload-token`, HttpOnly, SameSite=Lax, 8-hour expiry (PE `http-probe.json`). |
| Logout | **PARTIAL** | Clears cookie; JWT remains valid if replayed until expiry (AUD-22). |
| Password recovery | **BLOCKED** | `/admin/forgot` shows generic “Email Sent”; no email adapter; reset link console-only (AUD-21; SS 48–49). |
| Invite-only accounts | **VERIFIED** | Admin creates accounts; anonymous signup 403 (PE `auth-boundary.json`). |
| Role assignment | **VERIFIED** | Four roles; server-side predicates (`src/lib/roles.ts`). |
| Disable account | **VERIFIED** | Login 403; existing token loses `/api/users/me`, protected create, `/admin` (PE `auth-boundary.json`). |
| Lockout | **VERIFIED** | 5 failures → 401; 6th and correct-while-locked → 401 lockout message; 10-minute lock. |
| Unlock procedure | **MISSING** | No UI/runbook; wait-or-reset only (AUD-29). |
| MFA | **MISSING** | No second factor (AUD-23). |
| Forced first-login password change | **MISSING** | Admin sets initial password; no forced change. |
| Login/role-change audit | **MISSING** | Audit covers workflow transitions only (AUD-27). |

### 3.2 Dashboards and navigation

| Feature | Status | Evidence / justification |
| --- | --- | --- |
| Four role dashboards | **VERIFIED** | SS 10-admin / 10-publisher / 10-editor / 10-faculty. |
| Mobile dashboard | **VERIFIED** | 390 px; overlay menu; no overflow (SS 43). |
| Role-scoped sidebar | **MISSING** | Every active role sees every collection/global (AUD-20). |
| Pending-review queue | **MISSING** | Publisher must open each collection (AUD-26). |
| Dashboard quick actions/counts | **MISSING** | Default Payload dashboard only (AUD-31). |
| Review notifications | **MISSING** | No email/in-app notification; no email adapter. |

### 3.3 Workflow

| Feature | Status | Evidence / justification |
| --- | --- | --- |
| Draft → review → publish → archive | **VERIFIED** | Exercised for announcements and gallery albums; server hook `enforceWorkflow`; state machine `src/lib/workflow.ts`. |
| Return for changes with reason | **VERIFIED** | Reason required; reviewer note displayed; `WorkflowActions.tsx`. |
| Unpublish/restore | **VERIFIED** | Published → draft, archived → draft; confirmations. |
| Staff preview | **VERIFIED** | `/preview/[collection]/[id]`; anonymous 307; banner; noindex (SS 34). |
| Publication media gate | **VERIFIED** | Refuses unapproved/private referenced media (400 with media ID). |
| Verification gate | **IMPLEMENTED** | Faculty/staff/achievement/placement require `verified`; hook present; no browser E2E for each gate. |
| Concurrent-edit conflict handling | **PARTIAL** | Payload versions/locks exist; no explicit stale-version UI or test found. |
| Scheduled publishing | **PARTIAL** | `publishedAt`/`expiresAt` are query gates; no scheduler UI/preview of future state. |
| Compare draft vs published | **MISSING** | Staff preview shows draft only. |
| Audit of workflow transitions | **VERIFIED** | 547 entries; role-scoped; append-only API. |

### 3.4 Collections — admin capability

| Collection | Create | Edit | Publish | Delete | Status | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Users | Admin | Admin/self | n/a | Admin | **VERIFIED** | Lockout/disable verified; no MFA/invite email. |
| Media | Staff | Owner/publisher | Publisher fields | Admin | **VERIFIED** (workflow) / **PARTIAL** (delivery) | No bulk approval, no malware scan, `no-store` delivery. |
| Announcements | Admin/publisher/editor | Owner/publisher | Publisher/admin | Admin | **VERIFIED** | Synthetic public content only. |
| Events | Admin/publisher/editor | Owner/publisher | Publisher/admin | Admin | **IMPLEMENTED** | One synthetic event. |
| Achievements | Admin/publisher/editor | Owner/publisher | Publisher/admin | Admin | **IMPLEMENTED** | Requires verified. |
| Pages | Admin/publisher/editor | Owner/publisher | Publisher/admin | Admin | **IMPLEMENTED** | Not in nav. |
| Academic Years | Publisher/admin | Publisher/admin | n/a | Admin | **IMPLEMENTED** | Reference data. |
| Programs | Publisher/admin | Publisher/admin | n/a | Admin | **IMPLEMENTED** | Reference data. |
| Regulations | Publisher/admin | Publisher/admin | n/a | Admin | **IMPLEMENTED** | Reference data. |
| Subjects | Publisher/admin | Publisher/admin | n/a | Admin | **IMPLEMENTED** | Reference data. |
| Resources | Admin/publisher/editor | Owner/publisher | Publisher/admin | Admin | **PARTIAL** | Public page ignores collection. |
| Faculty | Admin/publisher/editor | Owner/publisher/faculty own | Publisher/admin | Admin | **PARTIAL** | Self-service path unverified (AUD-25). |
| Staff | Publisher/admin | Publisher/admin | Publisher/admin | Admin | **IMPLEMENTED** | Public page static. |
| Gallery Albums | Admin/publisher/editor | Owner/publisher | Publisher/admin | Admin | **VERIFIED** | Full workflow + preview + archive. |
| Facilities | Admin/publisher/editor | Owner/publisher | Publisher/admin | Admin | **IMPLEMENTED** | Four static pages remain primary. |
| Companies | Publisher/admin | Publisher/admin | n/a | Admin | **IMPLEMENTED** | Not surfaced publicly. |
| Placement Reports | Publisher/admin | Publisher/admin | Publisher/admin | Admin | **PARTIAL** | `/placements` ignores it. |
| Audit Logs | System | No | n/a | No | **VERIFIED** | Append-only; workflow-only coverage. |
| Site Settings (global) | n/a | Admin | n/a | n/a | **PARTIAL** | `canonicalBaseUrl` unused; switches off; contact fields unset. |

### 3.5 Permissions — negative tests

| Probe | Result | Status |
| --- | --- | --- |
| Editor creates album | 201, draft | **VERIFIED** |
| Editor publishes album | 403 | **VERIFIED** |
| Editor archives album | 403 | **VERIFIED** |
| Editor deletes album | 403 | **VERIFIED** |
| Faculty creates album | 403 | **VERIFIED** |
| Anonymous signup | 403 | **VERIFIED** |
| Faculty reads announcements | 4 published, no drafts | **VERIFIED** |
| Anonymous reads announcements | 4 published, no drafts | **VERIFIED** |
| Admin reads announcements | 27 drafts + 5 published versions | **VERIFIED** |
| Faculty reads users | Own record only | **VERIFIED** |
| Disabled token `/api/users/me` | 403 | **VERIFIED** |
| Disabled token protected create | 403 | **VERIFIED** |
| Disabled token `/admin` | 307 | **VERIFIED** |
| Editor reads audit | Own 117 entries | **VERIFIED** |
| Publisher reads audit | All 547 entries | **VERIFIED** |

---

## 4. Data, schema and migrations

| Item | Status | Evidence / justification |
| --- | --- | --- |
| Neon PostgreSQL | **VERIFIED** | PostgreSQL 17.12; pooled runtime / direct migration split documented. |
| 51 public tables | **VERIFIED** | PE `database-inventory.json`. |
| 10 applied migrations | **VERIFIED** | `payload_migrations`; from-empty replay passed. |
| 691 columns / 163 constraints / 427 indexes | **VERIFIED** | PE `database-inventory.json`. |
| Unique scoped slugs | **VERIFIED** | Collection configs; duplicate-slug probes in integration tests. |
| `legacySourceId` idempotency key | **VERIFIED** | Unique, read-only; used by importer. |
| Foreign keys with delete rules | **VERIFIED** | Schema inventory; referenced-media delete guard 409. |
| Workflow/version tables | **VERIFIED** | `_*_v` tables; 20-version cap. |
| Audit log append-only | **VERIFIED** | 547 rows; create/update/delete denied. |
| IGRIS counters/leases | **VERIFIED** | `igris_usage`, `igris_leases`; atomic upserts in tests. |
| Upload rate table | **VERIFIED** | `upload_limits`; 30/min/staff enforced. |
| Restore rehearsal | **VERIFIED** | Throwaway cluster; draft stayed draft; media SHA-256 matched; 2,523 ms. |
| Real content import | **BLOCKED** | Dry-run manifest only; no authorization. |
| Concurrency/conflict test | **PARTIAL** | Locks/versions exist; no dedicated stale-edit test. |

---

## 5. Media and storage

| Feature | Status | Evidence / justification |
| --- | --- | --- |
| Staff-only upload | **VERIFIED** | Anonymous upload refused; staff session required. |
| MIME/signature detection | **VERIFIED** | MP4 `ftyp` brand; image type sniffing; unit tests. |
| Private-by-default upload | **VERIFIED** | New media private/unapproved. |
| Image variants | **VERIFIED** | sharp: thumbnail 400×400, card 800, hero 1600; checksum/dimensions stored. |
| EXIF/GPS stripping | **VERIFIED** | sharp re-encode; unit test. |
| Size/type limits | **VERIFIED** | 5 MB image/PDF, 25 MB video, 50 MP, allowed MIME list (SS 35/47). |
| Upload rate limit | **VERIFIED** | 30/minute/staff; atomic counter. |
| Consent/visibility fields | **VERIFIED** | Publisher-only; `approvedAt`/`approvedBy` set by hook. |
| Video poster/captions gate | **VERIFIED** | Publication refused without approved poster + captions note; 25/25 video checks. |
| Poster/play-only video delivery | **VERIFIED** | No `<video>` until play; zero bytes before click for CMS media. |
| Referenced-media delete guard | **VERIFIED** | 409 with reference check. |
| Signed staff download | **VERIFIED** | 60-second signed URL; storage round-trip test. |
| S3-compatible bucket | **VERIFIED** | `csit-media` reachable; 18 objects / 13,455 bytes. |
| Public CDN caching | **MISSING** | Public media `private, no-store` + `noindex` (AUD-32). |
| Bulk media approval | **MISSING** | One edit per asset (AUD-28). |
| Malware/document scanning | **MISSING** | Policy undefined (AUD-34). |
| Real media migration | **BLOCKED** | Only synthetic objects; no import authorization. |
| Object-store backup/restore | **BLOCKED** | Procedure documented; no destination/schedule; no full restore test. |
| Legacy media out of active tree | **MISSING** | `legacy/Assets` + untracked `public/Assets`, 51.42 MB each (AUD-11). |
| Legacy responsive images | **MISSING** | 0 `srcset`, 0 `width`/`height` on home; raw PNG/JPEG. |
| Image optimizer for legacy assets | **MISSING** | `localPatterns` excludes `/Assets/**` (AUD-14). |
| Duplicate detection by checksum | **PARTIAL** | Checksum stored; no UI/report. |

---

## 6. IGRIS study assistant

| Feature | Status | Evidence / justification |
| --- | --- | --- |
| Endpoint compatibility | **VERIFIED** | `/api/chat/stream` and `/api/study/chat` preserved; streaming handler. |
| Disabled fallback | **VERIFIED** | 503 with friendly JSON; both routes; site usable. |
| Origin check | **VERIFIED** | Wrong origin 403. |
| Content-type check | **VERIFIED** | Wrong type 415. |
| Body/message limits | **VERIFIED** | Oversized 413; empty 400. |
| Method restriction | **VERIFIED** | GET 405. |
| HMAC client fingerprint | **VERIFIED** | Code + integration tests. |
| Atomic usage counters | **VERIFIED** | Postgres upserts; budget tests. |
| Token/day/month budgets | **VERIFIED** | Local implementation; provider spend cap unverified. |
| Concurrency leases | **VERIFIED** | `igris_leases`; integration tests. |
| Timeouts/output caps | **VERIFIED** | Handler config; unit tests. |
| HTML escaping | **VERIFIED** | User/model text escaped; markdown formatter escapes first; JSON-LD escapes `<`. |
| No transcript storage | **VERIFIED** | Aggregate counters only. |
| Live provider answers | **BLOCKED** | No `TOKENROUTER_API_KEY`; disabled. |
| Provider fallback/429 handling | **BLOCKED** | No live provider. |
| Approved corpus/retrieval | **MISSING** | Phase B not started. |
| Citations/source chips | **MISSING** | UI sources area empty. |
| Grounding evaluation | **MISSING** | No evaluation set. |
| Spend cap with real provider | **BLOCKED** | Not validated against provider. |

---

## 7. Security

| Control | Status | Evidence / justification |
| --- | --- | --- |
| Server-side authorization | **VERIFIED** | Negative probes above; access rules in `src/access`. |
| Field-level access | **VERIFIED** | `createdBy`, verification, email consent, media consent, faculty `user` link. |
| Draft isolation | **VERIFIED** | Published-only public projections; staff preview gated. |
| Disabled-account denial | **VERIFIED** | Immediate loss of protected access. |
| Lockout | **VERIFIED** | 5 attempts / 10 minutes. |
| Session cookie flags | **VERIFIED** | HttpOnly, SameSite=Lax, 8 h. |
| Token revocation on logout | **MISSING** | Replay valid until expiry (AUD-22). |
| Security headers | **VERIFIED** | CSP baseline, nosniff, Referrer-Policy, X-Frame-Options DENY, Permissions-Policy. |
| Full CSP (`default-src`/`script-src`) | **MISSING** | Baseline only (AUD-38). |
| HSTS | **MISSING** | Correctly deferred until domain/HTTPS (AUD-38). |
| Private response caching | **VERIFIED** | Admin/preview/API `private, no-store`, `X-Robots-Tag`. |
| Public response caching | **MISSING** | All public pages `no-store` (AUD-10). |
| `noindex` on admin/preview/API | **VERIFIED** | Headers + meta. |
| Invite-only signup | **VERIFIED** | Anonymous signup 403. |
| Secrets hygiene | **VERIFIED** | `.env` ignored; no tracked values; key absent. |
| Dependency audit | **PARTIAL** | 0 high/critical; 10 moderate (5 production) (AUD-39). |
| Login rate limit / bot challenge | **MISSING** | Per-account lockout only (AUD-40). |
| MFA | **MISSING** | AUD-23. |
| Malware scanning | **MISSING** | AUD-34. |
| CSRF posture | **VERIFIED** | SameSite=Lax cookie + Payload token handling; no custom cookie auth. |
| SSRF/remote-host allowlist | **VERIFIED** | Narrow remote image patterns; signed storage URLs. |
| Rich-text sanitization | **VERIFIED** | Payload rich text; single `dangerouslySetInnerHTML` is escaped JSON-LD. |
| WAF/CDN platform controls | **BLOCKED** | Vercel defaults undocumented; deployment not performed. |

---

## 8. SEO, accessibility, performance

### 8.1 SEO

| Feature | Status | Evidence / justification |
| --- | --- | --- |
| Real crawlable routes | **VERIFIED** | Every legacy hash view has a path; 404 works. |
| Unique title/description | **VERIFIED** | Per-route metadata; canonical origin localhost. |
| Canonical origin from config | **PARTIAL** | `NEXT_PUBLIC_SITE_URL` only; `canonicalBaseUrl` unused (AUD-16). |
| robots.txt | **VERIFIED** | Correct `Disallow: /` while indexing off. |
| Sitemap | **PARTIAL** | 0 URLs while off; wrong route list when on (AUD-15). |
| `noindex` on preview/admin | **VERIFIED** | Headers/meta. |
| Public indexing | **BLOCKED** | `ALLOW_INDEXING=false`; owner/domain gate. |
| JSON-LD | **PARTIAL** | Detail routes only; none on home/list; no sitewide Organization/WebSite. |
| One H1 per page | **MISSING** | Every public page has two H1s (AUD-18). |
| Open Graph/Twitter | **PARTIAL** | Faculty/event detail only; no OG images (AUD-19). |
| Meaningful 404 | **VERIFIED** | One H1, real page. |
| Legacy hash continuity | **VERIFIED** | Allowlisted map; all 15 views. |

### 8.2 Accessibility

| Feature | Status | Evidence / justification |
| --- | --- | --- |
| Automated axe scans | **VERIFIED** | 14 routes, 0 serious/critical. |
| Skip link/focus/main | **VERIFIED** | Keyboard skip link; focusable main; visible focus. |
| Contrast fixes | **VERIFIED** | Six legacy contrast issues corrected. |
| Scrollable-region fix | **VERIFIED** | Objectives region made keyboard-scrollable. |
| Accessible names | **VERIFIED** | Brand link fixed. |
| Touch targets ≥44 px | **IMPLEMENTED** | Responsive shell; not independently measured on every control. |
| Reduced motion | **PARTIAL** | CSS only; carousel timer unaffected. |
| Carousel pause control | **MISSING** | Hover-only legacy behaviour (AUD-48). |
| Video captions/transcripts | **PARTIAL** | CMS video gate; three legacy videos uncaptained (AUD-49). |
| Manual screen-reader pass | **MISSING** | Not performed (AUD-47). |
| Admin accessibility | **PARTIAL** | Default Payload components; not in axe set; no manual pass. |

### 8.3 Performance

| Feature | Status | Evidence / justification |
| --- | --- | --- |
| Current production-build Lighthouse | **MISSING** | Not run after 6 December restoration (AUD-13). |
| WP4 Lighthouse scores | **PARTIAL** | Historical only; predate restored markup; must not be cited as current. |
| Hero ≤200 KB mobile | **MISSING** | 2,641 KiB eager PNG. |
| Initial transfer ≤1 MB | **MISSING** | Home 10,565 KiB dev total / 6,487 KiB images. |
| Responsive images | **MISSING** | 0 `srcset`, 0 dimensions on home. |
| Lazy loading discipline | **PARTIAL** | 6/9 lazy; hero eager correctly, but oversized. |
| Public page caching/ISR | **MISSING** | `force-dynamic` + `no-store` on all key routes. |
| Revalidation hooks | **IMPLEMENTED** | `revalidatePath` called; no cached entry to act on. |
| CDN for media | **MISSING** | Public media `no-store`. |
| Video bytes before click | **VERIFIED** (CMS) / **PARTIAL** (legacy) | CMS poster gate verified; legacy raw MP4s. |
| Image dimensions/CLS | **MISSING** | No width/height; CLS risk. |

---

## 9. Testing, CI and operations

| Item | Status | Evidence / justification |
| --- | --- | --- |
| Vitest | **VERIFIED** | 138/138, 19 files, 229.60 s (PE `vitest-final.txt`). |
| Playwright | **VERIFIED** | 44/44; final run passed. |
| axe E2E | **VERIFIED** | 14 route scans, 0 serious/critical. |
| Auth suite | **VERIFIED** | 35/35. |
| Video suite | **VERIFIED** | 25/25. |
| Visual parity | **VERIFIED** | 45 comparisons (42 identical, 3 approved). |
| Interaction parity | **VERIFIED** | 51/51. |
| TypeScript | **VERIFIED** | `tsc --noEmit` exit 0. |
| ESLint | **VERIFIED** | `eslint .` exit 0. |
| Production build | **VERIFIED** | Local build passed. |
| CI workflow definition | **VERIFIED** | `.github/workflows/wp2.yml`: Postgres 17, migrate twice, seed, lint, format, typecheck, tests, build, Playwright, link check, Lighthouse. |
| Hosted CI run | **BLOCKED** | Branch not pushed (AUD-45). |
| Hosted Lighthouse/link check | **BLOCKED** | Same. |
| Migration replay | **VERIFIED** | From empty passed. |
| Restore rehearsal | **VERIFIED** | 2,523 ms; DB + one media object. |
| Backup schedule/destination | **MISSING** | Procedure only (AUD-43). |
| Monitoring/alerting/RUM | **MISSING** | None (AUD-44). |
| Runbooks | **VERIFIED** | Publishing, gallery, backup/restore, handover, IGRIS. |
| Staff training/handover acceptance | **MISSING** | No named staff or acceptance session. |
| README/architecture accuracy | **PARTIAL** | Stale test counts/status/Lighthouse (AUD-50). |

---

## 10. Content governance

| Item | Status | Evidence / justification |
| --- | --- | --- |
| CMS as source for notices | **VERIFIED** | `/announcements` reads published rows. |
| CMS as source for home news | **MISSING** | Static rotator; switch off. |
| CMS as source for faculty directory | **MISSING** | Static list; switch off. |
| CMS as source for technical staff | **MISSING** | Static list; switch off. |
| CMS as source for resources | **MISSING** | Static list; switch off; no detail route. |
| CMS as source for placements | **MISSING** | Page ignores `placement-reports`. |
| CMS as source for gallery | **PARTIAL** | DB albums only when `listOnCampusGallery=true`; legacy grid remains. |
| Synthetic public records removed | **MISSING** | Probe/synthetic notices, event, achievement, faculty, facility, album, page are public (AUD-02). |
| Placement stats verified | **MISSING** | "92%", "20 LPA", "720+" unsourced (AUD-04). |
| Accreditation verified | **MISSING** | NAAC/NBA/Autonomous without scope/validity (AUD-06). |
| Email domains confirmed | **MISSING** | `srindu.edu.in` vs `sriindu.ac.in`; Gmail contact (AUD-05). |
| Faculty qualifications verified | **MISSING** | Legacy copy only. |
| Media consent recorded | **PARTIAL** | CMS fields exist; legacy media has no consent record. |
| Real content import | **BLOCKED** | Dry-run only. |

---

## 11. Status roll-up

A precise grand total is not meaningful because several rows legitimately carry two statuses — for example, a legacy view can be VERIFIED for visual parity and PARTIAL for CMS wiring. The inventory therefore avoids a single completion percentage. The distribution is qualitative:

| Status | Where it concentrates |
| --- | --- |
| **VERIFIED** | Authentication and role enforcement, publishing workflow, gallery album lifecycle, media controls, schema/migrations, restore rehearsal, test suites, visual/interaction parity, security headers, draft isolation |
| **IMPLEMENTED** | DB-backed list/detail routes, reference collections, metadata, revalidation hooks, search, pages module |
| **PARTIAL** | Static content pages, public caching, SEO, accessibility items, audit coverage, faculty self-service, gallery archive, generated assets deployment, dependency risk |
| **MISSING** | Email recovery and notifications, MFA, bulk media approval, CDN, responsive images, monitoring, backup schedule, content verification, one H1 per page, hero pause |
| **BLOCKED** | IGRIS live answers, indexing, hosted CI, real import, real media migration, WAF/provider validation, performance field data |

**Reading the roll-up:** the platform capabilities are overwhelmingly VERIFIED; the launch gaps cluster in content, performance/caching, production operations and a handful of admin usability/security hardening items. A strong VERIFIED surface does not mean launch-ready; see [`PRODUCTION-READINESS.md`](PRODUCTION-READINESS.md).

---

## 12. What is genuinely not built

For clarity, these are not “partial” — they do not exist at this commit:

- Transactional email (password reset, review notifications, contact form delivery).
- MFA and server-side session revocation.
- A pending-review queue or dashboard worklist.
- Bulk media approval and bulk metadata editing.
- CDN delivery and cache headers for public media.
- Responsive image generation for the legacy `/Assets` payload.
- Public page caching/ISR.
- Full-text search ranking (current search is `LIKE`).
- Resources detail pages and a publications module.
- Placement data on the public page.
- A browsable, year-grouped memories archive (only four legacy cards plus one unlisted synthetic album).
- Real content/media migration.
- Approved backup destination/schedule and full object-store restore.
- Monitoring, alerting, RUM and incident paging.
- Manual assistive-technology verification.
- A department-approved privacy/accessibility policy review (static pages exist; approval is not recorded).

---

**Inventory verdict:** the engineering surface is broad and real. The unbuilt surface is concentrated exactly where a public launch is won or lost — content truth, media weight, caching, recovery and operations.
