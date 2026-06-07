import { redirect } from "next/navigation";
import { eq, and } from "drizzle-orm";
import { createClient } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { importsTable, notesTable } from "@/lib/db/schema";
import type { KeyConcept } from "@/lib/ai/schemas";
import { GenerateNotesButton } from "./GenerateNotesButton";

export default async function NotesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: importId } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [importRow] = await db
    .select({ id: importsTable.id, status: importsTable.status, fileName: importsTable.fileName })
    .from(importsTable)
    .where(and(eq(importsTable.id, importId), eq(importsTable.userId, user.id)));

  if (!importRow) redirect("/dashboard");

  const [note] = await db
    .select()
    .from(notesTable)
    .where(and(eq(notesTable.importId, importId), eq(notesTable.userId, user.id)));

  const title = importRow.fileName ?? "Import";

  return (
    <div>
      {/* Page header */}
      <p
        style={{
          fontSize: 11,
          color: "rgba(255,255,255,0.25)",
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          marginBottom: 8,
        }}
      >
        AI NOTES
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
        {title}
      </h1>
      <p style={{ fontSize: 14, color: "var(--text-muted)", marginBottom: 32, lineHeight: 1.6 }}>
        Auto-generated study notes from your imported material.
      </p>

      {!note ? (
        /* No notes yet */
        <div
          className="ds-card"
          style={{ padding: "48px 24px", textAlign: "center", maxWidth: 480 }}
        >
          <p style={{ fontSize: 16, fontWeight: 600, color: "white", marginBottom: 8 }}>
            No notes yet
          </p>
          <p
            style={{
              fontSize: 14,
              color: "rgba(255,255,255,0.45)",
              marginBottom: 24,
              lineHeight: 1.6,
            }}
          >
            {importRow.status === "completed"
              ? "Generate AI-powered study notes from this material."
              : "Notes will be generated once the import finishes processing."}
          </p>
          {importRow.status === "completed" && <GenerateNotesButton importId={importId} />}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 24, maxWidth: 800 }}>
          {/* Summary */}
          <section className="ds-card" style={{ padding: 24 }}>
            <h2
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: "rgba(255,255,255,0.4)",
                letterSpacing: "0.07em",
                textTransform: "uppercase",
                marginBottom: 12,
              }}
            >
              Summary
            </h2>
            <p style={{ fontSize: 15, color: "rgba(255,255,255,0.85)", lineHeight: 1.7 }}>
              {note.summary}
            </p>
          </section>

          {/* Key Concepts */}
          <section>
            <h2
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: "rgba(255,255,255,0.4)",
                letterSpacing: "0.07em",
                textTransform: "uppercase",
                marginBottom: 14,
              }}
            >
              Key Concepts
            </h2>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                gap: 12,
              }}
            >
              {(note.keyConceptsJson as KeyConcept[]).map((concept, i) => (
                <div
                  key={i}
                  className="ds-card"
                  style={{
                    padding: "16px 18px",
                    borderLeft: "2px solid rgba(99,102,241,0.5)",
                    boxShadow: "-2px 0 8px rgba(99,102,241,0.15)",
                  }}
                >
                  <p
                    style={{
                      fontSize: 14,
                      fontWeight: 600,
                      color: "#818cf8",
                      marginBottom: 6,
                    }}
                  >
                    {concept.term}
                  </p>
                  <p
                    style={{
                      fontSize: 13,
                      color: "rgba(255,255,255,0.7)",
                      lineHeight: 1.6,
                      marginBottom: 8,
                    }}
                  >
                    {concept.definition}
                  </p>
                  <p
                    style={{
                      fontSize: 12,
                      color: "rgba(255,255,255,0.38)",
                      lineHeight: 1.5,
                      fontStyle: "italic",
                    }}
                  >
                    e.g. {concept.example}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Examples */}
          <section className="ds-card" style={{ padding: 24 }}>
            <h2
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: "rgba(255,255,255,0.4)",
                letterSpacing: "0.07em",
                textTransform: "uppercase",
                marginBottom: 14,
              }}
            >
              Examples
            </h2>
            <ul
              style={{
                listStyle: "none",
                padding: 0,
                margin: 0,
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              {(note.examplesJson as string[]).map((example, i) => (
                <li key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                  <span
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: "50%",
                      background: "rgba(99,102,241,0.15)",
                      border: "1px solid rgba(99,102,241,0.3)",
                      color: "#818cf8",
                      fontSize: 11,
                      fontWeight: 600,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                      marginTop: 2,
                    }}
                  >
                    {i + 1}
                  </span>
                  <p
                    style={{
                      fontSize: 14,
                      color: "rgba(255,255,255,0.75)",
                      lineHeight: 1.6,
                      margin: 0,
                    }}
                  >
                    {example}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          {/* Mnemonics */}
          <section className="ds-card" style={{ padding: 24 }}>
            <h2
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: "rgba(255,255,255,0.4)",
                letterSpacing: "0.07em",
                textTransform: "uppercase",
                marginBottom: 14,
              }}
            >
              Memory Aids
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {(note.mnemonicsJson as string[]).map((mnemonic, i) => (
                <div
                  key={i}
                  style={{
                    padding: "12px 16px",
                    background: "rgba(245,158,11,0.06)",
                    border: "1px solid rgba(245,158,11,0.18)",
                    borderRadius: 8,
                    display: "flex",
                    gap: 10,
                    alignItems: "flex-start",
                  }}
                >
                  <span style={{ fontSize: 16, flexShrink: 0 }}>💡</span>
                  <p
                    style={{
                      fontSize: 14,
                      color: "rgba(255,255,255,0.8)",
                      lineHeight: 1.6,
                      margin: 0,
                    }}
                  >
                    {mnemonic}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Regenerate */}
          <div style={{ paddingBottom: 8 }}>
            <GenerateNotesButton importId={importId} label="Regenerate Notes" />
          </div>
        </div>
      )}
    </div>
  );
}
