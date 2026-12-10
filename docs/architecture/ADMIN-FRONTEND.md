# Staff portal architecture

The staff portal is the day-to-day publishing interface for the department site. It replaces
the native CMS screens for editors, publishers and faculty while keeping Payload CMS as the
authorisation engine, storage adapter and fallback. This document describes the code as it
exists on `staff/portal-redesign` after AD-5 and AD-6; the capability-by-capability map is in
`docs/audit/staff-ad5/capability-inventory.md`, and the test evidence is in
`docs/audit/ADMIN-REDESIGN-VERIFICATION.md`.

## Boundaries

- `src/app/(staff)` is a separate App Router root group with its own `<html>` document,
  `portal.css` and `noindex` metadata. Public routes never import its components, styles or
  images, and the AD-6 leakage test fails the build if a staff stylesheet, staff image or
  portal class appears on a public route.
- There is no middleware. Every protected page calls `requireSession()` from
  `src/components/staff/session.ts`. Every server action and route handler re-checks the
  session and the role for that specific action. Middleware alone was deliberately rejected as
  the only gate.
- The native Payload admin at `/admin` stays available as the fallback for password changes,
  raw collection access and recovery. The portal links to it from `/staff/account`; it is not
  part of the public navigation.
- All reads and writes go through the server-only Local API with `overrideAccess: false` and
  the signed-in `user`. The browser never receives database credentials, API keys or storage
  keys. The session cookie is Payload's own, same-origin and HTTP-only.

## Routes

| Route | Who | Purpose |
| --- | --- | --- |
| `/staff/login`, `/staff/login/help` | anyone | Sign-in and administrator-assisted recovery instructions |
| `/staff` | all staff | Role-scoped counts and recent work; faculty see "My workspace" |
| `/staff/profile` | faculty, editors, publishers, admin | Faculty profile draft, submit, review note |
| `/staff/media` | all staff | Media library, own uploads for faculty, scoped for editors |
| `/staff/media/[id]` | all staff | File details, alt text, consent note, preview, usage |
| `/staff/media/review` | publisher, admin | Bulk consent approval and public release |
| `POST /staff/upload` | all staff | Per-file browser upload endpoint |
| `/staff/albums` | editor, publisher, admin | Album list with search, status, year, category filters |
| `/staff/albums/new` | editor, publisher, admin | Five-step album wizard entry |
| `/staff/albums/[id]?step=1…5` | editor, publisher, admin | Details, media, arrange, preview, submit |
| `/staff/announcements`, `/new`, `/[id]` | editor, publisher, admin | Notice drafting, expiry and pinning |
| `/staff/events`, `/new`, `/[id]` | editor, publisher, admin | Event drafting and date validation |
| `/staff/review`, `/staff/review/[collection]/[id]` | publisher, admin | The only place content is published, returned, archived or restored |
| `/staff/manage/[collection]`, `/[collection]/[record]` | role-dependent | Schema-driven list and form for the remaining collections |
| `/staff/settings` | admin | Site settings, including content switches |
| `/staff/account` | all staff | Own account details and native CMS links |

The managed collections are declared in `src/components/staff/manage/catalog.ts`: faculty,
technical staff, achievements, pages, facilities, resources, academic years, programs,
regulations, subjects, companies, placement reports, staff accounts and the audit log. The
`canOpen` function is the single source of truth for who sees which collection; the page also
filters fields and actions per role.

## Roles and access

Roles live in `src/lib/roles.ts`: `admin`, `publisher`, `editor`, `faculty`. A user whose
`status` is `disabled` is denied by `hasRole`, even if a session cookie still exists.

| Capability | Admin | Publisher | Editor | Faculty |
| --- | --- | --- | --- | --- |
| Read published content | yes | yes | yes | yes |
| Create/edit drafts | yes | yes | scoped | own profile |
| Upload media | yes | yes | scoped | scoped to own uploads |
| Submit for review | yes | yes | yes | own profile |
| Publish, return, archive, restore | yes | yes | no | no |
| Approve media consent and visibility | yes | yes | no | no |
| Manage staff accounts | yes | no | no | no |
| View settings | yes | no | no | no |
| Read audit entries | all | relevant | limited | own status |

Enforcement happens at three layers:

1. The page guard decides whether a screen renders or shows "Access denied".
2. The server action re-checks `canPublish`, `canEditContent`, `canManageUsers` or the
   document's owner before touching data.
3. `src/access/index.ts` and collection field access repeat the check inside Payload, so a
   direct `/api/*` call cannot bypass the portal.

Consent and visibility fields are publisher-only. An editor who submits those fields gets a
successful response with the values unchanged rather than a 403; this is deliberate and is
covered by the AD-6 permission matrix. `GET /api/users` for a non-admin returns only the
caller's own account. Audit entries are append-only and read-only in the portal.

