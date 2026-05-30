"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { createClient } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { usersTable, subjectsTable, importsTable } from "@/lib/db/schema";

const step1Schema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  primaryGoal: z.string().min(3, "Goal must be at least 3 characters"),
});

const step2Schema = z.object({
  subjectTitle: z.string().min(2, "Subject must be at least 2 characters"),
  subjectDescription: z.string().optional(),
  weeklyHoursAvailable: z.coerce
    .number()
    .int("Must be a whole number")
    .min(1, "Minimum 1 hour")
    .max(40, "Maximum 40 hours"),
});

const step3PdfSchema = z.object({
  sourceType: z.literal("pdf"),
  fileName: z.string().min(1, "Please select a file"),
  subjectId: z.string().uuid(),
});

const step3TextSchema = z.object({
  sourceType: z.literal("text"),
  rawContent: z.string().min(50, "Text must be at least 50 characters"),
  subjectId: z.string().uuid(),
});

const step3UrlSchema = z.object({
  sourceType: z.literal("url"),
  rawContent: z.string().url("Please enter a valid URL"),
  subjectId: z.string().uuid(),
});

async function getCurrentUserId(): Promise<string> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return user.id;
}

export async function saveStep1(formData: FormData): Promise<void> {
  const userId = await getCurrentUserId();

  const parsed = step1Schema.safeParse({
    name: formData.get("name"),
    primaryGoal: formData.get("primaryGoal"),
  });

  if (!parsed.success) {
    redirect(
      `/onboarding?step=1&error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Invalid input")}`,
    );
  }

  await db
    .update(usersTable)
    .set({ name: parsed.data.name, primaryGoal: parsed.data.primaryGoal })
    .where(eq(usersTable.id, userId));

  redirect("/onboarding?step=2");
}

export async function saveStep2(formData: FormData): Promise<void> {
  const userId = await getCurrentUserId();

  const parsed = step2Schema.safeParse({
    subjectTitle: formData.get("subjectTitle"),
    subjectDescription: formData.get("subjectDescription") || undefined,
    weeklyHoursAvailable: formData.get("weeklyHoursAvailable"),
  });

  if (!parsed.success) {
    redirect(
      `/onboarding?step=2&error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Invalid input")}`,
    );
  }

  const [subject] = await db
    .insert(subjectsTable)
    .values({
      userId,
      title: parsed.data.subjectTitle,
      description: parsed.data.subjectDescription ?? null,
    })
    .returning({ id: subjectsTable.id });

  await db
    .update(usersTable)
    .set({ weeklyHoursAvailable: parsed.data.weeklyHoursAvailable })
    .where(eq(usersTable.id, userId));

  redirect(`/onboarding?step=3&subjectId=${subject!.id}`);
}

export async function saveStep3(formData: FormData): Promise<void> {
  const userId = await getCurrentUserId();

  const sourceType = String(formData.get("sourceType") ?? "");
  const subjectId = String(formData.get("subjectId") ?? "");

  let parsed:
    | z.ZodSafeParseSuccess<z.infer<typeof step3PdfSchema>>
    | z.ZodSafeParseSuccess<z.infer<typeof step3TextSchema>>
    | z.ZodSafeParseSuccess<z.infer<typeof step3UrlSchema>>
    | z.ZodSafeParseError<unknown>;

  if (sourceType === "pdf") {
    const file = formData.get("file") as File | null;
    parsed = step3PdfSchema.safeParse({ sourceType, fileName: file?.name ?? "", subjectId });
  } else if (sourceType === "text") {
    parsed = step3TextSchema.safeParse({
      sourceType,
      rawContent: formData.get("rawContent"),
      subjectId,
    });
  } else if (sourceType === "url") {
    parsed = step3UrlSchema.safeParse({
      sourceType,
      rawContent: formData.get("rawContent"),
      subjectId,
    });
  } else {
    redirect(
      `/onboarding?step=3&subjectId=${subjectId}&error=${encodeURIComponent("Invalid source type")}`,
    );
  }

  if (!parsed.success) {
    redirect(
      `/onboarding?step=3&subjectId=${subjectId}&error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Invalid input")}`,
    );
  }

  const data = parsed.data;

  await db.insert(importsTable).values({
    userId,
    subjectId: data.subjectId,
    sourceType: data.sourceType,
    rawContent: "rawContent" in data ? data.rawContent : null,
    fileName: "fileName" in data ? data.fileName : null,
    status: "pending",
  });

  await db
    .update(usersTable)
    .set({ onboardingCompletedAt: new Date() })
    .where(eq(usersTable.id, userId));

  redirect("/dashboard");
}

export async function skipOnboarding(): Promise<void> {
  const userId = await getCurrentUserId();

  await db
    .update(usersTable)
    .set({ onboardingCompletedAt: new Date() })
    .where(eq(usersTable.id, userId));

  redirect("/dashboard");
}
