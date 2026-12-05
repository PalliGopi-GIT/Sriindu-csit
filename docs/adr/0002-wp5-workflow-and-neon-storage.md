# ADR 0002: WP5 publishing workflow and Neon Object Storage

- **Status:** Proposed for owner approval at the WP5 gate
- **Date:** 5 December 2026
- **Decision owner:** Project owner (approval pending)
- **Related:** `AGENTS.md` sections 1, 6, 9 and 11; `docs/adr/0001-wp2-cms.md`;
  `docs/architecture/overview.md`

## Context

WP2 selected Payload embedded in Next.js with Neon PostgreSQL and an S3-compatible
storage adapter, but left two things open:

1. The five publishing workflows in `AGENTS.md` §9 require an explicit
   draft → review → publish → archive lifecycle. Payload's built-in drafts cover
   versioning, but they do not by themselves prevent an editor from pressing Publish,
   skip a rejection reason, or read another contributor's unpublished revision.
2. The WP2 storage spike ran against a loopback S3 emulator because the temporary
   Claimable Neon project refused object storage. The Neon project is now claimed and
   durable, so the storage decision can be tested against the real provider instead of
   an emulator.

## Decision

### 1. Workflow is a shared, server-enforced state machine

`src/lib/workflow.ts` defines the states (`draft`, `in_review`, `published`,
`archived`, `rejected`), the role-aware transition table and the display labels. Both
the admin buttons (`src/components/admin/WorkflowActions.tsx`) and the server hook
(`src/payload/hooks/enforceWorkflow.ts`) import it, so the UI cannot drift from the
guard.

`enforceWorkflow` runs as a `beforeChange` hook on every workflow collection, including
Local API calls. It:

- forces new records to `draft` unless a publisher explicitly creates published
  content;
- rejects publishing or archiving by a non-publisher with HTTP 403;
- validates every transition against the shared table, so an editor cannot jump from
  `draft` to `archived` or approve their own work;
- treats a non-publisher edit of a live document as a new draft revision, leaving the
  published version live;
- honours Payload's `_status` save intent separately from the workflow state;
- reserves `req.context.system === true` for seeds and migrations. That flag is not
  reachable through the REST API because Payload builds the request context from the
  HTTP request.

`auditWorkflowChange` records submit, publish, archive and reject transitions in
`audit_logs`. Admins and publishers can read every entry; editors and faculty see only
their own. Reviewer notes are stored on the record so a returned item carries the
reason with it.

### 2. Staff preview is session-gated, never public

`/preview/[collection]/[id]` resolves the current Payload session, denies anonymous and
inactive accounts, and reads the latest draft with `overrideAccess: false` and
`draft: true`. It is marked `noindex`, sends `Cache-Control: private, no-store` and is
linked only from the admin editor. A public visitor who guesses the URL gets a redirect
or a 404, not the draft.

### 3. Revalidation is targeted

After content, media or site-settings changes, `revalidateContent` calls
`revalidatePath` for the affected public paths and the sitemap. Public routes are
currently dynamic, so the immediate effect is limited; the hooks keep the sitemap and
any future ISR or full-route cache honest without introducing a cache-tag layer that
has no measured need yet.

### 4. Storage: private Neon Object Storage

The configured provider is **Neon Object Storage**, bucket `csit-media`, declared in
`neon.ts` and created with `neon config apply`. The bucket is private:

- public media is delivered through Payload's `/api/media/file/...` route after the
  asset is approved and public;
- authenticated staff receive a 60-second signed URL;
- anonymous requests to a private object are denied by the provider.

Credentials come from `neon env pull -s object-storage`, which populates the
AWS-standard names (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`,
`AWS_ENDPOINT_URL_S3`, `AWS_REGION`). The Payload adapter prefers explicit `S3_*`
variables, falls back to the `AWS_*` names, and enables path-style addressing whenever
a custom endpoint is configured. `.env` is the source of truth; `.env.local` holds only
Neon branch metadata.

Vitest forces local-disk media so integration fixtures never write into the shared
bucket. The Playwright suite and `npm run verify:storage` exercise the real bucket.

## Alternatives considered

| Alternative                             | Why not selected                                                                                    |
| --------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Payload's built-in drafts alone         | No role-aware transition rules, no reviewer note, no server-side publish guard for Local API calls. |
| A separate custom admin                 | Duplicates auth, uploads, versions and access control that Payload already provides.                |
| Public Neon bucket with direct URLs     | Draft media would be readable by anyone with the URL; revocation after publication is impossible.   |
| Cloudflare R2 now                       | May require a payment method; the owner has not approved billing. Kept as the documented fallback.  |
| Cloudinary                              | Credit-based transformation limits without a measured need.                                         |
| In-memory or per-instance rate limiting | Not relevant to storage; noted here only to keep one provider decision.                             |

## Consequences

- Every publishable collection shares one workflow contract, one admin panel component
  and one audit path. Adding a collection means adding it to `isWorkflowCollection` and
  `PREVIEW_FIELDS`, not reimplementing the rules.
- The guard rejects direct REST attempts to publish as an editor, but it is not a
  substitute for field-level access control; collection access rules still apply.
- Private bucket delivery adds one application hop for public media. CDN delivery and
  provider quota/backup limits remain to be measured before launch.
- The storage verification asserts a 60-second signed redirect but does not wait for
  expiry. Malware scanning, upload rate limits and EXIF handling beyond images remain
  WP7 work.
- Real legacy content and media are still not imported. The durable database and
  private bucket are ready, but the import remains owner-gated by consent and source
  verification.
