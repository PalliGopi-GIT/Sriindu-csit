# Admin portal audit — Payload CMS, roles and publishing workflow

**Audit date:** 7 December 2026  
**Branch / commit:** `upgrade/v2` / `17d5dba`  
**Portal:** `/admin` (Payload 3.94.2, embedded in Next.js 16.5.0)  
**Audit accounts:** synthetic only — `wp2.admin@example.test`, `wp2.publisher@example.test`, `wp2.editor@example.test`, `wp2.faculty@example.test`  
**Screenshots:** [`final-evidence/screenshots/`](final-evidence/screenshots/) (53 captures)  
**Raw evidence:** [`admin-walkthrough.json`](final-evidence/admin-walkthrough.json), [`admin-detail.json`](final-evidence/admin-detail.json), [`auth-boundary.json`](final-evidence/auth-boundary.json), [`media-bulk-probe.json`](final-evidence/media-bulk-probe.json)

---

## Portal front end status (AD-6, 10 December 2026)

This document audits the native Payload CMS at `/admin` and the permission model underneath it. It remains accurate for that layer. Daily publishing has since moved to a purpose-built staff portal on branch `staff/portal-redesign`:

- **Navigation is role-scoped.** Only the collections and actions a role can use are shown; direct URLs and API calls are denied and tested per role.
- **Publishing happens in one Review queue**, with approve, return-with-note, archive and restore. Editors cannot publish from any screen.
- **Media has a bulk review screen.** A publisher can select reviewed files and approve consent/public release in one confirmed action; failures stay pending and are listed.
- **Faculty self-service is verified end to end**: a synthetic profile linked to the faculty account was edited, submitted, approved and seen on the public page without a deploy.
- **A full album workflow** (25 browser-uploaded photos, one lost response retried, return with note, correction, publication, published-edit isolation, archive and restore) passed on an isolated database.
- **Accessibility**: axe reports no serious or critical violations on every portal screen, and an automated keyboard pass covers the skip link and focus visibility on each screen. Personal screen-reader testing remains outstanding.

Evidence: [`ADMIN-REDESIGN-VERIFICATION.md`](ADMIN-REDESIGN-VERIFICATION.md). Staff instructions: [`ADMIN-USER-GUIDE.md`](ADMIN-USER-GUIDE.md). Architecture: [`../architecture/ADMIN-FRONTEND.md`](../architecture/ADMIN-FRONTEND.md).

The findings below that describe native-CMS navigation, the missing queue and per-file approval remain the reason the portal was built; they are not descriptions of `/staff`.

---

## 1. Executive summary

The admin portal is a **working CMS with a real permission model**, not a mock-up. A technical admin, publisher, editor and faculty member can sign in; each receives a different effective capability set; the server rejects editor publish/archive/delete, faculty album creation, anonymous signup and disabled-account access; and the gallery album workflow was exercised from draft through review, publication, archive and public verification.

It is also **not yet a finished staff product**:

- Every active role sees every collection and global in the sidebar, including Users, Audit Logs and Site Settings. The server scopes the data, but the navigation overstates what each role can do.
- Password recovery is non-functional: the “Email Sent” screen appears, but no email adapter is configured and the reset link is only written to the server console.
- Logout clears the cookie but does not revoke the issued JWT; a replayed token remains valid until its 8-hour expiry.
- Editors and faculty who open a published album created by an admin see a fully populated form with every field disabled, no Save button and no explanation.
- Faculty profile self-service exists in code but was not verified end-to-end because no synthetic faculty profile is linked to the faculty account.
- There is no pending-review queue, no review notification and no bulk media approval. A publisher must poll collections and approve each photo separately.
- There is no MFA, no account-unlock procedure, and no audit trail for login, role changes, media approval or settings changes.

**Verdict: usable by a trained editor/publisher pair for notices and gallery albums; not yet a self-service portal for the whole department.** The detailed findings are in §15 and the staff-facing instructions are in [`ADMIN-USER-GUIDE.md`](ADMIN-USER-GUIDE.md).

---

## 2. Method and accounts

### 2.1 What was exercised

| Area | Method |
| --- | --- |
| Login/logout | Desktop and 390 px mobile Chromium; invalid credentials; empty submit; anonymous `/admin`; anonymous preview |
| Roles | Four separate sessions; dashboard/sidebar capture; collection list counts; permission probes |
| Gallery | List, create, edit, workflow panel, add-photo picker, staff preview, public detail, archive, cleanup |
| Media | List, single create form, bulk upload control, accept list, video fields, consent/visibility |
| Users | List, create form, disable account, lockout, disabled token |
| Audit | List for admin/publisher/editor/faculty; one entry detail |
| Settings | Site Settings form, switches, canonical/contact fields |
| Recovery | Forgot-password page while logged out; submitted confirmation |
| Mobile | Admin dashboard and album edit at 390 px |
| Negative tests | Editor publish/archive/delete, faculty create album, anonymous signup, draft reads, disabled token |

### 2.2 Synthetic data and cleanup

Temporary accounts, albums and lockout records were created only for the probes and deleted afterward:

- Disabled account created, tested, then deleted.
- Lockout account created, locked, tested, then deleted.
- Editor-created album created (201), publish/archive/delete refused, then deleted by admin (200).
- Boundary gallery fixtures removed.
- No real staff, student or departmental record was edited.

The screenshots therefore contain synthetic names, test email addresses and UUID media filenames. They are safe to include in an internal audit.

### 2.3 Evidence limits

- No real content was imported; every record is synthetic.
- The audit server ran on port 3001 while `NEXT_PUBLIC_SITE_URL` was `http://localhost:3000`. Some admin thumbnails requested absolute `localhost:3000` URLs and failed with `ERR_CONNECTION_REFUSED`; this is an environment/origin coupling issue, not evidence that the media pipeline is broken in a correctly configured deployment.
- No screen-reader session was performed on the admin.
- The admin’s default Payload components were not re-styled or audited for a custom design system; the audit covers the shipped configuration.

---

## 3. Entry, login and session

### 3.1 Anonymous access

Anonymous requests to `/admin` land on the Payload login screen. Anonymous requests to `/preview/gallery-albums/1` are redirected to `/admin/login`; no draft content is rendered. This is correct: the preview is staff-session gated, not “security by obscurity”.

