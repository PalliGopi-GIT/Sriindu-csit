# AD-7 — synthetic-data cleanup and upload usability

**Date:** 10 December 2026  
**Branch:** `staff/portal-redesign`  
**Base:** AD-6 commit `bb75027`  
**Status:** PASSED locally — no push, merge, deploy or billing change.

## 1. Why this pass ran

AD-6 left a development database containing only synthetic verification content, and the owner
reported that the upload experience was confusing: uploaded files did not visibly appear, the
"Include" checkbox did not control uploads, the upload button could run without alt text, and
the album count did not update. This pass removed the synthetic data safely, reduced accounts
to the two operational ones, fixed the confirmed upload defects, and re-verified the complete
upload-to-publication workflow.

## 2. Backup and destructive-operation safety

| Snapshot | Location | SHA-256 | Restore check |
| --- | --- | --- | --- |
| Before AD-7 test uploads (DB) | `%TEMP%\csit-ad7-backup\csit-db-before-cleanup.dump` | `70FC999C…F592` | Scratch PostgreSQL 17: 51 tables, 7 users, 9 media, 32 announcements, 664 audit rows |
| Immediately before cleanup (DB) | `%TEMP%\csit-ad7-backup-current\csit-db-before-cleanup-current.dump` | `8457BE02…0B9` | Scratch PostgreSQL 17: 51 tables, 7 users, 22 media, 5 albums, 666 audit rows |
| Immediately before cleanup (storage) | `%TEMP%\csit-ad7-backup-current\storage` + `MANIFEST.txt` | Manifest `CEE0E00A…1A2` | 48 objects / 63,102 bytes copied and hashed |

The scratch restore was stopped and removed after verification. Cleanup proceeded only after
the dump was restored successfully.

## 3. Dry-run inventory and deletion

`tests/docs/audit/ad7-cleanup-dry-run.txt` lists every record and object before deletion.

- 73 content rows: 5 gallery albums, 32 announcements, 1 event, 2 faculty, 1 staff, 1 page,
  1 facility, 1 achievement, 1 placement report, 1 resource, 1 company, 1 subject, 1 regulation,
  1 program, 1 academic year, 22 media.
- Every row was positively synthetic: names begin "Synthetic", or the row is an AD-7 / browser
  fixture created during verification.
- Deletion used the Payload Local API in dependency order (albums/events/announcements/… before
  media) so reference checks ran normally.
- 48 storage objects existed: 35 referenced by media and 13 already orphaned. The 13 were
  inspected: 10 tiny repeated 16×16/20×20 PNGs and mock MP4s, plus three 320×320 solid-colour
  PNGs (entropy 0.000) uploaded during the same synthetic runs. All were removed after the media
  rows were deleted. Bucket result: **0 objects, 0 bytes**.
- Operational test rows cleared: 23 sessions, upload limits, IGRIS usage counters, Payload
  preferences and stale document locks.
- Preserved: **668 audit rows**, 10 migration rows, 1 site-settings row, and all 9 user rows.

## 4. Accounts

| ID | Email | Role | Status |
| --- | --- | --- | --- |
| 106 | `palligopi1924@gmail.com` | admin | active |
| 105 | `faculty@csit.web` | editor | active |
| 1–4, 23, 39, 43 | `*@example.test` | mixed | disabled |

Exactly **two** active accounts remain. The seven obsolete test accounts are disabled, not
deleted, so audit attribution stays intact. Passwords were supplied out of band and are not
stored in source, documentation, tests or evidence.

### Actual faculty-uploader permissions

The built-in `faculty` role cannot create albums, so the uploader uses the restricted `editor`
role. Verified capabilities are broader than upload-only:

- Can create and edit **albums, announcements and events** as drafts, and submit them for review.
- Can upload media and edit **own private** upload details (including alt text).
- Cannot publish or archive content, approve media consent/visibility, view the review queue,
  manage users or change settings.
- Cannot delete content or media: collection/media delete access is administrator-only.
- Direct API publish and consent PATCH requests return **403**; review routes deny the account.

This is the minimum existing role that supports album creation. A dedicated upload-only role
would be a new feature and was outside AD-7 scope.

