CREATE TYPE "public"."agent_run_status" AS ENUM('ok', 'fallback', 'stopped_budget', 'error');--> statement-breakpoint
CREATE TYPE "public"."agent_step_kind" AS ENUM('model', 'tool');--> statement-breakpoint
CREATE TYPE "public"."app_user_role" AS ENUM('student', 'parent', 'teacher', 'school_admin', 'operator');--> statement-breakpoint
CREATE TYPE "public"."bloom_level" AS ENUM('remember', 'understand', 'apply', 'analyze', 'evaluate');--> statement-breakpoint
CREATE TYPE "public"."consent_action" AS ENUM('grant', 'withdraw');--> statement-breakpoint
CREATE TYPE "public"."content_source" AS ENUM('ncert', 'generated', 'teacher_authored');--> statement-breakpoint
CREATE TYPE "public"."flag_status" AS ENUM('open', 'resolved', 'dismissed');--> statement-breakpoint
CREATE TYPE "public"."flag_type" AS ENUM('leakage_attempt', 'safety', 'extraction_low_conf');--> statement-breakpoint
CREATE TYPE "public"."grade_method" AS ENUM('deterministic', 'llm', 'vision');--> statement-breakpoint
CREATE TYPE "public"."lesson_source" AS ENUM('recorded', 'pacing_default', 'teacher_confirmed');--> statement-breakpoint
CREATE TYPE "public"."lesson_status" AS ENUM('recording', 'uploaded', 'transcribed', 'extracted', 'reviewed', 'failed', 'purged');--> statement-breakpoint
CREATE TYPE "public"."question_difficulty" AS ENUM('easy', 'medium', 'hard');--> statement-breakpoint
CREATE TYPE "public"."question_status" AS ENUM('draft', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."question_type" AS ENUM('mcq', 'numeric', 'short_answer', 'step_by_step');--> statement-breakpoint
CREATE TYPE "public"."revision_plan_status" AS ENUM('generating', 'unconfirmed', 'ready', 'failed');--> statement-breakpoint
CREATE TYPE "public"."student_status" AS ENUM('pending_consent', 'active', 'withdrawn');--> statement-breakpoint
CREATE TYPE "public"."tutor_session_mode" AS ENUM('chat', 'plan', 'quiz');--> statement-breakpoint
CREATE TYPE "public"."tutor_turn_role" AS ENUM('user', 'assistant');--> statement-breakpoint
CREATE TABLE "app_user" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"role" "app_user_role" NOT NULL,
	"phone_e164" varchar(20),
	"display_name" text NOT NULL,
	"locale" text NOT NULL,
	"parent_pin_hash" text,
	"pin_failed_attempts" integer DEFAULT 0 NOT NULL,
	"pin_locked_until" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "app_user_id_school_id_unique" UNIQUE("id","school_id")
);
--> statement-breakpoint
CREATE TABLE "consent_record" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"parent_user_id" uuid NOT NULL,
	"consent_version" text NOT NULL,
	"action" "consent_action" NOT NULL,
	"otp_verified_at" timestamp with time zone NOT NULL,
	"device_hash" text NOT NULL,
	"ip_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "consent_record_id_school_id_unique" UNIQUE("id","school_id")
);
--> statement-breakpoint
CREATE TABLE "guardian_link" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"parent_user_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"relation" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "guardian_link_id_school_id_unique" UNIQUE("id","school_id")
);
--> statement-breakpoint
CREATE TABLE "school" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"board" text NOT NULL,
	"city" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "section" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"grade" text NOT NULL,
	"name" text NOT NULL,
	"academic_year" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "section_id_school_id_unique" UNIQUE("id","school_id")
);
--> statement-breakpoint
CREATE TABLE "student" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"section_id" uuid NOT NULL,
	"pseudo_id" uuid DEFAULT gen_random_uuid() NOT NULL,
	"status" "student_status" DEFAULT 'pending_consent' NOT NULL,
	"synthetic" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "student_id_school_id_unique" UNIQUE("id","school_id"),
	CONSTRAINT "student_pseudo_id_unique" UNIQUE("pseudo_id")
);
--> statement-breakpoint
CREATE TABLE "lesson" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"section_id" uuid NOT NULL,
	"subject_id" uuid NOT NULL,
	"teacher_user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"period" smallint NOT NULL,
	"status" "lesson_status" DEFAULT 'recording' NOT NULL,
	"source" "lesson_source" DEFAULT 'pacing_default' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lesson_id_school_id_unique" UNIQUE("id","school_id")
);
--> statement-breakpoint
CREATE TABLE "pacing_entry" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"section_id" uuid NOT NULL,
	"date" date NOT NULL,
	"subject_id" uuid NOT NULL,
	"chapter_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pacing_entry_id_school_id_unique" UNIQUE("id","school_id")
);
--> statement-breakpoint
CREATE TABLE "timetable_slot" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"section_id" uuid NOT NULL,
	"weekday" smallint NOT NULL,
	"period" smallint NOT NULL,
	"subject_id" uuid NOT NULL,
	"teacher_user_id" uuid NOT NULL,
	"start_time" time NOT NULL,
	"end_time" time NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "timetable_slot_id_school_id_unique" UNIQUE("id","school_id")
);
--> statement-breakpoint
CREATE TABLE "audio_object" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"lesson_id" uuid NOT NULL,
	"s3_key" text NOT NULL,
	"seconds_raw" real NOT NULL,
	"seconds_trimmed" real,
	"uploaded_at" timestamp with time zone NOT NULL,
	"purged_at" timestamp with time zone,
	"purge_receipt_hash" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "audio_object_id_school_id_unique" UNIQUE("id","school_id")
);
--> statement-breakpoint
CREATE TABLE "lesson_extraction" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"lesson_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"payload" jsonb NOT NULL,
	"source" text NOT NULL,
	"model_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lesson_extraction_id_school_id_unique" UNIQUE("id","school_id"),
	CONSTRAINT "lesson_extraction_lesson_version_unique" UNIQUE("lesson_id","version")
);
--> statement-breakpoint
CREATE TABLE "transcript_segment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"lesson_id" uuid NOT NULL,
	"idx" integer NOT NULL,
	"t_start" double precision NOT NULL,
	"t_end" double precision NOT NULL,
	"text" text NOT NULL,
	"lang" text NOT NULL,
	"confidence" real,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "transcript_segment_id_school_id_unique" UNIQUE("id","school_id"),
	CONSTRAINT "transcript_segment_lesson_idx_unique" UNIQUE("lesson_id","idx")
);
--> statement-breakpoint
CREATE TABLE "chapter" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subject_id" uuid NOT NULL,
	"number" integer NOT NULL,
	"title_en" text NOT NULL,
	"title_hi" text NOT NULL,
	"ncert_ref" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "concept" (
	"id" text PRIMARY KEY NOT NULL,
	"chapter_id" uuid NOT NULL,
	"name_en" text NOT NULL,
	"name_hi" text NOT NULL,
	"definition" text NOT NULL,
	"status" text NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "concept_id_format" CHECK ("concept"."id" ~ '^CBSE8\.(MATH|SCI)\.CH\d{2}\.C\d{2}$')
);
--> statement-breakpoint
CREATE TABLE "concept_edge" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"from_concept" text NOT NULL,
	"to_concept" text NOT NULL,
	"type" text DEFAULT 'prereq' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "concept_edge_from_to_type_unique" UNIQUE("from_concept","to_concept","type")
);
--> statement-breakpoint
CREATE TABLE "content_chunk" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"chapter_id" uuid NOT NULL,
	"page_from" integer NOT NULL,
	"page_to" integer NOT NULL,
	"text" text NOT NULL,
	"tsv" "tsvector" GENERATED ALWAYS AS (to_tsvector('simple', "text")) STORED,
	"concept_ids" text[] NOT NULL,
	"source" "content_source" DEFAULT 'ncert' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "learning_outcome" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"text" text NOT NULL,
	"concept_ids" text[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "learning_outcome_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "question_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"concept_ids" text[] NOT NULL,
	"type" "question_type" NOT NULL,
	"stem" text NOT NULL,
	"options" jsonb,
	"answer" jsonb NOT NULL,
	"solution" text NOT NULL,
	"hints" text[] NOT NULL,
	"difficulty" "question_difficulty" NOT NULL,
	"bloom" "bloom_level" NOT NULL,
	"status" "question_status" DEFAULT 'draft' NOT NULL,
	"source" "content_source" DEFAULT 'generated' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "question_item_hints_length" CHECK (array_length("question_item"."hints", 1) = 3)
);
--> statement-breakpoint
CREATE TABLE "subject" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"name_en" text NOT NULL,
	"name_hi" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "subject_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "attempt" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"question_item_id" uuid NOT NULL,
	"concept_ids" text[] NOT NULL,
	"correct" boolean NOT NULL,
	"hints_used" integer DEFAULT 0 NOT NULL,
	"ms_taken" integer NOT NULL,
	"source" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "attempt_id_school_id_unique" UNIQUE("id","school_id")
);
--> statement-breakpoint
CREATE TABLE "grade_result" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"attempt_id" uuid NOT NULL,
	"method" "grade_method" NOT NULL,
	"correct" boolean NOT NULL,
	"partial" real,
	"first_wrong_step" text,
	"misconception_tag" text,
	"confidence" real,
	"overridden_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "grade_result_id_school_id_unique" UNIQUE("id","school_id")
);
--> statement-breakpoint
CREATE TABLE "mastery" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"concept_id" text NOT NULL,
	"score" real NOT NULL,
	"n_attempts" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mastery_id_school_id_unique" UNIQUE("id","school_id"),
	CONSTRAINT "mastery_student_concept_unique" UNIQUE("student_id","concept_id")
);
--> statement-breakpoint
CREATE TABLE "photo_object" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"s3_key" text NOT NULL,
	"exif_stripped" boolean DEFAULT false NOT NULL,
	"delete_after" timestamp with time zone NOT NULL,
	"graded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "photo_object_id_school_id_unique" UNIQUE("id","school_id")
);
--> statement-breakpoint
CREATE TABLE "revision_plan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"section_id" uuid NOT NULL,
	"date" date NOT NULL,
	"subject_id" uuid NOT NULL,
	"payload" jsonb NOT NULL,
	"status" "revision_plan_status" DEFAULT 'generating' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "revision_plan_id_school_id_unique" UNIQUE("id","school_id")
);
--> statement-breakpoint
CREATE TABLE "student_plan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"revision_plan_id" uuid NOT NULL,
	"payload" jsonb NOT NULL,
	"opened_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "student_plan_id_school_id_unique" UNIQUE("id","school_id")
);
--> statement-breakpoint
CREATE TABLE "tutor_session" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"context_packet_hash" text NOT NULL,
	"mode" "tutor_session_mode" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tutor_session_id_school_id_unique" UNIQUE("id","school_id")
);
--> statement-breakpoint
CREATE TABLE "tutor_turn" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"session_id" uuid NOT NULL,
	"role" "tutor_turn_role" NOT NULL,
	"content" text NOT NULL,
	"image_object_id" uuid,
	"model_id" text,
	"router_reason" text,
	"guardrail" jsonb,
	"tokens" jsonb,
	"latency_ms" integer,
	"flagged" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tutor_turn_id_school_id_unique" UNIQUE("id","school_id")
);
--> statement-breakpoint
CREATE TABLE "digest_facts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"date" date NOT NULL,
	"payload" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "digest_facts_id_school_id_unique" UNIQUE("id","school_id"),
	CONSTRAINT "digest_facts_student_date_unique" UNIQUE("student_id","date")
);
--> statement-breakpoint
CREATE TABLE "parent_digest" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"date" date NOT NULL,
	"locale" text NOT NULL,
	"text" text NOT NULL,
	"delivered_via" text,
	"delivered_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "parent_digest_id_school_id_unique" UNIQUE("id","school_id"),
	CONSTRAINT "parent_digest_student_date_unique" UNIQUE("student_id","date")
);
--> statement-breakpoint
CREATE TABLE "section_heatmap" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"section_id" uuid NOT NULL,
	"date" date NOT NULL,
	"payload" jsonb NOT NULL,
	"summary_text" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "section_heatmap_id_school_id_unique" UNIQUE("id","school_id"),
	CONSTRAINT "section_heatmap_section_date_unique" UNIQUE("section_id","date")
);
--> statement-breakpoint
CREATE TABLE "agent_run" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"agent_id" text NOT NULL,
	"agent_version" text NOT NULL,
	"trigger" text NOT NULL,
	"pseudo_id" text,
	"section_id" uuid,
	"status" "agent_run_status" NOT NULL,
	"steps" integer DEFAULT 0 NOT NULL,
	"cost_inr" numeric(10, 4),
	"latency_ms" integer,
	"fallback_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agent_run_id_school_id_unique" UNIQUE("id","school_id")
);
--> statement-breakpoint
CREATE TABLE "agent_step" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"agent_run_id" uuid NOT NULL,
	"idx" integer NOT NULL,
	"kind" "agent_step_kind" NOT NULL,
	"model_id_or_tool_name" text NOT NULL,
	"args_hash" text,
	"result_bytes" integer,
	"tokens" jsonb,
	"cost_inr" numeric(10, 4),
	"latency_ms" integer,
	"is_error" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agent_step_id_school_id_unique" UNIQUE("id","school_id"),
	CONSTRAINT "agent_step_run_idx_unique" UNIQUE("agent_run_id","idx")
);
--> statement-breakpoint
CREATE TABLE "eval_run" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"suite" text NOT NULL,
	"commit_sha" text NOT NULL,
	"metrics" jsonb NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "flag" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"type" "flag_type" NOT NULL,
	"ref_ids" jsonb NOT NULL,
	"status" "flag_status" DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "flag_id_school_id_unique" UNIQUE("id","school_id")
);
--> statement-breakpoint
CREATE TABLE "provider_call" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"provider" text NOT NULL,
	"model" text NOT NULL,
	"purpose" text NOT NULL,
	"pseudo_id" text,
	"request_hash" text NOT NULL,
	"tokens_in" integer,
	"tokens_cached" integer,
	"tokens_out" integer,
	"audio_s" real,
	"latency_ms" integer,
	"cost_usd" numeric(10, 6),
	"cost_inr" numeric(10, 4),
	"ok" boolean NOT NULL,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "provider_call_id_school_id_unique" UNIQUE("id","school_id")
);
--> statement-breakpoint
ALTER TABLE "app_user" ADD CONSTRAINT "app_user_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consent_record" ADD CONSTRAINT "consent_record_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consent_record" ADD CONSTRAINT "consent_record_student_id_school_id_student_id_school_id_fk" FOREIGN KEY ("student_id","school_id") REFERENCES "public"."student"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consent_record" ADD CONSTRAINT "consent_record_parent_user_id_school_id_app_user_id_school_id_fk" FOREIGN KEY ("parent_user_id","school_id") REFERENCES "public"."app_user"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guardian_link" ADD CONSTRAINT "guardian_link_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guardian_link" ADD CONSTRAINT "guardian_link_parent_user_id_school_id_app_user_id_school_id_fk" FOREIGN KEY ("parent_user_id","school_id") REFERENCES "public"."app_user"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guardian_link" ADD CONSTRAINT "guardian_link_student_id_school_id_student_id_school_id_fk" FOREIGN KEY ("student_id","school_id") REFERENCES "public"."student"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "section" ADD CONSTRAINT "section_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student" ADD CONSTRAINT "student_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student" ADD CONSTRAINT "student_user_id_school_id_app_user_id_school_id_fk" FOREIGN KEY ("user_id","school_id") REFERENCES "public"."app_user"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student" ADD CONSTRAINT "student_section_id_school_id_section_id_school_id_fk" FOREIGN KEY ("section_id","school_id") REFERENCES "public"."section"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson" ADD CONSTRAINT "lesson_subject_id_subject_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subject"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson" ADD CONSTRAINT "lesson_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson" ADD CONSTRAINT "lesson_section_id_school_id_section_id_school_id_fk" FOREIGN KEY ("section_id","school_id") REFERENCES "public"."section"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson" ADD CONSTRAINT "lesson_teacher_user_id_school_id_app_user_id_school_id_fk" FOREIGN KEY ("teacher_user_id","school_id") REFERENCES "public"."app_user"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pacing_entry" ADD CONSTRAINT "pacing_entry_subject_id_subject_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subject"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pacing_entry" ADD CONSTRAINT "pacing_entry_chapter_id_chapter_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapter"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pacing_entry" ADD CONSTRAINT "pacing_entry_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pacing_entry" ADD CONSTRAINT "pacing_entry_section_id_school_id_section_id_school_id_fk" FOREIGN KEY ("section_id","school_id") REFERENCES "public"."section"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timetable_slot" ADD CONSTRAINT "timetable_slot_subject_id_subject_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subject"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timetable_slot" ADD CONSTRAINT "timetable_slot_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timetable_slot" ADD CONSTRAINT "timetable_slot_section_id_school_id_section_id_school_id_fk" FOREIGN KEY ("section_id","school_id") REFERENCES "public"."section"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timetable_slot" ADD CONSTRAINT "timetable_slot_teacher_user_id_school_id_app_user_id_school_id_fk" FOREIGN KEY ("teacher_user_id","school_id") REFERENCES "public"."app_user"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audio_object" ADD CONSTRAINT "audio_object_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audio_object" ADD CONSTRAINT "audio_object_lesson_id_school_id_lesson_id_school_id_fk" FOREIGN KEY ("lesson_id","school_id") REFERENCES "public"."lesson"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_extraction" ADD CONSTRAINT "lesson_extraction_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_extraction" ADD CONSTRAINT "lesson_extraction_lesson_id_school_id_lesson_id_school_id_fk" FOREIGN KEY ("lesson_id","school_id") REFERENCES "public"."lesson"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transcript_segment" ADD CONSTRAINT "transcript_segment_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transcript_segment" ADD CONSTRAINT "transcript_segment_lesson_id_school_id_lesson_id_school_id_fk" FOREIGN KEY ("lesson_id","school_id") REFERENCES "public"."lesson"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chapter" ADD CONSTRAINT "chapter_subject_id_subject_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subject"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "concept" ADD CONSTRAINT "concept_chapter_id_chapter_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapter"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "concept_edge" ADD CONSTRAINT "concept_edge_from_concept_concept_id_fk" FOREIGN KEY ("from_concept") REFERENCES "public"."concept"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "concept_edge" ADD CONSTRAINT "concept_edge_to_concept_concept_id_fk" FOREIGN KEY ("to_concept") REFERENCES "public"."concept"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_chunk" ADD CONSTRAINT "content_chunk_chapter_id_chapter_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapter"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempt" ADD CONSTRAINT "attempt_question_item_id_question_item_id_fk" FOREIGN KEY ("question_item_id") REFERENCES "public"."question_item"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempt" ADD CONSTRAINT "attempt_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempt" ADD CONSTRAINT "attempt_student_id_school_id_student_id_school_id_fk" FOREIGN KEY ("student_id","school_id") REFERENCES "public"."student"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "grade_result" ADD CONSTRAINT "grade_result_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "grade_result" ADD CONSTRAINT "grade_result_attempt_id_school_id_attempt_id_school_id_fk" FOREIGN KEY ("attempt_id","school_id") REFERENCES "public"."attempt"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mastery" ADD CONSTRAINT "mastery_concept_id_concept_id_fk" FOREIGN KEY ("concept_id") REFERENCES "public"."concept"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mastery" ADD CONSTRAINT "mastery_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mastery" ADD CONSTRAINT "mastery_student_id_school_id_student_id_school_id_fk" FOREIGN KEY ("student_id","school_id") REFERENCES "public"."student"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "photo_object" ADD CONSTRAINT "photo_object_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "photo_object" ADD CONSTRAINT "photo_object_student_id_school_id_student_id_school_id_fk" FOREIGN KEY ("student_id","school_id") REFERENCES "public"."student"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "revision_plan" ADD CONSTRAINT "revision_plan_subject_id_subject_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subject"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "revision_plan" ADD CONSTRAINT "revision_plan_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "revision_plan" ADD CONSTRAINT "revision_plan_section_id_school_id_section_id_school_id_fk" FOREIGN KEY ("section_id","school_id") REFERENCES "public"."section"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_plan" ADD CONSTRAINT "student_plan_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_plan" ADD CONSTRAINT "student_plan_student_id_school_id_student_id_school_id_fk" FOREIGN KEY ("student_id","school_id") REFERENCES "public"."student"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_plan" ADD CONSTRAINT "student_plan_revision_plan_id_school_id_revision_plan_id_school_id_fk" FOREIGN KEY ("revision_plan_id","school_id") REFERENCES "public"."revision_plan"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tutor_session" ADD CONSTRAINT "tutor_session_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tutor_session" ADD CONSTRAINT "tutor_session_student_id_school_id_student_id_school_id_fk" FOREIGN KEY ("student_id","school_id") REFERENCES "public"."student"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tutor_turn" ADD CONSTRAINT "tutor_turn_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tutor_turn" ADD CONSTRAINT "tutor_turn_session_id_school_id_tutor_session_id_school_id_fk" FOREIGN KEY ("session_id","school_id") REFERENCES "public"."tutor_session"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tutor_turn" ADD CONSTRAINT "tutor_turn_image_object_id_school_id_photo_object_id_school_id_fk" FOREIGN KEY ("image_object_id","school_id") REFERENCES "public"."photo_object"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "digest_facts" ADD CONSTRAINT "digest_facts_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "digest_facts" ADD CONSTRAINT "digest_facts_student_id_school_id_student_id_school_id_fk" FOREIGN KEY ("student_id","school_id") REFERENCES "public"."student"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parent_digest" ADD CONSTRAINT "parent_digest_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parent_digest" ADD CONSTRAINT "parent_digest_student_id_school_id_student_id_school_id_fk" FOREIGN KEY ("student_id","school_id") REFERENCES "public"."student"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "section_heatmap" ADD CONSTRAINT "section_heatmap_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "section_heatmap" ADD CONSTRAINT "section_heatmap_section_id_school_id_section_id_school_id_fk" FOREIGN KEY ("section_id","school_id") REFERENCES "public"."section"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_run" ADD CONSTRAINT "agent_run_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_run" ADD CONSTRAINT "agent_run_section_id_school_id_section_id_school_id_fk" FOREIGN KEY ("section_id","school_id") REFERENCES "public"."section"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_step" ADD CONSTRAINT "agent_step_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_step" ADD CONSTRAINT "agent_step_agent_run_id_school_id_agent_run_id_school_id_fk" FOREIGN KEY ("agent_run_id","school_id") REFERENCES "public"."agent_run"("id","school_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "flag" ADD CONSTRAINT "flag_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "provider_call" ADD CONSTRAINT "provider_call_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "content_chunk_tsv_gin_idx" ON "content_chunk" USING gin ("tsv");