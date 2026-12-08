# Master implementation plan: Sri Indu CSIT staff portal

## 1. Mission

Build a branded, production-quality staff portal over the existing Payload backend, so that non-technical department staff can do their daily work without the native CMS. Use the real database, authentication, access rules, object storage and publishing workflow. No mockups, fake data, fake statistics or placeholder actions.

**The test that matters:** an editor, unaided, creates a 25-photo album from a phone or laptop, and a publisher reviews, approves and publishes it in one sitting.

## 2. Rules

1. **The public website is frozen.** No changes to its pages, components, CSS, assets or behaviour, including the Contact page Staff Login link. Admin code lives in its own route group, layout, styles and assets.
2. **The server is the security boundary.** Every operation enforces access. Local API calls made for a user pass `user` and `overrideAccess: false`. Never trust a role sent by the client. Hiding a button is not authorization.
3. **No second authentication system.** Use the existing Payload sessions.
4. **Admin pages only.** Add or edit files only in `src/app/(staff)/`, `src/components/staff/`, `public/staff/`, new staff tests and `docs/` (plus `PROJECT_STATUS.md`). Everything else is protected, including public and preview pages, the native CMS, collections, access rules, hooks, migrations, `next.config.ts`, the Payload config and dependencies. If a feature needs a change there, stop that item, explain it and wait for approval. Work on a separate branch against a separate development database and media bucket.
5. **No push, deploy, paid service, real content migration or deletion of existing data or media.**
6. **Where this plan and the code disagree, the code describes current behaviour.** Record the conflict, and do not invent fields, collections or capabilities.
7. Work and report in English.

## 3. Read first

Check the actual Git HEAD and status. Then read `AGENTS.md`, `PROJECT_STATUS.md`, the five audit documents in `docs/audit/`, the admin screenshots, the collection definitions, access rules, workflow hooks, media pipeline and the public design tokens.

## 4. Facts the design must respect

These come from the 7 December 2026 audit. Verify each in AD-0.

| Fact | Consequence for the portal |
|---|---|
| Alt text is required to create a media record | Collect alt text in the upload queue, before upload |
| Only publishers and admins can set consent status and visibility | Editors see these as read-only and can add consent notes if access rules allow |
| Upload limit is 30 per minute per staff member | A large batch plus retries must pace itself and wait, not fail |
| Images are limited to 5 MB and 50 MP; MP4 to 25 MB; HEIC is not accepted | Phone photos need preparation in the browser |
| There is no bulk media approval | A 25-photo album currently needs 25 separate approvals |
| Gallery albums have no event date field | Show the linked event's date; adding a field needs owner approval and a migration |
| A published album appears in `/gallery` only if `listOnCampusGallery` is on | Make this a clear, visible choice |
| Only an admin can permanently delete | Others get archive |
| Restore returns a record to draft | Never label it "republish" |
| There is no replace-file operation | "Replace" means swapping the album's reference to another media record |
| Concurrent editing is not proven safe | Detect stale saves; do not overwrite silently |
| No email adapter, MFA or token revocation | Do not present any of these as working |
| `public/Assets` is generated and gitignored | Admin imagery needs its own committed, optimized copies |
| Placement reports and several other collections do not feed public pages | Tell staff, on the screen, where each record will or will not appear |

## 5. Delivery in two releases

Every existing admin capability is in scope. It ships in two releases so that the owner can use and correct the daily workflows before the rest is built.

**Release 1: daily work**
Login and account screens, app shell, four dashboards, media library, gallery albums, announcements, events, review queue, own faculty profile.

**Release 2: everything else**
Faculty and staff management, achievements, pages, facilities, resources, academic years, programs, regulations, subjects, companies, placement reports, site settings, user accounts, audit log.

**Access during transition:** the native CMS stays as it is, so every role can fall back to it.

## 6. Routes

- Build the new portal at `/staff`, with its own login page and layout.
- Leave the native CMS at `/admin`, and the APIs, unchanged.
- The portal uses the existing Payload sessions and APIs.
- Keep portal pages dynamic and `noindex` from within the staff layout. If extra headers need `next.config.ts`, ask first.
- The existing staff preview still links back to the native editor and sends signed-out users to `/admin/login`. Record this as a known limitation.
- Pointing the public Staff Login link or `/admin` visitors to `/staff` is a small, separate change, made only after the owner accepts the portal.
- Restricting the native CMS to technical administrators is also a later, separately approved change.

## 7. Design system

