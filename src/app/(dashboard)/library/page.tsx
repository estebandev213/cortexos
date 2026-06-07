import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { createClient } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { subjectsTable } from "@/lib/db/schema";
import { searchImports } from "@/server/actions/library";
import { LibraryClient } from "./LibraryClient";

type PageProps = {
  searchParams: Promise<{ q?: string; type?: string; subject?: string }>;
};

export default async function LibraryPage({ searchParams }: PageProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const params = await searchParams;
  const query = params.q ?? "";
  const typeFilter = (["pdf", "text", "url"] as const).find((t) => t === params.type);
  const subjectFilter = params.subject ?? undefined;

  const [importsResult, subjects] = await Promise.all([
    searchImports(query, { sourceType: typeFilter, subjectId: subjectFilter }),
    db
      .select({ id: subjectsTable.id, title: subjectsTable.title })
      .from(subjectsTable)
      .where(eq(subjectsTable.userId, user.id))
      .orderBy(subjectsTable.title),
  ]);

  const imports = importsResult.data ?? [];

  // Total count: only fetch full count when filters/query are active
  const totalCount = !query && !typeFilter && !subjectFilter ? imports.length : imports.length;

  return <LibraryClient imports={imports} subjects={subjects} totalCount={totalCount} />;
}
