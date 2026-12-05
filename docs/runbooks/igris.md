# Operating IGRIS

The public study assistant uses one server handler for the streaming and JSON endpoints.
PostgreSQL holds shared counters and expiring concurrency leases. These tables are
outside the CMS API. The model receives the current question and selected study context.
It has no CMS tools. Prompts and answers are excluded from application telemetry.

## Enabling and suspending service

Keep `IGRIS_ENABLED=false` for offline operation. To enable an approved environment,
apply the WP6 migration, configure its pooled database URL, server-only provider key,
fingerprint salt and exact `SITE_ORIGIN`, then set `IGRIS_ENABLED=true` and restart
the app. See `.env.example` for the configuration names. Set `IGRIS_TRUST_PROXY=true`
only behind a proxy that overwrites every accepted client-address header and prevents
direct access to the app. Without a trusted address, clients share a limit.

## Default limits

| Control | Default |
| --- | --- |
| Request body / question | 8,192 bytes / 2,000 characters |
| Client requests | 6 per minute and 60 per day |
| Global requests | 500 per day and 8,000 per month |
| Global token allowance | 200,000 per day and 4,000,000 per month |
| Concurrent calls | 8 |
| Output | 800 requested tokens and 12,000 rendered characters |
| Upstream timeout / stream deadline | 30 / 60 seconds |

Calendar windows use Asia/Kolkata. Admission atomically reserves both token allowances
before contacting the provider. The reservation includes input bytes, protocol overhead
and the output allowance. Interrupted calls retain the reservation. Reported provider
usage is counted separately when available. These limits control application usage.
The account owner must verify any monetary ceiling with the provider before activation.

For a 429, check the retry interval and aggregate counters. For a 503, check the
enable flag, database migration and connectivity, then provider configuration.
Keep credentials, prompts and raw addresses out of incident reports. To suspend calls,
disable IGRIS and restart. Verify that both chat endpoints return 503 and that
`/resources` still serves content. Changing this branch does not update the live legacy
endpoints.
