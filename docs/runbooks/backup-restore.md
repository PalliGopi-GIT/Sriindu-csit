# Backup and restore

A database dump alone does not back up uploads. Always take the content dump
and the media archive together, and record the checksum of both.

## What must be captured

| Item | Source | Notes |
| --- | --- | --- |
| Content and workflow state | Neon PostgreSQL | `pg_dump -Fc`. Includes drafts, versions, audit log and usage counters. |
| Media bytes | Object storage bucket | Copy the immutable object keys listed in `media.object_key`. |
| Media metadata | Same dump as content | `media`, `media_variants` and the manifest below. |
| Secrets | Separate secret manager | Never in the archive. Restoring a dump does not restore environment variables. |

## Manifest

Write one JSON manifest next to every archive so a restore can be verified
without trusting the file names:

```json
{ "createdAt": "2026-12-05T00:00:00.000Z", "commit": "<git sha>",
  "database": { "file": "content.dump", "bytes": 0 },
  "media": [{ "key": "<object key>", "sha256": "<hex>" }] }
```

## Rehearsal

`scripts/backup/rehearse.ps1` performs the full loop against a throwaway
PostgreSQL cluster on loopback. It never touches the development or production
database, and it needs no cloud credentials.

```powershell
powershell -NoProfile -File scripts/backup/rehearse.ps1 -PostgresBin <path to pgsql\bin> -Port 55437
```

The script creates a temporary cluster, migrates it from empty, inserts a
synthetic published faculty record with an image plus one draft record, dumps
the database in custom format, restores into a second database, then asserts:

- the restore replays without error inside a single transaction
- the draft record is still a draft
- the published record still joins to its approved, public media row
- the restored file matches the manifest SHA-256 and the checksum stored in the database

Elapsed restore is printed so it can be compared with the recovery objectives.

## Production restore

1. Announce a content freeze so staff edits are not lost mid-restore.
2. Take a fresh dump before changing anything. Never restore over uncommitted staff work.
3. Restore into a new database, not over the live one, and verify the manifest first.
4. Copy media back into a **separate prefix**, verify checksums, then repoint
   `media.object_key` in one transaction.
5. Check that drafts are still private, `robots.txt` still excludes admin
   routes and the public site renders published records only.
6. Record the restore duration, the row counts and any object that failed
   verification.

## Retention and access

- The destination, retention window and encryption key need owner approval
  before the first production backup. Until then this document describes the
  procedure only.
- Restrict archive access to the named administrators. A dump contains staff
  emails and draft content.
- Test a restore at least once per term, and after any schema migration.
- Keep the previous good archive until the new one has been verified.
