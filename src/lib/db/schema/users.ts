import {
  pgTable,
  uuid,
  text,
  integer,
  timestamp,
  check,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const usersTable = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    name: text("name"),
    primaryGoal: text("primary_goal"),
    weeklyHoursAvailable: integer("weekly_hours_available"),
    subscriptionTier: text("subscription_tier").notNull().default("free"),
    stripeCustomerId: text("stripe_customer_id"),
    onboardingCompletedAt: timestamp("onboarding_completed_at", {
      withTimezone: true,
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    emailUnique: uniqueIndex("users_email_unique").on(table.email),
    subscriptionTierIdx: index("users_subscription_tier_idx").on(table.subscriptionTier),
    weeklyHoursCheck: check(
      "users_weekly_hours_check",
      sql`${table.weeklyHoursAvailable} >= 0 AND ${table.weeklyHoursAvailable} <= 168`,
    ),
    subscriptionTierCheck: check(
      "users_subscription_tier_check",
      sql`${table.subscriptionTier} IN ('free', 'pro')`,
    ),
  }),
);

export type User = typeof usersTable.$inferSelect;
export type NewUser = typeof usersTable.$inferInsert;
