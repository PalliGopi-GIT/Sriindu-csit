# Production readiness — Sri Indu CSIT department platform

**Assessment date:** 7 December 2026  
**Branch / commit:** `upgrade/v2` / `17d5dba`  
**Decision:** **NO-GO for public production and indexing.** Preview/staging only.  
**Companion reports:** [`FINAL-COMPREHENSIVE-AUDIT.md`](FINAL-COMPREHENSIVE-AUDIT.md), [`ADMIN-PORTAL-AUDIT.md`](ADMIN-PORTAL-AUDIT.md), [`FEATURE-INVENTORY.md`](FEATURE-INVENTORY.md), [`ADMIN-USER-GUIDE.md`](ADMIN-USER-GUIDE.md)

---

## 1. Verdict

The platform is a credible, tested foundation. It is not a production-ready public department website, for five concrete reasons:

1. **Performance is not fixed.** The restored public pages still ship the legacy media payload: a 2,641 KiB eager hero PNG, 6,487 KiB of images on the home page, 7,451 KiB on the gallery, no `srcset`, no `width`/`height`. No current production-build Lighthouse run exists; the WP4 scores predate the 6 December restoration and must not be cited.
2. **Content is not the department’s.** The database contains synthetic and probe records, some publicly visible. No approved real content or media has been imported.
3. **The CMS is not the source of truth for the main pages.** Home news, faculty, technical staff, resources and placements still render static legacy markup; four Site Settings switches are off and `/placements` ignores its collection.
4. **Public pages are not cached.** Key routes are `force-dynamic` with `Cache-Control: no-store`; revalidation hooks have no cached entry to act on. Every visitor costs a render and often database work against Neon.
5. **Production operations are incomplete.** No transactional email (password recovery is non-functional), no MFA, no token revocation, no approved backup destination/schedule, no monitoring/alerting/RUM, no CDN for public media, no final domain or indexing decision.

None of these requires restarting the architecture. All are bounded work packages. The remediation order is at the end of this document.

---

## 2. Readiness gates

**PASS** = verified at this commit. **FAIL** = verified deficiency. **BLOCKED** = cannot be verified without owner action, credentials or authorization. **N/A** = not applicable yet.

### 2.1 Content and product

| # | Gate | Status | Evidence / blocking issue |
| --- | --- | --- | --- |
| C1 | Every approved legacy view has a real route | **PASS** | 15/15 mapped; 45/45 visual comparisons; 51/51 interactions. |
| C2 | Public pages read only published content | **PASS** | Published-only projections; draft isolation probes; faculty/anonymous see 4 published, admin sees 27 drafts. |
| C3 | No synthetic/probe records public | **FAIL** | Probe announcements, synthetic event/achievement/faculty/facility/album/page are public. |
| C4 | Approved real content imported and verified | **BLOCKED** | Dry-run manifest only; no import authorization. |
| C5 | Home, faculty, staff, resources, placements CMS-driven | **FAIL** | `usePublished*` all false; `/placements` ignores `placement-reports`. |
| C6 | Gallery is a browsable memories archive | **FAIL** | Four legacy cards; one published synthetic album excluded from grid; no year grouping/pagination/search. |
| C7 | Unverified claims withheld | **FAIL** | “92%”, “20 LPA”, “720+”, NAAC/NBA/Autonomous without source/scope. |
| C8 | Contact/email facts verified | **FAIL** | Mixed `srindu.edu.in`/`sriindu.ac.in`; Gmail contact; phone unconfirmed. |
| C9 | Faculty qualifications/consent verified | **FAIL** | Legacy copy; no consent records for legacy photos/emails. |
| C10 | Five AGENTS.md §9 acceptance workflows pass on preview | **PARTIAL** | Announcement and gallery workflows pass; faculty self-service unverified; media/album negative tests pass. |
| C11 | Routine notice publish under 5 minutes without developer | **PARTIAL** | Mechanically possible on `/announcements`; home page does not update; no timed acceptance run recorded. |

### 2.2 Performance

