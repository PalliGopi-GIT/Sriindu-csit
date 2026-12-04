# Legacy content migration runbook

**Status:** WP3 engineering complete, 5 December 2026. The importer has only been run
against `legacy/index.html` in dry-run mode. No real legacy content or media has been
written to any database or object store. The temporary Claimable Neon project is
explicitly refused by the import guard.

## 1. What the importer does

`scripts/migrate-legacy/` reads the single-document legacy site and produces:

- a parsed inventory of faculty, staff, gallery albums, resources, facilities,
  recruiters, pages and placement statistics;
- `docs/migration/manifest.csv` — one row per content record and per tracked asset,
  using the required manifest columns;
- `docs/migration/summary.md` — counts by kind, migration status and approval status.

Everything is created as a **draft** with `legacySourceId` set for idempotent reruns.
Nothing is published. Unverified claims are skipped or flagged, never invented.

## 2. Commands

```bash
npm run migrate:legacy:check   # parser self-check against known legacy counts
npm run migrate:legacy         # dry run: regenerate manifest + summary, no DB writes
npm run migrate:legacy -- --apply   # guarded apply; see section 3
```

The dry run needs no database connection and is safe in any checkout. It hashes every
file under `legacy/Assets/`, so it takes a few seconds.

## 3. Apply guard

`--apply` refuses to run unless **all** of these are true:

| Variable                        | Required value                                            |
| ------------------------------- | --------------------------------------------------------- |
| `LEGACY_IMPORT_CONFIRM`         | `durable-non-expiring-database`                           |
| `LEGACY_IMPORT_ALLOW_REAL_DATA` | `true`                                                    |
| `DATABASE_URL`                  | must not contain the temporary project/branch identifiers |

The temporary project `still-credit-87970086` / branch `br-misty-night-bilimk2z` is
hard-coded as refused, even with both flags. The guard is unit-tested.

Only run `--apply` after the owner has:

1. created or claimed a durable Neon project;
2. approved importing real institutional content;
3. confirmed the object-storage provider, consent records and retention policy;
4. provided a migration user account (`MIGRATION_USER_EMAIL`) if audit attribution is
   required.

## 4. Manifest columns and statuses

Columns follow `AGENTS.md` §14 exactly:

```text
source_path,source_commit,source_id,sha256,source_bytes,media_type,
target_record_id,object_key,variant_keys,academic_year,approval_status,
migration_status,verified_at,error_reason
```

`source_commit` is the last commit that touched `legacy/index.html`, so the manifest
stays stable across application commits.

Migration statuses:

| Status             | Meaning                                                                                                    |
| ------------------ | ---------------------------------------------------------------------------------------------------------- |
| `pending-apply`    | Content row parsed; will be created as a draft on apply.                                                   |
| `pending-approval` | Media file is within the upload contract but needs owner approval and consent before upload.               |
| `blocked`          | Cannot be imported with the current pipeline (video or file over 5 MB).                                    |
| `skipped`          | Deliberately not imported: SVG app assets, unverified aggregate statistics, or an already-imported record. |
| `imported`         | Created by `--apply`; `target_record_id` is filled.                                                        |
| `failed`           | Apply attempted and failed; `error_reason` records why.                                                    |

Approval statuses: `unverified`, `pending`, `pending-approval`, `not-approved`,
`not-applicable`, `missing`.

## 5. Content handling rules

| Source          | Handling                                                                                                                                                                                  |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Faculty         | Preserved name, designation, stated qualifications, email, joining date and order. `verificationStatus = unverified`, `emailApproved = false`; no photo is attached until media approval. |
| Staff           | Same draft/unverified treatment; staff ID and role preserved as text.                                                                                                                     |
| Gallery albums  | External Google Photos URLs preserved. Duplicate URLs are flagged with `duplicateOf`; they are not silently merged.                                                                       |
| Resources       | Every subject chip becomes a resource with year/semester and the external Blogspot URL. `verifiedSource = false`; ownership must be confirmed.                                            |
| Facilities      | Copy and specification lists preserved as draft features; photos stay unuploaded.                                                                                                         |
| Companies       | Recruiter names preserved with `verified = false`; a logo does not prove a relationship.                                                                                                  |
| Pages           | Home, objectives, placements, placement guide, contact and IGRIS copy converted to Lexical draft bodies.                                                                                  |
| Placement stats | **Skipped.** 92%, 20 LPA, 45+ companies and 180+ offers have no cohort, denominator or official source.                                                                                   |
| Media           | Only metadata is recorded. No bytes are uploaded by the importer.                                                                                                                         |

## 6. Media policy

| Asset                | Rows | Status                                                                      |
| -------------------- | ---: | --------------------------------------------------------------------------- |
| Raster images ≤ 5 MB |   50 | `pending-approval`                                                          |
| MP4 videos           |    3 | `blocked` — exceed the 5 MB cap; need an approved video pipeline and poster |
| SVG logos            |   17 | `skipped` — brand marks stay app assets; the upload pipeline rejects SVG    |

The importer never trusts the file extension for MIME; it records the detected type and
SHA-256. A Git LFS pointer file, if encountered, is marked `failed` rather than imported.
Actual uploads must go through the authenticated Payload media flow after approval.

## 7. Verification and rollback

1. Run `npm run migrate:legacy` and review `docs/migration/summary.md` and the CSV.
2. On a durable, owner-approved database: `npm run migrate` then `npm run seed` (or a
   production-safe seed) and `npm run verify:migration`.
3. Run `npm run migrate:legacy -- --apply`.
4. Re-run the same command: existing `legacySourceId` rows are reported as `skipped`
   and no duplicates are created.
5. Inspect every `imported` row in the admin: it must be a draft with unverified
   approval fields. Publish only after staff verification.
6. Rollback: drafts can be deleted by an admin; media objects are never uploaded by
   this importer. Database restore uses the tested backup/restore procedure, not ad-hoc
   deletes.

## 8. Current dry-run result

At source commit `0d11829` (last change to `legacy/index.html`):

- 173 manifest rows: 10 faculty, 1 staff, 4 albums, 62 resources, 4 facilities,
  12 companies, 6 pages, 4 statistics, 70 media assets.
- 53,916,994 bytes of tracked media inventoried.
- Statuses: 99 `pending-apply`, 50 `pending-approval`, 21 `skipped`, 3 `blocked`.
- Parser check: all expected counts pass, including duplicate-album detection.

## 9. Open owner decisions

- Durable Neon project and approval to import real data.
- Object-storage provider (Neon Object Storage first, R2 fallback) and consent records.
- Ownership of `stucsit.blogspot.com` and permission to keep or migrate each resource.
- Correct faculty email domains and consent to publish emails/phones.
- Official placement, accreditation and student-count source documents.
- Video hosting/transcoding approach and poster images.
