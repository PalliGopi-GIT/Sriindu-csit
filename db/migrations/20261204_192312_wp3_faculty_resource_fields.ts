import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_resources_type" ADD VALUE 'previous_papers' BEFORE 'lab_manual';
  ALTER TYPE "public"."enum__resources_v_version_type" ADD VALUE 'previous_papers' BEFORE 'lab_manual';
  ALTER TABLE "faculty" ADD COLUMN "joined_on" timestamp(3) with time zone;
  ALTER TABLE "_faculty_v" ADD COLUMN "version_joined_on" timestamp(3) with time zone;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "resources" ALTER COLUMN "type" SET DATA TYPE text;
  ALTER TABLE "resources" ALTER COLUMN "type" SET DEFAULT 'notes'::text;
  DROP TYPE "public"."enum_resources_type";
  CREATE TYPE "public"."enum_resources_type" AS ENUM('notes', 'question_paper', 'lab_manual', 'syllabus', 'timetable', 'academic_calendar', 'other');
  ALTER TABLE "resources" ALTER COLUMN "type" SET DEFAULT 'notes'::"public"."enum_resources_type";
  ALTER TABLE "resources" ALTER COLUMN "type" SET DATA TYPE "public"."enum_resources_type" USING "type"::"public"."enum_resources_type";
  ALTER TABLE "_resources_v" ALTER COLUMN "version_type" SET DATA TYPE text;
  ALTER TABLE "_resources_v" ALTER COLUMN "version_type" SET DEFAULT 'notes'::text;
  DROP TYPE "public"."enum__resources_v_version_type";
  CREATE TYPE "public"."enum__resources_v_version_type" AS ENUM('notes', 'question_paper', 'lab_manual', 'syllabus', 'timetable', 'academic_calendar', 'other');
  ALTER TABLE "_resources_v" ALTER COLUMN "version_type" SET DEFAULT 'notes'::"public"."enum__resources_v_version_type";
  ALTER TABLE "_resources_v" ALTER COLUMN "version_type" SET DATA TYPE "public"."enum__resources_v_version_type" USING "version_type"::"public"."enum__resources_v_version_type";
  ALTER TABLE "faculty" DROP COLUMN "joined_on";
  ALTER TABLE "_faculty_v" DROP COLUMN "version_joined_on";`)
}