| # | Gate | Status | Evidence / blocking issue |
| --- | --- | --- | --- |
| P1 | Mobile LCP ≤2.5 s p75 | **FAIL** | 2,641 KiB eager hero; ~5.3 s transfer at 4 Mbps before overhead. No field data. |
| P2 | Initial transfer ≤~1 MB cold cache | **FAIL** | Home 6,487 KiB images (dev total 10,565 KiB); gallery 7,451 KiB images. |
| P3 | Hero ≤200 KB mobile | **FAIL** | 2,641 KiB PNG, eager, no variants. |
| P4 | Zero video bytes before play | **PASS** (CMS) / **FAIL** (legacy) | CMS poster/play gate verified; three raw legacy MP4s on `/gallery`. |
| P5 | Responsive images with dimensions | **FAIL** | Home: 0 `srcset`, 0 `width`, 0 `height`; optimizer excludes `/Assets/**`. |
| P6 | Public pages cached (ISR/CDN) | **FAIL** | `force-dynamic`, `Cache-Control: no-store` on all key routes. |
| P7 | Current production-build Lighthouse | **BLOCKED** | Not run after restoration; host not deployed. |
| P8 | INP ≤200 ms / CLS ≤0.1 | **BLOCKED** | No field data; CLS risk from missing dimensions. |
| P9 | Media out of active Git tree | **FAIL** | 51.42 MB in `legacy/Assets`; 51.42 MB untracked `public/Assets`. |
| P10 | Public media CDN/immutable caching | **FAIL** | `private, no-store` + `noindex` on public media. |

### 2.3 Security

| # | Gate | Status | Evidence / blocking issue |
| --- | --- | --- | --- |
| S1 | Server-side role enforcement | **PASS** | Editor publish/archive/delete 403; faculty create 403; signup 403; draft isolation. |
| S2 | Disabled account denied immediately | **PASS** | Login 403; token loses `/me`, create, `/admin`. |
| S3 | Session cookie flags | **PASS** | HttpOnly, SameSite=Lax, 8 h. |
| S4 | Token revocation on logout | **FAIL** | Replayed JWT valid until expiry. |
| S5 | MFA for privileged accounts | **FAIL** | Password only. |
| S6 | Password recovery works | **FAIL** | No email adapter; console-only reset; misleading “Email Sent”. |
| S7 | Full CSP with `default-src`/`script-src` | **FAIL** | Baseline CSP only. |
| S8 | HSTS | **BLOCKED** | Correctly deferred until final domain/HTTPS. |
| S9 | Login rate limiting beyond per-account lockout | **FAIL** | No edge/IP limit or bot challenge. |
| S10 | Security headers on deployed origin | **PASS** (local) / **BLOCKED** (deployed) | Verified locally; not verified on Vercel. |
| S11 | Dependency risk | **PARTIAL** | 0 high/critical; 10 moderate, 5 production; accepted risk not recorded. |
| S12 | Malware/document scanning | **FAIL** | Undefined; MIME + re-encode only. |
| S13 | Secrets hygiene | **PASS** | `.env` ignored; no tracked values; provider key absent. |
| S14 | Admin/preview/API non-indexable and private | **PASS** | `noindex`, `no-store`, `X-Robots-Tag`. |
| S15 | Audit of security-relevant actions | **FAIL** | Workflow transitions only; no login/role/media/settings/delete events. |

### 2.4 Accessibility

| # | Gate | Status | Evidence / blocking issue |
| --- | --- | --- | --- |
| A1 | axe: 0 serious/critical | **PASS** | 14 route scans. |
| A2 | One H1 per page, logical headings | **FAIL** | Two H1s on every public page. |
| A3 | Manual screen-reader/keyboard pass | **BLOCKED** | Not performed with real users. |
| A4 | Carousel pause/reduced motion | **FAIL** | 5 s auto-advance; no pause; JS timer ignores `prefers-reduced-motion`. |
| A5 | Captions/transcripts for video | **PARTIAL** | CMS gate exists; legacy videos uncaptained. |
| A6 | Admin accessibility | **PARTIAL** | Default components; not in axe set; no manual pass. |
| A7 | WCAG 2.2 AA conformance claim | **BLOCKED** | Axe is not proof; manual pass outstanding. |

