import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/auth/server";
import { getDashboardData } from "@/server/queries/dashboard";
import { RoadmapsClient } from "@/components/features/dashboard/roadmaps-client";

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function RoadmapsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const data = await getDashboardData(user.id);
  if (!data) redirect("/login");

  const { roadmaps } = data;

  return (
    <>
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 28,
        }}
      >
        <div>
          <h1
            style={{
              fontSize: 26,
              fontWeight: 700,
              color: "white",
              letterSpacing: "-0.03em",
              lineHeight: 1.1,
            }}
          >
            Roadmaps
          </h1>
          <p style={{ fontSize: 13, color: "rgba(255,255,255,0.35)", marginTop: 4 }}>
            Structured learning paths to help you master in-demand skills.
          </p>
        </div>

        <Link href="/dashboard/import" style={{ textDecoration: "none" }}>
          <span
            style={{
              background: "#10b981",
              color: "white",
              borderRadius: 8,
              padding: "9px 16px",
              fontSize: 14,
              fontWeight: 500,
              cursor: "pointer",
              display: "inline-block",
              border: "1px solid rgba(16,185,129,0.5)",
              boxShadow: "0 0 20px rgba(16,185,129,0.3)",
              letterSpacing: "-0.01em",
            }}
          >
            + New Roadmap
          </span>
        </Link>
      </div>

      {/* Interactive roadmap list */}
      <RoadmapsClient roadmaps={roadmaps} />
    </>
  );
}
