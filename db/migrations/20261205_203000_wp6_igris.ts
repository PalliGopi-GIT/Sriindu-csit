import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Internal IGRIS operational tables. They are intentionally not Payload
 * collections: they hold short-lived rate-limit counters, leases and token
 * totals, are written with raw atomic SQL, and are never exposed through the
 * admin or the REST/GraphQL API.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "igris_usage" (
      "scope" varchar(32) NOT NULL,
      "key" varchar(128) NOT NULL,
      "count" integer NOT NULL DEFAULT 0,
      "updated_at" timestamp(3) with time zone NOT NULL DEFAULT now(),
      CONSTRAINT "igris_usage_scope_key_pk" PRIMARY KEY ("scope", "key")
    );

    CREATE INDEX IF NOT EXISTS "igris_usage_updated_at_idx"
      ON "igris_usage" ("updated_at");

    CREATE TABLE IF NOT EXISTS "igris_leases" (
      "id" varchar(64) PRIMARY KEY NOT NULL,
      "expires_at" timestamp(3) with time zone NOT NULL
    );

    CREATE INDEX IF NOT EXISTS "igris_leases_expires_at_idx"
      ON "igris_leases" ("expires_at");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE IF EXISTS "igris_leases";
    DROP TABLE IF EXISTS "igris_usage";
  `)
}