![Anonymous admin redirect](final-evidence/screenshots/01-anonymous-admin-redirect.png)

*The login screen is the only thing an anonymous visitor sees at `/admin`.*

![Anonymous preview redirect](final-evidence/screenshots/02-anonymous-preview-redirect.png)

*The preview route refuses anonymous access.*

### 3.2 Login form

The login form has email, password, “Forgot password?” and “Login”. It renders at desktop and mobile widths. Invalid credentials produce an error; an empty submit is refused. The login page is `noindex, nofollow`.

![Login desktop](final-evidence/screenshots/03-login-desktop.png)

![Login mobile](final-evidence/screenshots/04-login-mobile.png)

![Invalid credentials](final-evidence/screenshots/05-login-invalid-credentials.png)

### 3.3 Session behaviour

| Property | Observed |
| --- | --- |
| Cookie | `payload-token` |
| HttpOnly | Yes |
| SameSite | `Lax` |
| Expiry | 8 hours (`tokenExpiration: 60 * 60 * 8`) |
| Logout | POST returns 200 and clears the cookie |
| Token after logout | Still returns 200 on `/api/users/me` when replayed via `Authorization` |
| Disabled account | Login 403; existing token loses `/api/users/me` (403), protected create (403) and `/admin` (307) |
| Anonymous signup | 403 |

**Finding AUD-22:** logout is a cookie-clearing operation, not server-side revocation. On a shared device, a copied token remains usable until expiry. The admin user guide tells staff to close the browser and report a lost device; the engineering fix is a server-side session/revocation record or a shorter token lifetime.

### 3.4 Password recovery

The signed-out `/admin/forgot` page asks for an email and then shows:

> Email Sent — If the email address is associated with an account, you will receive instructions to reset your password shortly. Please check your spam or junk mail folder if you don't see the email in your inbox.

The message is deliberately generic, which is good for account enumeration. But **no email adapter is configured** in `payload.config.ts`; the reset link is written to the server console only. A real staff member cannot recover an account.

![Forgot password signed out](final-evidence/screenshots/48-forgot-password-logged-out.png)

![Forgot password submitted](final-evidence/screenshots/49-forgot-password-submitted.png)

**Finding AUD-21 (High):** either configure a transactional email provider with a monitored sender identity, or document and test an admin-assisted reset procedure. Until then, the “Email Sent” screen is misleading.

---

## 4. Dashboards and navigation

### 4.1 What each role sees

All four roles land on `/admin` and see the same collection tree:

```text
Administration   Users, Audit Logs
Content          Media, Announcements, Events, Achievements, Pages
Academics        Academic Years, Programs, Regulations, Subjects, Resources
People           Faculties, Staff
Memories         Gallery Albums
Campus           Facilities
Placements       Companies, Placement Reports
Configuration    Site Settings
```

The sidebar is driven by `Users.access.admin = isActive`. Every active account passes that check, so every role sees every item. The **data** and **actions** are still scoped by each collection’s access rules; the navigation is not.

| Screenshot | Role | Notable difference |
| --- | --- | --- |
| `10-admin-dashboard.png` | Technical admin | Full tree, Users/Audit/Settings visible |
| `10-publisher-dashboard.png` | Publisher | Same tree; Users list returns only self; Site Settings visible but not editable |
| `10-editor-dashboard.png` | Editor | Same tree; Users only self; Audit only own actions |
| `10-faculty-dashboard.png` | Faculty | Same tree; Users only self; no Create New on gallery list |

![Admin dashboard](final-evidence/screenshots/10-admin-dashboard.png)

![Publisher dashboard](final-evidence/screenshots/10-publisher-dashboard.png)

![Editor dashboard](final-evidence/screenshots/10-editor-dashboard.png)

![Faculty dashboard](final-evidence/screenshots/10-faculty-dashboard.png)

### 4.2 Why this matters

A faculty member sees “Users”, “Audit Logs” and “Site Settings”. Clicking Users returns only their own record; clicking Settings may render fields they cannot save; clicking Create New in a collection may produce a 403. That is a poor way to teach a permission model. It also increases the chance that a well-meaning staff member asks for elevated access because the UI implies they already have it.

**Finding AUD-20 (High):** scope the sidebar by role. Keep the server-side checks exactly as they are; this is a UI clarity fix, not a security fix. At minimum:

- Faculty: “My profile”, “My media”, “My submissions”.
- Editor: content collections they own, plus “My submissions”.
- Publisher: review queue, all content, media approvals, audit.
- Admin: users, settings, audit, all content.

### 4.3 Dashboard content

The default Payload dashboard is a navigation surface, not a work queue. It does not show:

- how many items are `in_review`,
- which media are pending consent,
- which albums are missing a cover or approved photos,
- recent publishes/returns,
- a “create notice” quick action.

**Finding AUD-31 (Low):** add a small staff landing panel with pending counts and quick actions. This is especially valuable for the publisher, who currently has to open each collection to discover work.

---

## 5. Permission model

### 5.1 Role definitions

| Role | Intended use | Key predicate |
| --- | --- | --- |
| `admin` | Technical administrator | `hasRole(..., 'admin')` — accounts, deletion, audit, settings |
| `publisher` | HOD / approver | `canPublish` — publish/archive, media consent, faculty verification |
| `editor` | Coordinator / content editor | `canEditContent` — create/edit own drafts, submit for review |
| `faculty` | Staff member | Own profile only; media upload; no publishing |

### 5.2 Effective capability matrix

| Capability | Admin | Publisher | Editor | Faculty | Public |
| --- | --- | --- | --- | --- | --- |
| Sign in | Yes | Yes | Yes | Yes | No |
| Manage accounts/roles | Yes | No (self only) | No (self only) | No (self only) | No |
| Read all published content | Yes | Yes | Yes | Yes | Yes |
| Read all drafts | Yes | Yes | Own only | Own profile only | No |
| Create content | Yes | Yes | Yes | No* | No |
| Edit content | Yes | Yes | Own records | Own profile only | No |
| Upload media | Yes | Yes | Yes | Yes | No |
| Edit own private media | Yes | Yes | Yes | Yes | No |
| Approve media consent/visibility | Yes | Yes | No | No | No |
| Submit for review | Yes | Yes | Yes | Own profile | No |
| Publish/unpublish/archive | Yes | Yes | No | No | No |
| Restore to draft | Yes | Yes | No | No | No |
| Permanent delete | Yes | No | No | No | No |
| Verify faculty/staff | Yes | Yes | No | No | No |
| View audit log | All | All | Own actions | Own actions | No |
| Update Site Settings | Yes | No | No | No | No |
| Manage users | Yes | No | No | No | No |