### 2.5 SEO

| # | Gate | Status | Evidence / blocking issue |
| --- | --- | --- | --- |
| O1 | Real crawlable routes | **PASS** | All views have paths; 404 works. |
| O2 | Production canonical origin | **FAIL** | `http://localhost:3000`; `SiteSettings.canonicalBaseUrl` unused. |
| O3 | Indexing enabled deliberately | **BLOCKED** | `ALLOW_INDEXING=false`; owner/domain gate. |
| O4 | Sitemap correct and complete | **FAIL** | 0 URLs while off; includes redirects and omits real routes when on. |
| O5 | JSON-LD accurate and sitewide | **PARTIAL** | Detail routes only; no Organization/WebSite on home. |
| O6 | Open Graph/Twitter metadata | **PARTIAL** | Faculty/event detail only; no OG images. |
| O7 | Search Console verified | **BLOCKED** | Owner action; domain not confirmed. |

### 2.6 Data, media and operations

| # | Gate | Status | Evidence / blocking issue |
| --- | --- | --- | --- |
| D1 | Schema/migrations reproducible | **PASS** | 10 migrations; from-empty replay; 51 tables. |
| D2 | Restore rehearsal passed | **PASS** | 2,523 ms; draft state + media SHA-256. |
| D3 | Approved backup destination/schedule/retention | **FAIL** | None. |
| D4 | Full object-store restore tested | **FAIL** | Only one media object in rehearsal. |
| D5 | Monitoring/alerting/RUM/uptime | **FAIL** | None. |
| D6 | Publish-failure and cache-failure alerts | **FAIL** | None. |
| D7 | Runbooks current | **PASS** | Publishing, gallery, backup/restore, handover, IGRIS. |
| D8 | Two named institutional admins | **BLOCKED** | Not named. |
| D9 | Staff training and acceptance | **BLOCKED** | Not performed. |
| D10 | CI green on hosted runner | **BLOCKED** | Branch not pushed. |
| D11 | Neon plan/quota/region measured | **BLOCKED** | Owner decision; scale-to-zero latency unmeasured in region. |
| D12 | Storage quota and growth tracked | **FAIL** | No monitoring; 18 synthetic objects only. |

### 2.7 Deployment

| # | Gate | Status | Evidence / blocking issue |
| --- | --- | --- | --- |
| V1 | Production environment variables set | **BLOCKED** | No production project. |
| V2 | Separate dev/preview/production secrets | **BLOCKED** | Local only. |
| V3 | Vercel plan eligibility | **BLOCKED** | Hobby vs Pro/org unresolved. |
| V4 | Domain/DNS/TLS | **BLOCKED** | Final domain undecided. |
| V5 | Rollback plan rehearsed | **PARTIAL** | DB restore rehearsed; code/DNS rollback not. |
| V6 | Old site archived (not deleted) | **BLOCKED** | Cutover not authorized. |
| V7 | `public/Assets` populated in deploy | **FAIL** | Gitignored and generated by `parity:sync`; `build` does not run it. A clean deploy will 404 legacy images. |
| V8 | Node engine match | **FAIL** | Shell Node 22.23.2 vs required `>=22.23.5`; CI uses `22`. |

**Gate summary (72 gates, counting each row by its primary status; compound rows as PARTIAL):** 12 PASS, 33 FAIL, 17 BLOCKED, 10 PARTIAL. The PASS items are the platform core; the FAIL/BLOCKED items are launch-critical.

---

## 3. Environment checklist

Do not copy local values. Generate fresh secrets and use separate values per environment.

### 3.1 Required production variables

