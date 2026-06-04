"use client";
import { useState } from "react";

export function HoursSlider({ defaultValue = 4 }: { defaultValue?: number }) {
  const [value, setValue] = useState(defaultValue);
  const pct = ((value - 1) / 7) * 100;

  return (
    <div className="space-y-5">
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
        <p className="block text-sm font-medium text-foreground">Hours available per week</p>
        <span style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.03em", color: "#10b981" }}>
          {value}
          <span
            style={{
              fontSize: 12,
              fontWeight: 400,
              color: "rgba(255,255,255,0.35)",
              marginLeft: 3,
            }}
          >
            {value === 1 ? "hr" : "hrs"}
          </span>
        </span>
      </div>

      <div style={{ paddingTop: 8, display: "flex", flexDirection: "column", gap: 8 }}>
        <input
          type="range"
          id="weeklyHoursAvailable"
          name="weeklyHoursAvailable"
          min={1}
          max={8}
          value={value}
          onChange={(e) => setValue(Number(e.target.value))}
          className="ds-slider"
          style={{
            background: `linear-gradient(to right, #10b981 ${pct}%, rgba(255,255,255,0.08) ${pct}%)`,
          }}
        />

        <div style={{ display: "flex", justifyContent: "space-between" }}>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setValue(n)}
              style={{
                fontSize: 11,
                color: n === value ? "#10b981" : "rgba(255,255,255,0.2)",
                fontWeight: n === value ? 600 : 400,
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: 0,
                transition: "color 150ms ease",
                minWidth: 20,
                textAlign: "center",
              }}
            >
              {n}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
