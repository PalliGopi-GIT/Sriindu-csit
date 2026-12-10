# Staff guide — publishing on the CSIT department platform

**Version:** AD-6, 10 December 2026 (branch `staff/portal-redesign`)
**Audience:** HOD/publisher, editor/coordinator, faculty, technical administrator
**Portal:** `/staff` on the department site
**Companion documents:** [`ADMIN-REDESIGN-VERIFICATION.md`](ADMIN-REDESIGN-VERIFICATION.md) (what was tested), [`../architecture/ADMIN-FRONTEND.md`](../architecture/ADMIN-FRONTEND.md) (how it is built), [`../runbooks/staff-publishing.md`](../runbooks/staff-publishing.md)

> **The short version.** Sign in at `/staff/login`. Saving is not publishing: a publisher approves every public change in the **Review queue**. Photos are approved separately in **Review media**. Nothing you do needs a developer or a deploy.

---

## 1. Your role and what it can do

There are four staff roles. Ask the technical administrator for the smallest role that lets you do your job.

| You can… | Faculty | Editor / coordinator | Publisher / HOD | Technical admin |
| --- | --- | --- | --- | --- |
| Sign in | Yes | Yes | Yes | Yes |
| Edit your own faculty profile | Yes, if linked | — | Yes | Yes |
| Create notices, events and albums | No | Yes | Yes | Yes |
| Upload photos, PDFs and videos | Yes | Yes | Yes | Yes |
| Approve photo consent and public release | No | No | Yes | Yes |
| Submit for review | Own profile | Yes | Yes | Yes |
| Publish, return, archive, restore | No | No | Yes | Yes |
| Create/disable accounts, site settings | No | No | No | Yes |
| Read the audit log | Own status | Limited | Relevant | All |

**Two rules that prevent most mistakes**

1. **Saving is not publishing.** A saved record stays a draft. The public site changes only after a publisher selects **Approve and publish** in the Review queue.
2. **Files are approved separately from the record that uses them.** A publisher must approve a photo's consent and public release before an album can be published.

---

## 2. Signing in and out

### 2.1 Sign in

1. Go to `/staff/login`. (The public Contact page’s “Staff Login” link still opens the native CMS at `/admin`; that link is a public-site change and is listed as an open follow-up. Bookmark `/staff/login`.)
2. Enter the email address and password issued by the technical administrator.
3. Select **Sign in**. You land on your dashboard.

Your session lasts eight hours. On a shared computer, sign out when you finish.

### 2.2 Sign out

Select **Sign out** in the header. Closing the browser also ends the session in normal use; do not leave a signed-in browser unattended.

### 2.3 If you cannot sign in

| Message | Meaning | What to do |
| --- | --- | --- |
| “The email or password provided is incorrect.” | Wrong password, or no such account | Check the address; retype the password. |
| “Sign-in is temporarily locked. Try again in ten minutes.” | Five failed attempts; locked for 10 minutes | Wait ten minutes, then try once with the correct password. |
| “This account has been disabled. Contact a technical administrator.” | Your account was disabled | Contact the technical administrator. Do not create another account. |
| You never receive a reset email | Email recovery is not configured yet | Ask the technical administrator to reset the password in the native CMS. |

There is no self-service password reset and no unlock screen. The help page at `/staff/login/help` explains the administrator-assisted route.

---

## 3. Finding your way around

The left menu (on a phone, the **Workspace menu**) contains:

- **Dashboard** — your recent work and the counts for the content you can see.
- **My account** — your name, email and role, plus the native CMS link for password changes.
- **My profile** — your linked faculty profile, if one exists.
- **Media library** — uploads, file details, alt text and consent notes.
- **Review queue** and **Review media** — publishers and administrators only.
- **Gallery albums**, **Notices**, **Events** — editors, publishers and administrators.
- **Manage records** — the remaining collections: faculty, technical staff, achievements, department pages, facilities, resources, academic reference data, companies, placement reports, staff accounts and the audit log. Only the entries your role can use are listed.
- **Site settings** — administrators only.
- **Open native CMS** — the fallback for password changes and raw collection access.

The first Tab on any screen is **Skip to workspace**, which moves focus straight past the menu. Every screen has one main heading and a breadcrumb back to the dashboard.

---

## 4. The publishing workflow

```text
DRAFT ──► IN REVIEW ──► PUBLISHED ──► ARCHIVED
  ▲           │             │             │
  │           ▼             │             │
  └──── RETURNED ◄──────────┘             │
              │                           │
              └── resubmit                └── restore as draft
```

| State | What it means | Who acts next |
| --- | --- | --- |
| **Draft** | Private. Only you and the publishing team can see it. | Editor finishes and submits. |
| **In review** | Waiting for a publisher. The public site still shows the last published version, if any. | Publisher approves or returns it. |
| **Published** | Live on the public site. | Editing creates a draft revision. |
| **Returned** | The publisher sent it back with a required note. | Editor corrects it and resubmits. |
| **Archived** | Removed from public lists, search and the sitemap. Not deleted. | A publisher can restore it to draft. |