| Variable | Requirement | Notes |
| --- | --- | --- |
| `DATABASE_URL` | Neon **pooled** connection string | Runtime only. |
| `DATABASE_URL_UNPOOLED` | Neon **direct** connection string | Migrations only; restrict to the migration job. |
| `PAYLOAD_SECRET` | 32+ random bytes, unique per environment | Rotating it invalidates sessions. |
| `NEXT_PUBLIC_SITE_URL` | Final HTTPS origin, no trailing slash | Canonical, sitemap, CORS/CSRF origin. Must match the deployed domain. |
| `SITE_ORIGIN` | Optional runtime origin override | Only if the runtime origin differs; keep consistent. |
| `ALLOW_INDEXING` | `false` on preview; `true` only at launch | Gates robots, `noindex` and sitemap. |
| `SEED_PASSWORD` | Never set in production | Seed is local/CI only. |
| `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_FORCE_PATH_STYLE` | Approved object store | Or the Neon-injected `AWS_*` variables. Least-privilege key. |
| `TOKENROUTER_API_KEY` | Only if IGRIS is approved | Leave empty to keep IGRIS disabled. |
| `IGRIS_ENABLED` | `false` until Phase A limits are verified with the real provider | Fail closed on quota. |
| `IGRIS_HASH_SALT` | Independent random value | Do not reuse `PAYLOAD_SECRET`. |

### 3.2 Missing variables the go-live needs

These are not in `.env.example` because the features do not exist yet:

| Need | Why |
| --- | --- |
| Mail provider credentials + verified sender | Password reset and review notifications. |
| Monitoring DSN/API key | Error tracking and RUM. |
| Uptime check configuration | Route availability. |
| Backup destination credentials | Scheduled `pg_dump` + media archive. |
| CDN configuration | Public media caching. |

### 3.3 Environment separation

| Environment | Database | Storage | Indexing | Purpose |
| --- | --- | --- | --- | --- |
| Local | Dev Neon branch | Dev bucket or local disk | `false` | Development and synthetic tests |
| Preview | Preview Neon branch | Preview bucket | `false` | Owner review, staff training |
| Production | Production Neon branch | Production bucket | `true` at launch | Public site |

Never run tests against production data. Never point a preview deployment at the production database.

---

## 4. Deployment plan (when the gates pass)

### Phase 0 — Owner decisions (before any deployment work)

1. Final domain and whether the site lives at the college domain or a Vercel domain.
2. Vercel plan/eligibility and monthly budget.
3. Named content approver, two institutional admins, and who owns operations.
4. Email provider, sender identity and monitored mailbox.
5. Backup destination, encryption key custodian and retention.
6. CDN/media delivery approach.
7. Content import authorization and manifest approver.
8. IGRIS decision: keep disabled, or enable with a provider budget and evaluation.
9. MFA decision: enable, or accept a documented compensating control.
10. Cutover window and rollback authority.

### Phase 1 — Remediate launch blockers

1. Remove synthetic/probe public records; import approved content and media with a manifest; verify no drafts leak.
2. Optimize the media payload and move it to object storage; generate responsive variants; set dimensions/srcset; hero ≤200 KB mobile; remove `public/Assets` from the deployment path.
3. Introduce static/ISR caching for public routes; keep admin/preview/API private; verify revalidation and CDN headers.
4. Wire or formally defer the five static content areas; do not leave the owner believing the CMS controls them.
5. Configure transactional email; test reset and notification delivery.
6. Add MFA, session revocation and login rate limiting.
7. Full CSP and HSTS after the domain is live.
8. Backups scheduled and restored; media archive included.
9. Monitoring, alerts and RUM.
10. Fix sitemap/canonical/OG/H1; enable indexing last.

### Phase 2 — Preview acceptance

1. Deploy to a non-indexable preview with `ALLOW_INDEXING=false`.
2. Run the full local suite on the preview: Vitest, Playwright, axe, auth, video, link check, Lighthouse.
3. Have the editor/publisher complete the notice and gallery exercises unaided; record elapsed time.
4. Have the technical admin complete account create/disable/recover and a restore drill.
5. Manual keyboard and screen-reader pass on the public site and admin.
6. Owner signs the acceptance sheet in `FINAL-COMPREHENSIVE-AUDIT.md` §15.

