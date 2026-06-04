"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Search, Moon, Bell, ChevronRight } from "lucide-react";

export function TopBar({ continueLearningHref }: { continueLearningHref: string | null }) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(([entry]) => setScrolled(!entry!.isIntersecting), {
      threshold: 0,
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {/* Sentinel: zero-height flow element that scrolls with content; exits viewport on any scroll */}
      <div ref={sentinelRef} style={{ height: 0, pointerEvents: "none" }} />

      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 20,
          height: 68,
          background: "rgba(5,12,9,0.28)",
          backdropFilter: "blur(20px) saturate(160%)",
          WebkitBackdropFilter: "blur(20px) saturate(160%)",
          borderBottom: scrolled ? "1px solid rgba(255,255,255,0.08)" : "1px solid transparent",
          transition: "border-color 200ms ease",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 40px",
          flexShrink: 0,
        }}
      >
        {/* Search */}
        <div
          style={{
            width: 520,
            height: 36,
            background: "rgba(255,255,255,0.04)",
            backdropFilter: "blur(24px) saturate(180%)",
            WebkitBackdropFilter: "blur(24px) saturate(180%)",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: 10,
            boxShadow:
              "0 8px 32px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.12), inset 0 -1px 0 rgba(255,255,255,0.04)",
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "0 18px",
            cursor: "text",
          }}
        >
          <Search size={18} style={{ color: "rgba(255,255,255,0.35)", flexShrink: 0 }} />
          <span style={{ fontSize: 14, color: "rgba(255,255,255,0.25)", flex: 1 }}>
            Search roadmaps, concepts...
          </span>
        </div>

        {/* Right actions */}
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button
            type="button"
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.08)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <Moon size={16} style={{ color: "white" }} />
          </button>

          <div style={{ position: "relative" }}>
            <button
              type="button"
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.08)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
            >
              <Bell size={16} style={{ color: "white" }} />
            </button>
            <span
              style={{
                position: "absolute",
                top: 4,
                right: 4,
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: "#22c55e",
              }}
            />
          </div>

          <Link
            href={continueLearningHref ?? "/dashboard/import"}
            style={{ textDecoration: "none" }}
          >
            <div
              style={{
                background: "linear-gradient(135deg, #6366f1 0%, #a855f7 60%, #ec4899 100%)",
                color: "white",
                fontSize: 13,
                fontWeight: 500,
                height: 36,
                padding: "0 16px",
                borderRadius: 8,
                display: "flex",
                alignItems: "center",
                gap: 6,
                whiteSpace: "nowrap",
                boxShadow: "0 0 18px rgba(139,92,246,0.45), inset 0 1px 0 rgba(255,255,255,0.15)",
              }}
            >
              Continue Learning <ChevronRight size={16} />
            </div>
          </Link>
        </div>
      </header>
    </>
  );
}