### 4.1 Only the Review queue publishes

Publishing, returning, archiving and restoring happen in the **Review queue**. Saving a record can never publish it directly. If you are an editor, the queue is not in your menu; you submit and wait.

### 4.2 A published edit stays private until approved

Editing a published record creates a draft revision. The live page keeps the published values until a publisher approves the revision. The record screen says this explicitly when a revision is pending.

### 4.3 Returned with a note

A publisher selects **Return for changes**, types a reason (at least five characters) and confirms. The editor sees **Reviewer note:** at the top of the record on every step, corrects it and resubmits.

### 4.4 Archiving and restoring

- **Archive album** (or the equivalent action in the Review queue) asks for confirmation and removes the item from the public site.
- **Restore as draft** brings an archived item back for editing. It does **not** republish it.
- Nothing is permanently deleted from the portal. Deletion, when allowed at all, is a technical-administrator action and is refused while another record still references the item.

---

## 5. Publishing a notice

**Target:** a trained editor and publisher can publish a notice in under five minutes, without a developer.

### 5.1 As the editor

1. Open **Notices** and select **Create notice**.
2. Fill in the title, summary, body, publish date, expiry date, priority and pin if needed. Attach an approved PDF or image only if the notice has one.
3. Select **Save draft**.
4. Open the preview and check the wording, dates, links and attachment.
5. Select **Send for approval**.

### 5.2 As the publisher

1. Open **Review queue**. In-review notices are listed with the submitter and submission time.
2. Open the notice, read it against its source, and check the preview.
3. Choose **Approve and publish**, or **Return for changes** with a reason.
4. Open `/announcements` and the notice's detail page in a signed-out browser and check what the public sees.

### 5.3 What the public sees

- `/announcements` lists published, unexpired notices.
- `/announcements/[slug]` is the detail page.
- An expired notice drops out automatically at its expiry time.
- The home-page notice area remains static until an administrator enables the published-content switch in **Site settings**.

### 5.4 Checklist before submitting

- [ ] Title, dates and attachment match the signed source.
- [ ] No student names, phone numbers or personal data that should not be public.
- [ ] No unverified placement, accreditation or ranking claim.
- [ ] Expiry is set if the notice is time-limited.
- [ ] The preview looks right at desktop and phone width.

---

## 6. Publishing an event

The flow is the same as a notice: **Events → Create event**, fill in the title, description, dates, venue and poster, **Save draft**, preview, **Send for approval**. A publisher approves it from the **Review queue**.

- The end date must not be earlier than the start date.
- The poster must be an approved, public image before the event can publish.
- Published events appear at `/events` and `/events/[slug]`.
- Archive an event after it happens; it stays in the database for the memories archive.

---

## 7. Gallery albums and the memories archive

An album has two halves: **media** (the files) and the **album** (the ordered, captioned public collection). The album wizard has five steps: **Details → Media → Arrange → Preview → Submit**.

### 7.1 Create the album

1. Open **Gallery albums** and select **Create album**.
2. On **Details**, enter the title, description (include the event date and place), academic year and category. Optionally link an event and list it on the campus gallery.
3. Select **Create draft and continue**.

### 7.2 Upload the photos

1. On **Media**, choose the files. Up to 30 files can wait in the queue at once.
2. Give every file a real **alt description**. “Group photo of the 2026 CSIT batch at the seminar hall” is useful; “IMG_2043” is not. The **Shared event description** and **Apply to empty descriptions** button fill only empty entries.
3. Select **Upload 25 files** (the number is the queue size).
4. The browser prepares each file before sending it: it applies the photo's orientation, caps the longest edge at 2560 px, converts to WebP and drops metadata. This is why a 10 MB camera photo does not travel at full size.
5. If a file fails, use **Retry failed (n)**. A retry is safe: the server recognises the same file from the same uploader and does not create a duplicate.
6. If the upload limit is reached, the queue pauses and shows a countdown. Nothing is lost; resume when it clears.

Accepted through this screen: JPEG, PNG, WebP, AVIF, PDF and MP4. HEIC must be converted to JPEG first. Images and PDFs are limited to 5 MB at the server and 4.5 MB per hosted request; the browser preparation keeps ordinary photos well below that. Video is limited to 25 MB at the server, but the hosted request limit means only short clips go through this screen.

### 7.3 Approve the photos (publisher)

New files start **private** and **consent pending**. They are visible in the album draft but not on the public site.

1. Open **Review media**.
2. Read each file's description and consent note. Nothing is selected by default.
3. Tick only the files you have reviewed, select **Approve consent and make public for N items**, then **Confirm approval for N**.
4. Failures stay pending and are named in the result. Fix them and approve again.

### 7.4 Arrange and submit

1. On **Arrange**, set the **cover**, order the photos, and edit each caption and credit.
2. On **Preview**, check the album as it will appear.
3. On **Submit**, the readiness panel lists anything missing. When it is clear, select **Submit for review**.