\* Faculty cannot create a faculty profile or a gallery album. A faculty account can upload media and edit its own linked profile if a publisher/admin has linked it.

### 5.3 Server-side enforcement

The important controls are server-side and were verified by direct API requests, not only by looking at buttons:

| Probe | Result |
| --- | --- |
| Editor creates album | 201, `workflowStatus: draft` |
| Editor publishes album | 403, “Only a publisher or admin can publish or archive content.” |
| Editor archives album | 403, same message |
| Editor deletes album | 403 |
| Faculty creates album | 403, “You are not allowed to perform this action.” |
| Anonymous signup | 403 |
| Faculty reads announcements | 200, 4 published; no drafts |
| Anonymous reads announcements | 200, 4 published; no drafts |
| Admin reads announcements | 200, 27 drafts + 5 published versions |
| Faculty reads users | 200, only own record |
| Disabled token reads `/api/users/me` | 403 |
| Disabled token creates album | 403 |
| Disabled token opens `/admin` | 307 |

This is the strongest part of the admin: the UI and the server agree on the important boundaries, and the workflow hook `enforceWorkflow` runs even for Local API calls.

### 5.4 Field-level controls

- `createdBy` is read-only and set by `setCreatedBy`; editors cannot forge ownership.
- `verificationStatus` is publisher-only on faculty/staff; a contributor cannot self-verify.
- `emailApproved` is publisher-only; a faculty member cannot publish their own email without consent.
- `user` (the login link on a faculty profile) is publisher-only; a faculty member cannot attach themselves to an arbitrary profile.
- Media `consentStatus` and `visibility` are publisher-only fields; editors/faculty can upload but cannot approve.
- `legacySourceId` is read-only and unique; it exists for idempotent imports.

These are sensible choices. The main gap is that the **UI does not explain** why a field is disabled or who can change it.

---

## 6. Collection-by-collection audit

### 6.1 Summary table

| Collection | Public read | Create | Edit | Publish/archive | Delete | Audit status |
| --- | --- | --- | --- | --- | --- | --- |
| Users | No | Admin | Admin/self | n/a | Admin | PARTIAL — no login/role audit |
| Media | Approved + public | Staff | Owner private / publisher | Publisher fields | Admin | PARTIAL — approval not audited |
| Announcements | Published + unexpired | Admin/publisher/editor | Owner/publisher | Publisher/admin | Admin | VERIFIED workflow |
| Events | Published | Admin/publisher/editor | Owner/publisher | Publisher/admin | Admin | IMPLEMENTED |
| Achievements | Published + verified | Admin/publisher/editor | Owner/publisher | Publisher/admin | Admin | IMPLEMENTED |
| Pages | Published | Admin/publisher/editor | Owner/publisher | Publisher/admin | Admin | IMPLEMENTED |
| Academic Years | Public reference | Publisher/admin | Publisher/admin | n/a | Admin | IMPLEMENTED |
| Programs | Public reference | Publisher/admin | Publisher/admin | n/a | Admin | IMPLEMENTED |
| Regulations | Public reference | Publisher/admin | Publisher/admin | n/a | Admin | IMPLEMENTED |
| Subjects | Public reference | Publisher/admin | Publisher/admin | n/a | Admin | IMPLEMENTED |
| Resources | Published + verified | Admin/publisher/editor | Owner/publisher | Publisher/admin | Admin | PARTIAL — page switch off, no detail route |
| Faculty | Published; email gated | Admin/publisher/editor | Owner/publisher/faculty own | Publisher/admin | Admin | PARTIAL — self-service unverified |
| Staff | Published + verified | Publisher/admin | Publisher/admin | Publisher/admin | Admin | IMPLEMENTED |
| Gallery Albums | Published | Admin/publisher/editor | Owner/publisher | Publisher/admin | Admin | VERIFIED workflow |
| Facilities | Published | Admin/publisher/editor | Owner/publisher | Publisher/admin | Admin | IMPLEMENTED |
| Companies | Verified only | Publisher/admin | Publisher/admin | n/a | Admin | IMPLEMENTED |
| Placement Reports | Published + verified | Publisher/admin | Publisher/admin | Publisher/admin | Admin | PARTIAL — public page ignores it |
| Audit Logs | No | System | No | n/a | No | VERIFIED append-only/scoped |
| Site Settings | Public read | n/a | Admin | n/a | n/a | PARTIAL — canonical unused; publisher sees nav |

### 6.2 Users

**Fields:** email, password, confirm password, name, role, status.  
**Roles:** Technical admin, HOD/publisher, Editor/coordinator, Faculty.  
**Status:** Active / Disabled.  
**Controls:** admin-only create/delete; self-read/update; `denyDisabledUser` before login; 5 attempts / 10-minute lock.

![Users list](final-evidence/screenshots/14-admin-users-list.png)

![User create](final-evidence/screenshots/36-admin-user-create.png)

**Observed:** the list shows seven synthetic accounts; the create form is clear but does not explain what each role can do. A new admin can over-grant by choosing “Technical admin” without understanding that it includes user management and deletion.

**Gaps:** no invite flow (the admin types a password), no email verification, no MFA, no unlock UI/procedure, no login audit.

### 6.3 Media

**List columns:** filename, alt, consent status, visibility, processing status, updated at.  
**Create fields:** file, alt (required), caption, credit, copyright, consent status, consent notes, visibility, processing status (read-only), academic year, poster, duration seconds, captions note, original filename, checksum, storage provider, bucket, object key, uploaded by, approved at, approved by, legacy source id.

![Media list](final-evidence/screenshots/46-admin-media-list.png)

![Media create](final-evidence/screenshots/35-admin-media-create.png)

**Upload rules observed in the DOM:**

