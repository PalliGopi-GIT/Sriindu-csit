import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs) {
  await db.execute(sql`ALTER TABLE site_settings
    ADD COLUMN use_published_news boolean DEFAULT false,
    ADD COLUMN use_published_faculty boolean DEFAULT false,
    ADD COLUMN use_published_staff boolean DEFAULT false,
    ADD COLUMN use_published_resources boolean DEFAULT false`)
}

export async function down({ db }: MigrateDownArgs) {
  await db.execute(sql`ALTER TABLE site_settings
    DROP COLUMN use_published_news, DROP COLUMN use_published_faculty,
    DROP COLUMN use_published_staff, DROP COLUMN use_published_resources`)
}
