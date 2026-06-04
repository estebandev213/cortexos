import { redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { createClient } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { subjectsTable } from "@/lib/db/schema";
import { ImportForm } from "./import-form";

export default async function ImportPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const subjects = await db
    .select({ id: subjectsTable.id, title: subjectsTable.title })
    .from(subjectsTable)
    .where(eq(subjectsTable.userId, user.id))
    .orderBy(asc(subjectsTable.title));

  return (
    <div>
      <p
        style={{
          fontSize: 11,
          color: "rgba(255,255,255,0.25)",
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          marginBottom: 8,
        }}
      >
        IMPORT
      </p>
      <h1
        style={{
          fontSize: 26,
          fontWeight: 600,
          color: "white",
          letterSpacing: "-0.02em",
          marginBottom: 6,
        }}
      >
        Import Material
      </h1>
      <p style={{ fontSize: 14, color: "var(--text-muted)", marginBottom: 32, lineHeight: 1.6 }}>
        Add content and generate a roadmap instantly
      </p>
      <div
        className="ds-card"
        style={{
          padding: 24,
          maxWidth: 640,
        }}
      >
        <ImportForm subjects={subjects} />
      </div>
    </div>
  );
}
