# Final audit evidence index

**Audit date:** 7 December 2026
**Branch / commit:** `upgrade/v2` / `17d5dba`
**Environment:** local development, Next.js 16.5.0, Node 22.23, PostgreSQL 17.12, Chromium via Playwright
**Scope:** public site, Payload admin portal, data, media, IGRIS, security, performance, accessibility, SEO, production readiness

This folder contains evidence produced for the five audit reports in `docs/audit/`. It does not change application behaviour.

---

## 1. Machine-readable evidence

| File | What it proves | How it was produced |
| --- | --- | --- |
| `admin-walkthrough.json` | Login states, four role dashboards, collection visibility, permission probes, public gallery index, console problems | `node scripts/audit/audit-admin-walkthrough.mjs` |
| `admin-detail.json` | Album edit fields, workflow buttons by role, media form, user form, staff preview, forgot password, disabled account, public album detail, audit log, sidebar | `node scripts/audit/audit-admin-detail.mjs` |
| `auth-boundary.json` | Faculty cannot read drafts; anonymous cannot read drafts; disabled account loses protected access; published reads remain public | `node scripts/audit/audit-auth-boundary.mjs` |
| `http-probe.json` | 26 route/redirect/API probes; status, headers, title, canonical, robots, H1 count, JSON-LD count, HTML size | `node scripts/audit/audit-http-probe.mjs` |
| `database-inventory.json` | 51 tables, 17.84 MB, row counts, columns, constraints, 427 indexes, 10 applied migrations | `node scripts/audit/audit-infra-inventory.mjs` |
| `storage-inventory.json` | S3-compatible bucket reachable; 18 objects; 13,455 bytes | same harness |
| `media-inventory.json` | Eight synthetic media rows and delivery headers; local upload files | `node scripts/audit/audit-media-inventory.mjs` |
| `media-bulk-probe.json` | Media list, create form, bulk-upload input (`multiple`, same accept list), forgot-password states | `node scripts/audit/audit-media-bulk.mjs` |
| `content-wiring.json` | Which public routes are DB-backed now, and which still render legacy markup | Source review plus live HTML/API probes |
| `page-weight.json` | Current page weight and image bytes for `/`, `/gallery`, `/faculty`, `/announcements` | `node scripts/audit/audit-page-weight.mjs` |
| `parity-wp7/summary.json` | 45 visual comparisons (15 views x 3 viewports); 42 byte-identical, contact +63 px from the Staff Login line | `npm run parity:compare` against legacy on 3100 |
| `parity-wp7/*.png` | 45 captured screenshots behind the summary | same harness |
| `vitest-final.txt` | 138 tests passed in 19 files | `npm test` |
| `typecheck-final.txt` | `tsc --noEmit` exit 0 | `npm run typecheck` |
| `eslint-final.txt` | `eslint .` exit 0 | `npm run lint` |

Supporting pre-audit evidence that is cited but not duplicated here:

- `docs/audit/parity-r1/summary.json` and `interactions.json` - original 45 visual and 51 interaction parity evidence.
- `docs/audit/evidence/` - WP0 legacy baseline: Lighthouse, HAR, headers, axe, media inventory, external links, LFS status, secret scan.
- `docs/audit/evidence/lighthouse-wp4-cold/` and `lighthouse-wp4-warm/` - eight-route production-build runs (ignored by Git, present locally).
- `test-results/.last-run.json` and `playwright-report/` - final browser suite status.
- `PROJECT_STATUS.md` - historical WP gate reports and commands.

---

## 2. Screenshot index

All 53 screenshots are in `screenshots/` and were visually inspected. Paths are relative to this file.

### Authentication and entry

| File | Subject |
| --- | --- |
| `01-anonymous-admin-redirect.png` | Anonymous request to `/admin` lands on the login screen |
| `02-anonymous-preview-redirect.png` | Anonymous request to a staff preview is refused |
| `03-login-desktop.png` | Payload login, desktop |
| `04-login-mobile.png` | Payload login, 390 px viewport |
| `05-login-invalid-credentials.png` | Invalid-credential error |
| `22-staff-login-destination.png` | Staff Login link from Contact reaches `/admin` |
| `40-admin-forgot-password.png` | Forgot-password form |
| `41-admin-forgot-password-submitted.png` | Generic "Email Sent" confirmation |
| `48-forgot-password-logged-out.png` | Forgot-password page while signed out |
| `49-forgot-password-submitted.png` | Submitted confirmation, signed out |

### Dashboards and navigation

| File | Subject |
| --- | --- |
| `10-admin-dashboard.png` | Technical admin dashboard |
| `10-publisher-dashboard.png` | Publisher dashboard |
| `10-editor-dashboard.png` | Editor dashboard |
| `10-faculty-dashboard.png` | Faculty dashboard |
| `30-admin-sidebar-open.png` | Expanded sidebar and grouping |
| `43-admin-dashboard-mobile.png` | Admin dashboard at mobile width |
| `44-admin-album-edit-mobile.png` | Album edit at mobile width |