- Take tokens from the repository, not from memory. Expected: blue `#1d4ed8`, navy `#0f2b82`, Outfit headings, Plus Jakarta Sans body, Font Awesome icons, the college emblem and campus photography.
- White and restrained neutral surfaces. Dense enough for real work.
- One shared set of components: button, field, table, badge, card, dialog, navigation, tabs, menu, toast, empty, loading and error states.
- Avoid gradients, glass effects, neon, decorative charts or illustrations, oversized type, mixed icon sets and unnecessary animation.
- Use plain language: "Send for approval", "Waiting for HOD", "Live on website". Do not show staff slugs, IDs, checksums or storage fields.
- Put no accreditation or placement claims on login or dashboard screens.

Responsive and accessible behaviour is part of every screen from the start: 360, 390, 768, 1024 and 1440 px; WCAG 2.2 AA; labelled fields; visible focus; keyboard alternatives to drag and drop; accessible dialogs; announced upload progress and errors; reduced motion; no horizontal overflow.

## 8. Specifications

### 8.1 Sign-in and account

- Split layout: optimized campus photograph and department identity on one side; emblem, email, password, show/hide toggle and Sign in on the other; link back to the website. Collapse the photograph on small screens.
- Handle empty or invalid input, wrong credentials, disabled account, lockout, network failure, double submit, existing session and password managers.
- **Forgot password:** while no email service exists, show no form and no "email sent" message. Say that the technical administrator resets passwords. Keep any reset screen disabled until email works.
- Session expired, access denied, profile and change password use the same design. Do not claim that changing a password or signing out ends other sessions.
- No fake MFA or "remember me".

### 8.2 Shell and dashboards

Collapsible sidebar, header, breadcrumbs, name and role, sign out, mobile navigation. Navigation comes from the same access policies the server enforces.

Each dashboard answers "what needs my attention?" with real counts and direct links:

| Role | First on screen |
|---|---|
| Publisher | Items waiting for review, media waiting for consent, recently published |
| Editor | Returned items with the reviewer's note, my drafts, submitted items, create album or notice |
| Faculty | My profile and its status, my uploads, my submissions |
| Admin | The publisher view plus accounts, settings, audit log and link to the native CMS at `/admin` |

Faculty cannot create albums today. Keep it that way unless the owner changes the policy.

### 8.3 Upload component (shared by media library and albums)

- Drag and drop, multi-select and mobile photo picker.
- **Prepare images in the browser:** correct orientation, resize to a sensible maximum (propose 2560 px long edge), convert to an accepted format and bring under 5 MB. Handle or clearly reject HEIC. The server still validates and re-processes every file.
- Per-file alt text before upload, with a helper that applies a shared event description to selected files for the user to edit. Never invent alt text from filenames.
- Bounded concurrency (start with 3), per-file and overall progress, cancel, remove, retry one or all failed.
- On a rate limit response, pause, show the wait and resume.
- Report partial success honestly. A retry must not create a duplicate record.

