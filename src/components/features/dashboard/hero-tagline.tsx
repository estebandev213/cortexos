"use client";

import { useEffect, useRef, useState } from "react";

// ─── Tagline variants ─────────────────────────────────────────────────────────

const TAGLINES = [
  "Let's continue building your future. ✨",
  "Every concept mastered brings you closer. 🚀",
  "Knowledge compounds — keep the streak alive. 🔥",
  "Your roadmap is waiting. Let's make progress. 🗺️",
  "Small steps today, giant leaps tomorrow. 🌱",
  "The best time to learn was yesterday. Now is second best. ⏱️",
  "Consistency beats intensity — keep showing up. 💡",
  "You're building something remarkable. ⚡",
];

// ─── Timing helpers ───────────────────────────────────────────────────────────

/** Returns a random integer in [min, max]. */
function rand(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Per-character typing delay to create a frenetic, alive feel:
 * – Spaces & punctuation get a short "thinking pause"
 * – Regular chars burst between 14–38 ms
 * – Occasionally (5 % chance) a random micro-stutter of ~80 ms
 */
function charDelay(ch: string): number {
  if (Math.random() < 0.05) return rand(70, 110); // rare stutter
  if (" \t".includes(ch)) return rand(40, 80); // word-boundary pause
  if (".,!?—–".includes(ch)) return rand(55, 95); // punctuation pause
  return rand(14, 42); // normal burst
}

const ERASE_INTERVAL_MS = 9; // uniform fast erase
const HOLD_MS = 30_000; // 1 minute hold

// ─── Component ────────────────────────────────────────────────────────────────

export function HeroTagline() {
  const [displayed, setDisplayed] = useState("");
  const [phase, setPhase] = useState<"typing" | "hold" | "erasing">("typing");

  const variantRef = useRef(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;

    function delay(ms: number): Promise<void> {
      return new Promise((resolve) => {
        timeoutRef.current = setTimeout(resolve, ms);
      });
    }

    async function runCycle() {
      while (!cancelled) {
        const target = TAGLINES[variantRef.current]!;

        // ── Phase 1: frenetic type-in ────────────────────────────────────────
        setPhase("typing");
        for (let i = 1; i <= target.length; i++) {
          if (cancelled) return;
          setDisplayed(target.slice(0, i));
          await delay(charDelay(target[i - 1]!));
          if (cancelled) return;
        }

        // ── Phase 2: hold 1 minute ───────────────────────────────────────────
        setPhase("hold");
        await delay(HOLD_MS);
        if (cancelled) return;

        // ── Phase 3: fast erase ──────────────────────────────────────────────
        setPhase("erasing");
        for (let i = target.length - 1; i >= 0; i--) {
          if (cancelled) return;
          setDisplayed(target.slice(0, i));
          await delay(ERASE_INTERVAL_MS);
          if (cancelled) return;
        }

        // ── Next variant immediately ─────────────────────────────────────────
        variantRef.current = (variantRef.current + 1) % TAGLINES.length;
      }
    }

    void runCycle();

    return () => {
      cancelled = true;
      if (timeoutRef.current !== null) clearTimeout(timeoutRef.current);
    };
  }, []);

  return (
    <p
      style={{
        fontSize: 15,
        color: "rgba(255,255,255,0.45)",
        marginTop: 6,
        minHeight: "1.5em",
      }}
    >
      {displayed}
      <span
        aria-hidden
        style={{
          display: "inline-block",
          width: "2px",
          height: "0.9em",
          background: "rgba(255,255,255,0.55)",
          verticalAlign: "text-bottom",
          marginLeft: "2px",
          borderRadius: "1px",
          animation: phase === "hold" ? "cursor-blink 0.7s step-end infinite" : "none",
          opacity: phase === "erasing" ? 0 : 1,
          transition: "opacity 0.08s",
        }}
      />
      <style>{`
        @keyframes cursor-blink {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0; }
        }
      `}</style>
    </p>
  );
}
