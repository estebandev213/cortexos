"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Database,
  BookOpen,
  Brain,
  Layers,
  BookMarked,
  MoreHorizontal,
  ArrowRight,
  type LucideIcon,
} from "lucide-react";
import type { RoadmapWithStats } from "@/server/queries/dashboard";

// ─── Style helpers ────────────────────────────────────────────────────────────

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
  if (s.includes("dev") || s.includes("code") || s.includes("program")) return ROADMAP_STYLES[3]!;
  if (s.includes("math") || s.includes("algo")) return ROADMAP_STYLES[4]!;
  return ROADMAP_STYLES[index % ROADMAP_STYLES.length]!;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function timeAgo(weeks: number | null): string {
  if (!weeks) return "";
  if (weeks < 2) return "1w ago";
  return `${weeks}w ago`;
}

function RoadmapListCard({ roadmap, index }: { roadmap: RoadmapWithStats; index: number }) {
  const style = getRoadmapStyle(index, roadmap.subjectTitle);
  const { Icon, rgb, color, bg, borderColor } = style;
  const pct =
    roadmap.totalConcepts > 0
      ? Math.round((roadmap.masteredConcepts / roadmap.totalConcepts) * 100)
      : 0;

  return (
    <div
      className="ds-card"
      style={{
        padding: "20px 22px",
        position: "relative",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        minHeight: 140,
        gap: 14,
        background: "rgba(255,255,255,0.05)",
        border: "1px solid rgba(255,255,255,0.09)",
        boxShadow: `0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.13), 0 0 0 1px rgba(${rgb},0.06)`,
      }}
    >
      {/* Radial accent gradient — same as StatCard */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse at 100% 100%, rgba(${rgb},0.18) 0%, transparent 65%)`,
          pointerEvents: "none",
        }}
      />

      {/* Top row: title + subject (left) | status badge + icon (right) */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 12,
          zIndex: 1,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0, flex: 1 }}>
          <p
            style={{
              fontSize: 16,
              fontWeight: 600,
              color: "white",
              lineHeight: 1.25,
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
            <span style={{ fontSize: 12, color: "rgba(255,255,255,0.4)" }}>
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

      {/* Bottom row: progress + continue */}
      <div style={{ zIndex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
        {/* Progress bar */}
        <div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 11,
              color: "rgba(255,255,255,0.35)",
              marginBottom: 6,
            }}
          >
            <span>
              {roadmap.masteredConcepts}/{roadmap.totalConcepts} concepts mastered
            </span>
            <span style={{ fontWeight: 500, color: "rgba(255,255,255,0.55)" }}>{pct}%</span>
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
                background: `linear-gradient(90deg, ${color}, rgba(${rgb},0.55))`,
                borderRadius: 9999,
                transition: "width 600ms cubic-bezier(0.4,0,0.2,1)",
              }}
            />
          </div>
        </div>

        {/* Footer: time ago + actions */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          {roadmap.estimatedWeeks ? (
            <span style={{ fontSize: 12, color: "rgba(255,255,255,0.28)" }}>
              {timeAgo(roadmap.estimatedWeeks)}
            </span>
          ) : (
            <span />
          )}

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.07)",
                borderRadius: 6,
                width: 28,
                height: 28,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                color: "rgba(255,255,255,0.3)",
              }}
              aria-label="More options"
            >
              <MoreHorizontal size={14} />
            </button>

            <Link href={`/dashboard/roadmap/${roadmap.id}`} style={{ textDecoration: "none" }}>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 13px",
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 500,
                  color: color,
                  background: bg,
                  border: `1px solid ${borderColor}`,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                  transition: "background 150ms ease",
                }}
              >
                Continue <ArrowRight size={13} />
              </span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main client component ────────────────────────────────────────────────────

const TABS = ["All Roadmaps", "My Roadmaps", "Completed"] as const;
type Tab = (typeof TABS)[number];

const PAGE_SIZE = 5;

export function RoadmapsClient({ roadmaps }: { roadmaps: RoadmapWithStats[] }) {
  const [activeTab, setActiveTab] = useState<Tab>("All Roadmaps");
  const [activeSubject, setActiveSubject] = useState<string>("All");
  const [page, setPage] = useState(1);

  // Derive unique subjects
  const subjects = useMemo(() => {
    const s = new Set<string>();
    roadmaps.forEach((r) => {
      if (r.subjectTitle) s.add(r.subjectTitle);
    });
    return ["All", ...Array.from(s)];
  }, [roadmaps]);

  // Filter by tab
  const tabFiltered = useMemo(() => {
    if (activeTab === "Completed") return roadmaps.filter((r) => r.status === "completed");
    if (activeTab === "My Roadmaps") return roadmaps.filter((r) => r.status !== "archived");
    return roadmaps;
  }, [roadmaps, activeTab]);

  // Filter by subject
  const subjectFiltered = useMemo(() => {
    if (activeSubject === "All") return tabFiltered;
    return tabFiltered.filter((r) => r.subjectTitle === activeSubject);
  }, [tabFiltered, activeSubject]);

  const totalPages = Math.max(1, Math.ceil(subjectFiltered.length / PAGE_SIZE));
  const paginated = subjectFiltered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function handleTabChange(t: Tab) {
    setActiveTab(t);
    setPage(1);
  }

  function handleSubjectChange(s: string) {
    setActiveSubject(s);
    setPage(1);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
      {/* Tabs */}
      <div
        style={{
          display: "flex",
          gap: 0,
          borderBottom: "1px solid rgba(255,255,255,0.07)",
          marginBottom: 24,
        }}
      >
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => handleTabChange(tab)}
            style={{
              padding: "10px 18px",
              fontSize: 14,
              fontWeight: 500,
              background: "none",
              border: "none",
              cursor: "pointer",
              color: activeTab === tab ? "white" : "rgba(255,255,255,0.4)",
              borderBottom: activeTab === tab ? "2px solid #10b981" : "2px solid transparent",
              marginBottom: -1,
              transition: "color 150ms ease, border-color 150ms ease",
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Subject filter chips + sort */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 20,
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {subjects.map((s) => (
            <button
              key={s}
              onClick={() => handleSubjectChange(s)}
              style={{
                padding: "6px 14px",
                fontSize: 13,
                fontWeight: 500,
                borderRadius: 8,
                cursor: "pointer",
                transition: "all 150ms ease",
                border:
                  activeSubject === s
                    ? "1px solid rgba(16,185,129,0.4)"
                    : "1px solid rgba(255,255,255,0.08)",
                background:
                  activeSubject === s ? "rgba(16,185,129,0.12)" : "rgba(255,255,255,0.04)",
                color: activeSubject === s ? "#10b981" : "rgba(255,255,255,0.55)",
              }}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Sort dropdown */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "6px 14px",
            borderRadius: 8,
            border: "1px solid rgba(255,255,255,0.08)",
            background: "rgba(255,255,255,0.04)",
            fontSize: 13,
            color: "rgba(255,255,255,0.55)",
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          Recently Updated
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path
              d="M2 4l4 4 4-4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {/* List */}
      {paginated.length === 0 ? (
        <div className="ds-card" style={{ padding: "64px 24px", textAlign: "center" }}>
          <p style={{ fontSize: 14, color: "rgba(255,255,255,0.5)", fontWeight: 500 }}>
            No roadmaps found
          </p>
          <p style={{ fontSize: 12, color: "rgba(255,255,255,0.25)", marginTop: 4 }}>
            Try a different filter or import content to get started.
          </p>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
            gap: 14,
          }}
        >
          {paginated.map((roadmap, i) => (
            <RoadmapListCard
              key={roadmap.id}
              roadmap={roadmap}
              index={(page - 1) * PAGE_SIZE + i}
            />
          ))}
        </div>
      )}

      {/* Pagination footer */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginTop: 24,
          fontSize: 13,
          color: "rgba(255,255,255,0.3)",
        }}
      >
        <span>
          Showing {Math.min((page - 1) * PAGE_SIZE + 1, subjectFiltered.length)} to{" "}
          {Math.min(page * PAGE_SIZE, subjectFiltered.length)} of {subjectFiltered.length} roadmaps
        </span>

        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              border: "1px solid rgba(255,255,255,0.08)",
              background: "rgba(255,255,255,0.04)",
              color: page === 1 ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: page === 1 ? "not-allowed" : "pointer",
            }}
            aria-label="Previous page"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path
                d="M9 11L5 7l4-4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((p) => (
            <button
              key={p}
              onClick={() => setPage(p)}
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                border:
                  p === page
                    ? "1px solid rgba(16,185,129,0.4)"
                    : "1px solid rgba(255,255,255,0.08)",
                background: p === page ? "#10b981" : "rgba(255,255,255,0.04)",
                color: p === page ? "white" : "rgba(255,255,255,0.5)",
                fontWeight: p === page ? 600 : 400,
                fontSize: 13,
                cursor: "pointer",
                transition: "all 150ms ease",
              }}
            >
              {p}
            </button>
          ))}

          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              border: "1px solid rgba(255,255,255,0.08)",
              background: "rgba(255,255,255,0.04)",
              color: page === totalPages ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: page === totalPages ? "not-allowed" : "pointer",
            }}
            aria-label="Next page"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path
                d="M5 3l4 4-4 4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
