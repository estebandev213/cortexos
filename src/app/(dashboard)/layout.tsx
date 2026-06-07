import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { eq } from "drizzle-orm";
import { createClient } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { usersTable } from "@/lib/db/schema";
import { Sidebar } from "@/components/layouts/Sidebar";
import { TopBar } from "@/app/(dashboard)/dashboard/TopBar";
import { DashboardRightPanel } from "@/app/(dashboard)/dashboard/DashboardRightPanel";
import { getDashboardData } from "@/server/queries/dashboard";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [userRow] = await db
    .select({
      name: usersTable.name,
      email: usersTable.email,
      subscriptionTier: usersTable.subscriptionTier,
    })
    .from(usersTable)
    .where(eq(usersTable.id, user.id))
    .limit(1);

  const displayName = userRow?.name ?? null;
  const displayEmail = userRow?.email ?? user.email ?? "";
  const subscriptionTier = userRow?.subscriptionTier ?? "free";

  const dashboardData = await getDashboardData(user.id);
  if (!dashboardData) redirect("/login");

  const { stats, reviewQueue, sessionsThisWeek, roadmaps, continueLearningHref } = dashboardData;

  return (
    <div
      style={{
        display: "flex",
        height: "100vh",
        overflow: "hidden",
        position: "relative",
        zIndex: 1,
      }}
    >
      <Sidebar
        userName={displayName}
        userEmail={displayEmail}
        subscriptionTier={subscriptionTier}
      />
      {/* Content column — scrollable, children fill this */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          minWidth: 0,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", minHeight: "100%" }}>
          <TopBar continueLearningHref={continueLearningHref} />

          <div style={{ display: "flex", flex: 1, alignItems: "flex-start" }}>
            <main
              style={{
                flex: 1,
                minWidth: 0,
                paddingTop: 32,
                paddingRight: 32,
                paddingBottom: 32,
                paddingLeft: 64,
              }}
            >
              {children}
            </main>

            {/* <DashboardRightPanel
              stats={stats}
              sessionsThisWeek={sessionsThisWeek}
              reviewQueue={reviewQueue}
              roadmapCount={roadmaps.length}
            /> */}
          </div>
        </div>
      </div>
    </div>
  );
}
