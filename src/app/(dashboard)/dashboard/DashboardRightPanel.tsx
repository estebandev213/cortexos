import Link from "next/link";
import {
  Trophy,
  CalendarCheck,
  Star,
  Medal,
  Target,
  Flame,
  ChevronRight,
  Brain,
  type LucideIcon,
} from "lucide-react";
import type { DashboardStats, ReviewQueueItem } from "@/server/actions/dashboard";

// ─── Helpers ─────────────────────────────────────────────────────────────────

type Achievement = { title: string; desc: string; xp: number; Icon: LucideIcon; color: string };

function computeAchievements(stats: DashboardStats, roadmapCount: number): Achievement[] {
  const list: Achievement[] = [];
  if (stats.totalConcepts >= 1) {
    list.push({
      title: "First Steps",
      desc: "Completed your first concept",
      xp: 50,
      Icon: Star,
      color: "#fbbf24",
    });
  }
  if (stats.completedSessions >= 3) {
    list.push({
      title: "Consistent Learner",
      desc: "Completed 3 sessions",
      xp: 100,
      Icon: Medal,
      color: "#fbbf24",
    });
  }
  if (roadmapCount >= 2) {
    list.push({
      title: "Quick Starter",
      desc: "Started 2 roadmaps",
      xp: 75,
      Icon: Trophy,
      color: "#f59e0b",
    });
  }
  return list;
}

function DonutChart({ pct, size = 120 }: { pct: number; size?: number }) {
  const r = size * 0.4;
  const cx = size / 2;
  const circ = 2 * Math.PI * r;
  const fill = (pct / 100) * circ;
  const sw = size * 0.07;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <defs>
        <linearGradient id="goalGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#22c55e" />
          <stop offset="100%" stopColor="#10b981" />
        </linearGradient>
      </defs>
      <circle cx={cx} cy={cx} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={sw} />
      <circle
        cx={cx}
        cy={cx}
        r={r}
        fill="none"
        stroke="url(#goalGrad)"
        strokeWidth={sw}
        strokeLinecap="round"
        strokeDasharray={`${fill} ${circ - fill}`}
        transform={`rotate(-90 ${cx} ${cx})`}
      />
    </svg>
  );
}

// ─── Component ──────────────────────────────────────────────────────────────

type DashboardRightPanelProps = {
  stats: DashboardStats;
  sessionsThisWeek: number;
  reviewQueue: ReviewQueueItem[];
  roadmapCount: number;
};

