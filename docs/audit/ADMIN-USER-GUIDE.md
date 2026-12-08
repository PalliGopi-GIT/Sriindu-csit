# Staff guide — publishing on the CSIT department platform

**Version:** audit baseline, 7 December 2026 (branch `upgrade/v2`, commit `17d5dba`)  
**Audience:** HOD/publisher, editor/coordinator, faculty, technical administrator  
**Portal:** `/admin` on the department site  
**Companion documents:** [`ADMIN-PORTAL-AUDIT.md`](ADMIN-PORTAL-AUDIT.md) (what was tested), [`../runbooks/staff-publishing.md`](../runbooks/staff-publishing.md), [`../runbooks/campus-gallery.md`](../runbooks/campus-gallery.md)

> **Read this first.** This guide describes the system as it exists at the audit commit. The public home page, faculty directory, technical-staff page, resources page and placements page still use the original static content; the four “Use published …” switches in Site Settings are off. Notices, events, achievements, gallery albums and their detail pages are database-driven. The guide marks where that matters.

---

## 1. Your role and what it can do

There are four staff roles. Ask the technical administrator to give you the smallest role that lets you do your job.

| You can… | Faculty | Editor / coordinator | Publisher / HOD | Technical admin |
| --- | --- | --- | --- | --- |
| Sign in | Yes | Yes | Yes | Yes |
| Create a notice, event, album, achievement | No | Yes | Yes | Yes |
| Edit your own drafts | — | Yes | Yes | Yes |
| Edit your own faculty profile | Yes, if linked | — | Yes | Yes |
| Upload photos, PDFs and videos | Yes | Yes | Yes | Yes |
| Approve photo consent and public visibility | No | No | Yes | Yes |
| Submit for review | Own profile | Yes | Yes | Yes |
| Publish, unpublish, archive | No | No | Yes | Yes |
| Verify faculty/staff details and email consent | No | No | Yes | Yes |
| Delete records or media | No | No | No | Yes |
| Create/disable accounts, change Site Settings | No | No | No | Yes |
| Read the audit log | Own actions | Own actions | All | All |

**Two rules that prevent most mistakes**

1. **Saving is not publishing.** A saved record stays a draft. The public site changes only after a publisher selects **Approve and publish**.
2. **Photos and videos are approved separately from the record that uses them.** A publisher must approve the media’s consent and visibility before the album, notice or profile can be published.

---

## 2. Signing in and out

### 2.1 Sign in

1. Open the department site and select **Staff Login** in the footer (or go to `/admin` directly).
2. Enter the email address and password issued to you by the technical administrator.
3. Select **Login**. You land on the admin dashboard.

Your session lasts **8 hours**. If the browser is closed, you will normally be asked to sign in again.

![Login](final-evidence/screenshots/03-login-desktop.png)

### 2.2 Sign out

Select your account menu and **Logout**. On a shared or departmental computer, also close the browser. The session cookie is cleared on logout; do not share your password or leave a signed-in browser unattended.

### 2.3 If you cannot sign in

| Symptom | Meaning | What to do |
| --- | --- | --- |
| “The email or password provided is incorrect.” | Wrong password, or the account does not exist | Check the address; retype the password carefully. |
| “This user is locked due to having too many failed login attempts.” | Five wrong attempts; locked for 10 minutes | Wait 10 minutes, then try once with the correct password. If it still fails, ask the technical administrator. |
| “This account has been disabled. Contact a technical administrator.” | Your account was disabled | Contact the technical administrator. Do not create another account. |
| “Forgot password?” shows “Email Sent” but no email arrives | **Known limitation:** email is not configured yet | Ask the technical administrator to reset the password manually. Do not keep retrying. |

> **Known limitation at this baseline:** password recovery by email does not work because no mail service is connected. The “Email Sent” message is generic and does not mean a message was delivered. A technical administrator must reset passwords from the Users collection until email is configured.

### 2.4 The sidebar