You can sign out and come back: open **Gallery albums**, find the draft by title, and continue where you left off.

### 7.5 Review and publish (publisher)

1. **Review queue → the album**.
2. Compare the draft with the live version. If the album was already published, the decision screen shows the current live title beside the revision.
3. **Approve and publish**, or **Return for changes** with a note.
4. Check `/gallery` and `/gallery/[slug]` signed out.

### 7.6 Published edits, archive and restore

- Editing a published album creates a draft revision. The public page keeps the old title, captions, order and cover until a publisher approves the revision.
- **Archive album** removes the public page. **Restore as draft** brings it back for editing; it is still hidden until it is submitted and published again.
- Removing a photo from an album never deletes the file; it stays in the media library.

---

## 8. The media library

Open **Media library** to see files, their consent status, visibility and where they are used.

- **Alt text** is required for every uploaded file. It is the description a screen-reader user hears.
- **Consent note** records who consented, to what, and where the evidence is kept.
- Editors and faculty can upload and describe files; only a publisher or administrator can change consent and visibility.
- The file detail screen lists the albums and records that use the file. A file used by a published record cannot be deleted.
- Videos and PDFs show a type badge instead of a thumbnail; only images get previews.

---

## 9. Your faculty profile

Open **My profile**. If a publisher has linked a profile to your account, you can edit your name, designation, qualifications, specialisation, biography, research interests and approved contact details.

1. Edit the fields and select **Save profile draft**.
2. Select **Send for approval** when it is ready.
3. A publisher approves it from the **Review queue**. The public page at `/faculty/[slug]` then shows the revision, with no deploy.
4. If a field is missing or wrong, correct it and resubmit rather than asking a developer to edit the page.

Publishing a profile still requires an approved photo and a verified record. Do not publish an email address or phone number without the person's consent.

---

## 10. The remaining collections

**Manage records** opens a list and form for each collection your role can use. The form is generated from the collection's own fields, so the labels match the data.

| Collection | What it feeds | Notes |
| --- | --- | --- |
| Faculty | `/faculty` and `/faculty/[slug]` | Publisher links a profile to a staff account; verification gate |
| Technical staff | `/faculty/technical-staff` | Publisher/admin only |
| Achievements | `/achievements` | Verified records only |
| Department pages | `/pages/[slug]` | Shareable extension pages, not replacements for the fixed routes |
| Facilities | Facility detail pages | The four original infrastructure pages are maintained separately |
| Academic resources | `/resources` | Verification and publication dates apply; the published switch controls the original lists |
| Academic years, programs, regulations, subjects, companies, placement reports | Reference data and public APIs | Publisher/admin only; the placements page is maintained separately |
| Staff accounts | Sign-in accounts | Administrator only |
| Audit log | Append-only history | Read-only in the portal; no one can edit or delete entries |

Use the search box, status filter and sort controls to find a record. **Create record** appears only when your role allows it. Saving keeps the record in the workflow; publishing still happens in the Review queue.

### 10.1 Accounts (technical administrator)

Create one named account per person, choose the smallest role, and disable the account when the person leaves. Do not share accounts and do not make every faculty member an administrator. At least two institution-controlled administrators should exist for recovery.

### 10.2 Site settings

Administrators can set the site name, contact details and the content switches. A switch that would publish an empty collection shows a warning and asks for confirmation. The canonical URL field is deliberately not offered while the final domain is undecided.

---

## 11. Common questions

| Question | Answer |
| --- | --- |
| I saved my work. Why is it not public? | Saving keeps a draft. Submit it and ask a publisher to approve it in the Review queue. |
| The album says photos “need consent approval”. | A publisher must approve the files in **Review media** first. |
| Can I undo an archive? | Yes. A publisher can **Restore as draft**; it is not republished automatically. |
| I changed a published page but the public site still shows the old text. | That is the draft revision. The publisher must approve the revision. |
| Can I delete a photo? | Only a technical administrator, and only when no published record uses it. Remove it from the album first. |
| I forgot my password. | Ask the technical administrator. Email recovery is not configured. |
| My account is locked. | Wait ten minutes. There is no unlock screen yet. |
| Can I use the portal on my phone? | Yes. The portal is usable down to a 390 px screen; the menu becomes a collapsible **Workspace menu**. |

---

## 12. Current limits

- No email-based recovery, multi-factor authentication or session revocation. A disabled account is blocked on its next request, but an already-issued cookie is not revoked.
- The ten-minute lockout has no self-service unlock.
- Media approval is per file, not per album, and does not write a separate album-level audit entry.
- Large video needs direct-to-storage upload, which is not implemented; the hosted request limit keeps this screen to short clips.
- Personal screen-reader testing has not been performed. Automated checks and a keyboard pass are recorded in the verification document.

When in doubt, save a draft, write the question in the submitter's note, and ask the publisher before publishing.