export function DashboardRightPanel({
  stats,
  sessionsThisWeek,
  reviewQueue,
  roadmapCount,
}: DashboardRightPanelProps) {
  const weeklyGoal = 5;
  const weeklyPct = Math.min(Math.round((sessionsThisWeek / weeklyGoal) * 100), 100);
  const achievements = computeAchievements(stats, roadmapCount);
  const upNext = reviewQueue[0] ?? null;

  const days = ["M", "T", "W", "T", "F", "S", "S"];
  const filledDays = Math.min(sessionsThisWeek, 7);

  return (
    <aside
      style={{
        width: 550,
        flexShrink: 0,
        position: "sticky",
        top: 68,
        height: "calc(100vh - 68px)",
        overflowY: "auto",
        padding: "24px 20px 28px",
        display: "flex",
        flexDirection: "column",
        gap: 20,
      }}
    >
      <section
        style={{
          borderRadius: 16,
          overflow: "hidden",
          position: "relative",
          background: "rgba(12,10,22,0.85)",
          border: "1px solid rgba(139,92,246,0.18)",
          boxShadow: "0 8px 32px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
        }}
      >
        <style>{`
          @keyframes album-glow {
            0%, 100% { box-shadow: 0 0 44px rgba(99,102,241,0.3), 0 18px 38px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.11); }
            50%       { box-shadow: 0 0 72px rgba(99,102,241,0.55), 0 18px 38px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.11); }
          }
        `}</style>

        {upNext ? (
          <div style={{ padding: "24px 24px 26px", position: "relative" }}>
            {/* Ambient glow behind the cover art */}
            <div
              style={{
                position: "absolute",
                top: -20,
                left: -10,
                width: 220,
                height: 220,
                background:
                  "radial-gradient(circle, rgba(99,102,241,0.3) 0%, rgba(139,92,246,0.12) 50%, transparent 70%)",
                filter: "blur(36px)",
                pointerEvents: "none",
              }}
            />

            {/* Mastery progress track — top */}
            <div style={{ marginBottom: 34, position: "relative" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                {["Unseen", "Learning", "Reviewing", "Mastered"].map((l) => (
                  <span
                    key={l}
                    style={{
                      fontSize: 9,
                      color: "rgba(255,255,255,0.2)",
                      letterSpacing: "0.05em",
                      textTransform: "uppercase",
                    }}
                  >
                    {l}
                  </span>
                ))}
              </div>
              <div style={{ display: "flex", gap: 4 }}>
                {["unseen", "learning", "reviewing", "mastered"].map((stage, i) => {
                  const levels = ["unseen", "learning", "reviewing", "mastered"];
                  const currentIdx = levels.indexOf(upNext.masteryLevel);
                  const filled = i <= currentIdx;
                  return (
                    <div
                      key={stage}
                      style={{
                        flex: 1,
                        height: 3,
                        borderRadius: 9999,
                        background: filled
                          ? "linear-gradient(90deg, #6366f1, #a78bfa)"
                          : "rgba(255,255,255,0.07)",
                        boxShadow: filled ? "0 0 6px rgba(99,102,241,0.5)" : "none",
                      }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Main row: cover left · info right */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 18,
                position: "relative",
              }}
            >
              {/* Left: cover art */}
              <div
                style={{
                  width: 108,
                  height: 108,
                  borderRadius: 18,
                  flexShrink: 0,
                  background:
                    "linear-gradient(145deg, rgba(99,102,241,0.32) 0%, rgba(139,92,246,0.44) 50%, rgba(76,29,149,0.52) 100%)",
                  border: "1px solid rgba(139,92,246,0.32)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  position: "relative",
                  overflow: "hidden",
                  animation: "album-glow 3.5s ease-in-out infinite",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    height: "46%",
                    background:
                      "linear-gradient(180deg, rgba(255,255,255,0.1) 0%, transparent 100%)",
                    pointerEvents: "none",
                  }}
                />
                <Brain
                  size={44}
                  style={{
                    color: "#a78bfa",
                    filter:
                      "drop-shadow(0 0 18px rgba(139,92,246,0.95)) drop-shadow(0 0 7px rgba(139,92,246,0.7))",
                    position: "relative",
                  }}
                />
              </div>

              {/* Right: title, course, state, button */}
              <div
                style={{
                  flex: 1,
                  minWidth: 0,
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <p
                  style={{
                    fontSize: 20,
                    fontWeight: 600,
                    color: "white",
                    lineHeight: 1.3,
                    letterSpacing: "-0.01em",
                    overflow: "hidden",
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                    marginBottom: 4,
                  }}
                >
                  {upNext.title}
                </p>

                {upNext.subjectTitle && (
                  <p
                    style={{
                      fontSize: 12,
                      color: "rgba(255,255,255,0.38)",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      marginBottom: 16,
                    }}
                  >
                    {upNext.subjectTitle}
                  </p>
                )}

                <Link
                  href={`/dashboard/concept/${upNext.id}`}
                  style={{ display: "block", textDecoration: "none" }}
                >
                  <div
                    style={{
                      height: 40,
                      background: "linear-gradient(135deg, #6d5dfc 0%, #5b21b6 100%)",
                      borderRadius: 10,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 7,
                      fontSize: 13,
                      fontWeight: 600,
                      color: "white",
                      boxShadow:
                        "0 6px 22px rgba(99,102,241,0.45), inset 0 1px 0 rgba(255,255,255,0.18)",
                      letterSpacing: "-0.01em",
                    }}
                  >
                    Start Review
                    <ChevronRight size={14} />
                  </div>
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div
            style={{
              margin: 16,
              padding: "28px 16px",
              borderRadius: 10,
              border: "1px solid rgba(34,197,94,0.18)",
              background: "rgba(34,197,94,0.05)",
              textAlign: "center",
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: "50%",
                background: "rgba(34,197,94,0.12)",
                border: "1px solid rgba(34,197,94,0.24)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 12px",
              }}
            >
              <CalendarCheck size={24} style={{ color: "#22c55e" }} />
            </div>
            <p style={{ fontSize: 15, fontWeight: 600, color: "white" }}>All caught up!</p>
            <p
              style={{
                fontSize: 13,
                color: "rgba(255,255,255,0.52)",
                lineHeight: 1.5,
                marginTop: 6,
              }}
            >
              Nothing due for review right now.
            </p>
          </div>
        )}
      </section>

      <section
        className="ds-card"
        style={{
          position: "relative",
          overflow: "hidden",
          padding: 20,
          background: "rgba(255,255,255,0.05)",
          border: "1px solid rgba(255,255,255,0.09)",
          boxShadow:
            "0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.13), 0 0 0 1px rgba(16,185,129,0.06)",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(ellipse at 100% 100%, rgba(16,185,129,0.18) 0%, transparent 65%)",
            pointerEvents: "none",
          }}
        />
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
            <Target
              size={20}
              style={{
                color: "#10d486",
                filter: "drop-shadow(0 0 10px rgba(16,185,129,0.58))",
                flexShrink: 0,
              }}
            />
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 600, color: "white", lineHeight: 1.1 }}>
                Weekly Goal
              </h2>
              <p style={{ fontSize: 13, color: "rgba(255,255,255,0.58)", marginTop: 4 }}>
                Keep your streak alive!
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 36, padding: "24px 12px 24px" }}>
          <div style={{ position: "relative", flexShrink: 0 }}>
            <DonutChart pct={weeklyPct} size={180} />
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <p style={{ fontSize: 36, fontWeight: 700, color: "white", lineHeight: 1 }}>
                {weeklyPct}%
              </p>
              <p style={{ fontSize: 14, color: "rgba(255,255,255,0.46)", marginTop: 2 }}>
                completed
              </p>
            </div>
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 36, fontWeight: 700, color: "white", lineHeight: 1 }}>
              {sessionsThisWeek}
              <span style={{ fontSize: 20, fontWeight: 500, color: "rgba(255,255,255,0.42)" }}>
                {" "}
                / {weeklyGoal}
              </span>
            </p>
            <p style={{ fontSize: 15, color: "rgba(255,255,255,0.54)", marginTop: 8 }}>
              sessions this week
            </p>

            <div style={{ display: "flex", gap: 5, marginTop: 18, alignItems: "center" }}>
              {days.map((day, i) => (
                <span
                  key={`${day}-${i}`}
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: "50%",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 10,
                    fontWeight: 600,
                    color: i < filledDays ? "#7fffd0" : "rgba(255,255,255,0.35)",
                    background: i < filledDays ? "rgba(16,185,129,0.16)" : "rgba(255,255,255,0.04)",
                    border:
                      i < filledDays
                        ? "1px solid rgba(16,185,129,0.3)"
                        : "1px solid rgba(255,255,255,0.06)",
                    boxShadow: i < filledDays ? "0 0 8px rgba(16,185,129,0.2)" : "none",
                  }}
                >
                  {day}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            borderRadius: 8,
            border: "1px solid rgba(255,255,255,0.07)",
            background: "rgba(255,255,255,0.04)",
            padding: "12px 14px",
          }}
        >
          <Flame size={18} style={{ color: "#10d486", flexShrink: 0 }} />
          <p style={{ flex: 1, fontSize: 13, color: "white", lineHeight: 1.3 }}>
            {sessionsThisWeek > 0
              ? `Great job! You're on a ${Math.min(sessionsThisWeek, 7)}-day streak.`
              : "Start this week's streak with one focused session."}
          </p>
        </div>
      </section>

      {achievements.length > 0 && (
        <section
          className="ds-card"
          style={{
            position: "relative",
            overflow: "hidden",
            background: "rgba(255,255,255,0.05)",
            border: "1px solid rgba(255,255,255,0.09)",
            padding: 20,
            boxShadow:
              "0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.13), 0 0 0 1px rgba(251,191,36,0.06)",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "radial-gradient(ellipse at 100% 100%, rgba(251,191,36,0.18) 0%, transparent 65%)",
              pointerEvents: "none",
            }}
          />
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              marginBottom: 16,
            }}
          >
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <Trophy
                size={20}
                style={{ color: "#fbbf24", filter: "drop-shadow(0 0 10px rgba(251,191,36,0.48))" }}
              />
              <h2 style={{ fontSize: 16, fontWeight: 600, color: "white", lineHeight: 1.1 }}>
                Recent Achievements
              </h2>
            </div>
            <button
              type="button"
              aria-label="View all achievements"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                fontSize: 13,
                fontWeight: 600,
                color: "#a78bfa",
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: 0,
              }}
            >
              View all
              <ChevronRight size={16} />
            </button>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {achievements.map((a) => (
              <div
                key={a.title}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "12px 14px",
                  borderRadius: 8,
                  border: "1px solid transparent",
                  background: "transparent",
                }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: "50%",
                    background:
                      "radial-gradient(circle, rgba(251,191,36,0.34), rgba(120,53,15,0.30))",
                    border: "1px solid rgba(245,158,11,0.36)",
                    boxShadow:
                      "0 0 16px rgba(245,158,11,0.16), inset 0 1px 0 rgba(255,255,255,0.12)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <a.Icon
                    size={18}
                    style={{ color: a.color, filter: "drop-shadow(0 0 6px rgba(251,191,36,0.65))" }}
                  />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: 14, fontWeight: 600, color: "white" }}>{a.title}</p>
                  <p
                    style={{
                      fontSize: 12,
                      color: "rgba(255,255,255,0.52)",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      marginTop: 2,
                    }}
                  >
                    {a.desc}
                  </p>
                </div>
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 700,
                    color: "#22c55e",
                    whiteSpace: "nowrap",
                    flexShrink: 0,
                  }}
                >
                  +{a.xp} XP
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </aside>
  );
}