All roles currently see the same collection list: Users, Audit Logs, Media, Announcements, Events, Achievements, Pages, Academic Years, Programs, Regulations, Subjects, Resources, Faculties, Staff, Gallery Albums, Facilities, Companies, Placement Reports and Site Settings.

**Seeing an item does not mean you can change it.** The server enforces your role. If a screen opens with every field greyed out, or a **Create New** action returns “You are not allowed to perform this action”, you do not have permission for that record. Ask a publisher or the technical administrator; do not try to work around it.

---

## 3. The publishing workflow

Every publishable record moves through the same states:

```text
DRAFT ──► IN REVIEW ──► PUBLISHED ──► ARCHIVED
  ▲           │             │             │
  │           ▼             │             │
  └──── RETURNED FOR CHANGES ◄────────────┘
              (rejected)
```

| State | What it means | Who acts next |
| --- | --- | --- |
| **Draft** | Private. Only you (and publishers/admins) can see it. | Editor finishes and submits. |
| **In review** | Waiting for a publisher. The public site still shows the last published version, if any. | Publisher approves or returns it. |
| **Published** | Live on the public site (subject to dates, expiry and the page reading the collection). | Anyone may archive it; editing creates a draft revision. |
| **Returned for changes** | The publisher sent it back with a reason. Read the reviewer note. | Editor fixes and resubmits. |
| **Archived** | Removed from public lists and search. Not deleted. | A publisher can restore it to draft. |

### 3.1 The workflow panel

Open any publishable record and look for the **Publishing workflow** panel above the fields.

- The coloured badge shows the current state.
- **Open staff preview** opens the saved draft in a private preview window with a “Staff preview — not public” banner.
- The buttons change with your role and the state. An editor sees **Submit for review**; a publisher sees **Approve and publish**, **Return for changes**, **Archive** and **Unpublish to draft**.
- If you have unsaved edits, the buttons are disabled and the panel says **“Save your changes first; workflow actions apply to the saved version.”** Save, then act.
- A new unsaved record says: **“Save this item as a draft first. The review actions appear once it has an ID.”**

![Editor workflow panel](final-evidence/screenshots/13-editor-workflow-panel.png)

### 3.2 Publishing is a two-person decision

The intended pattern is:

1. An editor prepares the record and submits it.
2. A publisher reads the content, checks the source, opens the staff preview and either approves it or returns it with a written reason.

A publisher can also create and publish directly. For departmental notices, prefer the two-person path: it leaves an audit trail and a second pair of eyes.

### 3.3 Returning a record

A publisher selects **Return for changes**, types a reason and selects **Confirm return**. The reason is required and is shown to the editor as the **Reviewer note**. The record moves to **Returned for changes**; the editor edits and submits again.

### 3.4 Archiving and restoring

- **Archive** asks for confirmation: “Archive this item? It will disappear from the public site.”
- **Unpublish to draft** asks: “Unpublish this item and keep it as a draft?”
- **Restore to draft** brings an archived item back for editing. It does **not** republish it automatically.

Archiving is the normal way to withdraw content. Nothing is deleted. Only a technical administrator can permanently delete a record, and a media file that is still referenced by a record cannot be deleted at all.

---

## 4. Publishing a notice (announcements)

**Target:** a trained editor and publisher can publish a notice in under five minutes without a developer or a deployment.

### 4.1 As the editor

1. Open **Announcements → Create New**.
2. Fill in:
   - **Title** — the exact public title.
   - **Slug** — lowercase words separated by hyphens, for example `semester-exam-timetable`. Do not change it after publishing unless you intend to change the public URL.
   - **Excerpt** — one or two sentences for lists and search.
   - **Body** — the full notice. Use headings and lists; do not paste unverified claims.
   - **Published At** — leave blank to publish as soon as it is approved, or set a future date to hold it back.
   - **Expires At** — optional. After this instant the notice disappears from public lists and search automatically.
   - **Pinned** / **Priority** — optional; pinned and higher-priority notices sort first.
   - **Attachment** — an approved PDF or image from Media, if the notice has one.