- Accept: `image/jpeg, image/png, image/webp, image/avif, application/pdf, video/mp4`.
- Single file input: `multiple=false`.
- Bulk Upload: `multiple=true`, same accept list.
- Image/PDF limit: 5 MB.
- Video limit: 25 MB.
- Image pixel limit: 50 MP.
- Per-staff upload limit: 30/minute.
- Alt text required.
- Video requires an approved poster and a captions note before it can become public.

**Workflow:** an upload starts private/unapproved. A publisher changes consent to “Approved” and visibility to “Public”; `annotateStorage` records `approvedAt`/`approvedBy`. A record cannot publish while referencing a non-approved/private asset (`requireApprovedMedia`). A referenced asset cannot be deleted (409).

**Gaps:** no bulk approval; public delivery is `private, no-store` (AUD-32); no malware scanning (AUD-34); no “replace file” flow; no duplicate detection by checksum in the UI; the list exposes 30+ optional columns through “Columns”, which is powerful but intimidating.

### 6.4 Announcements

**Fields:** title, slug, excerpt, body (rich text), publishedAt, expiresAt, pinned, priority, attachment, workflow status, createdBy, review note, legacy source id.  
**Workflow:** draft → in review → published → archived; rejected/returned for changes.

This is the most completely verified workflow. The browser suite and the manual walkthrough both exercised it:

1. Editor creates a draft.
2. Editor previews, submits for review.
3. Publisher returns with a reason or approves/publishes.
4. Public list shows only published, unexpired notices.
5. Archive removes it from the public list/detail; restore returns it to draft.

![Announcements list](final-evidence/screenshots/14-admin-announcements-list.png)

![Editor workflow panel](final-evidence/screenshots/13-editor-workflow-panel.png)

*The editor sees “Submit for review” and “Open staff preview”, not Publish/Archive.*

**Observed:** one published notice is expired and correctly absent from the public API; the public list has 4 records (3 probes + 1 synthetic). The workflow is real, but the content is not.

### 6.5 Events

**Fields:** title, slug, description, academic year, category, start date, end date, cover, gallery array (image/caption/order), workflow status, createdBy.  
**Public:** `/events` list and `/events/[slug]` detail with Event + BreadcrumbList JSON-LD.  
**Status:** IMPLEMENTED; one synthetic event is public. The list is DB-only, so there is no legacy fallback if the collection is empty.

### 6.6 Achievements

**Fields:** title, category, date, description, recipients array (name/role), media, verification status.  
**Gate:** publication requires `verificationStatus=verified`.  
**Status:** IMPLEMENTED; one synthetic achievement is public. No dedicated evidence of the verification gate in the browser, but the hook is in the collection.

### 6.7 Pages

**Fields:** title, section, excerpt, body, hero image, SEO title, SEO description, workflow status.  
**Status:** IMPLEMENTED; one synthetic page at `/pages/[slug]`, not linked from navigation. This is a useful extension point, not a replacement for the fixed public routes.

### 6.8 Academic Years, Programs, Regulations, Subjects

**Purpose:** reference data for the academic structure.  
**Access:** publisher/admin create/update; admin delete; public read.  
**Fields:** academic year label/dates/current flag; program name/code/level/duration/intake/description/verification/document/order; regulation code/name/program/effective date/document; subject name/code/program/regulation/year/semester/credits/syllabus.  
**Status:** IMPLEMENTED; one synthetic row each. No dedicated browser workflow was run, but the schema and access rules are present.

### 6.9 Resources

**Fields:** title, type, program, regulation, subject, year, semester, academic year, description, file, external URL, source name, verified source, expires at.  
**Gate:** publication requires a verified source.  
**Problem:** `usePublishedResources=false`, so `/resources` still renders legacy notes; there is no `/resources/[slug]` detail route. The collection is effectively unused by the public site.

### 6.10 Faculty

**Fields:** name, slug, designation, qualifications, specialization, bio, joined date, email, email approved, photo, user (login link), verification status, display order, workflow status, publishedAt, review note, createdBy, legacy source id.  
**Access:** faculty can read published + own profile; update own profile only; editor can create/edit own; publisher/admin can publish/verify. `requireApprovedMedia(['photo'])` and `verificationStatus=verified` are required to publish.  
**Problem:** the `user` link is publisher-only, and no synthetic faculty profile is linked to `wp2.faculty@example.test`. The code path exists, but the end-to-end self-service workflow is **not verified**. See AUD-25.

### 6.11 Staff

**Fields:** name, designation, role, staff ID, email, email approved, photo, display order, verification status, workflow status, review note.  
**Access:** publisher/admin create/update; admin delete; public read requires published + verified; email only with consent.  
**Status:** IMPLEMENTED; one synthetic staff record. The public `/faculty/technical-staff` page still renders legacy markup while `usePublishedStaff=false`.

### 6.12 Gallery Albums

**Fields:** title, slug, list on campus gallery, academic year, category, description, cover, items array (image/caption/credit/order), videos array (video/title/caption/order), external album URL, event, workflow status, publishedAt, review note, createdBy, legacy source id.  
**Gates:** all referenced images/videos approved and public; video requires poster + captions; cover should be set; `listOnCampusGallery` controls the public grid.  
**Status:** **VERIFIED** workflow, including role restrictions, preview, public detail, archive and cleanup.

This is the most important collection for the “memories” requirement, so it gets a dedicated section below.

### 6.13 Facilities

**Fields:** name, category, summary, description, features array, photos array (image/caption/order), display order, workflow.  
**Public:** `/infrastructure/[slug]` with Place JSON-LD.  
**Status:** IMPLEMENTED; one synthetic facility. The four legacy infrastructure pages remain static.

### 6.14 Companies and Placement Reports

**Companies:** name, sector, website, description, logo, verified, display order. Publisher/admin write; public read only verified.  
**Placement Reports:** academic year, eligible students, placed students, offers issued, percentage, highest/average/median package, source document, source note, verification status. Publication requires verified.  
**Problem:** `/placements` does not call `getPublishedPlacementReports`; the public page remains the legacy static view with “92%”, “20 LPA” and “720+”. The collection is **PARTIAL** — built but not connected.

### 6.15 Audit Logs

