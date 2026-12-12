CREATE TABLE "research_person_properties" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"name_key" text NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone NOT NULL,
	"version" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "research_person_values" (
	"study_id" text NOT NULL,
	"person_key" text NOT NULL,
	"property_id" text NOT NULL,
	"value" text NOT NULL,
	"value_key" text NOT NULL,
	"set_by" text,
	"set_at" timestamp with time zone NOT NULL,
	CONSTRAINT "research_person_values_study_id_person_key_property_id_pk" PRIMARY KEY("study_id","person_key","property_id")
);
--> statement-breakpoint
CREATE TABLE "research_study_classifications" (
	"study_id" text PRIMARY KEY NOT NULL,
	"property_ids" jsonb NOT NULL,
	"updated_by" text,
	"updated_at" timestamp with time zone NOT NULL,
	"version" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "research_person_properties" ADD CONSTRAINT "research_person_properties_created_by_auth_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "auth_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_person_values" ADD CONSTRAINT "research_person_values_study_id_research_studies_id_fk" FOREIGN KEY ("study_id") REFERENCES "research_studies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_person_values" ADD CONSTRAINT "research_person_values_property_id_research_person_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "research_person_properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_person_values" ADD CONSTRAINT "research_person_values_set_by_auth_users_id_fk" FOREIGN KEY ("set_by") REFERENCES "auth_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_study_classifications" ADD CONSTRAINT "research_study_classifications_study_id_research_studies_id_fk" FOREIGN KEY ("study_id") REFERENCES "research_studies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_study_classifications" ADD CONSTRAINT "research_study_classifications_updated_by_auth_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "auth_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "research_person_properties_key_idx" ON "research_person_properties" USING btree ("name_key");--> statement-breakpoint
CREATE INDEX "research_person_values_property_idx" ON "research_person_values" USING btree ("property_id","value_key");