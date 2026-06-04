import Link from "next/link";
import { HeroTagline } from "@/components/features/dashboard/hero-tagline";
import { redirect } from "next/navigation";
import {
  Trophy,
  Zap,
  CalendarCheck,
  Database,
  BookOpen,
  Brain,
  Layers,
  BookMarked,
  ChevronRight,
  type LucideIcon,
} from "lucide-react";
import { createClient } from "@/lib/auth/server";
import {
  getDashboardData,
  type RoadmapWithStats,
  type ReviewQueueItem,
} from "@/server/queries/dashboard";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function getDueBadge(nextReviewAt: Date | null) {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (!nextReviewAt || nextReviewAt <= now)
    return {
      label: "Due now",
      bg: "rgba(239,68,68,0.12)",
      color: "#f87171",
      border: "rgba(239,68,68,0.3)",
    };
  if (nextReviewAt.toDateString() === now.toDateString())
    return {
      label: "Today",
      bg: "rgba(245,158,11,0.12)",
      color: "#fbbf24",
      border: "rgba(245,158,11,0.3)",
    };
  if (nextReviewAt.toDateString() === tomorrow.toDateString())
    return {
      label: "Tomorrow",
      bg: "rgba(99,102,241,0.12)",
      color: "#818cf8",
      border: "rgba(99,102,241,0.3)",
    };
  return {
    label: "Soon",
    bg: "rgba(99,102,241,0.12)",
    color: "#818cf8",
    border: "rgba(99,102,241,0.3)",
  };
}

// ─── Roadmap card styles ──────────────────────────────────────────────────────

type RoadmapStyle = {
  bg: string;
  color: string;
  borderColor: string;
  rgb: string;
  Icon: LucideIcon;
};

const ROADMAP_STYLES: RoadmapStyle[] = [
  {
    bg: "rgba(16,185,129,0.15)",
    color: "#10b981",
    borderColor: "rgba(16,185,129,0.25)",
    rgb: "16,185,129",
    Icon: Database,
  },
  {
    bg: "rgba(139,92,246,0.15)",
    color: "#a78bfa",
    borderColor: "rgba(139,92,246,0.25)",
    rgb: "139,92,246",
    Icon: BookOpen,
  },
  {
    bg: "rgba(99,102,241,0.15)",
    color: "#818cf8",
    borderColor: "rgba(99,102,241,0.25)",
    rgb: "99,102,241",
    Icon: Brain,
  },
  {
    bg: "rgba(245,158,11,0.15)",
    color: "#fbbf24",
    borderColor: "rgba(245,158,11,0.25)",
    rgb: "245,158,11",
    Icon: Layers,
  },
  {
    bg: "rgba(239,68,68,0.15)",
    color: "#f87171",
    borderColor: "rgba(239,68,68,0.25)",
    rgb: "239,68,68",
    Icon: BookMarked,
  },
];

function getRoadmapStyle(index: number, subjectTitle: string | null): RoadmapStyle {
  const s = (subjectTitle ?? "").toLowerCase();
  if (s.includes("database") || s.includes("sql")) return ROADMAP_STYLES[0]!;
  if (s.includes("machine learning") || s.includes(" ml") || s.includes("ai"))
    return ROADMAP_STYLES[2]!;
  return ROADMAP_STYLES[index % ROADMAP_STYLES.length]!;
}

