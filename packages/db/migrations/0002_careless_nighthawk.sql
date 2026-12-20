ALTER TABLE "content_chunk" ADD COLUMN "ordinal" integer NOT NULL;--> statement-breakpoint
ALTER TABLE "content_chunk" ADD COLUMN "section_title" text;--> statement-breakpoint
ALTER TABLE "chapter" ADD CONSTRAINT "chapter_subject_id_number_unique" UNIQUE("subject_id","number");--> statement-breakpoint
ALTER TABLE "content_chunk" ADD CONSTRAINT "content_chunk_chapter_id_ordinal_unique" UNIQUE("chapter_id","ordinal");