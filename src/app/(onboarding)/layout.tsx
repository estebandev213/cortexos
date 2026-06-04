import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { eq } from "drizzle-orm";
import { createClient } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { usersTable } from "@/lib/db/schema";

export default async function OnboardingLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [dbUser] = await db
    .select({ onboardingCompletedAt: usersTable.onboardingCompletedAt })
    .from(usersTable)
    .where(eq(usersTable.id, user.id));

  if (dbUser?.onboardingCompletedAt != null) redirect("/dashboard");

  return <>{children}</>;
}
