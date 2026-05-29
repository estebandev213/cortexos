CREATE TABLE "concepts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"roadmap_id" uuid NOT NULL,
	"subject_id" uuid NOT NULL,
	"title" text NOT NULL,
	"explanation" text,
	"order_index" integer NOT NULL,
	"estimated_minutes" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "concepts_order_index_check" CHECK ("concepts"."order_index" >= 0),
	CONSTRAINT "concepts_estimated_minutes_check" CHECK ("concepts"."estimated_minutes" IS NULL OR "concepts"."estimated_minutes" > 0)
);
--> statement-breakpoint
CREATE TABLE "imports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"subject_id" uuid,
	"source_type" text NOT NULL,
	"raw_content" text,
	"file_name" text,
	"storage_path" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "imports_source_type_check" CHECK ("imports"."source_type" IN ('pdf', 'text', 'url')),
	CONSTRAINT "imports_status_check" CHECK ("imports"."status" IN ('pending', 'processing', 'completed', 'failed'))
);
--> statement-breakpoint
CREATE TABLE "knowledge_states" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"concept_id" uuid NOT NULL,
	"exposure_count" integer DEFAULT 0 NOT NULL,
	"last_recall_score" real,
	"mastery_level" text DEFAULT 'unseen' NOT NULL,
	"next_review_at" timestamp with time zone,
	"last_reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "knowledge_states_exposure_count_check" CHECK ("knowledge_states"."exposure_count" >= 0),
	CONSTRAINT "knowledge_states_last_recall_score_check" CHECK ("knowledge_states"."last_recall_score" IS NULL OR ("knowledge_states"."last_recall_score" >= 0 AND "knowledge_states"."last_recall_score" <= 1)),
	CONSTRAINT "knowledge_states_mastery_level_check" CHECK ("knowledge_states"."mastery_level" IN ('unseen', 'learning', 'reviewing', 'mastered'))
);
--> statement-breakpoint
CREATE TABLE "recall_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"concept_id" uuid NOT NULL,
	"questions" jsonb NOT NULL,
	"answers" jsonb,
	"score" real,
	"feedback" text,
	"duration_seconds" integer,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recall_sessions_score_check" CHECK ("recall_sessions"."score" IS NULL OR ("recall_sessions"."score" >= 0 AND "recall_sessions"."score" <= 1)),
	CONSTRAINT "recall_sessions_duration_seconds_check" CHECK ("recall_sessions"."duration_seconds" IS NULL OR "recall_sessions"."duration_seconds" >= 0)
);
--> statement-breakpoint
CREATE TABLE "roadmaps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"subject_id" uuid NOT NULL,
	"import_id" uuid,
	"title" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"estimated_weeks" integer,
	"generated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "roadmaps_status_check" CHECK ("roadmaps"."status" IN ('active', 'completed', 'paused', 'archived')),
	CONSTRAINT "roadmaps_estimated_weeks_check" CHECK ("roadmaps"."estimated_weeks" IS NULL OR ("roadmaps"."estimated_weeks" > 0 AND "roadmaps"."estimated_weeks" <= 52))
);
--> statement-breakpoint
CREATE TABLE "subjects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "concepts" ADD CONSTRAINT "concepts_roadmap_id_roadmaps_id_fk" FOREIGN KEY ("roadmap_id") REFERENCES "public"."roadmaps"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "concepts" ADD CONSTRAINT "concepts_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "imports" ADD CONSTRAINT "imports_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "imports" ADD CONSTRAINT "imports_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "knowledge_states" ADD CONSTRAINT "knowledge_states_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "knowledge_states" ADD CONSTRAINT "knowledge_states_concept_id_concepts_id_fk" FOREIGN KEY ("concept_id") REFERENCES "public"."concepts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recall_sessions" ADD CONSTRAINT "recall_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recall_sessions" ADD CONSTRAINT "recall_sessions_concept_id_concepts_id_fk" FOREIGN KEY ("concept_id") REFERENCES "public"."concepts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roadmaps" ADD CONSTRAINT "roadmaps_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roadmaps" ADD CONSTRAINT "roadmaps_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roadmaps" ADD CONSTRAINT "roadmaps_import_id_imports_id_fk" FOREIGN KEY ("import_id") REFERENCES "public"."imports"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subjects" ADD CONSTRAINT "subjects_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "concepts_roadmap_id_idx" ON "concepts" USING btree ("roadmap_id");--> statement-breakpoint
CREATE INDEX "concepts_subject_id_idx" ON "concepts" USING btree ("subject_id");--> statement-breakpoint
CREATE INDEX "concepts_roadmap_id_order_index_idx" ON "concepts" USING btree ("roadmap_id","order_index");--> statement-breakpoint
CREATE UNIQUE INDEX "concepts_roadmap_id_order_index_unique" ON "concepts" USING btree ("roadmap_id","order_index");--> statement-breakpoint
CREATE INDEX "imports_user_id_idx" ON "imports" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "imports_subject_id_idx" ON "imports" USING btree ("subject_id");--> statement-breakpoint
CREATE INDEX "imports_status_idx" ON "imports" USING btree ("status");--> statement-breakpoint
CREATE INDEX "imports_user_id_status_idx" ON "imports" USING btree ("user_id","status");--> statement-breakpoint
CREATE INDEX "knowledge_states_user_id_idx" ON "knowledge_states" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "knowledge_states_concept_id_idx" ON "knowledge_states" USING btree ("concept_id");--> statement-breakpoint
CREATE INDEX "knowledge_states_user_id_next_review_at_idx" ON "knowledge_states" USING btree ("user_id","next_review_at");--> statement-breakpoint
CREATE INDEX "knowledge_states_mastery_level_idx" ON "knowledge_states" USING btree ("mastery_level");--> statement-breakpoint
CREATE UNIQUE INDEX "knowledge_states_user_id_concept_id_unique" ON "knowledge_states" USING btree ("user_id","concept_id");--> statement-breakpoint
CREATE INDEX "recall_sessions_user_id_idx" ON "recall_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "recall_sessions_concept_id_idx" ON "recall_sessions" USING btree ("concept_id");--> statement-breakpoint
CREATE INDEX "recall_sessions_user_id_completed_at_idx" ON "recall_sessions" USING btree ("user_id","completed_at");--> statement-breakpoint
CREATE INDEX "roadmaps_user_id_idx" ON "roadmaps" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "roadmaps_subject_id_idx" ON "roadmaps" USING btree ("subject_id");--> statement-breakpoint
CREATE INDEX "roadmaps_status_idx" ON "roadmaps" USING btree ("status");--> statement-breakpoint
CREATE INDEX "subjects_user_id_idx" ON "subjects" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "subjects_user_id_title_unique" ON "subjects" USING btree ("user_id","title");