**Fields:** action, collection slug, document ID, actor, from status, to status, summary, metadata, createdAt.  
**Access:** admin sees all; publisher sees all; editor/faculty see their own actions; create/update/delete denied through normal API.  
**Observed:** 547 entries for admin/publisher, 117 for editor, 12 for faculty (synthetic history). Entries show “Announcements 158: published -> archived”, actor email and timestamp.

![Audit log list](final-evidence/screenshots/38-admin-audit-logs.png)

![Audit entry](final-evidence/screenshots/39-admin-audit-entry.png)

**Gap:** only workflow transitions are recorded. Login, role changes, media approval, settings changes and deletions are not audited. See AUD-27.

### 6.16 Site Settings

**Fields:** four `usePublished*` switches, department name, college name, canonical base URL, contact email, contact phone, address.  
**Access:** public read; **admin-only update**.  
**Observed:** all four switches false; `canonicalBaseUrl` `http://localhost:3000`; contact fields null. Publisher sees the nav item but cannot save.

![Site settings](final-evidence/screenshots/37-admin-site-settings.png)

**Gaps:** `canonicalBaseUrl` is not consumed (AUD-16); contact fields are unset; the switches have no preview of what will change; enabling a switch with an empty collection renders an empty section (documented in the runbook, not prevented in the UI).

---

## 7. Gallery album workflow — deep dive

This is the workflow the “Preserve Our CSIT Journey” requirement depends on. It was exercised with the synthetic album `Synthetic campus album (test data)` (ID 1), two approved images, no videos, `academicYear=2026-27`, `category=technical`, `listOnCampusGallery=false`.

### 7.1 List view

All roles can open Gallery Albums. Admin, publisher and editor see **Create New**; faculty does not.

![Admin gallery list](final-evidence/screenshots/11-admin-gallery-list.png)

![Faculty gallery list](final-evidence/screenshots/11-faculty-gallery-list.png)

*Faculty sees the collection but not Create New.*

### 7.2 Create

- Admin/publisher/editor can create.
- Editor create returned **201**, `workflowStatus: draft`.
- Faculty create returned **403**.
- A new item has no workflow buttons until it is saved: “Save this item as a draft first. The review actions appear once it has an ID.”

### 7.3 Edit — admin/publisher

The admin/publisher edit form exposes **22 editable fields** and a **Save** control. The workflow panel for a published album shows:

- “Open staff preview”
- “Archive”
- “Unpublish to draft”
- “Save Draft”
- “Publish changes”

![Admin album edit](final-evidence/screenshots/31-admin-album-edit-full.png)

![Admin workflow panel](final-evidence/screenshots/32-admin-album-workflow.png)

The form includes title, slug, “List on Campus Gallery”, academic year, category, description, cover, items (image/caption/credit/order), videos (video/title/caption/order), external album URL, event, workflow status (read-only), publishedAt (read-only), review note, createdBy (read-only), legacy source ID (read-only).

### 7.4 Add-photo picker

“Add Item” opens a relationship picker over the media collection. Only media rows the user can read are offered. The publisher must have already approved each image’s consent and visibility; otherwise publication is refused with a 400.

![Add photo picker](final-evidence/screenshots/33-admin-album-add-photo-picker.png)

### 7.5 Edit — editor/faculty (the problematic state)

An editor or faculty member opening the admin-created published album sees the full album content, but:

- **0 Save buttons** are visible.
- The fields are disabled.
- The only workflow action is “Open staff preview”.
- There is no message explaining why.

![Editor album edit](final-evidence/screenshots/42-editor-album-edit.png)

![Faculty album edit](final-evidence/screenshots/42-faculty-album-edit.png)

This is server-correct: editors may update only records they created (`createdBy`), and faculty may not update albums at all. It is UX-wrong: the screen looks broken. The fix is a short read-only banner such as “You can view this album but only its creator or a publisher can edit it. Use Open staff preview to review it.” See AUD-24.

### 7.6 Workflow states and labels

| From | Publisher/admin actions | Editor/faculty actions |
| --- | --- | --- |
| Draft | Submit for review, Publish, Archive | Submit for review |
| In review | Approve and publish, Return for changes, Move to draft, Archive | Move to draft |
| Published | Archive, Unpublish to draft | None |
| Archived | Restore to draft | None |
| Returned for changes | Move to draft, Submit for review, Archive | Move to draft, Submit for review |

Buttons are disabled until React hydrates; the previous hydration race was fixed. Workflow actions apply to the **saved** version, and the UI warns: “Save your changes first; workflow actions apply to the saved version.”

### 7.7 Publication gate

The album can publish only when every referenced image/video is approved and public. If an image is pending:

> Media 123 must be approved and public before this record can be published.

The video gate is stricter: a video needs an approved poster and a captions note. This prevents the browser from fetching video bytes just to paint a frame and prevents publishing inaccessible video.

### 7.8 Staff preview

`/preview/gallery-albums/1` renders the album with a clear banner:

> Staff preview — not public  
> This view uses your staff session. Search engines are blocked, and this URL is never linked from the public site.

It shows the cover, slug, academic year, category, description and both images. It is the right tool for a publisher’s final check before approval.

![Staff preview](final-evidence/screenshots/34-admin-staff-preview.png)

### 7.9 Public result

- `/gallery` shows four legacy album cards and filters (All, Cultural & Traditional Day, Technical Fests & Hackathons, Workshops & Seminars).
- The synthetic album is **not** in the grid because `listOnCampusGallery=false`.
- `/gallery/synthetic-campus-album` is reachable by direct URL and shows 2 images, 0 videos.
- If the album is archived, the public detail returns 404.

![Public gallery](final-evidence/screenshots/23-public-gallery-desktop.png)

![Public album detail](final-evidence/screenshots/45-public-album-detail.png)

**Finding AUD-03:** the discoverability rule is confusing. A publisher can publish an album, verify the detail URL, and still not see it in the gallery because the “List on Campus Gallery” box is unchecked. Default it on for campus albums, or show a warning in the publish confirmation.

### 7.10 Gallery verdict

**VERIFIED** for the core create → review → publish → preview → archive workflow, with correct role restrictions and media gates. **PARTIAL** for the public archive experience: only four legacy cards are listed, no academic-year grouping, no pagination, no search, and one source of truth is not established. The “memories archive” requirement is not yet delivered as a browsable archive.

