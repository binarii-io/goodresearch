ALTER TABLE "synthesis_insight_facts" ADD COLUMN "review" text DEFAULT 'to-review' NOT NULL;--> statement-breakpoint
ALTER TABLE "synthesis_insight_facts" ADD COLUMN "reviewed_by" text;--> statement-breakpoint
ALTER TABLE "synthesis_insight_facts" ADD COLUMN "reviewed_at" timestamp with time zone;