3. Select **Save Draft**.
4. Select **Open staff preview** and check the wording, dates, links and attachment.
5. Select **Submit for review**.

![Announcements list](final-evidence/screenshots/14-admin-announcements-list.png)

### 4.2 As the publisher

1. Open **Announcements** and find the record marked **In review**. (There is no notification yet; you must check the collection.)
2. Read the notice against its source. Open **Open staff preview**.
3. Choose one:
   - **Approve and publish** — the notice goes live.
   - **Return for changes** — type the reason, then **Confirm return**.
4. Open the public **/announcements** page in a signed-out browser and follow the notice to its detail page. Check title, dates, body and attachment.
5. To withdraw it later, select **Archive** and confirm; re-check the public list and detail URL.

### 4.3 What the public sees

- `/announcements` lists published, unexpired notices.
- `/announcements/[slug]` shows the detail page.
- Expired notices drop out automatically, including exactly at the expiry instant.
- The **home page news rotator is not connected yet.** It still shows the original static notices. Publishing a notice updates the announcements page, not the home page, until an administrator enables **Use published news** in Site Settings and the home layout is wired to the collection.

### 4.4 Checklist before you submit

- [ ] Title, dates and attachment match the signed source.
- [ ] No student names, phone numbers or personal data that should not be public.
- [ ] No unverified placement, accreditation or ranking claim.
- [ ] Slug is stable and readable.
- [ ] Expiry is set if the notice is time-limited.
- [ ] Staff preview looks correct.

---

## 5. Gallery albums and the memories archive

This is the workflow behind “Preserve Our CSIT Journey”. It has two parts: **media** (the photos and videos) and **albums** (the ordered public collection).

### 5.1 Step 1 — upload the photos (Media)

1. Open **Media → Create New** for one file, or **Bulk Upload** for a set.
2. Accepted types: JPEG, PNG, WebP, AVIF, PDF and MP4.
3. Limits: **5 MB** per image/PDF, **25 MB** per video, **50 megapixels** per image, **30 uploads per minute per staff member**.
4. Fill in:
   - **Alt** — required. Describe what the image shows for screen-reader users. “Group photo of the 2026 CSIT batch at the seminar hall”, not “IMG_2043”.
   - **Caption**, **Credit**, **Copyright** — who took it and any usage note.
   - **Consent Status** — `Approved`, `Pending` or `Denied`. Only approved media may be published.
   - **Consent Notes** — who consented, for what, and where the record is kept.
   - **Visibility** — `Private` or `Public`.
   - **Academic Year** — for example `2026-27`.
5. New uploads start **private** and **unapproved**. This is deliberate: an upload is not a publication decision.

![Media list](final-evidence/screenshots/14-admin-media-list.png)

**Bulk upload does not bulk-approve.** After a bulk upload, each photo still needs its alt text, consent status and visibility. For a ten-photo album this is ten edits; plan the time.

### 5.2 Step 2 — approve the media (publisher)

1. Open each media record.
2. Set **Consent Status** to `Approved` and **Visibility** to `Public`.
3. Save. The record now shows who approved it and when.

If a photo is not approved, the album cannot be published. The error names the media ID, for example: “Media 123 must be approved and public before this record can be published.”

### 5.3 Step 3 — create the album

1. Open **Gallery Albums → Create New**.
2. Fill in:
   - **Title** — the public album name.
   - **Slug** — stable, lowercase.
   - **List on Campus Gallery** — tick this if the album should appear in the public gallery grid. If it is unticked, the album can still be published and opened by direct URL, but visitors will not find it in the grid.
   - **Academic Year** — for example `2026-27`. Set it on every album; the memories archive is grouped by year.
   - **Category** — Academic, Cultural, Technical, Sports, Workshop or Other.
   - **Description** — a short introduction.
   - **Cover** — the image used on the album card.
   - **Items** — add each photo, with **Caption**, **Credit** and **Order**. Lower order numbers appear first.
   - **Videos** — add each video with **Title**, **Caption** and **Order** (see §5.6).
   - **External Album URL** — only for an approved external album; do not duplicate content.
   - **Event** — optional link to an event record.