function TimelineRow({ item, isLast }: { item: ReviewQueueItem; isLast: boolean }) {
  const badge = getDueBadge(item.nextReviewAt);
  const isDueNow = badge.label === "Due now";
  const isToday = badge.label === "Today";
  const dotColor = isDueNow ? "#f87171" : isToday ? "#fbbf24" : "#6366f1";
  const dotGlow = isDueNow
    ? "rgba(239,68,68,0.6)"
    : isToday
      ? "rgba(245,158,11,0.5)"
      : "rgba(99,102,241,0.5)";
  const labelColor = isDueNow ? "#f87171" : isToday ? "#fbbf24" : "rgba(255,255,255,0.3)";

  return (
    <Link
      href={`/dashboard/concept/${item.id}`}
      style={{ textDecoration: "none", display: "block" }}
    >
      <div style={{ display: "flex", gap: 14 }}>
        {/* Timeline spine */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            flexShrink: 0,
            width: 10,
          }}
        >
          <div
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              flexShrink: 0,
              marginTop: 5,
              background: dotColor,
              boxShadow: `0 0 8px ${dotGlow}`,
            }}
          />
          {!isLast && (
            <div
              style={{
                width: 1,
                flex: 1,
                marginTop: 5,
                background: "rgba(255,255,255,0.07)",
              }}
            />
          )}
        </div>

        {/* Content */}
        <div
          style={{
            flex: 1,
            minWidth: 0,
            paddingBottom: isLast ? 0 : 20,
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div style={{ minWidth: 0 }}>
            <p
              style={{
                fontSize: 14,
                fontWeight: 500,
                color: "white",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {item.title}
            </p>
            {item.subjectTitle && (
              <p
                style={{
                  fontSize: 12,
                  color: "rgba(255,255,255,0.32)",
                  marginTop: 2,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {item.subjectTitle}
              </p>
            )}
          </div>
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: labelColor,
              flexShrink: 0,
              marginTop: 3,
            }}
          >
            {badge.label}
          </span>
        </div>
      </div>
    </Link>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatCard({
  value,
  label,
  icon: Icon,
  accentColor,
  accentRgb,
}: {
  value: number;
  label: string;
  icon: LucideIcon;
  accentColor: string;
  accentRgb: string;
}) {
  return (
    <div
      className="ds-card"
      style={{
        padding: "18px 20px",
        position: "relative",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        minHeight: 128,
        background: "rgba(255,255,255,0.05)",
        border: "1px solid rgba(255,255,255,0.09)",
        borderTopColor: `rgba(${accentRgb},0.5)`,
        boxShadow: `0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.1)`,
      }}
    >
      {/* Accent gradient */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse at 100% 0%, rgba(${accentRgb},0.15) 0%, transparent 60%)`,
          pointerEvents: "none",
        }}
      />

      {/* Icon — top-right, no box */}
      <div style={{ display: "flex", justifyContent: "flex-end", zIndex: 1 }}>
        <Icon
          size={30}
          style={{
            color: accentColor,
            filter: `drop-shadow(0 0 6px rgba(${accentRgb},0.8))`,
          }}
        />
      </div>

      {/* Value + label — bottom */}
      <div style={{ marginTop: "auto", zIndex: 1 }}>
        <p
          style={{
            fontSize: 40,
            fontWeight: 700,
            color: "white",
            letterSpacing: "-0.03em",
            lineHeight: 1,
          }}
        >
          {value}
        </p>
        <p
          style={{
            fontSize: 13,
            color: "rgba(255,255,255,0.45)",
            marginTop: 5,
          }}
        >
          {label}
        </p>
      </div>
    </div>
  );
}

function RoadmapCard({ roadmap, index }: { roadmap: RoadmapWithStats; index: number }) {
  const style = getRoadmapStyle(index, roadmap.subjectTitle);
  const { Icon, rgb, color } = style;
  const pct =
    roadmap.totalConcepts > 0
      ? Math.round((roadmap.masteredConcepts / roadmap.totalConcepts) * 100)
      : 0;

  return (
    <Link
      href={`/dashboard/roadmap/${roadmap.id}`}
      style={{ display: "block", textDecoration: "none" }}
    >
      <div
        className="ds-card"
        style={{
          padding: "20px 22px",
          position: "relative",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          minHeight: 150,
          gap: 12,
          background: "rgba(255,255,255,0.05)",
          border: "1px solid rgba(255,255,255,0.09)",
          boxShadow: `0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.13), 0 0 0 1px rgba(${rgb},0.06)`,
        }}
      >
        {/* Accent gradient fill */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `radial-gradient(ellipse at 100% 100%, rgba(${rgb},0.18) 0%, transparent 65%)`,
            pointerEvents: "none",
          }}
        />

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            width: "100%",
            zIndex: 1,
            gap: 12,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0, flex: 1 }}>
            <p
              style={{
                fontSize: 16,
                fontWeight: 600,
                color: "white",
                lineHeight: 1.2,
                overflow: "hidden",
                textOverflow: "ellipsis",
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
              }}
            >
              {roadmap.title}
            </p>
            {roadmap.subjectTitle && (
              <span
                style={{
                  fontSize: 12,
                  color: "rgba(255,255,255,0.45)",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {roadmap.subjectTitle}
              </span>
            )}
          </div>
          <Icon
            size={24}
            style={{
              color: color,
              flexShrink: 0,
              filter: `drop-shadow(0 0 6px rgba(${rgb},0.8)) drop-shadow(0 0 2px rgba(${rgb},0.5))`,
            }}
          />
        </div>

        <div style={{ marginTop: "auto", zIndex: 1 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 6,
            }}
          >
            <span style={{ fontSize: 12, color: "rgba(255,255,255,0.4)" }}>
              {roadmap.masteredConcepts}/{roadmap.totalConcepts} mastered
            </span>
            <span style={{ fontSize: 12, fontWeight: 600, color: "white" }}>{pct}%</span>
          </div>
          <div
            style={{
              height: 4,
              background: "rgba(255,255,255,0.06)",
              borderRadius: 9999,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${pct}%`,
                background: `linear-gradient(90deg, ${color}, rgba(${rgb},0.6))`,
                borderRadius: 9999,
              }}
            />
          </div>
        </div>
      </div>
    </Link>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const data = await getDashboardData(user.id);
  if (!data) redirect("/login");

  const { user: userRecord, roadmaps, stats, reviewQueue } = data;
  const displayName = userRecord.name ?? user.email ?? "there";
  const firstName = displayName.split(" ")[0];
  const greeting = getGreeting();

  return (
    <>
      {/* Greeting */}
      <div style={{ marginBottom: 32 }}>
        <h1
          style={{
            fontSize: 32,
            fontWeight: 700,
            color: "white",
            letterSpacing: "-0.03em",
            lineHeight: 1.1,
          }}
        >
          {greeting}, {firstName}
        </h1>
        <HeroTagline />
      </div>

      {/* Stat cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 14,
          marginBottom: 40,
        }}
      >
        <StatCard
          value={stats.totalConcepts}
          label="Total Concepts"
          icon={Brain}
          accentColor="#22c55e"
          accentRgb="34,197,94"
        />
        <StatCard
          value={stats.reviewingConcepts + stats.learningConcepts}
          label="In Progress"
          icon={Zap}
          accentColor="#a78bfa"
          accentRgb="167,139,250"
        />
        <StatCard
          value={stats.masteredConcepts}
          label="Mastered"
          icon={Trophy}
          accentColor="#818cf8"
          accentRgb="129,140,248"
        />
        <StatCard
          value={stats.completedSessions}
          label="Sessions Completed"
          icon={CalendarCheck}
          accentColor="#fbbf24"
          accentRgb="251,191,36"
        />
      </div>

      {/* Your Roadmaps */}
      <div style={{ marginBottom: reviewQueue.length > 0 ? 40 : 0 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 16,
          }}
        >
          <h2 style={{ fontSize: 16, fontWeight: 600, color: "white", letterSpacing: "-0.01em" }}>
            Your Roadmaps
          </h2>
          <Link
            href="/dashboard/roadmaps"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              fontSize: 13,
              fontWeight: 600,
              color: "rgba(255,255,255,0.45)",
              textDecoration: "none",
              padding: 0,
            }}
          >
            View all <ChevronRight size={16} />
          </Link>
        </div>

        {roadmaps.length === 0 ? (
          <div className="ds-card" style={{ padding: "48px 24px", textAlign: "center" }}>
            <p style={{ fontSize: 14, color: "rgba(255,255,255,0.6)", fontWeight: 500 }}>
              No roadmaps yet
            </p>
            <p style={{ fontSize: 12, color: "rgba(255,255,255,0.3)", marginTop: 4 }}>
              Import content to generate your first learning roadmap.
            </p>
            <Link href="/dashboard/import" style={{ textDecoration: "none" }}>
              <span
                style={{
                  display: "inline-block",
                  marginTop: 16,
                  background: "linear-gradient(135deg, #10b981, #059669)",
                  color: "white",
                  borderRadius: 6,
                  padding: "8px 16px",
                  fontSize: 13,
                  fontWeight: 500,
                  border: "1px solid rgba(16,185,129,0.4)",
                  boxShadow: "0 0 20px rgba(16,185,129,0.3)",
                }}
              >
                Import material
              </span>
            </Link>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14 }}>
            {roadmaps.slice(0, 3).map((roadmap, i) => (
              <RoadmapCard key={roadmap.id} roadmap={roadmap} index={i} />
            ))}
          </div>
        )}
      </div>

      {/* Due for Review */}
      {reviewQueue.length > 0 && (
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 14,
            }}
          >
            <h2 style={{ fontSize: 16, fontWeight: 600, color: "white", letterSpacing: "-0.01em" }}>
              Due for Review
            </h2>
            <span style={{ fontSize: 12, color: "rgba(255,255,255,0.35)", fontWeight: 500 }}>
              {reviewQueue.length} pending
            </span>
          </div>
          <div style={{ paddingLeft: 4 }}>
            {reviewQueue.map((item, i) => (
              <TimelineRow key={item.id} item={item} isLast={i === reviewQueue.length - 1} />
            ))}
          </div>
        </div>
      )}
    </>
  );
}