## Publishing workflow

`draft → in_review → published → archived`, with `in_review → rejected` (returned with a
required note of at least five characters) and `rejected → in_review` on resubmission.
`archived → draft` on restore; an archived item is never republished automatically.

- `saveRecord` refuses `next: 'published'`; publication exists only in the review queue
  actions. Bulk media approval does not publish a content record.
- Editing a published record creates a draft revision. The published version stays on the
  public site until a publisher approves the revision; the staff screen says so.
- Slugs are derived once, on create. A later title edit never rewrites a live URL.
- Review decisions carry the `updatedAt` the reviewer saw; a stale submission is refused with
  a conflict message instead of silently overwriting newer work.
- Submitting checks readiness (title, cover, alt text, consent, captions note) on both the
  client and the server.
- Archive removes the record from the public gallery, search and sitemap, and restore returns
  it to draft.

## Upload path

1. The browser prepares each file in `src/components/staff/media/prepare-image.ts`: EXIF
   orientation is applied, the longest edge is capped at 2560 px, images are re-encoded to
   WebP (or JPEG fallback) targeting 4 MB, and metadata is dropped. HEIC must be converted to
   JPEG first; PDF and MP4 are passed through only inside the hosted request limit.
2. `Uploader.tsx` holds up to 30 files, requires alt text for every file, allows one shared
   event description to fill empty descriptions, uploads three at a time with progress,
   cancel and "Retry failed", and pauses the queue on HTTP 429.
3. Each file is a separate `POST /staff/upload`. The route checks the session, same-origin
   `Origin`, size ceilings, alt text and an opaque retry key. The stored filename carries that
   key, and a retry returns the record already created for the same uploader and key instead
   of creating a duplicate.
4. Payload's media collection re-checks the real bytes and MIME, generates the configured
   variants, and stores the original and previews privately. Client MIME, extension and size
   are not trusted.
5. New files start `consentStatus: pending` and `visibility: private`. They are attached to the
   album draft but never appear on a public page.
6. A publisher reviews them in `/staff/media/review`, selects the approved files, confirms,
   and the action records consent and makes the files public. Failures stay pending and are
   listed by filename.
7. Publishing an album only exposes variants whose media are approved and public.

Limits are layered: 5 MB per image/document and 25 MB per video at the server, 4.5 MB per
hosted request, 4 MB client preparation target, 30 files per queue. Direct-to-storage uploads
for larger video are not implemented; that is a recorded limit, not an oversight.

## Design system and accessibility

`src/components/staff/Frame.tsx` owns the shell: header, role-scoped navigation, account menu,
sign-out and a native same-page skip link to `<main id="workspace" tabindex="-1">`. The link is a
plain anchor because Next's `Link` intercepts same-page navigation and the browser would not
move focus.

`src/app/(staff)/portal.css` holds the design tokens ported from the public site: navy and blue
palette, type scale, panels, cards, tables, badges. It is scoped to the staff document. Every
screen has one `<h1>`, a breadcrumb where hierarchy needs one, labelled forms, visible
`:focus-visible` outlines, 44 px minimum targets, responsive layouts down to 390 px, and
`prefers-reduced-motion` handling. Tables become stacked cards on narrow screens.

## Testing

- `tests/staff/*.spec.ts` run against a fresh PostgreSQL cluster and the
  `staff-portal-ad-dev` bucket on loopback ports 55446 and 3494.
- `tests/staff/verify-release.ps1 -Specs <file>` migrates, seeds, builds production, starts
  `next start` and runs the selected specs.
- `tests/staff/isolated.ps1` runs the AD-1 to AD-3 specs from the default Playwright config on a
  fresh cluster; the full release set is run with `verify-release.ps1` and every spec named.
- `tests/staff/parity.mjs` compares the 45 visual baselines and 51 interaction assertions
  against the approved public baseline. `tests/staff/verify-parity.ps1` runs it on migrated
  baseline content only, never the synthetic staff fixtures, because a test album changes the
  public gallery grid.
- `tests/staff/ad6.spec.ts` contains the permission matrix, the axe and keyboard traversal and
  the public leakage check; `tests/staff/acceptance.spec.ts` is the Section 10 workflow.
- Final AD-6 results on 10 December 2026: 35/35 browser tests on the final source, 138/138
  Vitest tests, 51/51 interaction assertions and 45/45 visual comparisons on the clean baseline.
  Manual screen-reader testing remains outstanding.

## Known limits

No email-based account recovery, MFA or session revocation; a disabled account is denied on
its next request but an existing cookie is not revoked. The 10-minute lockout has no
self-service unlock. Media approval is per file, not per album, and album-level audit entries
are not written. The portal does not embed remote videos or create rich-text links beyond the
existing editor. Screen-reader testing has not been performed by a person.