3. **Save Draft**.
4. **Open staff preview** and check the cover, order, captions and credits.
5. **Submit for review**.

![Admin album edit](final-evidence/screenshots/31-admin-album-edit-full.png)

![Add photo picker](final-evidence/screenshots/33-admin-album-add-photo-picker.png)

### 5.4 Step 4 — approve and publish (publisher)

1. Open the album and check every photo and video is approved and public.
2. Open **Open staff preview**.
3. Select **Approve and publish**.
4. In a signed-out browser, open **/gallery**, use the category filter, and follow the card to the album. If **List on Campus Gallery** was unticked, open `/gallery/<slug>` directly to verify the detail page.

![Staff preview](final-evidence/screenshots/34-admin-staff-preview.png)

### 5.5 Withdrawing an album

**Archive** removes the album card and detail page from the public site. Previously public photos keep their own visibility setting; if an image must also be withdrawn from other pages, edit the media record separately. Archiving an album is not a media recall.

### 5.6 Videos

1. Upload an **MP4** only. The limit is 25 MB; trim larger exports before upload.
2. Upload a **poster** still first, get it approved, then select it in the video’s **Poster** field.
3. Fill in **Captions Note** with where the transcript or captions are kept, and optionally **Duration**.
4. Add the video to the album under **Videos**.
5. Publication is refused until the poster is approved and the captions note exists.

Visitors see the poster and a play button; no video bytes are requested until they press play. The three original gallery videos are still raw legacy files and are not yet on this pipeline.

### 5.7 Known album issues

- **Unlisted album:** a published album with **List on Campus Gallery** unticked is invisible in the grid. If a publisher cannot find an album they just approved, check that box first.
- **Editor or faculty opening an admin-created album** sees every field greyed out, no Save button and only **Open staff preview**. That is the server’s ownership rule, not a fault: an editor can update only records they created; faculty cannot update albums. Ask the album’s creator or a publisher to make the change.
- **No bulk approval:** a large album takes one edit per photo.
- **No side-by-side draft/published comparison:** the staff preview shows the draft; remember what is currently live.

---

## 6. Faculty and staff profiles

### 6.1 Who can do what

- **Publisher/admin** creates a profile, verifies qualifications and designations against a source document, and links the profile to the person’s login via the **User** field.
- **Faculty** can edit their own linked profile (bio, specialization, photo), then submit it for review. They cannot verify themselves, publish themselves, or change their email consent.
- **Staff** profiles are publisher-managed; technical staff do not need a login.

### 6.2 Publishing rules

A faculty or staff profile cannot be published unless:

- **Verification Status** is `Verified source on file`, and
- the photo (if any) is approved and public, and
- the email is shown only when **Email Approved** is ticked.

![Users list](final-evidence/screenshots/14-admin-users-list.png)

### 6.3 Content standard

The CMS records a verification status; it cannot verify facts. Before ticking **Verified**:

- match the name, designation and qualifications to an official document,
- confirm the correct email domain with the person (the legacy site mixes `srindu.edu.in` and `sriindu.ac.in`),
- obtain consent before publishing an email or phone number,
- never invent a qualification, award or joining date.

> **Known limitation:** the full “faculty edits own profile → submits → publisher approves → public updates” path has not been verified end-to-end in this audit, because no synthetic profile was linked to the faculty account. Treat the first real use as a supervised pilot.

### 6.4 Public directory switches

`/faculty`, `/faculty/technical-staff` and `/faculty/[slug]` behave differently:

- `/faculty/[slug]` reads the published faculty collection today.
- `/faculty` and `/faculty/technical-staff` still show the original static lists until an administrator enables **Use published faculty** / **Use published staff** in Site Settings.

If a profile is published but does not appear in the main directory, that switch is why.

---

## 7. Events, achievements and pages

### 7.1 Events

