import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_media_processing_status" AS ENUM('pending', 'ready', 'failed');
  CREATE TYPE "public"."enum_media_storage_provider" AS ENUM('local', 's3', 'neon');
  CREATE TYPE "public"."enum_programs_level" AS ENUM('ug', 'pg');
  CREATE TYPE "public"."enum_programs_verification_status" AS ENUM('verified', 'pending', 'unverified');
  CREATE TYPE "public"."enum_staff_verification_status" AS ENUM('verified', 'pending', 'unverified');
  CREATE TYPE "public"."enum_staff_workflow_status" AS ENUM('draft', 'in_review', 'published', 'archived', 'rejected');
  CREATE TYPE "public"."enum_staff_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__staff_v_version_verification_status" AS ENUM('verified', 'pending', 'unverified');
  CREATE TYPE "public"."enum__staff_v_version_workflow_status" AS ENUM('draft', 'in_review', 'published', 'archived', 'rejected');
  CREATE TYPE "public"."enum__staff_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_resources_type" AS ENUM('notes', 'question_paper', 'lab_manual', 'syllabus', 'timetable', 'academic_calendar', 'other');
  CREATE TYPE "public"."enum_resources_workflow_status" AS ENUM('draft', 'in_review', 'published', 'archived', 'rejected');
  CREATE TYPE "public"."enum_resources_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__resources_v_version_type" AS ENUM('notes', 'question_paper', 'lab_manual', 'syllabus', 'timetable', 'academic_calendar', 'other');
  CREATE TYPE "public"."enum__resources_v_version_workflow_status" AS ENUM('draft', 'in_review', 'published', 'archived', 'rejected');
  CREATE TYPE "public"."enum__resources_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_gallery_albums_category" AS ENUM('academic', 'cultural', 'technical', 'sports', 'workshop', 'other');
  CREATE TYPE "public"."enum_gallery_albums_workflow_status" AS ENUM('draft', 'in_review', 'published', 'archived', 'rejected');
  CREATE TYPE "public"."enum_gallery_albums_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__gallery_albums_v_version_category" AS ENUM('academic', 'cultural', 'technical', 'sports', 'workshop', 'other');
  CREATE TYPE "public"."enum__gallery_albums_v_version_workflow_status" AS ENUM('draft', 'in_review', 'published', 'archived', 'rejected');
  CREATE TYPE "public"."enum__gallery_albums_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_facilities_category" AS ENUM('laboratory', 'classroom', 'library', 'seminar_hall', 'other');
  CREATE TYPE "public"."enum_facilities_workflow_status" AS ENUM('draft', 'in_review', 'published', 'archived', 'rejected');
  CREATE TYPE "public"."enum_facilities_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__facilities_v_version_category" AS ENUM('laboratory', 'classroom', 'library', 'seminar_hall', 'other');
  CREATE TYPE "public"."enum__facilities_v_version_workflow_status" AS ENUM('draft', 'in_review', 'published', 'archived', 'rejected');
  CREATE TYPE "public"."enum__facilities_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_placement_reports_verification_status" AS ENUM('verified', 'pending', 'unverified');
  CREATE TYPE "public"."enum_placement_reports_workflow_status" AS ENUM('draft', 'in_review', 'published', 'archived', 'rejected');
  CREATE TYPE "public"."enum_placement_reports_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__placement_reports_v_version_verification_status" AS ENUM('verified', 'pending', 'unverified');
  CREATE TYPE "public"."enum__placement_reports_v_version_workflow_status" AS ENUM('draft', 'in_review', 'published', 'archived', 'rejected');
  CREATE TYPE "public"."enum__placement_reports_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_achievements_category" AS ENUM('student', 'faculty', 'department');
  CREATE TYPE "public"."enum_achievements_verification_status" AS ENUM('verified', 'pending', 'unverified');
  CREATE TYPE "public"."enum_achievements_workflow_status" AS ENUM('draft', 'in_review', 'published', 'archived', 'rejected');
  CREATE TYPE "public"."enum_achievements_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__achievements_v_version_category" AS ENUM('student', 'faculty', 'department');
  CREATE TYPE "public"."enum__achievements_v_version_verification_status" AS ENUM('verified', 'pending', 'unverified');
  CREATE TYPE "public"."enum__achievements_v_version_workflow_status" AS ENUM('draft', 'in_review', 'published', 'archived', 'rejected');
  CREATE TYPE "public"."enum__achievements_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_pages_section" AS ENUM('about', 'academics', 'placements', 'resources', 'contact', 'policy', 'other');
  CREATE TYPE "public"."enum_pages_workflow_status" AS ENUM('draft', 'in_review', 'published', 'archived', 'rejected');
  CREATE TYPE "public"."enum_pages_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__pages_v_version_section" AS ENUM('about', 'academics', 'placements', 'resources', 'contact', 'policy', 'other');
  CREATE TYPE "public"."enum__pages_v_version_workflow_status" AS ENUM('draft', 'in_review', 'published', 'archived', 'rejected');
  CREATE TYPE "public"."enum__pages_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "academic_years" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"start_date" timestamp(3) with time zone NOT NULL,
  	"end_date" timestamp(3) with time zone NOT NULL,
  	"is_current" boolean DEFAULT false,
  	"notes" varchar,
  	"legacy_source_id" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "programs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"code" varchar NOT NULL,
  	"level" "enum_programs_level" DEFAULT 'ug' NOT NULL,
  	"duration_years" numeric DEFAULT 4,
  	"intake" numeric,
  	"description" varchar,
  	"verification_status" "enum_programs_verification_status" DEFAULT 'unverified' NOT NULL,
  	"document_id" integer,
  	"display_order" numeric DEFAULT 100,
  	"legacy_source_id" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "regulations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"code" varchar NOT NULL,
  	"name" varchar NOT NULL,
  	"program_id" integer,
  	"effective_from" varchar,
  	"description" varchar,
  	"document_id" integer,
  	"legacy_source_id" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "subjects" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"code" varchar,
  	"program_id" integer,
  	"regulation_id" integer,
  	"year" numeric,
  	"semester" numeric,
  	"semester_label" varchar,
  	"credits" numeric,
  	"syllabus_id" integer,
  	"legacy_source_id" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "staff" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"slug" varchar,
  	"designation" varchar,
  	"role" varchar,
  	"staff_id" varchar,
  	"email" varchar,
  	"email_approved" boolean DEFAULT false,
  	"photo_id" integer,
  	"display_order" numeric DEFAULT 100,
  	"verification_status" "enum_staff_verification_status" DEFAULT 'unverified',
  	"workflow_status" "enum_staff_workflow_status" DEFAULT 'draft',
  	"published_at" timestamp(3) with time zone,
  	"created_by_id" integer,
  	"legacy_source_id" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_staff_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_staff_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_name" varchar,
  	"version_slug" varchar,
  	"version_designation" varchar,
  	"version_role" varchar,
  	"version_staff_id" varchar,
  	"version_email" varchar,
  	"version_email_approved" boolean DEFAULT false,
  	"version_photo_id" integer,
  	"version_display_order" numeric DEFAULT 100,
  	"version_verification_status" "enum__staff_v_version_verification_status" DEFAULT 'unverified',
  	"version_workflow_status" "enum__staff_v_version_workflow_status" DEFAULT 'draft',
  	"version_published_at" timestamp(3) with time zone,
  	"version_created_by_id" integer,
  	"version_legacy_source_id" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__staff_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "resources" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"type" "enum_resources_type" DEFAULT 'notes',
  	"program_id" integer,
  	"regulation_id" integer,
  	"subject_id" integer,
  	"year" numeric,
  	"semester" numeric,
  	"academic_year" varchar,
  	"description" varchar,
  	"file_id" integer,
  	"external_url" varchar,
  	"source_name" varchar,
  	"verified_source" boolean DEFAULT false,
  	"expires_at" timestamp(3) with time zone,
  	"workflow_status" "enum_resources_workflow_status" DEFAULT 'draft',
  	"published_at" timestamp(3) with time zone,
  	"created_by_id" integer,
  	"legacy_source_id" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_resources_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_resources_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_type" "enum__resources_v_version_type" DEFAULT 'notes',
  	"version_program_id" integer,
  	"version_regulation_id" integer,
  	"version_subject_id" integer,
  	"version_year" numeric,
  	"version_semester" numeric,
  	"version_academic_year" varchar,
  	"version_description" varchar,
  	"version_file_id" integer,
  	"version_external_url" varchar,
  	"version_source_name" varchar,
  	"version_verified_source" boolean DEFAULT false,
  	"version_expires_at" timestamp(3) with time zone,
  	"version_workflow_status" "enum__resources_v_version_workflow_status" DEFAULT 'draft',
  	"version_published_at" timestamp(3) with time zone,
  	"version_created_by_id" integer,
  	"version_legacy_source_id" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__resources_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "gallery_albums_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"caption" varchar,
  	"credit" varchar,
  	"order" numeric DEFAULT 0
  );
  
  CREATE TABLE "gallery_albums" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"academic_year" varchar,
  	"category" "enum_gallery_albums_category" DEFAULT 'other',
  	"description" varchar,
  	"cover_id" integer,
  	"external_album_url" varchar,
  	"event_id" integer,
  	"workflow_status" "enum_gallery_albums_workflow_status" DEFAULT 'draft',
  	"published_at" timestamp(3) with time zone,
  	"created_by_id" integer,
  	"legacy_source_id" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_gallery_albums_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_gallery_albums_v_version_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"caption" varchar,
  	"credit" varchar,
  	"order" numeric DEFAULT 0,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_gallery_albums_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_academic_year" varchar,
  	"version_category" "enum__gallery_albums_v_version_category" DEFAULT 'other',
  	"version_description" varchar,
  	"version_cover_id" integer,
  	"version_external_album_url" varchar,
  	"version_event_id" integer,
  	"version_workflow_status" "enum__gallery_albums_v_version_workflow_status" DEFAULT 'draft',
  	"version_published_at" timestamp(3) with time zone,
  	"version_created_by_id" integer,
  	"version_legacy_source_id" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__gallery_albums_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "facilities_features" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"feature" varchar
  );
  
  CREATE TABLE "facilities_photos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"caption" varchar,
  	"order" numeric DEFAULT 0
  );
  
  CREATE TABLE "facilities" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"slug" varchar,
  	"category" "enum_facilities_category" DEFAULT 'other',
  	"summary" varchar,
  	"description" varchar,
  	"display_order" numeric DEFAULT 100,
  	"workflow_status" "enum_facilities_workflow_status" DEFAULT 'draft',
  	"published_at" timestamp(3) with time zone,
  	"created_by_id" integer,
  	"legacy_source_id" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_facilities_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_facilities_v_version_features" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"feature" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_facilities_v_version_photos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"caption" varchar,
  	"order" numeric DEFAULT 0,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_facilities_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_name" varchar,
  	"version_slug" varchar,
  	"version_category" "enum__facilities_v_version_category" DEFAULT 'other',
  	"version_summary" varchar,
  	"version_description" varchar,
  	"version_display_order" numeric DEFAULT 100,
  	"version_workflow_status" "enum__facilities_v_version_workflow_status" DEFAULT 'draft',
  	"version_published_at" timestamp(3) with time zone,
  	"version_created_by_id" integer,
  	"version_legacy_source_id" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__facilities_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "companies" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"sector" varchar,
  	"website" varchar,
  	"description" varchar,
  	"logo_id" integer,
  	"verified" boolean DEFAULT false,
  	"display_order" numeric DEFAULT 100,
  	"legacy_source_id" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "placement_reports" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"academic_year" varchar,
  	"eligible_students" numeric,
  	"placed_students" numeric,
  	"offers_issued" numeric,
  	"placement_percentage" numeric,
  	"highest_package_lpa" numeric,
  	"average_package_lpa" numeric,
  	"median_package_lpa" numeric,
  	"source_document_id" integer,
  	"source_note" varchar,
  	"verification_status" "enum_placement_reports_verification_status" DEFAULT 'unverified',
  	"workflow_status" "enum_placement_reports_workflow_status" DEFAULT 'draft',
  	"published_at" timestamp(3) with time zone,
  	"created_by_id" integer,
  	"legacy_source_id" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_placement_reports_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_placement_reports_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_academic_year" varchar,
  	"version_eligible_students" numeric,
  	"version_placed_students" numeric,
  	"version_offers_issued" numeric,
  	"version_placement_percentage" numeric,
  	"version_highest_package_lpa" numeric,
  	"version_average_package_lpa" numeric,
  	"version_median_package_lpa" numeric,
  	"version_source_document_id" integer,
  	"version_source_note" varchar,
  	"version_verification_status" "enum__placement_reports_v_version_verification_status" DEFAULT 'unverified',
  	"version_workflow_status" "enum__placement_reports_v_version_workflow_status" DEFAULT 'draft',
  	"version_published_at" timestamp(3) with time zone,
  	"version_created_by_id" integer,
  	"version_legacy_source_id" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__placement_reports_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "achievements_recipients" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"role" varchar
  );
  
  CREATE TABLE "achievements" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"category" "enum_achievements_category" DEFAULT 'department',
  	"date" timestamp(3) with time zone,
  	"description" varchar,
  	"media_id" integer,
  	"verification_status" "enum_achievements_verification_status" DEFAULT 'unverified',
  	"workflow_status" "enum_achievements_workflow_status" DEFAULT 'draft',
  	"published_at" timestamp(3) with time zone,
  	"created_by_id" integer,
  	"legacy_source_id" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_achievements_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_achievements_v_version_recipients" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"role" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_achievements_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_category" "enum__achievements_v_version_category" DEFAULT 'department',
  	"version_date" timestamp(3) with time zone,
  	"version_description" varchar,
  	"version_media_id" integer,
  	"version_verification_status" "enum__achievements_v_version_verification_status" DEFAULT 'unverified',
  	"version_workflow_status" "enum__achievements_v_version_workflow_status" DEFAULT 'draft',
  	"version_published_at" timestamp(3) with time zone,
  	"version_created_by_id" integer,
  	"version_legacy_source_id" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__achievements_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "pages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"section" "enum_pages_section" DEFAULT 'other',
  	"excerpt" varchar,
  	"body" jsonb,
  	"hero_image_id" integer,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"workflow_status" "enum_pages_workflow_status" DEFAULT 'draft',
  	"published_at" timestamp(3) with time zone,
  	"created_by_id" integer,
  	"legacy_source_id" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_pages_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_pages_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_section" "enum__pages_v_version_section" DEFAULT 'other',
  	"version_excerpt" varchar,
  	"version_body" jsonb,
  	"version_hero_image_id" integer,
  	"version_seo_title" varchar,
  	"version_seo_description" varchar,
  	"version_workflow_status" "enum__pages_v_version_workflow_status" DEFAULT 'draft',
  	"version_published_at" timestamp(3) with time zone,
  	"version_created_by_id" integer,
  	"version_legacy_source_id" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__pages_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  ALTER TABLE "media" ADD COLUMN "copyright" varchar;
  ALTER TABLE "media" ADD COLUMN "consent_notes" varchar;
  ALTER TABLE "media" ADD COLUMN "processing_status" "enum_media_processing_status" DEFAULT 'pending';
  ALTER TABLE "media" ADD COLUMN "storage_provider" "enum_media_storage_provider" DEFAULT 'local';
  ALTER TABLE "media" ADD COLUMN "bucket" varchar;
  ALTER TABLE "media" ADD COLUMN "object_key" varchar;
  ALTER TABLE "media" ADD COLUMN "approved_at" timestamp(3) with time zone;
  ALTER TABLE "media" ADD COLUMN "approved_by_id" integer;
  ALTER TABLE "media" ADD COLUMN "legacy_source_id" varchar;
  ALTER TABLE "faculty" ADD COLUMN "legacy_source_id" varchar;
  ALTER TABLE "_faculty_v" ADD COLUMN "version_legacy_source_id" varchar;
  ALTER TABLE "announcements" ADD COLUMN "legacy_source_id" varchar;
  ALTER TABLE "_announcements_v" ADD COLUMN "version_legacy_source_id" varchar;
  ALTER TABLE "events" ADD COLUMN "legacy_source_id" varchar;
  ALTER TABLE "_events_v" ADD COLUMN "version_legacy_source_id" varchar;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "academic_years_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "programs_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "regulations_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "subjects_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "staff_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "resources_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "gallery_albums_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "facilities_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "companies_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "placement_reports_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "achievements_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "pages_id" integer;
  ALTER TABLE "programs" ADD CONSTRAINT "programs_document_id_media_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "regulations" ADD CONSTRAINT "regulations_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "regulations" ADD CONSTRAINT "regulations_document_id_media_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "subjects" ADD CONSTRAINT "subjects_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "subjects" ADD CONSTRAINT "subjects_regulation_id_regulations_id_fk" FOREIGN KEY ("regulation_id") REFERENCES "public"."regulations"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "subjects" ADD CONSTRAINT "subjects_syllabus_id_media_id_fk" FOREIGN KEY ("syllabus_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "staff" ADD CONSTRAINT "staff_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "staff" ADD CONSTRAINT "staff_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_staff_v" ADD CONSTRAINT "_staff_v_parent_id_staff_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_staff_v" ADD CONSTRAINT "_staff_v_version_photo_id_media_id_fk" FOREIGN KEY ("version_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_staff_v" ADD CONSTRAINT "_staff_v_version_created_by_id_users_id_fk" FOREIGN KEY ("version_created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "resources" ADD CONSTRAINT "resources_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "resources" ADD CONSTRAINT "resources_regulation_id_regulations_id_fk" FOREIGN KEY ("regulation_id") REFERENCES "public"."regulations"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "resources" ADD CONSTRAINT "resources_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "resources" ADD CONSTRAINT "resources_file_id_media_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "resources" ADD CONSTRAINT "resources_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_resources_v" ADD CONSTRAINT "_resources_v_parent_id_resources_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."resources"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_resources_v" ADD CONSTRAINT "_resources_v_version_program_id_programs_id_fk" FOREIGN KEY ("version_program_id") REFERENCES "public"."programs"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_resources_v" ADD CONSTRAINT "_resources_v_version_regulation_id_regulations_id_fk" FOREIGN KEY ("version_regulation_id") REFERENCES "public"."regulations"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_resources_v" ADD CONSTRAINT "_resources_v_version_subject_id_subjects_id_fk" FOREIGN KEY ("version_subject_id") REFERENCES "public"."subjects"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_resources_v" ADD CONSTRAINT "_resources_v_version_file_id_media_id_fk" FOREIGN KEY ("version_file_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_resources_v" ADD CONSTRAINT "_resources_v_version_created_by_id_users_id_fk" FOREIGN KEY ("version_created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "gallery_albums_items" ADD CONSTRAINT "gallery_albums_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "gallery_albums_items" ADD CONSTRAINT "gallery_albums_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."gallery_albums"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "gallery_albums" ADD CONSTRAINT "gallery_albums_cover_id_media_id_fk" FOREIGN KEY ("cover_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "gallery_albums" ADD CONSTRAINT "gallery_albums_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "gallery_albums" ADD CONSTRAINT "gallery_albums_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_gallery_albums_v_version_items" ADD CONSTRAINT "_gallery_albums_v_version_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_gallery_albums_v_version_items" ADD CONSTRAINT "_gallery_albums_v_version_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_gallery_albums_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_gallery_albums_v" ADD CONSTRAINT "_gallery_albums_v_parent_id_gallery_albums_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."gallery_albums"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_gallery_albums_v" ADD CONSTRAINT "_gallery_albums_v_version_cover_id_media_id_fk" FOREIGN KEY ("version_cover_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_gallery_albums_v" ADD CONSTRAINT "_gallery_albums_v_version_event_id_events_id_fk" FOREIGN KEY ("version_event_id") REFERENCES "public"."events"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_gallery_albums_v" ADD CONSTRAINT "_gallery_albums_v_version_created_by_id_users_id_fk" FOREIGN KEY ("version_created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "facilities_features" ADD CONSTRAINT "facilities_features_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."facilities"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "facilities_photos" ADD CONSTRAINT "facilities_photos_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "facilities_photos" ADD CONSTRAINT "facilities_photos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."facilities"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "facilities" ADD CONSTRAINT "facilities_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_facilities_v_version_features" ADD CONSTRAINT "_facilities_v_version_features_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_facilities_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_facilities_v_version_photos" ADD CONSTRAINT "_facilities_v_version_photos_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_facilities_v_version_photos" ADD CONSTRAINT "_facilities_v_version_photos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_facilities_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_facilities_v" ADD CONSTRAINT "_facilities_v_parent_id_facilities_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."facilities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_facilities_v" ADD CONSTRAINT "_facilities_v_version_created_by_id_users_id_fk" FOREIGN KEY ("version_created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "companies" ADD CONSTRAINT "companies_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "placement_reports" ADD CONSTRAINT "placement_reports_source_document_id_media_id_fk" FOREIGN KEY ("source_document_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "placement_reports" ADD CONSTRAINT "placement_reports_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_placement_reports_v" ADD CONSTRAINT "_placement_reports_v_parent_id_placement_reports_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."placement_reports"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_placement_reports_v" ADD CONSTRAINT "_placement_reports_v_version_source_document_id_media_id_fk" FOREIGN KEY ("version_source_document_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_placement_reports_v" ADD CONSTRAINT "_placement_reports_v_version_created_by_id_users_id_fk" FOREIGN KEY ("version_created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "achievements_recipients" ADD CONSTRAINT "achievements_recipients_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."achievements"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "achievements" ADD CONSTRAINT "achievements_media_id_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "achievements" ADD CONSTRAINT "achievements_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_achievements_v_version_recipients" ADD CONSTRAINT "_achievements_v_version_recipients_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_achievements_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_achievements_v" ADD CONSTRAINT "_achievements_v_parent_id_achievements_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."achievements"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_achievements_v" ADD CONSTRAINT "_achievements_v_version_media_id_media_id_fk" FOREIGN KEY ("version_media_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_achievements_v" ADD CONSTRAINT "_achievements_v_version_created_by_id_users_id_fk" FOREIGN KEY ("version_created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages" ADD CONSTRAINT "pages_hero_image_id_media_id_fk" FOREIGN KEY ("hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages" ADD CONSTRAINT "pages_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_parent_id_pages_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_version_hero_image_id_media_id_fk" FOREIGN KEY ("version_hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_version_created_by_id_users_id_fk" FOREIGN KEY ("version_created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "academic_years_label_idx" ON "academic_years" USING btree ("label");
  CREATE INDEX "academic_years_is_current_idx" ON "academic_years" USING btree ("is_current");
  CREATE UNIQUE INDEX "academic_years_legacy_source_id_idx" ON "academic_years" USING btree ("legacy_source_id");
  CREATE INDEX "academic_years_updated_at_idx" ON "academic_years" USING btree ("updated_at");
  CREATE INDEX "academic_years_created_at_idx" ON "academic_years" USING btree ("created_at");
  CREATE UNIQUE INDEX "programs_slug_idx" ON "programs" USING btree ("slug");
  CREATE INDEX "programs_code_idx" ON "programs" USING btree ("code");
  CREATE INDEX "programs_verification_status_idx" ON "programs" USING btree ("verification_status");
  CREATE INDEX "programs_document_idx" ON "programs" USING btree ("document_id");
  CREATE UNIQUE INDEX "programs_legacy_source_id_idx" ON "programs" USING btree ("legacy_source_id");
  CREATE INDEX "programs_updated_at_idx" ON "programs" USING btree ("updated_at");
  CREATE INDEX "programs_created_at_idx" ON "programs" USING btree ("created_at");
  CREATE UNIQUE INDEX "regulations_code_idx" ON "regulations" USING btree ("code");
  CREATE INDEX "regulations_program_idx" ON "regulations" USING btree ("program_id");
  CREATE INDEX "regulations_document_idx" ON "regulations" USING btree ("document_id");
  CREATE UNIQUE INDEX "regulations_legacy_source_id_idx" ON "regulations" USING btree ("legacy_source_id");
  CREATE INDEX "regulations_updated_at_idx" ON "regulations" USING btree ("updated_at");
  CREATE INDEX "regulations_created_at_idx" ON "regulations" USING btree ("created_at");
  CREATE INDEX "subjects_name_idx" ON "subjects" USING btree ("name");
  CREATE INDEX "subjects_code_idx" ON "subjects" USING btree ("code");
  CREATE INDEX "subjects_program_idx" ON "subjects" USING btree ("program_id");
  CREATE INDEX "subjects_regulation_idx" ON "subjects" USING btree ("regulation_id");
  CREATE INDEX "subjects_year_idx" ON "subjects" USING btree ("year");
  CREATE INDEX "subjects_semester_idx" ON "subjects" USING btree ("semester");
  CREATE INDEX "subjects_syllabus_idx" ON "subjects" USING btree ("syllabus_id");
  CREATE UNIQUE INDEX "subjects_legacy_source_id_idx" ON "subjects" USING btree ("legacy_source_id");
  CREATE INDEX "subjects_updated_at_idx" ON "subjects" USING btree ("updated_at");
  CREATE INDEX "subjects_created_at_idx" ON "subjects" USING btree ("created_at");
  CREATE UNIQUE INDEX "staff_slug_idx" ON "staff" USING btree ("slug");
  CREATE INDEX "staff_staff_id_idx" ON "staff" USING btree ("staff_id");
  CREATE INDEX "staff_photo_idx" ON "staff" USING btree ("photo_id");
  CREATE INDEX "staff_verification_status_idx" ON "staff" USING btree ("verification_status");
  CREATE INDEX "staff_workflow_status_idx" ON "staff" USING btree ("workflow_status");
  CREATE INDEX "staff_created_by_idx" ON "staff" USING btree ("created_by_id");
  CREATE UNIQUE INDEX "staff_legacy_source_id_idx" ON "staff" USING btree ("legacy_source_id");
  CREATE INDEX "staff_updated_at_idx" ON "staff" USING btree ("updated_at");
  CREATE INDEX "staff_created_at_idx" ON "staff" USING btree ("created_at");
  CREATE INDEX "staff__status_idx" ON "staff" USING btree ("_status");
  CREATE INDEX "_staff_v_parent_idx" ON "_staff_v" USING btree ("parent_id");
  CREATE INDEX "_staff_v_version_version_slug_idx" ON "_staff_v" USING btree ("version_slug");
  CREATE INDEX "_staff_v_version_version_staff_id_idx" ON "_staff_v" USING btree ("version_staff_id");
  CREATE INDEX "_staff_v_version_version_photo_idx" ON "_staff_v" USING btree ("version_photo_id");
  CREATE INDEX "_staff_v_version_version_verification_status_idx" ON "_staff_v" USING btree ("version_verification_status");
  CREATE INDEX "_staff_v_version_version_workflow_status_idx" ON "_staff_v" USING btree ("version_workflow_status");
  CREATE INDEX "_staff_v_version_version_created_by_idx" ON "_staff_v" USING btree ("version_created_by_id");
  CREATE INDEX "_staff_v_version_version_legacy_source_id_idx" ON "_staff_v" USING btree ("version_legacy_source_id");
  CREATE INDEX "_staff_v_version_version_updated_at_idx" ON "_staff_v" USING btree ("version_updated_at");
  CREATE INDEX "_staff_v_version_version_created_at_idx" ON "_staff_v" USING btree ("version_created_at");
  CREATE INDEX "_staff_v_version_version__status_idx" ON "_staff_v" USING btree ("version__status");
  CREATE INDEX "_staff_v_created_at_idx" ON "_staff_v" USING btree ("created_at");
  CREATE INDEX "_staff_v_updated_at_idx" ON "_staff_v" USING btree ("updated_at");
  CREATE INDEX "_staff_v_latest_idx" ON "_staff_v" USING btree ("latest");
  CREATE UNIQUE INDEX "resources_slug_idx" ON "resources" USING btree ("slug");
  CREATE INDEX "resources_type_idx" ON "resources" USING btree ("type");
  CREATE INDEX "resources_program_idx" ON "resources" USING btree ("program_id");
  CREATE INDEX "resources_regulation_idx" ON "resources" USING btree ("regulation_id");
  CREATE INDEX "resources_subject_idx" ON "resources" USING btree ("subject_id");
  CREATE INDEX "resources_year_idx" ON "resources" USING btree ("year");
  CREATE INDEX "resources_semester_idx" ON "resources" USING btree ("semester");
  CREATE INDEX "resources_academic_year_idx" ON "resources" USING btree ("academic_year");
  CREATE INDEX "resources_file_idx" ON "resources" USING btree ("file_id");
  CREATE INDEX "resources_verified_source_idx" ON "resources" USING btree ("verified_source");
  CREATE INDEX "resources_workflow_status_idx" ON "resources" USING btree ("workflow_status");
  CREATE INDEX "resources_created_by_idx" ON "resources" USING btree ("created_by_id");
  CREATE UNIQUE INDEX "resources_legacy_source_id_idx" ON "resources" USING btree ("legacy_source_id");
  CREATE INDEX "resources_updated_at_idx" ON "resources" USING btree ("updated_at");
  CREATE INDEX "resources_created_at_idx" ON "resources" USING btree ("created_at");
  CREATE INDEX "resources__status_idx" ON "resources" USING btree ("_status");
  CREATE INDEX "_resources_v_parent_idx" ON "_resources_v" USING btree ("parent_id");
  CREATE INDEX "_resources_v_version_version_slug_idx" ON "_resources_v" USING btree ("version_slug");
  CREATE INDEX "_resources_v_version_version_type_idx" ON "_resources_v" USING btree ("version_type");
  CREATE INDEX "_resources_v_version_version_program_idx" ON "_resources_v" USING btree ("version_program_id");
  CREATE INDEX "_resources_v_version_version_regulation_idx" ON "_resources_v" USING btree ("version_regulation_id");
  CREATE INDEX "_resources_v_version_version_subject_idx" ON "_resources_v" USING btree ("version_subject_id");
  CREATE INDEX "_resources_v_version_version_year_idx" ON "_resources_v" USING btree ("version_year");
  CREATE INDEX "_resources_v_version_version_semester_idx" ON "_resources_v" USING btree ("version_semester");
  CREATE INDEX "_resources_v_version_version_academic_year_idx" ON "_resources_v" USING btree ("version_academic_year");
  CREATE INDEX "_resources_v_version_version_file_idx" ON "_resources_v" USING btree ("version_file_id");
  CREATE INDEX "_resources_v_version_version_verified_source_idx" ON "_resources_v" USING btree ("version_verified_source");
  CREATE INDEX "_resources_v_version_version_workflow_status_idx" ON "_resources_v" USING btree ("version_workflow_status");
  CREATE INDEX "_resources_v_version_version_created_by_idx" ON "_resources_v" USING btree ("version_created_by_id");
  CREATE INDEX "_resources_v_version_version_legacy_source_id_idx" ON "_resources_v" USING btree ("version_legacy_source_id");
  CREATE INDEX "_resources_v_version_version_updated_at_idx" ON "_resources_v" USING btree ("version_updated_at");
  CREATE INDEX "_resources_v_version_version_created_at_idx" ON "_resources_v" USING btree ("version_created_at");
  CREATE INDEX "_resources_v_version_version__status_idx" ON "_resources_v" USING btree ("version__status");
  CREATE INDEX "_resources_v_created_at_idx" ON "_resources_v" USING btree ("created_at");
  CREATE INDEX "_resources_v_updated_at_idx" ON "_resources_v" USING btree ("updated_at");
  CREATE INDEX "_resources_v_latest_idx" ON "_resources_v" USING btree ("latest");
  CREATE INDEX "gallery_albums_items_order_idx" ON "gallery_albums_items" USING btree ("_order");
  CREATE INDEX "gallery_albums_items_parent_id_idx" ON "gallery_albums_items" USING btree ("_parent_id");
  CREATE INDEX "gallery_albums_items_image_idx" ON "gallery_albums_items" USING btree ("image_id");
  CREATE UNIQUE INDEX "gallery_albums_slug_idx" ON "gallery_albums" USING btree ("slug");
  CREATE INDEX "gallery_albums_academic_year_idx" ON "gallery_albums" USING btree ("academic_year");
  CREATE INDEX "gallery_albums_category_idx" ON "gallery_albums" USING btree ("category");
  CREATE INDEX "gallery_albums_cover_idx" ON "gallery_albums" USING btree ("cover_id");
  CREATE INDEX "gallery_albums_event_idx" ON "gallery_albums" USING btree ("event_id");
  CREATE INDEX "gallery_albums_workflow_status_idx" ON "gallery_albums" USING btree ("workflow_status");
  CREATE INDEX "gallery_albums_created_by_idx" ON "gallery_albums" USING btree ("created_by_id");
  CREATE UNIQUE INDEX "gallery_albums_legacy_source_id_idx" ON "gallery_albums" USING btree ("legacy_source_id");
  CREATE INDEX "gallery_albums_updated_at_idx" ON "gallery_albums" USING btree ("updated_at");
  CREATE INDEX "gallery_albums_created_at_idx" ON "gallery_albums" USING btree ("created_at");
  CREATE INDEX "gallery_albums__status_idx" ON "gallery_albums" USING btree ("_status");
  CREATE INDEX "_gallery_albums_v_version_items_order_idx" ON "_gallery_albums_v_version_items" USING btree ("_order");
  CREATE INDEX "_gallery_albums_v_version_items_parent_id_idx" ON "_gallery_albums_v_version_items" USING btree ("_parent_id");
  CREATE INDEX "_gallery_albums_v_version_items_image_idx" ON "_gallery_albums_v_version_items" USING btree ("image_id");
  CREATE INDEX "_gallery_albums_v_parent_idx" ON "_gallery_albums_v" USING btree ("parent_id");
  CREATE INDEX "_gallery_albums_v_version_version_slug_idx" ON "_gallery_albums_v" USING btree ("version_slug");
  CREATE INDEX "_gallery_albums_v_version_version_academic_year_idx" ON "_gallery_albums_v" USING btree ("version_academic_year");
  CREATE INDEX "_gallery_albums_v_version_version_category_idx" ON "_gallery_albums_v" USING btree ("version_category");
  CREATE INDEX "_gallery_albums_v_version_version_cover_idx" ON "_gallery_albums_v" USING btree ("version_cover_id");
  CREATE INDEX "_gallery_albums_v_version_version_event_idx" ON "_gallery_albums_v" USING btree ("version_event_id");
  CREATE INDEX "_gallery_albums_v_version_version_workflow_status_idx" ON "_gallery_albums_v" USING btree ("version_workflow_status");
  CREATE INDEX "_gallery_albums_v_version_version_created_by_idx" ON "_gallery_albums_v" USING btree ("version_created_by_id");
  CREATE INDEX "_gallery_albums_v_version_version_legacy_source_id_idx" ON "_gallery_albums_v" USING btree ("version_legacy_source_id");
  CREATE INDEX "_gallery_albums_v_version_version_updated_at_idx" ON "_gallery_albums_v" USING btree ("version_updated_at");
  CREATE INDEX "_gallery_albums_v_version_version_created_at_idx" ON "_gallery_albums_v" USING btree ("version_created_at");
  CREATE INDEX "_gallery_albums_v_version_version__status_idx" ON "_gallery_albums_v" USING btree ("version__status");
  CREATE INDEX "_gallery_albums_v_created_at_idx" ON "_gallery_albums_v" USING btree ("created_at");
  CREATE INDEX "_gallery_albums_v_updated_at_idx" ON "_gallery_albums_v" USING btree ("updated_at");
  CREATE INDEX "_gallery_albums_v_latest_idx" ON "_gallery_albums_v" USING btree ("latest");
  CREATE INDEX "facilities_features_order_idx" ON "facilities_features" USING btree ("_order");
  CREATE INDEX "facilities_features_parent_id_idx" ON "facilities_features" USING btree ("_parent_id");
  CREATE INDEX "facilities_photos_order_idx" ON "facilities_photos" USING btree ("_order");
  CREATE INDEX "facilities_photos_parent_id_idx" ON "facilities_photos" USING btree ("_parent_id");
  CREATE INDEX "facilities_photos_image_idx" ON "facilities_photos" USING btree ("image_id");
  CREATE UNIQUE INDEX "facilities_slug_idx" ON "facilities" USING btree ("slug");
  CREATE INDEX "facilities_category_idx" ON "facilities" USING btree ("category");
  CREATE INDEX "facilities_workflow_status_idx" ON "facilities" USING btree ("workflow_status");
  CREATE INDEX "facilities_created_by_idx" ON "facilities" USING btree ("created_by_id");
  CREATE UNIQUE INDEX "facilities_legacy_source_id_idx" ON "facilities" USING btree ("legacy_source_id");
  CREATE INDEX "facilities_updated_at_idx" ON "facilities" USING btree ("updated_at");
  CREATE INDEX "facilities_created_at_idx" ON "facilities" USING btree ("created_at");
  CREATE INDEX "facilities__status_idx" ON "facilities" USING btree ("_status");
  CREATE INDEX "_facilities_v_version_features_order_idx" ON "_facilities_v_version_features" USING btree ("_order");
  CREATE INDEX "_facilities_v_version_features_parent_id_idx" ON "_facilities_v_version_features" USING btree ("_parent_id");
  CREATE INDEX "_facilities_v_version_photos_order_idx" ON "_facilities_v_version_photos" USING btree ("_order");
  CREATE INDEX "_facilities_v_version_photos_parent_id_idx" ON "_facilities_v_version_photos" USING btree ("_parent_id");
  CREATE INDEX "_facilities_v_version_photos_image_idx" ON "_facilities_v_version_photos" USING btree ("image_id");
  CREATE INDEX "_facilities_v_parent_idx" ON "_facilities_v" USING btree ("parent_id");
  CREATE INDEX "_facilities_v_version_version_slug_idx" ON "_facilities_v" USING btree ("version_slug");
  CREATE INDEX "_facilities_v_version_version_category_idx" ON "_facilities_v" USING btree ("version_category");
  CREATE INDEX "_facilities_v_version_version_workflow_status_idx" ON "_facilities_v" USING btree ("version_workflow_status");
  CREATE INDEX "_facilities_v_version_version_created_by_idx" ON "_facilities_v" USING btree ("version_created_by_id");
  CREATE INDEX "_facilities_v_version_version_legacy_source_id_idx" ON "_facilities_v" USING btree ("version_legacy_source_id");
  CREATE INDEX "_facilities_v_version_version_updated_at_idx" ON "_facilities_v" USING btree ("version_updated_at");
  CREATE INDEX "_facilities_v_version_version_created_at_idx" ON "_facilities_v" USING btree ("version_created_at");
  CREATE INDEX "_facilities_v_version_version__status_idx" ON "_facilities_v" USING btree ("version__status");
  CREATE INDEX "_facilities_v_created_at_idx" ON "_facilities_v" USING btree ("created_at");
  CREATE INDEX "_facilities_v_updated_at_idx" ON "_facilities_v" USING btree ("updated_at");
  CREATE INDEX "_facilities_v_latest_idx" ON "_facilities_v" USING btree ("latest");
  CREATE UNIQUE INDEX "companies_slug_idx" ON "companies" USING btree ("slug");
  CREATE INDEX "companies_logo_idx" ON "companies" USING btree ("logo_id");
  CREATE INDEX "companies_verified_idx" ON "companies" USING btree ("verified");
  CREATE UNIQUE INDEX "companies_legacy_source_id_idx" ON "companies" USING btree ("legacy_source_id");
  CREATE INDEX "companies_updated_at_idx" ON "companies" USING btree ("updated_at");
  CREATE INDEX "companies_created_at_idx" ON "companies" USING btree ("created_at");
  CREATE INDEX "placement_reports_academic_year_idx" ON "placement_reports" USING btree ("academic_year");
  CREATE INDEX "placement_reports_source_document_idx" ON "placement_reports" USING btree ("source_document_id");
  CREATE INDEX "placement_reports_verification_status_idx" ON "placement_reports" USING btree ("verification_status");
  CREATE INDEX "placement_reports_workflow_status_idx" ON "placement_reports" USING btree ("workflow_status");
  CREATE INDEX "placement_reports_created_by_idx" ON "placement_reports" USING btree ("created_by_id");
  CREATE UNIQUE INDEX "placement_reports_legacy_source_id_idx" ON "placement_reports" USING btree ("legacy_source_id");
  CREATE INDEX "placement_reports_updated_at_idx" ON "placement_reports" USING btree ("updated_at");
  CREATE INDEX "placement_reports_created_at_idx" ON "placement_reports" USING btree ("created_at");
  CREATE INDEX "placement_reports__status_idx" ON "placement_reports" USING btree ("_status");
  CREATE INDEX "_placement_reports_v_parent_idx" ON "_placement_reports_v" USING btree ("parent_id");
  CREATE INDEX "_placement_reports_v_version_version_academic_year_idx" ON "_placement_reports_v" USING btree ("version_academic_year");
  CREATE INDEX "_placement_reports_v_version_version_source_document_idx" ON "_placement_reports_v" USING btree ("version_source_document_id");
  CREATE INDEX "_placement_reports_v_version_version_verification_status_idx" ON "_placement_reports_v" USING btree ("version_verification_status");
  CREATE INDEX "_placement_reports_v_version_version_workflow_status_idx" ON "_placement_reports_v" USING btree ("version_workflow_status");
  CREATE INDEX "_placement_reports_v_version_version_created_by_idx" ON "_placement_reports_v" USING btree ("version_created_by_id");
  CREATE INDEX "_placement_reports_v_version_version_legacy_source_id_idx" ON "_placement_reports_v" USING btree ("version_legacy_source_id");
  CREATE INDEX "_placement_reports_v_version_version_updated_at_idx" ON "_placement_reports_v" USING btree ("version_updated_at");
  CREATE INDEX "_placement_reports_v_version_version_created_at_idx" ON "_placement_reports_v" USING btree ("version_created_at");
  CREATE INDEX "_placement_reports_v_version_version__status_idx" ON "_placement_reports_v" USING btree ("version__status");
  CREATE INDEX "_placement_reports_v_created_at_idx" ON "_placement_reports_v" USING btree ("created_at");
  CREATE INDEX "_placement_reports_v_updated_at_idx" ON "_placement_reports_v" USING btree ("updated_at");
  CREATE INDEX "_placement_reports_v_latest_idx" ON "_placement_reports_v" USING btree ("latest");
  CREATE INDEX "achievements_recipients_order_idx" ON "achievements_recipients" USING btree ("_order");
  CREATE INDEX "achievements_recipients_parent_id_idx" ON "achievements_recipients" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "achievements_slug_idx" ON "achievements" USING btree ("slug");
  CREATE INDEX "achievements_category_idx" ON "achievements" USING btree ("category");
  CREATE INDEX "achievements_date_idx" ON "achievements" USING btree ("date");
  CREATE INDEX "achievements_media_idx" ON "achievements" USING btree ("media_id");
  CREATE INDEX "achievements_verification_status_idx" ON "achievements" USING btree ("verification_status");
  CREATE INDEX "achievements_workflow_status_idx" ON "achievements" USING btree ("workflow_status");
  CREATE INDEX "achievements_created_by_idx" ON "achievements" USING btree ("created_by_id");
  CREATE UNIQUE INDEX "achievements_legacy_source_id_idx" ON "achievements" USING btree ("legacy_source_id");
  CREATE INDEX "achievements_updated_at_idx" ON "achievements" USING btree ("updated_at");
  CREATE INDEX "achievements_created_at_idx" ON "achievements" USING btree ("created_at");
  CREATE INDEX "achievements__status_idx" ON "achievements" USING btree ("_status");
  CREATE INDEX "_achievements_v_version_recipients_order_idx" ON "_achievements_v_version_recipients" USING btree ("_order");
  CREATE INDEX "_achievements_v_version_recipients_parent_id_idx" ON "_achievements_v_version_recipients" USING btree ("_parent_id");
  CREATE INDEX "_achievements_v_parent_idx" ON "_achievements_v" USING btree ("parent_id");
  CREATE INDEX "_achievements_v_version_version_slug_idx" ON "_achievements_v" USING btree ("version_slug");
  CREATE INDEX "_achievements_v_version_version_category_idx" ON "_achievements_v" USING btree ("version_category");
  CREATE INDEX "_achievements_v_version_version_date_idx" ON "_achievements_v" USING btree ("version_date");
  CREATE INDEX "_achievements_v_version_version_media_idx" ON "_achievements_v" USING btree ("version_media_id");
  CREATE INDEX "_achievements_v_version_version_verification_status_idx" ON "_achievements_v" USING btree ("version_verification_status");
  CREATE INDEX "_achievements_v_version_version_workflow_status_idx" ON "_achievements_v" USING btree ("version_workflow_status");
  CREATE INDEX "_achievements_v_version_version_created_by_idx" ON "_achievements_v" USING btree ("version_created_by_id");
  CREATE INDEX "_achievements_v_version_version_legacy_source_id_idx" ON "_achievements_v" USING btree ("version_legacy_source_id");
  CREATE INDEX "_achievements_v_version_version_updated_at_idx" ON "_achievements_v" USING btree ("version_updated_at");
  CREATE INDEX "_achievements_v_version_version_created_at_idx" ON "_achievements_v" USING btree ("version_created_at");
  CREATE INDEX "_achievements_v_version_version__status_idx" ON "_achievements_v" USING btree ("version__status");
  CREATE INDEX "_achievements_v_created_at_idx" ON "_achievements_v" USING btree ("created_at");
  CREATE INDEX "_achievements_v_updated_at_idx" ON "_achievements_v" USING btree ("updated_at");
  CREATE INDEX "_achievements_v_latest_idx" ON "_achievements_v" USING btree ("latest");
  CREATE UNIQUE INDEX "pages_slug_idx" ON "pages" USING btree ("slug");
  CREATE INDEX "pages_section_idx" ON "pages" USING btree ("section");
  CREATE INDEX "pages_hero_image_idx" ON "pages" USING btree ("hero_image_id");
  CREATE INDEX "pages_workflow_status_idx" ON "pages" USING btree ("workflow_status");
  CREATE INDEX "pages_created_by_idx" ON "pages" USING btree ("created_by_id");
  CREATE UNIQUE INDEX "pages_legacy_source_id_idx" ON "pages" USING btree ("legacy_source_id");
  CREATE INDEX "pages_updated_at_idx" ON "pages" USING btree ("updated_at");
  CREATE INDEX "pages_created_at_idx" ON "pages" USING btree ("created_at");
  CREATE INDEX "pages__status_idx" ON "pages" USING btree ("_status");
  CREATE INDEX "_pages_v_parent_idx" ON "_pages_v" USING btree ("parent_id");
  CREATE INDEX "_pages_v_version_version_slug_idx" ON "_pages_v" USING btree ("version_slug");
  CREATE INDEX "_pages_v_version_version_section_idx" ON "_pages_v" USING btree ("version_section");
  CREATE INDEX "_pages_v_version_version_hero_image_idx" ON "_pages_v" USING btree ("version_hero_image_id");
  CREATE INDEX "_pages_v_version_version_workflow_status_idx" ON "_pages_v" USING btree ("version_workflow_status");
  CREATE INDEX "_pages_v_version_version_created_by_idx" ON "_pages_v" USING btree ("version_created_by_id");
  CREATE INDEX "_pages_v_version_version_legacy_source_id_idx" ON "_pages_v" USING btree ("version_legacy_source_id");
  CREATE INDEX "_pages_v_version_version_updated_at_idx" ON "_pages_v" USING btree ("version_updated_at");
  CREATE INDEX "_pages_v_version_version_created_at_idx" ON "_pages_v" USING btree ("version_created_at");
  CREATE INDEX "_pages_v_version_version__status_idx" ON "_pages_v" USING btree ("version__status");
  CREATE INDEX "_pages_v_created_at_idx" ON "_pages_v" USING btree ("created_at");
  CREATE INDEX "_pages_v_updated_at_idx" ON "_pages_v" USING btree ("updated_at");
  CREATE INDEX "_pages_v_latest_idx" ON "_pages_v" USING btree ("latest");
  ALTER TABLE "media" ADD CONSTRAINT "media_approved_by_id_users_id_fk" FOREIGN KEY ("approved_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_academic_years_fk" FOREIGN KEY ("academic_years_id") REFERENCES "public"."academic_years"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_programs_fk" FOREIGN KEY ("programs_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_regulations_fk" FOREIGN KEY ("regulations_id") REFERENCES "public"."regulations"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_subjects_fk" FOREIGN KEY ("subjects_id") REFERENCES "public"."subjects"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_staff_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_resources_fk" FOREIGN KEY ("resources_id") REFERENCES "public"."resources"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_gallery_albums_fk" FOREIGN KEY ("gallery_albums_id") REFERENCES "public"."gallery_albums"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_facilities_fk" FOREIGN KEY ("facilities_id") REFERENCES "public"."facilities"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_companies_fk" FOREIGN KEY ("companies_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_placement_reports_fk" FOREIGN KEY ("placement_reports_id") REFERENCES "public"."placement_reports"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_achievements_fk" FOREIGN KEY ("achievements_id") REFERENCES "public"."achievements"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "media_processing_status_idx" ON "media" USING btree ("processing_status");
  CREATE INDEX "media_academic_year_idx" ON "media" USING btree ("academic_year");
  CREATE INDEX "media_approved_by_idx" ON "media" USING btree ("approved_by_id");
  CREATE UNIQUE INDEX "media_legacy_source_id_idx" ON "media" USING btree ("legacy_source_id");
  CREATE UNIQUE INDEX "faculty_legacy_source_id_idx" ON "faculty" USING btree ("legacy_source_id");
  CREATE INDEX "_faculty_v_version_version_legacy_source_id_idx" ON "_faculty_v" USING btree ("version_legacy_source_id");
  CREATE UNIQUE INDEX "announcements_legacy_source_id_idx" ON "announcements" USING btree ("legacy_source_id");
  CREATE INDEX "_announcements_v_version_version_legacy_source_id_idx" ON "_announcements_v" USING btree ("version_legacy_source_id");
  CREATE UNIQUE INDEX "events_legacy_source_id_idx" ON "events" USING btree ("legacy_source_id");
  CREATE INDEX "_events_v_version_version_legacy_source_id_idx" ON "_events_v" USING btree ("version_legacy_source_id");
  CREATE INDEX "payload_locked_documents_rels_academic_years_id_idx" ON "payload_locked_documents_rels" USING btree ("academic_years_id");
  CREATE INDEX "payload_locked_documents_rels_programs_id_idx" ON "payload_locked_documents_rels" USING btree ("programs_id");
  CREATE INDEX "payload_locked_documents_rels_regulations_id_idx" ON "payload_locked_documents_rels" USING btree ("regulations_id");
  CREATE INDEX "payload_locked_documents_rels_subjects_id_idx" ON "payload_locked_documents_rels" USING btree ("subjects_id");
  CREATE INDEX "payload_locked_documents_rels_staff_id_idx" ON "payload_locked_documents_rels" USING btree ("staff_id");
  CREATE INDEX "payload_locked_documents_rels_resources_id_idx" ON "payload_locked_documents_rels" USING btree ("resources_id");
  CREATE INDEX "payload_locked_documents_rels_gallery_albums_id_idx" ON "payload_locked_documents_rels" USING btree ("gallery_albums_id");
  CREATE INDEX "payload_locked_documents_rels_facilities_id_idx" ON "payload_locked_documents_rels" USING btree ("facilities_id");
  CREATE INDEX "payload_locked_documents_rels_companies_id_idx" ON "payload_locked_documents_rels" USING btree ("companies_id");
  CREATE INDEX "payload_locked_documents_rels_placement_reports_id_idx" ON "payload_locked_documents_rels" USING btree ("placement_reports_id");
  CREATE INDEX "payload_locked_documents_rels_achievements_id_idx" ON "payload_locked_documents_rels" USING btree ("achievements_id");
  CREATE INDEX "payload_locked_documents_rels_pages_id_idx" ON "payload_locked_documents_rels" USING btree ("pages_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "academic_years" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "programs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "regulations" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "subjects" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "staff" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_staff_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "resources" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_resources_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "gallery_albums_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "gallery_albums" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_gallery_albums_v_version_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_gallery_albums_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "facilities_features" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "facilities_photos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "facilities" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_facilities_v_version_features" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_facilities_v_version_photos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_facilities_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "companies" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "placement_reports" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_placement_reports_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "achievements_recipients" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "achievements" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_achievements_v_version_recipients" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_achievements_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pages" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "academic_years" CASCADE;
  DROP TABLE "programs" CASCADE;
  DROP TABLE "regulations" CASCADE;
  DROP TABLE "subjects" CASCADE;
  DROP TABLE "staff" CASCADE;
  DROP TABLE "_staff_v" CASCADE;
  DROP TABLE "resources" CASCADE;
  DROP TABLE "_resources_v" CASCADE;
  DROP TABLE "gallery_albums_items" CASCADE;
  DROP TABLE "gallery_albums" CASCADE;
  DROP TABLE "_gallery_albums_v_version_items" CASCADE;
  DROP TABLE "_gallery_albums_v" CASCADE;
  DROP TABLE "facilities_features" CASCADE;
  DROP TABLE "facilities_photos" CASCADE;
  DROP TABLE "facilities" CASCADE;
  DROP TABLE "_facilities_v_version_features" CASCADE;
  DROP TABLE "_facilities_v_version_photos" CASCADE;
  DROP TABLE "_facilities_v" CASCADE;
  DROP TABLE "companies" CASCADE;
  DROP TABLE "placement_reports" CASCADE;
  DROP TABLE "_placement_reports_v" CASCADE;
  DROP TABLE "achievements_recipients" CASCADE;
  DROP TABLE "achievements" CASCADE;
  DROP TABLE "_achievements_v_version_recipients" CASCADE;
  DROP TABLE "_achievements_v" CASCADE;
  DROP TABLE "pages" CASCADE;
  DROP TABLE "_pages_v" CASCADE;
  ALTER TABLE "media" DROP CONSTRAINT "media_approved_by_id_users_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_academic_years_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_programs_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_regulations_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_subjects_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_staff_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_resources_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_gallery_albums_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_facilities_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_companies_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_placement_reports_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_achievements_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_pages_fk";
  
  DROP INDEX "media_processing_status_idx";
  DROP INDEX "media_academic_year_idx";
  DROP INDEX "media_approved_by_idx";
  DROP INDEX "media_legacy_source_id_idx";
  DROP INDEX "faculty_legacy_source_id_idx";
  DROP INDEX "_faculty_v_version_version_legacy_source_id_idx";
  DROP INDEX "announcements_legacy_source_id_idx";
  DROP INDEX "_announcements_v_version_version_legacy_source_id_idx";
  DROP INDEX "events_legacy_source_id_idx";
  DROP INDEX "_events_v_version_version_legacy_source_id_idx";
  DROP INDEX "payload_locked_documents_rels_academic_years_id_idx";
  DROP INDEX "payload_locked_documents_rels_programs_id_idx";
  DROP INDEX "payload_locked_documents_rels_regulations_id_idx";
  DROP INDEX "payload_locked_documents_rels_subjects_id_idx";
  DROP INDEX "payload_locked_documents_rels_staff_id_idx";
  DROP INDEX "payload_locked_documents_rels_resources_id_idx";
  DROP INDEX "payload_locked_documents_rels_gallery_albums_id_idx";
  DROP INDEX "payload_locked_documents_rels_facilities_id_idx";
  DROP INDEX "payload_locked_documents_rels_companies_id_idx";
  DROP INDEX "payload_locked_documents_rels_placement_reports_id_idx";
  DROP INDEX "payload_locked_documents_rels_achievements_id_idx";
  DROP INDEX "payload_locked_documents_rels_pages_id_idx";
  ALTER TABLE "media" DROP COLUMN "copyright";
  ALTER TABLE "media" DROP COLUMN "consent_notes";
  ALTER TABLE "media" DROP COLUMN "processing_status";
  ALTER TABLE "media" DROP COLUMN "storage_provider";
  ALTER TABLE "media" DROP COLUMN "bucket";
  ALTER TABLE "media" DROP COLUMN "object_key";
  ALTER TABLE "media" DROP COLUMN "approved_at";
  ALTER TABLE "media" DROP COLUMN "approved_by_id";
  ALTER TABLE "media" DROP COLUMN "legacy_source_id";
  ALTER TABLE "faculty" DROP COLUMN "legacy_source_id";
  ALTER TABLE "_faculty_v" DROP COLUMN "version_legacy_source_id";
  ALTER TABLE "announcements" DROP COLUMN "legacy_source_id";
  ALTER TABLE "_announcements_v" DROP COLUMN "version_legacy_source_id";
  ALTER TABLE "events" DROP COLUMN "legacy_source_id";
  ALTER TABLE "_events_v" DROP COLUMN "version_legacy_source_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "academic_years_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "programs_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "regulations_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "subjects_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "staff_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "resources_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "gallery_albums_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "facilities_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "companies_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "placement_reports_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "achievements_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "pages_id";
  DROP TYPE "public"."enum_media_processing_status";
  DROP TYPE "public"."enum_media_storage_provider";
  DROP TYPE "public"."enum_programs_level";
  DROP TYPE "public"."enum_programs_verification_status";
  DROP TYPE "public"."enum_staff_verification_status";
  DROP TYPE "public"."enum_staff_workflow_status";
  DROP TYPE "public"."enum_staff_status";
  DROP TYPE "public"."enum__staff_v_version_verification_status";
  DROP TYPE "public"."enum__staff_v_version_workflow_status";
  DROP TYPE "public"."enum__staff_v_version_status";
  DROP TYPE "public"."enum_resources_type";
  DROP TYPE "public"."enum_resources_workflow_status";
  DROP TYPE "public"."enum_resources_status";
  DROP TYPE "public"."enum__resources_v_version_type";
  DROP TYPE "public"."enum__resources_v_version_workflow_status";
  DROP TYPE "public"."enum__resources_v_version_status";
  DROP TYPE "public"."enum_gallery_albums_category";
  DROP TYPE "public"."enum_gallery_albums_workflow_status";
  DROP TYPE "public"."enum_gallery_albums_status";
  DROP TYPE "public"."enum__gallery_albums_v_version_category";
  DROP TYPE "public"."enum__gallery_albums_v_version_workflow_status";
  DROP TYPE "public"."enum__gallery_albums_v_version_status";
  DROP TYPE "public"."enum_facilities_category";
  DROP TYPE "public"."enum_facilities_workflow_status";
  DROP TYPE "public"."enum_facilities_status";
  DROP TYPE "public"."enum__facilities_v_version_category";
  DROP TYPE "public"."enum__facilities_v_version_workflow_status";
  DROP TYPE "public"."enum__facilities_v_version_status";
  DROP TYPE "public"."enum_placement_reports_verification_status";
  DROP TYPE "public"."enum_placement_reports_workflow_status";
  DROP TYPE "public"."enum_placement_reports_status";
  DROP TYPE "public"."enum__placement_reports_v_version_verification_status";
  DROP TYPE "public"."enum__placement_reports_v_version_workflow_status";
  DROP TYPE "public"."enum__placement_reports_v_version_status";
  DROP TYPE "public"."enum_achievements_category";
  DROP TYPE "public"."enum_achievements_verification_status";
  DROP TYPE "public"."enum_achievements_workflow_status";
  DROP TYPE "public"."enum_achievements_status";
  DROP TYPE "public"."enum__achievements_v_version_category";
  DROP TYPE "public"."enum__achievements_v_version_verification_status";
  DROP TYPE "public"."enum__achievements_v_version_workflow_status";
  DROP TYPE "public"."enum__achievements_v_version_status";
  DROP TYPE "public"."enum_pages_section";
  DROP TYPE "public"."enum_pages_workflow_status";
  DROP TYPE "public"."enum_pages_status";
  DROP TYPE "public"."enum__pages_v_version_section";
  DROP TYPE "public"."enum__pages_v_version_workflow_status";
  DROP TYPE "public"."enum__pages_v_version_status";`)
}