### Phase 3 — Cutover

1. Freeze content edits or agree a sync window.
2. Take a verified backup (DB + media manifest + checksums).
3. Deploy production with final env, `ALLOW_INDEXING=true`, final canonical origin.
4. Smoke test: home, each nav route, one detail page, search, 404, robots, sitemap, admin login, staff preview, media delivery headers.
5. Verify security headers, TLS, HSTS, cookie flags on the real origin.
6. Verify Search Console ownership and submit the sitemap (owner action).
7. Keep the old site archived and reachable for the agreed rollback window.
8. Monitor for two weeks: errors, latency, publish failures, storage growth, Neon compute, IGRIS usage.

### Phase 4 — Rollback

Trigger rollback if: public routes 5xx, media 404s, login broken, published content wrong, or a security regression.

1. Re-point DNS/alias to the previous deployment.
2. Restore the database only if data corruption is confirmed; never blindly roll back over staff edits made after the backup.
3. Revert code to the last known-good deployment.
4. Verify media references and headers.
5. Record the incident and the exact rollback point.

---

## 5. Risk register

Likelihood × impact; **Critical** risks block launch.

| ID | Risk | Likelihood | Impact | Mitigation | Owner |
| --- | --- | --- | --- | --- | --- |
| R-01 | Legacy media payload stays unoptimized; mobile visitors abandon the site | High | High | Media work package: variants, dimensions, hero ≤200 KB, CDN; re-measure production build | Engineering |
| R-02 | Public pages stay `no-store`; Neon scale-to-zero adds latency and cost | High | High | ISR/static + CDN; measure cold/warm in region | Engineering |
| R-03 | Synthetic/probe content goes public | High | High | Purge + production-content gate + manifest review | Content owner |
| R-04 | Unverified placement/accreditation claims cause institutional embarrassment | Medium | High | Verify with source documents or withhold | Department |
| R-05 | Password reset unavailable; staff locked out | High | Medium | Configure email or document admin-assisted reset | Engineering |
| R-06 | No MFA/revocation; shared-device token reuse | Medium | High | MFA, revocation, shorter sessions | Engineering |
| R-07 | No backup destination; data loss is unrecoverable | Medium | Critical | Approve destination; schedule; full restore test | Owner/Engineering |
| R-08 | No monitoring; failures go unnoticed | High | Medium | Uptime, errors, RUM, publish alerts | Engineering |
| R-09 | Clean deploy 404s legacy images (`public/Assets` gitignored) | High | High | Add prebuild sync or commit optimized assets | Engineering |
| R-10 | Concurrent editors overwrite each other | Medium | Medium | Test stale-version behaviour; add conflict UI | Engineering |
| R-11 | Gallery album published but not listed (`listOnCampusGallery` off) | Medium | Medium | Default on + publish warning | Engineering |
| R-12 | Malicious PDF/video uploaded | Low | High | Define scanning policy or restrict formats | Engineering |
| R-13 | Domain/canonical mismatch poisons search results | Medium | Medium | Single origin source; fail build if unset | Engineering |
| R-14 | Hosted CI differs from local; deploy breaks | Medium | Medium | Push to private remote; run CI before cutover | Engineering |
| R-15 | No named admins; handover fails | Medium | High | Name two admins; train; test recovery | Owner |
| R-16 | IGRIS enabled without spend cap; budget drain | Low | High | Keep disabled; provider cap + evaluation first | Owner |
| R-17 | Node version mismatch breaks build | Low | Medium | Pin `>=22.23.5` locally and in CI | Engineering |
| R-18 | Moderate dependency advisories become exploitable | Medium | Medium | Track advisories; plan upgrades | Engineering |
| R-19 | Real media lacks consent/rights | Medium | High | Consent review before import | Department |
| R-20 | Scope creep into redesign delays launch | High | Medium | Owner decides: accept parity or schedule redesign separately | Owner |
| R-21 | Accessibility claim made without manual testing | Medium | Medium | Complete manual AT pass before claiming conformance | Engineering |
| R-22 | Old site deleted instead of archived | Low | Critical | Archive, do not delete; verify backup | Owner |