1. **Events → Create New**: title, slug, description, academic year, category, start and end dates, cover, and an ordered gallery of images with captions.
2. Save, preview, submit; a publisher approves.
3. The public `/events` list and `/events/[slug]` detail read the database. If the collection is empty, the list is empty — there is no static fallback.

### 7.2 Achievements

Fields: title, category, date, description, recipients (name/role), media and **Verification Status**. Publication requires `Verified`. Record only achievements with a source.

### 7.3 Pages

Fields: title, section, excerpt, body, hero image, SEO title and description. Published pages appear at `/pages/[slug]`. This is an extension point for content that does not fit a fixed route; it is not linked from the main navigation.

---

## 8. Resources, placements and academic reference data

These collections exist but are **not yet connected to the public pages**:

| Collection | Public page today | Status |
| --- | --- | --- |
| Resources | `/resources` still shows the original notes list | **Use published resources** switch is off; no resource detail route |
| Placement Reports | `/placements` still shows the original static figures | The page does not read the collection |
| Companies | Used by placement data | Built; not surfaced |
| Academic Years, Programs, Regulations, Subjects | Reference data | Built; used by resources/subjects |

Do not tell staff that publishing a placement report changes `/placements`. It does not, at this baseline.

---

## 9. Site Settings (technical administrator only)

Open **Configuration → Site Settings**.

| Field | Effect |
| --- | --- |
| Use published news | Switches the home news rotator to published announcements |
| Use published faculty | Switches `/faculty` to the published faculty collection |
| Use published staff | Switches `/faculty/technical-staff` to the published staff collection |
| Use published resources | Switches `/resources` to the published resources collection |
| Department name / College name | Display and metadata |
| Canonical base URL | **Currently unused.** The real origin comes from the `NEXT_PUBLIC_SITE_URL` environment variable. |
| Contact email / phone / address | Stored; not yet rendered by the public contact page |

**Before enabling a switch:** publish at least one record in the matching collection and review it. An enabled switch with an empty collection renders an empty section. Disable the switch to return to the original presentation.

![Site settings](final-evidence/screenshots/37-admin-site-settings.png)

---

## 10. Users and accounts (technical administrator only)

### 10.1 Create an account

1. **Administration → Users → Create New**.
2. Enter email, password, confirm password, name, role and status.
3. Choose the **smallest role** that fits: Faculty for a teacher, Editor for a coordinator, Publisher for the HOD/approver, Technical admin only for the system owner.
4. Save and give the password to the person through a secure channel. There is no invitation email and no forced password change at first login; tell them to change it and to keep it private.

![User create](final-evidence/screenshots/36-admin-user-create.png)

### 10.2 Disable a leaver immediately

Set **Status** to `Disabled` and save. The person can no longer sign in, and an existing session loses protected access on its next request. Their published content remains public. Do not delete the account unless you also intend to remove its audit history.

### 10.3 Locked accounts

Five wrong passwords lock an account for 10 minutes. There is no documented unlock button at this baseline. Wait for the lock to expire; if the person still cannot sign in, reset the password as an administrator.

### 10.4 Recovery rules

- Keep at least **two** institution-controlled administrators.
- Record who holds the admin accounts and where the recovery contact is.
- Do not share one admin account between people.
- A technical administrator should never edit content “on behalf of” a publisher; use the proper role so the audit trail is accurate.

---

## 11. The audit log

Open **Administration → Audit Logs**.

- **Admin and publisher** see all workflow transitions.
- **Editor and faculty** see only their own actions.

Each entry records the collection, document ID, actor, from/to status, summary and timestamp, for example:

```text
announcements 158: in_review -> published
```

The log is append-only through the normal API: staff cannot edit or delete entries.

**Limits:** only workflow transitions are recorded. Sign-ins, failed sign-ins, account changes, media approval, Site Settings changes and deletions are **not** in the log at this baseline. Do not treat it as a full security audit trail.

![Audit log](final-evidence/screenshots/38-admin-audit-logs.png)

---

## 12. Troubleshooting

