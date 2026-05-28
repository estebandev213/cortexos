CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"name" text,
	"primary_goal" text,
	"weekly_hours_available" integer,
	"subscription_tier" text DEFAULT 'free' NOT NULL,
	"onboarding_completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_weekly_hours_check" CHECK ("users"."weekly_hours_available" >= 0 AND "users"."weekly_hours_available" <= 168),
	CONSTRAINT "users_subscription_tier_check" CHECK ("users"."subscription_tier" IN ('free', 'pro'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_unique" ON "users" USING btree ("email");--> statement-breakpoint
CREATE INDEX "users_subscription_tier_idx" ON "users" USING btree ("subscription_tier");