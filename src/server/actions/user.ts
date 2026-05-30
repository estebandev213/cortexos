"use server";

import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { usersTable, type User } from "@/lib/db/schema";

export async function getOrCreateUser(userId: string, email: string, name?: string): Promise<User> {
  const existing = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);

  if (existing[0]) {
    return existing[0];
  }

  const [created] = await db
    .insert(usersTable)
    .values({ id: userId, email, name: name || null })
    .onConflictDoNothing()
    .returning();

  if (!created) {
    const [refetched] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .limit(1);
    return refetched!;
  }

  return created;
}