---

## 6. Owner decisions required

These are copied from the audit’s acceptance checklist and expanded with the consequence of not deciding.

| # | Decision | Consequence of deferral |
| --- | --- | --- |
| 1 | Final domain (college vs Vercel) | Canonical, OG, sitemap, HSTS and Search Console all blocked. |
| 2 | Vercel plan/eligibility and budget | Deployment may violate Hobby terms; no production project. |
| 3 | Monthly budget (Neon, storage, AI, email, monitoring) | Cannot enable services; no spend cap. |
| 4 | Content approver and two named admins | No accountable publishing, no recovery. |
| 5 | Email provider/sender/mailbox | Password reset and notifications impossible. |
| 6 | Backup destination, encryption, retention | No recoverability. |
| 7 | CDN/media delivery | Public media uncached; performance target unreachable. |
| 8 | Malware scanning policy | PDF/video upload risk accepted implicitly. |
| 9 | Content import authorization + manifest approver | Site stays synthetic. |
| 10 | Media consent/rights review | Legal/privacy exposure. |
| 11 | MFA or compensating control | Privileged accounts remain password-only. |
| 12 | IGRIS enable/disable and provider budget | Assistant stays blocked or risks spend. |
| 13 | Indexing enablement | Site stays invisible, or goes live prematurely. |
| 14 | Cutover window and rollback authority | No safe deployment path. |
| 15 | Public design: accept legacy parity or commission redesign | “Better UI/UX” remains undelivered. |
| 16 | Staff training/acceptance session | Staff cannot operate unaided. |

---

## 7. Definition of Done mapping (AGENTS.md §15.6)

| Requirement | Status | Note |
| --- | --- | --- |
| New app live on approved domain after sign-off | **NOT MET** | Preview only. |
| Every approved content/media item migrated and verified | **NOT MET** | No real import. |
| Staff complete the five §9 workflows unaided | **PARTIAL** | Two of five verified; faculty self-service unverified; no staff trial. |
| §15.1 targets met or exceptions documented | **NOT MET** | Performance, transfer, caching, SEO fail; exceptions not yet owner-accepted. |
| Admin and draft content demonstrably not public | **MET** | Draft isolation and admin `noindex`/`no-store` verified. |
| Backups restored successfully at least once | **PARTIAL** | Isolated rehearsal passed; no production backup/restore. |
| IGRIS protected with spend cap, degrades gracefully | **PARTIAL** | Boundary controls verified; live provider cap blocked; graceful disable verified. |
| Docs match what exists | **PARTIAL** | Runbooks good; README/architecture stale. |
| Two institutional admins can operate and recover | **NOT MET** | None named. |
| Old site archived, not deleted | **NOT MET** | Cutover not performed. |

**Overall:** 1 met, 4 partial, 5 not met. This is consistent with the NO-GO verdict.

---

## 8. Remediation plan

### P0 — launch blockers (estimate 2–4 weeks part-time)

| # | Work | Exit criterion |
| --- | --- | --- |
| 1 | Content truth: purge synthetic/probe records, import approved content/media with manifest | No synthetic public rows; manifest 100% accounted; owner sign-off |
| 2 | Media performance: object storage, WebP/AVIF variants, dimensions/srcset, hero ≤200 KB, remove `public/Assets` | Production-build Lighthouse ≥90 mobile; LCP ≤2.5 s lab; transfer ≤1 MB |
| 3 | Caching: ISR/static for public routes, private admin/preview/API, verified revalidation | `Cache-Control`/CDN headers correct; warm render avoids DB |
| 4 | SEO/origin: final domain, single canonical source, sitemap fix, one H1, sitewide JSON-LD, OG | Indexing enabled only after verification |
| 5 | Identity: email, password reset, review notifications, MFA, session revocation, login rate limit | Reset and MFA tested; replayed token rejected |
| 6 | Operations: backup destination/schedule, full media restore, monitoring/alerts/RUM | Restore drill passed; alert fires in test |
| 7 | Security hardening: full CSP, HSTS, dependency review | Headers verified on production origin |
| 8 | Deploy integrity: prebuild asset sync or committed optimized assets; Node engine pin | Clean deploy has no 404 media |
| 9 | Admin clarity: role-scoped sidebar, read-only explanation, review queue | Staff acceptance session passes |

