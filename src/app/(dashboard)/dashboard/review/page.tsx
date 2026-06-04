import Link from "next/link";
import { redirect } from "next/navigation";
import { Brain, CalendarCheck, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/auth/server";
import { getFullReviewQueue, type ReviewQueueItem } from "@/server/actions/dashboard";
import { MasteryBadge } from "@/components/ui/MasteryBadge";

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

function ConceptRow({ item }: { item: ReviewQueueItem }) {
  const badge = getDueBadge(item.nextReviewAt);
  const isDueNow = badge.label === "Due now";
  const isToday = badge.label === "Today";
  const accentColor = isDueNow
    ? "rgba(239,68,68,0.7)"
    : isToday
      ? "rgba(245,158,11,0.55)"
      : "rgba(99,102,241,0.45)";
  const iconColor = isDueNow ? "#f87171" : isToday ? "#fbbf24" : "#818cf8";
  const iconBg = isDueNow
    ? "rgba(239,68,68,0.1)"
    : isToday
      ? "rgba(245,158,11,0.1)"
      : "rgba(99,102,241,0.1)";
  const iconBorder = isDueNow
    ? "rgba(239,68,68,0.22)"
    : isToday
      ? "rgba(245,158,11,0.22)"
      : "rgba(99,102,241,0.22)";

  return (
    <Link
      href={`/dashboard/concept/${item.id}`}
      style={{ display: "block", textDecoration: "none" }}
    >
      <div
        className="ds-card"
        style={{
          display: "grid",
          gridTemplateColumns: "40px 1fr auto auto",
          alignItems: "center",
          gap: 14,
          padding: "14px 18px",
          borderLeft: `3px solid ${accentColor}`,
          background: isDueNow ? "rgba(239,68,68,0.025)" : "rgba(255,255,255,0.02)",
        }}
      >
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            flexShrink: 0,
            background: iconBg,
            border: `1px solid ${iconBorder}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Brain
            size={18}
            style={{
              color: iconColor,
              filter: isDueNow ? "drop-shadow(0 0 6px rgba(239,68,68,0.55))" : "none",
            }}
          />
        </div>

        <div style={{ minWidth: 0 }}>
          <p
            style={{
              fontSize: 15,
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
                color: "var(--text-faint)",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                marginTop: 2,
              }}
            >
              {item.subjectTitle}
            </p>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
          <MasteryBadge level={item.masteryLevel} />
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              borderRadius: 999,
              padding: "3px 9px",
              background: badge.bg,
              color: badge.color,
              border: `1px solid ${badge.border}`,
              whiteSpace: "nowrap",
            }}
          >
            {badge.label}
          </span>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            height: 34,
            padding: "0 16px",
            background: isDueNow
              ? "linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)"
              : "linear-gradient(135deg, #6d5dfc 0%, #5b21b6 100%)",
            borderRadius: 9,
            fontSize: 13,
            fontWeight: 700,
            color: "white",
            whiteSpace: "nowrap",
            boxShadow: isDueNow
              ? "0 4px 16px rgba(239,68,68,0.4)"
              : "0 4px 16px rgba(99,102,241,0.35)",
            flexShrink: 0,
          }}
        >
          {isDueNow ? "Review Now" : "Start Review"} <ArrowRight size={12} />
        </div>
      </div>
    </Link>
  );
}

export default async function ReviewPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const queue = await getFullReviewQueue(user.id);
  const overdueCount = queue.filter(
    (item) => !item.nextReviewAt || item.nextReviewAt <= new Date(),
  ).length;

  return (
    <div>
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: "rgba(239,68,68,0.12)",
              border: "1px solid rgba(239,68,68,0.25)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <CalendarCheck
              size={18}
              style={{
                color: "#f87171",
                filter: "drop-shadow(0 0 8px rgba(239,68,68,0.6))",
              }}
            />
          </div>
          <h1
            style={{
              fontSize: 26,
              fontWeight: 600,
              color: "white",
              letterSpacing: "-0.02em",
            }}
          >
            Coming Up for Review
          </h1>
          {queue.length > 0 && (
            <span
              style={{
                background: overdueCount > 0 ? "rgba(239,68,68,0.12)" : "rgba(255,255,255,0.06)",
                color: overdueCount > 0 ? "#f87171" : "rgba(255,255,255,0.5)",
                fontSize: 12,
                fontWeight: 700,
                borderRadius: 9999,
                padding: "2px 10px",
                border:
                  overdueCount > 0
                    ? "1px solid rgba(239,68,68,0.25)"
                    : "1px solid rgba(255,255,255,0.1)",
              }}
            >
              {queue.length}
            </span>
          )}
        </div>
        <p
          style={{
            fontSize: 14,
            color: "var(--text-muted)",
            marginTop: 4,
            lineHeight: 1.6,
            paddingLeft: 48,
          }}
        >
          {overdueCount > 0
            ? `${overdueCount} concept${overdueCount !== 1 ? "s" : ""} overdue — tackle these first`
            : "Due today and in the next 2 days"}
        </p>
      </div>

      {queue.length === 0 ? (
        <div
          className="ds-card"
          style={{
            padding: "64px 24px",
            textAlign: "center",
            border: "1px solid rgba(34,197,94,0.15)",
            background: "rgba(34,197,94,0.03)",
          }}
        >
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: "50%",
              background: "rgba(34,197,94,0.1)",
              border: "1px solid rgba(34,197,94,0.22)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 16px",
            }}
          >
            <Brain
              size={30}
              style={{
                color: "#22c55e",
                filter: "drop-shadow(0 0 10px rgba(34,197,94,0.6))",
              }}
            />
          </div>
          <p style={{ fontSize: 18, color: "white", fontWeight: 600 }}>
            You&apos;re all caught up!
          </p>
          <p style={{ fontSize: 14, color: "var(--text-faint)", marginTop: 6, lineHeight: 1.5 }}>
            Nothing due in the next 2 days. Come back soon.
          </p>
          <Link href="/dashboard" style={{ textDecoration: "none" }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                marginTop: 24,
                background: "rgba(255,255,255,0.05)",
                color: "rgba(255,255,255,0.7)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 8,
                padding: "8px 18px",
                fontSize: 13,
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              Back to dashboard
            </div>
          </Link>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {queue.map((item) => (
            <ConceptRow key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
