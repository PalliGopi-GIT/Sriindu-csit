# Technical handover

Use the upgrade/v2 checkout. Read the latest dated entry in PROJECT_STATUS.md before running a migration or a test. Earlier entries describe historical gates.

| Task | Entry point |
| --- | --- |
| Start local development | Use the Node engine in package.json and the checked-in npm lockfile. Run npm run dev. |
| Review the schema | db/migrations/index.ts lists the ordered Payload migrations. Use the direct connection for migrations and the pool for app traffic. |
| Check a change | Run npm run lint, npm run typecheck and npm run build. Use development credentials and synthetic data for integration tests. |
| Exercise the public app | Use the existing synthetic development fixtures. Run npm run test:e2e against the local app with IGRIS disabled. |
| Review staff publishing | Follow [the notice exercise](staff-publishing.md) with separate editor and publisher sessions. |
| Control AI usage | Follow [IGRIS operations](igris.md). Use aggregate counters and request outcomes when investigating errors. |
| Check a content migration | Follow [the migration runbook](../migration/runbook.md) and review the manifest before an authorized import. |
| Recover an incident | Record the environment, affected route and last working commit. Preserve staff edits. A database restore and a media recovery are separate operations. Follow [backup and restore](backup-restore.md). |

Before cutover, the owner must approve a restricted backup destination and media retention policy. Rehearse recovery into an isolated target, verify published records, media checksums and access controls, and record elapsed restore time. Obtain staff acceptance and written cutover authorization before changing the public deployment.
