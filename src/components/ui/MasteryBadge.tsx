import type { CSSProperties } from "react";

type MasteryLevel = "unseen" | "learning" | "reviewing" | "mastered";

const styles: Record<MasteryLevel, CSSProperties> = {
  unseen: {
    background: "rgba(255,255,255,0.04)",
    color: "rgba(255,255,255,0.25)",
  },
  learning: {
    background: "rgba(245,158,11,0.12)",
    color: "#fbbf24",
    boxShadow: "0 0 8px rgba(245,158,11,0.15)",
  },
  reviewing: {
    background: "rgba(16,185,129,0.12)",
    color: "#10b981",
    boxShadow: "0 0 8px rgba(16,185,129,0.15)",
  },
  mastered: {
    background: "rgba(34,197,94,0.12)",
    color: "#4ade80",
    boxShadow: "0 0 8px rgba(34,197,94,0.15)",
  },
};

const labels: Record<MasteryLevel, string> = {
  unseen: "Unseen",
  learning: "Learning",
  reviewing: "Reviewing",
  mastered: "Mastered",
};

export function MasteryBadge({ level }: { level: string }) {
  const key: MasteryLevel = level in styles ? (level as MasteryLevel) : "unseen";
  return (
    <span
      style={{
        ...styles[key],
        fontSize: 11,
        padding: "2px 8px",
        borderRadius: 9999,
        fontWeight: 500,
        display: "inline-flex",
        alignItems: "center",
        flexShrink: 0,
        whiteSpace: "nowrap",
      }}
    >
      {labels[key]}
    </span>
  );
}