| Problem | Likely cause | What to do |
| --- | --- | --- |
| “You are not allowed to perform this action.” | Your role lacks the capability | Check §1; ask a publisher or admin. Do not create a second account. |
| Workflow buttons are greyed out | Unsaved edits, or the record has no ID yet | Save first; for a new record, save as a draft. |
| “Save your changes before changing the workflow.” | The form is dirty | Save, then use the workflow panel. |
| “Media 123 must be approved and public before this record can be published.” | A referenced photo/video is not approved | A publisher must approve that media record. |
| Album is published but not in `/gallery` | **List on Campus Gallery** is unticked | Edit the album and tick it; or open `/gallery/<slug>` directly. |
| Published notice does not appear on the home page | Home news is still static | This is expected; see §4.3. |
| Published faculty does not appear in `/faculty` | Faculty switch is off | See §6.4. |
| “Email Sent” but no reset email | No mail service configured | Ask an admin for a manual reset; see §2.3. |
| Account locked | Five failed attempts | Wait 10 minutes; then one careful attempt. |
| A published album opens with all fields disabled | You do not own the record | Ask its creator or a publisher. This is expected for editor/faculty. |
| Image upload refused | Over 5 MB, over 50 MP, or wrong type | Resize/convert to JPEG, PNG, WebP or AVIF under the limit. |
| Video upload refused | Not MP4, or over 25 MB | Convert to MP4 and trim below 25 MB. |
| “Too many uploads” | 30 per minute limit | Wait a minute and continue. |

---

## 13. What not to do

- Do not publish a photo of a person without recorded consent.
- Do not publish email addresses or phone numbers without consent.
- Do not publish “92%”, “20 LPA”, “720+”, NAAC/NBA or autonomous-status claims without an official source document. The public legacy pages still contain these; do not add more.
- Do not paste content from another institution or a news article without permission.
- Do not rename a published slug casually; it breaks links and search results.
- Do not delete a media file that a record uses; the system will refuse, and you should not try to force it.
- Do not share your account. Every action is attributed to you in the audit log.
- Do not use the staff preview URL as a public link. It is session-gated and noindexed for a reason.

---

## 14. Quick reference

| Task | Path | Who |
| --- | --- | --- |
| Sign in | `/admin` or footer **Staff Login** | All staff |
| Publish a notice | Announcements → Create New → Save → Preview → Submit → publisher approves | Editor + publisher |
| Create an album | Media uploads → approve media → Gallery Albums → Create New → items/videos → Submit | Editor + publisher |
| Approve photos | Media → open each → Consent = Approved, Visibility = Public | Publisher |
| Verify a faculty profile | Faculties → open → Verification = Verified source on file; email only with consent | Publisher |
| Withdraw content | Open record → Archive → confirm | Publisher |
| Restore content | Open archived record → Restore to draft | Publisher |
| Add a staff account | Users → Create New → choose smallest role | Technical admin |
| Disable a leaver | Users → open → Status = Disabled | Technical admin |
| Change public switches | Site Settings → tick/untick → Save | Technical admin |
| Check who published what | Audit Logs | Admin/publisher (all); editor/faculty (own) |

---

**Document status:** staff-facing guide for the audited baseline. It must be updated when email, notifications, the home/faculty/resources/placements wiring, bulk media approval, MFA or the unlock procedure are delivered. Until then, the technical administrator is the fallback for password resets, account unlocks and any screen that behaves differently from this guide.

## Staff portal review build (8 December)

Open `/staff` in the isolated review build and sign in with your invited Payload account. The dashboard shows publishing activity your role can access. Use the activity filters to switch between work states. Select a record to open its editor in the native CMS. My account shows the signed-in identity and links to profile and password editing. If you cannot sign in, use Password help for administrator-assisted recovery. A disabled account is refused with an access-unavailable message. Five failed attempts lock an account for ten minutes; the sign-in screen explains the wait, and only a technical administrator can resolve a forgotten password.

The department site's Staff Login link still opens the native CMS. The upload queue and five-step album editor are scheduled after the dashboard review.