---

## 8. Media workflow — deep dive

### 8.1 List

The media list shows 8 synthetic rows: PNGs, one MP4 and one PDF. Columns include filename, alt, consent, visibility, processing status and updated at. “Bulk Upload” and “Create New” are both available to staff.

![Media list](final-evidence/screenshots/14-admin-media-list.png)

### 8.2 Single upload

The create form requires a file and alt text. It asks for caption, credit, copyright, consent status, consent notes and visibility. It also exposes technical fields (original filename, checksum, storage provider, bucket, object key, uploaded by, approved at/by) as read-only.

![Media create](final-evidence/screenshots/35-admin-media-create.png)

### 8.3 Bulk upload

After clicking “Bulk Upload”, the DOM contains a file input with `multiple=true` and the same accept list:

```text
image/jpeg, image/png, image/webp, image/avif, application/pdf, video/mp4
```

![Bulk upload](final-evidence/screenshots/47-admin-media-bulk-upload.png)

Bulk upload creates multiple media rows, but **each still needs alt text, consent and visibility**. There is no bulk-edit step. For a 10-photo album, a publisher may need 10 individual edits. This is the main efficiency gap in the gallery workflow.

### 8.4 Video

- MP4 only, detected from the `ftyp` brand; other containers are refused.
- 25 MB limit.
- Optional duration; required captions note and poster before public.
- The public album page renders the poster and a play button; the `<video>` element is created only on play.

This is a good implementation of the “zero video bytes before play” target. It does not retrofit the three legacy gallery videos, which remain raw `/Assets` files.

### 8.5 Public delivery

All eight public media rows return `200` with:

```text
cache-control: private, no-store
x-robots-tag: noindex, nofollow
```

A public image or PDF therefore cannot be cached by a CDN or browser. This is safe for drafts but wrong for public departmental media. **Finding AUD-32 (High).**

### 8.6 Approval and deletion

- Consent and visibility are publisher-only fields.
- `annotateStorage` sets `approvedAt`/`approvedBy` when both are approved/public.
- `preventReferencedMediaDelete` returns 409 if the asset is referenced by a record.
- Admin is the only role that can delete media.

The model is sound. The missing pieces are bulk approval, malware scanning and CDN delivery.

---

## 9. Announcement workflow — deep dive

### 9.1 The five-step staff path

1. **Create** an announcement as an editor; enter title, slug, excerpt, body, publish/expiry dates and attachment.
2. **Save** and select **Open staff preview**; check wording, dates, links and attachment.
3. **Submit for review**; the publisher sees it in the announcements list.
4. **Review**: the publisher selects **Return for changes** (a reason is required) or **Approve and publish**.
5. **Verify** in a signed-out browser: the public list and detail show the notice; archive removes it.

### 9.2 Verified behaviour

- Editor cannot publish/archive; the server returns 403.
- Publisher can publish/archive.
- The public API returns only published, unexpired notices.
- An expired published notice is hidden.
- Archive removes the public detail; restore returns it to draft.
- The audit log records submit/publish/archive transitions with actor and timestamps.

### 9.3 Gaps

- No email/in-app notification to the publisher.
- No pending-review queue; the publisher must open the collection.
- No “schedule for later” explanation beyond the publish date; the date is a gate, not a scheduler UI.
- No attachment preview in the list; the editor must open the record.
- No bulk expiry management.

### 9.4 Announcement verdict

**VERIFIED** for the workflow. **PARTIAL** for the staff experience: it works, but it depends on two people polling the admin and knowing where to look.

---

## 10. Faculty and staff profiles

### 10.1 Faculty self-service design

The intended flow is:

1. Admin/publisher creates a faculty profile and links it to the faculty user via the `user` relationship.
2. Faculty signs in, opens Faculties, edits their own profile.
3. Faculty submits for review.
4. Publisher verifies qualifications and approves.
5. Public `/faculty/[slug]` updates without a deploy.

The access rules support this:

- Faculty read: published + own profile (`user = user.id`).
- Faculty update: own profile only.
- `verificationStatus`, `emailApproved` and `user` are publisher-only.
- Publication requires `verificationStatus=verified` and approved photo.

### 10.2 What was not verified

No synthetic faculty profile is linked to `wp2.faculty@example.test`. The audit did not create one because that would require changing a faculty record and a user link; the safer conclusion is **not verified**. The faculty account can read only its own user record and published content, and faculty album creation is 403, but the “edit own profile → submit → approve → public” path was not exercised end to end.

**Finding AUD-25 (Medium).** Before staff rollout:

- create a linked synthetic profile,
- have the faculty account edit a draft,
- submit it,
- have the publisher verify/approve,
- verify the public detail and the email consent behaviour,
- then delete the fixture.

### 10.3 Staff profiles

Staff profiles are publisher/admin-managed, require verification to publish, and expose email only with consent. This is appropriate for technical staff who do not need self-service. The public `/faculty/technical-staff` page still renders legacy markup until `usePublishedStaff=true`.

### 10.4 Content governance

The admin cannot verify facts for the department. It can only record a status. The publisher must have source documents for qualifications, designations and emails; otherwise “verified” is just a checkbox. The user guide should say this explicitly.

---

## 11. Users, lockout and disabled accounts

### 11.1 Lockout

A synthetic account was created and five wrong passwords were submitted:

| Attempt | Result |
| --- | --- |
| 1–5 | 401 “The email or password provided is incorrect.” |
| 6 | 401 “This user is locked due to having too many failed login attempts.” |
| Correct password while locked | 401, same lockout message |

The lock lasts 10 minutes. The account was deleted after the test.

**Gap:** the admin UI does not show a clear “Unlock” action or document how to clear a lock. A staff member who mistypes five times must wait or ask an admin who knows the procedure. See AUD-29.

### 11.2 Disabled accounts

A synthetic account was created, signed in, then disabled:

| Action | Result |
| --- | --- |
| Login after disable | 403 “This account has been disabled. Contact a technical administrator.” |
| Existing token `/api/users/me` | 403 |
| Existing token create album | 403 |
| Existing token `/admin` | 307 |
| Existing token read published announcements | 200 (public data only) |

This is correct: disabling an account removes protected capabilities immediately, while public content remains public.

### 11.3 Account creation