### P1 — before staff self-service (1–2 weeks)

- Faculty self-service end-to-end test with a linked fixture.
- Bulk media approval and bulk metadata editing.
- Audit expansion: login, role, media approval, settings, deletion.
- Conflict detection/stale-edit test.
- Manual accessibility (public + admin) and carousel pause/reduced-motion fix.
- Refresh README/architecture; record accepted dependency risk.

### P2 — after launch

- IGRIS Phase B with approved corpus, citations and evaluation.
- Redesign/UX modernization if the owner does not accept parity.
- Full-text search, publications, research/MoU/alumni/accreditation modules with verified content.
- Media duplicate detection and archive analytics.

---

## 9. Go/no-go checklist

Copy this into the cutover record. Every line must be checked or explicitly waived by the owner with a reason.

**Content**
- [ ] No synthetic/probe records public.
- [ ] Approved manifest imported and verified; 0 unresolved rows.
- [ ] Unverified stats/accreditation/emails withheld or corrected.
- [ ] Media consent/rights recorded.
- [ ] Home/faculty/staff/resources/placements wiring decided (wired or formally deferred).

**Performance**
- [ ] Production-build Lighthouse run on home, faculty, gallery, placements, resources, events, search.
- [ ] Mobile LCP ≤2.5 s lab; hero ≤200 KB; initial transfer ≤1 MB.
- [ ] 0 video bytes before play on all routes.
- [ ] Public routes cached; revalidation verified.
- [ ] Public media served with CDN/immutable caching.

**Security**
- [ ] Full CSP + HSTS on the production origin.
- [ ] MFA or approved compensating control.
- [ ] Session revocation on logout.
- [ ] Password reset delivered to a real mailbox.
- [ ] Login rate limit/bot challenge.
- [ ] Dependency risk reviewed and accepted.
- [ ] Security headers re-verified after deploy.

**Accessibility/SEO**
- [ ] One H1 per page; axe clean; manual keyboard/screen-reader pass.
- [ ] Carousel pause and reduced-motion behaviour.
- [ ] Captions/transcripts for public video.
- [ ] Canonical origin, sitemap coverage, robots, JSON-LD, OG verified.
- [ ] Search Console ownership and sitemap submission.

**Operations**
- [ ] Backup destination, schedule, encryption and retention approved.
- [ ] Full restore drill passed (DB + media).
- [ ] Monitoring, alerts, RUM and publish-failure alerts live.
- [ ] Two named admins; handover accepted.
- [ ] Runbooks current; incident contact agreed.
- [ ] Rollback plan and authority agreed.

**Deployment**
- [ ] Production env vars set with fresh secrets; dev/preview/production separated.
- [ ] Hosted CI green; Lighthouse/link check green.
- [ ] Clean deploy has no 404 media.
- [ ] Node engine matches.
- [ ] DNS/TLS/domain confirmed; old site archived.
- [ ] Two-week monitoring plan agreed.

**Sign-off**

| Role | Name | Decision | Date |
| --- | --- | --- | --- |
| Department owner / HOD | | | |
| Technical admin | | | |
| Publisher | | | |
| Editor/coordinator | | | |
| College IT/security | | | |

---

## 10. Current recommendation

**Keep the branch on preview. Do not enable indexing. Do not import real content into a public database. Do not announce the new site.**

Run P0 as one focused remediation sprint. The platform is worth finishing: the permissions, workflow, media model, schema and test suite are real assets. The launch gap is content truth, media weight, caching and operations — all addressable without re-architecting.

The single most important measurement to obtain next is a **production-build Lighthouse run on the restored pages**. Until that exists, any performance claim about the upgraded site is unsupported.
