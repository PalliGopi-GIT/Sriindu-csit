import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs) {
  await db.execute(sql`CREATE TABLE upload_limits (
    staff_id integer PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    window_start timestamptz NOT NULL,
    attempts integer NOT NULL
  )`)
}

export async function down({ db }: MigrateDownArgs) {
  await db.execute(sql`DROP TABLE upload_limits`)
}
