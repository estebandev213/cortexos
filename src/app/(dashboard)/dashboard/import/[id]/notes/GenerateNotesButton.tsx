"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { generateNotesAction } from "@/server/actions/notes";

export function GenerateNotesButton({
  importId,
  label = "Generate Notes",
}: {
  importId: string;
  label?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleClick() {
    setError(null);
    startTransition(async () => {
      const result = await generateNotesAction(importId);
      if (result.success) {
        router.refresh();
      } else {
        setError(result.error ?? "Failed to generate notes");
      }
    });
  }

  return (
    <div>
      <button
        onClick={handleClick}
        disabled={isPending}
        style={{
          background: isPending ? "rgba(99,102,241,0.4)" : "#6366f1",
          border: "1px solid rgba(99,102,241,0.5)",
          boxShadow: isPending ? "none" : "0 0 20px rgba(99,102,241,0.3)",
          color: "white",
          borderRadius: 8,
          padding: "10px 20px",
          fontSize: 14,
          fontWeight: 500,
          cursor: isPending ? "not-allowed" : "pointer",
          transition: "all 0.15s ease",
        }}
      >
        {isPending ? "Generating…" : label}
      </button>
      {error && <p style={{ fontSize: 13, color: "#f87171", marginTop: 10 }}>{error}</p>}
    </div>
  );
}