The create form requires email, password, confirm password, name, role and status. It does not send an invitation email; the admin chooses the initial password. There is no “force password change on first login” control visible in the form. This is acceptable for a small staff group but should be documented.

---

## 12. Audit logs

### 12.1 What is recorded

`auditWorkflowChange` records transitions to `published`, `archived`, `in_review` and `rejected`:

```text
announcements 158: published -> archived
announcements 158: in_review -> published
announcements 158: draft -> in_review
```

Each entry stores action, collection slug, document ID, actor, from/to status, summary and timestamp. Draft saves are deliberately ignored.

### 12.2 Scoping

| Role | Entries visible |
| --- | --- |
| Admin | All (547 in synthetic history) |
| Publisher | All (547) |
| Editor | Own actions (117) |
| Faculty | Own actions (12) |

This matches the intended policy: publishers review decisions; contributors see their own status.

### 12.3 Gaps

- No login/logout/failed-login events.
- No user create/disable/role-change events.
- No media consent/visibility approval events.
- No Site Settings changes.
- No deletions.
- No export or retention policy.

**Finding AUD-27 (Medium).** The audit is a publishing decision log, not a security audit log. For a department site with multiple staff, at least account and media-approval events should be recorded.

---

## 13. Site Settings

### 13.1 Fields

| Field | Current value | Effect |
| --- | --- | --- |
| Use published news | false | Home uses legacy notices |
| Use published faculty | false | `/faculty` uses legacy list |
| Use published staff | false | `/faculty/technical-staff` uses legacy list |
| Use published resources | false | `/resources` uses legacy notes |
| Department name | default | Display only |
| College name | default | Display/JSON-LD |
| Canonical base URL | `http://localhost:3000` | **Not consumed** |
| Contact email | null | Not shown |
| Contact phone | null | Not shown |
| Address | null | Not shown |

### 13.2 Problems

- The switches are the bridge between the CMS and the restored public design. They are all off, so the CMS is not the source of truth for the pages the owner will test first.
- The help text says “Enable after reviewing the published collection. An empty collection shows an empty section.” There is no preview or guard; an admin can empty the home page with one checkbox.
- `canonicalBaseUrl` is a trap: it looks authoritative but is unused. The real origin is `NEXT_PUBLIC_SITE_URL`. Remove the field or wire it.
- Publisher can see the nav item but cannot save; another UI/permission mismatch.

---

## 14. Staff preview

### 14.1 Behaviour

- URL: `/preview/[collection]/[id]`.
- Requires a staff session; anonymous requests redirect to `/admin/login`.
- Shows the latest draft revision, not the published version.
- Banner: “Staff preview — not public”.
- `noindex, nofollow`; never linked from the public site.
- “Back to the editor” and “View the live page” links.

![Staff preview](final-evidence/screenshots/34-admin-staff-preview.png)

### 14.2 Why it matters

This is the publisher’s safety net. It lets them see exactly what the editor sees before approving, without exposing a draft URL. It works for the gallery album that was tested and is wired into every workflow collection via `workflowAdmin`.

### 14.3 Gap

There is no “compare with published version” view. When a published record has a draft revision, the preview shows the draft; the publisher must remember what is live. A side-by-side diff would reduce accidental regressions, especially for long notices.

---

## 15. Mobile and responsive admin

### 15.1 Dashboard

At 390 px, the dashboard collapses to a menu button and a single-column layout. The sidebar opens as an overlay. No horizontal overflow or unusable control was observed.

![Admin dashboard mobile](final-evidence/screenshots/43-admin-dashboard-mobile.png)

### 15.2 Album edit

The album edit at 390 px is long but scrollable. Workflow buttons appear at the top, fields stack, and the relationship pickers remain usable. It is not a comfortable photo-management experience on a phone, but it is functional for a quick review.

![Album edit mobile](final-evidence/screenshots/44-admin-album-edit-mobile.png)

### 15.3 Verdict

**VERIFIED** for basic mobile access. **PARTIAL** for mobile content production: uploading and captioning a 10-photo album on a phone would be slow. The primary staff workflow should be desktop/tablet.

---

## 16. UX and accessibility findings

| Finding | Severity | Detail |
| --- | --- | --- |
| Sidebar shows all collections to all roles | High | AUD-20; server scoping works, UI misleads |
| Read-only album form has no explanation | Medium | AUD-24; looks broken to editor/faculty |
| No pending-review queue | Medium | AUD-26; publisher polls collections |
| No review notification | Medium | AUD-26; no email adapter |
| No bulk media approval | Low | AUD-28; 10-photo album needs 10 edits |
| No role explanations on user form | Low | AUD-30; over-granting risk |
| No dashboard quick actions | Low | AUD-31; navigation-heavy |
| No unlock procedure | Low | AUD-29; lockout works, recovery undocumented |
| Mobile album editing is slow | Low | Functional but not optimized |
| Default Payload visual language | Low | Consistent, but not department-branded; not a blocker |

**Accessibility:** the admin was not part of the 14-route axe scan. The default Payload components are generally accessible, but the custom workflow panel, confirmation prompts and mobile menu were not independently axe-tested. Add the admin to the manual accessibility pass before staff rollout.

---

## 17. Security findings

| Finding | Severity | Detail |
| --- | --- | --- |
| Password recovery non-functional | High | AUD-21; no email adapter; console-only reset |
| Sidebar overexposure | High | AUD-20; UI clarity, not data leak |
| Logout does not revoke JWT | Medium | AUD-22; replayed token valid until 8h expiry |
| No MFA | Medium | AUD-23; admin/publisher password-only |
| No login/role/media audit | Medium | AUD-27; workflow-only audit |
| No edge/IP login rate limit | Medium | AUD-40; per-account lockout only |
| No admin axe/manual AT pass | Medium | Default components assumed accessible; not verified |
| No forced password change on first login | Low | Admin sets initial password; document it |

**What is good:** server-side role checks, disabled-account denial, draft isolation, publisher-only verification/consent fields, media approval gate, referenced-media delete guard, `noindex`/`no-store` on admin/preview/API, `HttpOnly`/`SameSite` cookie, lockout.

---

## 18. Admin findings register