**Hosting limit:** Vercel Functions [accept 4.5 MB request bodies by default](https://vercel.com/docs/errors/FUNCTION_PAYLOAD_TOO_LARGE). Prepare images to stay under 4 MB, and show the real limit for videos and PDFs. Direct-to-storage upload for larger files changes storage settings, so it is separate, owner-approved work.

### 8.4 Media library

Grid and list, search, type and status filters, previews, size, date, consent, visibility and "used in". Edit metadata, pick media for a record, delete (admin only, blocked when referenced).

**Bulk review for publishers:** show thumbnails with alt text and consent notes, let the publisher select items they have looked at, and confirm "Approve consent and make public for N items". Nothing is selected by default. Each item goes through normal access checks, failures are listed individually, and failed items stay pending. Use the existing update API. Media approvals are not written to the audit log today; adding that is separate, owner-approved work.

### 8.5 Gallery albums

**List:** cover, title, category, academic year, linked event date, photo and video counts, status, last update, search, filters, sort and pagination.

**Create and edit, five steps.** The draft is saved on the server at step 1, and every later step saves to it.

1. **Details:** title, description, academic year, category, optional event, "Show on the Campus Gallery page" (on by default in the form, with an explanation). Generate the slug; lock it after first publication.
2. **Upload or choose** photos and videos.
3. **Arrange:** cover, order, captions, credits, alt text, consent notes. Videos need an approved poster and a captions note. Removing an item never deletes the shared media.
4. **Preview:** the existing staff preview.
5. **Submit:** list anything missing, submit once, show the status the server returns. Publishers see Publish when the gates pass, with a link to bulk review when media is pending.

**Published albums:** edits create a draft revision while the live version stays unchanged. Prove this in AD-0, because the whole editing flow depends on it. Archive and restore follow existing rules.

**Do not lose work:** autosave or explicit save at each step, warn on unsaved navigation, recover after session expiry or network loss, and warn when someone else has saved a newer version. Keep no tokens or media in browser storage.

### 8.6 Review queue

One list across all content types: title, type, submitter, submitted time (from the audit log), media pending, verification needed, preview. Approve and publish, or return with a required note. Confirm consequential actions. Show what is currently live when reviewing a revision.

### 8.7 All other content (Release 2)

Build list and form screens from shared components, driven by the collection definitions where practical. Support the field types actually in use, including rich text, relationships, arrays and uploads. Each screen has validation, search, permitted actions and empty, loading and error states.

- Site settings: warn before enabling a content switch whose collection is empty. Do not offer the unused canonical URL field as if it works.
- User accounts: explain each role in one line and default to the least privilege.

## 9. Order of work

Build one complete slice early, then widen.

| Package | Work | Exit |
|---|---|---|
| AD-0 | Inventory every capability per role and map it to a screen; spikes for staff sign-in at `/staff`, draft revisions and uploads; baselines | `docs/plans/ADMIN-PORTAL-REDESIGN.md` |
| AD-1 | Design system, login, shell, one dashboard | **Stop and show the owner screenshots** |
| AD-2 | Upload component and media library with bulk review | Browser tests pass |
| AD-3 | Gallery albums and review queue | Section 10 workflow passes |
| AD-4 | Announcements, events, faculty profile, remaining dashboards | **Release 1 owner review** |
| AD-5 | Release 2 screens | Every mapped capability exists |
| AD-6 | Security, accessibility and regression pass, documentation | Ready for owner acceptance |

After the AD-1 approval, continue without pausing except at the Release 1 review or an owner-gated decision. While waiting, continue work that does not depend on the answer. Keep the plan document current so another session can resume.

## 10. Acceptance workflow

Run in a real browser with synthetic data, at desktop and 390 px.

1. Editor signs in and creates an album.
2. Selects 25 photos at once, including some over 5 MB.
3. One upload is deliberately failed and retried, with no duplicate.
4. Orders photos, selects a cover, completes metadata.
5. Saves, signs out, resumes and submits.
6. Publisher signs in, bulk-reviews media and returns the album with a note.
7. Editor corrects and resubmits.
8. Publisher publishes. The album appears on `/gallery` and its detail page.
9. A published album is edited; the public version stays unchanged until approval.
10. Publisher archives it (public removal confirmed) and restores it to draft.

Also link a synthetic faculty profile to the faculty account and prove edit, submit, approve and public update. This has never been verified.

## 11. Gates

- **Scope:** at every checkpoint, list the files changed since the starting commit. Any file outside the allowed locations without recorded approval fails the checkpoint.
- **Permissions:** for each role, test direct URLs and direct API calls, including publish, archive, delete, consent, other people's records and native CMS routes. Check disabled and locked accounts.
- **Public parity:** all 15 original views at three viewports (45 comparisons) and all 51 interaction assertions match the approved baseline. Run with the baseline content, after synthetic fixtures are cleaned up, since a test album changes the gallery grid. Do not loosen tolerances.
- **No leakage:** admin styles and scripts do not load on public routes.
- **Tests:** existing unit, integration and browser tests pass. Do not edit existing tests to make them pass.
- **Accessibility:** automated scans plus a keyboard pass on every portal screen. State that screen-reader testing is outstanding unless it was done.

## 12. Deliverables

- `docs/plans/ADMIN-PORTAL-REDESIGN.md` (capability map, decisions, progress)
- `docs/architecture/ADMIN-FRONTEND.md` (routes, access, upload path)
- `docs/audit/ADMIN-REDESIGN-VERIFICATION.md` (commands, test counts, exit codes, screenshots, permission matrix, limitations)
- Updated `ADMIN-USER-GUIDE.md`, `ADMIN-PORTAL-AUDIT.md` and `PROJECT_STATUS.md`

Commit locally at verified checkpoints. Screenshots or a successful build alone do not count as verification.

## 13. Done means

- Staff can do every task their role allows in the portal, in plain language, on desktop and mobile.
- The section 10 workflow and section 11 gates pass.
- Unsolved issues are listed openly: email recovery, MFA, token revocation, hosted upload limit and any other.
- The work is ready for owner acceptance. Deployment is a separate decision.

This plan does not clear the site's launch blockers (public performance, test content, caching, backups, monitoring). Those remain separate work.
