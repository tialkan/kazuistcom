-- v1.7 (ADR-0042). Additive only: one table and its indexes. No existing row or column is read or changed.
-- The partial unique index allows one thesis road map per user; drafts are capped by the server (KAZU_MAX_DRAFTS).
CREATE TABLE "kazu_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"body" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "kazu_documents_kind" CHECK ("kazu_documents"."kind" in ('taslak', 'yolculuk'))
);
--> statement-breakpoint
ALTER TABLE "kazu_documents" ADD CONSTRAINT "kazu_documents_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "kazu_documents_user_idx" ON "kazu_documents" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "kazu_documents_yolculuk_uq" ON "kazu_documents" USING btree ("user_id") WHERE "kazu_documents"."kind" = 'yolculuk';
