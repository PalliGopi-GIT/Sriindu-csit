import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "faculty" ADD COLUMN "review_note" varchar;
  ALTER TABLE "_faculty_v" ADD COLUMN "version_review_note" varchar;
  ALTER TABLE "staff" ADD COLUMN "review_note" varchar;
  ALTER TABLE "_staff_v" ADD COLUMN "version_review_note" varchar;
  ALTER TABLE "announcements" ADD COLUMN "review_note" varchar;
  ALTER TABLE "_announcements_v" ADD COLUMN "version_review_note" varchar;
  ALTER TABLE "events" ADD COLUMN "review_note" varchar;
  ALTER TABLE "_events_v" ADD COLUMN "version_review_note" varchar;
  ALTER TABLE "resources" ADD COLUMN "review_note" varchar;
  ALTER TABLE "_resources_v" ADD COLUMN "version_review_note" varchar;
  ALTER TABLE "gallery_albums" ADD COLUMN "review_note" varchar;
  ALTER TABLE "_gallery_albums_v" ADD COLUMN "version_review_note" varchar;
  ALTER TABLE "facilities" ADD COLUMN "review_note" varchar;
  ALTER TABLE "_facilities_v" ADD COLUMN "version_review_note" varchar;
  ALTER TABLE "placement_reports" ADD COLUMN "review_note" varchar;
  ALTER TABLE "_placement_reports_v" ADD COLUMN "version_review_note" varchar;
  ALTER TABLE "achievements" ADD COLUMN "review_note" varchar;
  ALTER TABLE "_achievements_v" ADD COLUMN "version_review_note" varchar;
  ALTER TABLE "pages" ADD COLUMN "review_note" varchar;
  ALTER TABLE "_pages_v" ADD COLUMN "version_review_note" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "faculty" DROP COLUMN "review_note";
  ALTER TABLE "_faculty_v" DROP COLUMN "version_review_note";
  ALTER TABLE "staff" DROP COLUMN "review_note";
  ALTER TABLE "_staff_v" DROP COLUMN "version_review_note";
  ALTER TABLE "announcements" DROP COLUMN "review_note";
  ALTER TABLE "_announcements_v" DROP COLUMN "version_review_note";
  ALTER TABLE "events" DROP COLUMN "review_note";
  ALTER TABLE "_events_v" DROP COLUMN "version_review_note";
  ALTER TABLE "resources" DROP COLUMN "review_note";
  ALTER TABLE "_resources_v" DROP COLUMN "version_review_note";
  ALTER TABLE "gallery_albums" DROP COLUMN "review_note";
  ALTER TABLE "_gallery_albums_v" DROP COLUMN "version_review_note";
  ALTER TABLE "facilities" DROP COLUMN "review_note";
  ALTER TABLE "_facilities_v" DROP COLUMN "version_review_note";
  ALTER TABLE "placement_reports" DROP COLUMN "review_note";
  ALTER TABLE "_placement_reports_v" DROP COLUMN "version_review_note";
  ALTER TABLE "achievements" DROP COLUMN "review_note";
  ALTER TABLE "_achievements_v" DROP COLUMN "version_review_note";
  ALTER TABLE "pages" DROP COLUMN "review_note";
  ALTER TABLE "_pages_v" DROP COLUMN "version_review_note";`)
}