## 5. Confirmed defects fixed

| Defect | Fix |
| --- | --- |
| Public "Staff Login" opened `/admin` | `ContactView.tsx` now links to `/staff/login`; visual styling unchanged |
| Media library did not show new uploads | `MediaUploader.tsx` refreshes the server list 900 ms after the last accepted file |
| "Include" checkbox did not control selection | `Uploader.tsx` filters ready/upload queues by `selected` |
| Upload could start without alt text | Button is disabled and an inline hint names the missing count; alt fields are `required` |
| Per-file progress was unclear | Visible labels: Preparing… / Ready / Uploading… / Uploaded / Failed |
| Dropzone copy was technical and long | Simplified copy; PDF/video limits explained without server internals |
| Album count did not update and could flicker back | `AlbumMediaStep.tsx` shows an optimistic count that never drops below the server count |

## 6. Verification

| Check | Result | Evidence |
| --- | --- | --- |
| `npm run typecheck` | **PASSED** | `tests/docs/audit/ad7-typecheck.txt` |
| `npm run lint` | **PASSED** | `tests/docs/audit/ad7-lint.txt` |
| Production build | **PASSED** | `tests/docs/audit/ad7-build.txt` |
| Vitest unit | **PASSED**, 12 files / 96 tests | `tests/docs/audit/ad7-unit-tests.txt` |
| Vitest integration (isolated restore) | **PASSED**, 7 files / 42 tests | `tests/docs/audit/ad7-integration-tests.txt` |
| Full browser workflow | **PASSED**: upload 2 distinct photos, arrange, preview, submit, admin approves media, publishes album, public page 200 with 4 images | `ad7-continue-output.txt`, screenshots 21–25 |
| Faculty negative authorization | **PASSED**: review queue shows Access denied, review detail 404, media review denied, publish/consent API 403 | `ad7-continue-output.txt` |
| Final focused upload check on final source | **PASSED**: 1 file uploaded, "1 file in this album", status label, no console errors | `ad7-final-check.txt`, screenshots 26–27 |
| Clean-database public rendering | **PASSED**: `/`, `/gallery`, `/faculty`, `/announcements`, `/events`, `/resources`, `/contact`, `/staff/login`, sitemap and robots all 200 without errors | `ad7-public-empty-state.txt` |
| Disabled account sign-in | **PASSED**: refused with "Access is unavailable" | `ad7-verification-output.txt` |
| Final DB state | Only `audit_logs` 668, `payload_migrations` 10, `site_settings` 1, `users` 9 | `ad7-final-state.txt`, `ad7-post-fixtures.txt` |
| Final storage state | 0 objects / 0 bytes | `tmp-storage-final.mjs` run output; backup manifest retained |

The integration suite ran against a restored scratch PostgreSQL 17 cluster on port 55448, not
against the operational Neon database. The cluster was removed afterwards.

## 7. Known limits and risks

1. The operational database is now intentionally empty of content. Real institutional content
   must be imported under owner approval before launch.
2. The faculty uploader uses the `editor` role, so it can create draft announcements and events
   as well as albums. It cannot publish, approve, delete, manage users or change settings.
3. Per-file media approval remains; there is no album-level approval.
4. No email recovery, MFA, session revocation or lockout-unlock UI (accepted AD-6 limits).
5. The AD-7 operational passwords were entered into this session's transcript, so they must be
   rotated before production.
6. The local Node version (22.23.2) remains below the declared `>=22.23.5`; all checks passed.
7. Backups live in `%TEMP%`; copy them to an approved durable location before relying on them.

## 8. Evidence index

- `tests/docs/audit/ad7-cleanup-dry-run.txt` — full record/object inventory.
- `tests/docs/audit/ad7-cleanup-apply-output.txt` — deletion output.
- `tests/docs/audit/ad7-final-state.txt` — final non-empty tables.
- `tests/docs/audit/ad7-users-final.txt` — account list.
- `tests/docs/audit/ad7-after/` — workflow screenshots.
- `tests/docs/audit/ad7-before/` — pre-fix screenshots.
- `PROJECT_STATUS.md` — dated AD-7 entry.