This table is a portal-specific view of the master register in [`FINAL-COMPREHENSIVE-AUDIT.md`](FINAL-COMPREHENSIVE-AUDIT.md#14-findings-register).

| ID | Severity | Finding | Recommended action |
| --- | --- | --- | --- |
| AUD-20 | High | Every role sees every collection/global in the sidebar | Scope nav by role; add “My profile/My media/My submissions” |
| AUD-21 | High | Password recovery non-functional | Configure email or document admin-assisted reset |
| AUD-22 | Medium | Logout does not revoke JWT | Server-side revocation or shorter expiry |
| AUD-23 | Medium | No MFA | Enable MFA for admin/publisher |
| AUD-24 | Medium | Read-only album form unexplained | Add role/ownership banner and next step |
| AUD-25 | Medium | Faculty self-service unverified | Linked fixture + end-to-end test |
| AUD-26 | Medium | No review queue/notification | Dashboard queue + email/in-app notify |
| AUD-27 | Medium | Audit coverage narrow | Add login, role, media approval, settings, delete |
| AUD-28 | Low | No bulk media approval | Bulk approve for publishers |
| AUD-29 | Low | Unlock procedure undocumented | Add admin unlock action/runbook |
| AUD-30 | Low | Role explanations missing | Add permission descriptions to user form |
| AUD-31 | Low | No dashboard quick actions | Add pending counts and shortcuts |

---

## 19. Recommendations

### Before staff training

1. Fix the sidebar so each role sees only relevant work.
2. Add a read-only explanation to the album form for non-owners.
3. Configure email or write a one-page admin-assisted password reset procedure.
4. Add a pending-review queue to the dashboard.
5. Document the unlock procedure and test it.
6. Add role descriptions to the user create form.
7. Link one synthetic faculty profile to the faculty account and run the full self-service test.

### Before public launch

8. Revoke sessions on logout; add MFA for privileged accounts.
9. Expand the audit log to account, media and settings actions.
10. Add bulk media approval.
11. Add admin axe/manual accessibility checks.
12. Add a “compare draft vs published” view to the staff preview.
13. Add a publish confirmation that warns when `listOnCampusGallery` is off or a cover is missing.

### Later

14. Staff notifications (email or in-app).
15. Bulk scheduling/expiry management for notices.
16. Media duplicate detection by checksum.
17. Department-branded admin theme (optional).

---

## 20. Evidence index

### Screenshots used in this report

| File | Subject |
| --- | --- |
| `01-anonymous-admin-redirect.png` | Anonymous `/admin` redirect |
| `02-anonymous-preview-redirect.png` | Anonymous preview refusal |
| `03-login-desktop.png` | Login desktop |
| `04-login-mobile.png` | Login mobile |
| `05-login-invalid-credentials.png` | Invalid credentials |
| `10-admin-dashboard.png` | Admin dashboard |
| `10-publisher-dashboard.png` | Publisher dashboard |
| `10-editor-dashboard.png` | Editor dashboard |
| `10-faculty-dashboard.png` | Faculty dashboard |
| `11-admin-gallery-list.png` | Gallery list, admin |
| `11-faculty-gallery-list.png` | Gallery list, faculty (no Create New) |
| `13-editor-workflow-panel.png` | Editor workflow panel |
| `14-admin-announcements-list.png` | Announcements list |
| `14-admin-users-list.png` | Users list |
| `14-admin-media-list.png` | Media list |
| `31-admin-album-edit-full.png` | Album edit, full |
| `32-admin-album-workflow.png` | Album workflow actions |
| `33-admin-album-add-photo-picker.png` | Add-photo picker |
| `34-admin-staff-preview.png` | Staff preview |
| `35-admin-media-create.png` | Media create |
| `36-admin-user-create.png` | User create |
| `37-admin-site-settings.png` | Site Settings |
| `38-admin-audit-logs.png` | Audit log list |
| `39-admin-audit-entry.png` | Audit entry |
| `42-editor-album-edit.png` | Editor album edit, read-only |
| `42-faculty-album-edit.png` | Faculty album edit, read-only |
| `43-admin-dashboard-mobile.png` | Admin dashboard, mobile |
| `44-admin-album-edit-mobile.png` | Album edit, mobile |
| `45-public-album-detail.png` | Public album detail |
| `46-admin-media-list.png` | Media list, second capture |
| `47-admin-media-bulk-upload.png` | Bulk upload control |
| `48-forgot-password-logged-out.png` | Forgot password, signed out |
| `49-forgot-password-submitted.png` | Forgot password submitted |
| `23-public-gallery-desktop.png` | Public gallery |

### Machine-readable evidence

| File | Contents |
| --- | --- |
| `admin-walkthrough.json` | Login, anonymous, four roles, permission probes, public entry, gallery, console problems |
| `admin-detail.json` | Album fields, media fields, user fields, preview, forgot, disabled account, audit, sidebar |
| `auth-boundary.json` | Draft isolation, disabled token, cleanup |
| `media-bulk-probe.json` | Media list, bulk input, forgot-password states |
| `database-inventory.json` | Tables, rows, columns, constraints, indexes, migrations |
| `storage-inventory.json` | Bucket, objects, bytes |
| `http-probe.json` | Admin/preview/API headers and auth behaviour |

### Reproducing

The admin harnesses create and delete synthetic accounts/albums. Do not point them at production.

```powershell
$env:PORT = 3001
$env:SITE_ORIGIN = 'http://localhost:3001'
npm run dev

# second shell
node scripts/audit/audit-admin-walkthrough.mjs
node scripts/audit/audit-admin-detail.mjs
node scripts/audit/audit-auth-boundary.mjs
node scripts/audit/audit-media-bulk.mjs
```

---

**Admin verdict:** the portal is a credible foundation with real server-side controls and a working publishing workflow. It is not yet a polished, recoverable, role-aware staff product. The gap is concentrated in navigation clarity, recovery/MFA, notifications/queues and the read-only-state explanation.

## Staff portal follow-up (8 December)

The December 7 native-CMS findings remain the baseline. The separate staff branch introduces an invited sign-in page and a role-scoped activity dashboard under /staff. Its first gallery spike verified that changing a published album through a draft save preserves the existing public revision. See [the redesign verification record](ADMIN-REDESIGN-VERIFICATION.md) for coverage and open acceptance gates.
