import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs) {
  await db.execute(sql`
    ALTER TABLE gallery_albums ADD COLUMN list_on_campus_gallery boolean DEFAULT false;
    ALTER TABLE _gallery_albums_v ADD COLUMN version_list_on_campus_gallery boolean DEFAULT false;
  `)
}

export async function down({ db }: MigrateDownArgs) {
  await db.execute(sql`
    ALTER TABLE _gallery_albums_v DROP COLUMN version_list_on_campus_gallery;
    ALTER TABLE gallery_albums DROP COLUMN list_on_campus_gallery;
  `)
}