### Gallery management

| File | Subject |
| --- | --- |
| `11-admin-gallery-list.png` | Gallery Albums list, admin |
| `11-publisher-gallery-list.png` | Gallery Albums list, publisher |
| `11-editor-gallery-list.png` | Gallery Albums list, editor |
| `11-faculty-gallery-list.png` | Gallery Albums list, faculty; no Create New |
| `12-admin-album-edit.png` | Album edit, admin |
| `12-publisher-album-edit.png` | Album edit, publisher |
| `12-editor-album-edit.png` | Album edit, editor; read-only fields, no Save |
| `12-faculty-album-edit.png` | Album edit, faculty; read-only fields, no Save |
| `13-admin-workflow-panel.png` | Workflow panel, admin |
| `13-publisher-workflow-panel.png` | Workflow panel, publisher |
| `13-editor-workflow-panel.png` | Workflow panel, editor |
| `13-faculty-workflow-panel.png` | Workflow panel, faculty |
| `31-admin-album-edit-full.png` | Full album edit with items and workflow actions |
| `32-admin-album-workflow.png` | Workflow buttons: preview, archive, unpublish |
| `33-admin-album-add-photo-picker.png` | Add-photo relationship picker |
| `42-editor-album-edit.png` | Editor album edit, full page |
| `42-publisher-album-edit.png` | Publisher album edit, full page |
| `42-faculty-album-edit.png` | Faculty album edit, full page |

### Media, users, audit, settings

| File | Subject |
| --- | --- |
| `14-admin-media-list.png` | Media list, first capture |
| `46-admin-media-list.png` | Media list with video, PDF and image rows |
| `35-admin-media-create.png` | Media create form: alt, consent, visibility, poster, captions |
| `47-admin-media-bulk-upload.png` | Bulk-upload input after clicking Bulk Upload |
| `14-admin-users-list.png` | Users list |
| `36-admin-user-create.png` | User create form: email, name, role, status |
| `14-admin-announcements-list.png` | Announcements list |
| `14-admin-audit-logs.png` | Audit log list |
| `38-admin-audit-logs.png` | Audit log list, second capture |
| `39-admin-audit-entry.png` | One audit entry, append-only fields |
| `14-admin-site-settings.png` | Site Settings, first capture |
| `37-admin-site-settings.png` | Site Settings toggles and contact fields |
| `34-admin-staff-preview.png` | Staff preview for a published album |

### Public site

| File | Subject |
| --- | --- |
| `20-contact-staff-login-desktop.png` | Contact page with the single Staff Login line |
| `21-contact-staff-login-mobile.png` | Contact page at mobile width |
| `23-public-gallery-desktop.png` | Public gallery: four legacy album cards and filters |
| `24-public-gallery-album.png` | Public album detail, first capture |
| `45-public-album-detail.png` | Synthetic album detail with two ordered images |

---

## 3. Reproducing the audit

Prerequisites:

1. A `.env` with `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `PAYLOAD_SECRET`, `SEED_PASSWORD`, `NEXT_PUBLIC_SITE_URL`, S3 settings.
2. The development database already migrated and seeded (`npm run migrate`, `npm run seed`).
3. A dev server on port 3001 with the matching origin:

```powershell
$env:PORT = 3001
$env:SITE_ORIGIN = 'http://localhost:3001'
npm run dev
```

Then, in a second shell:

```powershell
node scripts/audit/audit-http-probe.mjs
node scripts/audit/audit-admin-walkthrough.mjs
node scripts/audit/audit-admin-detail.mjs
node scripts/audit/audit-auth-boundary.mjs
node scripts/audit/audit-infra-inventory.mjs
node scripts/audit/audit-media-inventory.mjs
node scripts/audit/audit-media-bulk.mjs
node scripts/audit/audit-page-weight.mjs
```

The admin scripts create and then delete synthetic accounts, albums and lockout records. Do not point them at production. The HTTP probe expects the development origin and will show `localhost:3000` canonicals because `NEXT_PUBLIC_SITE_URL` is currently set to that value.

---

## 4. Evidence limits

- No real content or media was imported. Every public database record is a synthetic fixture or a probe record.
- The server was a local development server on port 3001. Page-weight figures include development JavaScript; only the image and media byte counts should be compared with the legacy payload.
- Lighthouse evidence is from an earlier production build (WP4), not from this audit run. It is lab data with synthetic media, not field data.
- No manual screen-reader or assistive-technology session was performed.
- No push, deployment, hosted CI, paid service or production touch was performed.
- Screenshots contain synthetic names, UUID filenames and test email addresses only; no real staff or student personal data is present.
