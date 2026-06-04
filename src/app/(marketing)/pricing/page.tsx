import Link from "next/link";
import { Check } from "lucide-react";
import { UpgradeButton } from "./UpgradeButton";

const freeFeatures = [
  "2 subjects",
  "3 imports per month",
  "AI roadmap generation",
  "Basic active recall",
  "Spaced repetition",
];

const proFeatures = [
  "Unlimited subjects",
  "Unlimited imports",
  "Everything in Free",
  "Level test + AI diagnosis",
  "Priority weak-topic flagging",
  "Advanced activity types",
  "Early access to new features",
];

function FeatureItem({ label }: { label: string }) {
  return (
    <li
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        fontSize: 14,
        color: "rgba(255,255,255,0.7)",
        paddingBottom: 8,
      }}
    >
      <Check size={15} style={{ color: "#10b981", flexShrink: 0 }} />
      {label}
    </li>
  );
}

export default function PricingPage() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "64px 24px",
      }}
    >
      <div style={{ maxWidth: 800, width: "100%" }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 48 }}>
          <p
            style={{
              fontSize: 11,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: "#10b981",
              fontWeight: 600,
              marginBottom: 16,
            }}
          >
            PRICING
          </p>
          <h1
            style={{
              fontSize: 42,
              fontWeight: 700,
              color: "white",
              letterSpacing: "-0.03em",
              marginBottom: 12,
              lineHeight: 1.1,
            }}
          >
            Simple, transparent pricing
          </h1>
          <p style={{ fontSize: 16, color: "rgba(255,255,255,0.45)", lineHeight: 1.6 }}>
            Start free. Upgrade when you&apos;re ready.
          </p>
        </div>

        {/* Cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 20,
          }}
        >
          {/* Free card */}
          <div
            style={{
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 16,
              padding: 28,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div style={{ marginBottom: 24 }}>
              <h2
                style={{
                  fontSize: 20,
                  fontWeight: 600,
                  color: "white",
                  marginBottom: 8,
                }}
              >
                Free
              </h2>
              <p
                style={{
                  fontSize: 30,
                  fontWeight: 700,
                  color: "white",
                  letterSpacing: "-0.02em",
                  marginBottom: 6,
                }}
              >
                $0
                <span style={{ fontSize: 15, fontWeight: 400, color: "rgba(255,255,255,0.4)" }}>
                  {" "}
                  / forever
                </span>
              </p>
              <p style={{ fontSize: 13, color: "rgba(255,255,255,0.4)" }}>Perfect to get started</p>
            </div>

            <ul style={{ listStyle: "none", padding: 0, margin: 0, flex: 1, marginBottom: 24 }}>
              {freeFeatures.map((f) => (
                <FeatureItem key={f} label={f} />
              ))}
            </ul>

            <Link href="/signup" style={{ textDecoration: "none" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "100%",
                  height: 44,
                  borderRadius: 10,
                  background: "transparent",
                  color: "rgba(255,255,255,0.7)",
                  border: "1px solid rgba(255,255,255,0.15)",
                  fontSize: 15,
                  fontWeight: 500,
                  cursor: "pointer",
                  transition: "border-color 150ms ease, color 150ms ease",
                }}
              >
                Get started free
              </div>
            </Link>
          </div>

          {/* Pro card */}
          <div
            style={{
              background: "rgba(16,185,129,0.06)",
              border: "1px solid rgba(16,185,129,0.3)",
              borderRadius: 16,
              padding: 28,
              display: "flex",
              flexDirection: "column",
              position: "relative",
              boxShadow: "0 0 40px rgba(16,185,129,0.08)",
            }}
          >
            {/* Most Popular badge */}
            <div
              style={{
                position: "absolute",
                top: 20,
                right: 20,
                background: "rgba(99,102,241,0.2)",
                border: "1px solid rgba(99,102,241,0.4)",
                color: "#a5b4fc",
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.04em",
                padding: "3px 10px",
                borderRadius: 9999,
              }}
            >
              Most Popular
            </div>

            <div style={{ marginBottom: 24 }}>
              <h2
                style={{
                  fontSize: 20,
                  fontWeight: 600,
                  color: "white",
                  marginBottom: 8,
                }}
              >
                Pro
              </h2>
              <p
                style={{
                  fontSize: 30,
                  fontWeight: 700,
                  color: "white",
                  letterSpacing: "-0.02em",
                  marginBottom: 6,
                }}
              >
                $9.99
                <span style={{ fontSize: 15, fontWeight: 400, color: "rgba(255,255,255,0.4)" }}>
                  {" "}
                  / month
                </span>
              </p>
              <p style={{ fontSize: 13, color: "rgba(255,255,255,0.4)" }}>For serious learners</p>
            </div>

            <ul style={{ listStyle: "none", padding: 0, margin: 0, flex: 1, marginBottom: 24 }}>
              {proFeatures.map((f) => (
                <FeatureItem key={f} label={f} />
              ))}
            </ul>

            <UpgradeButton />
          </div>
        </div>
      </div>
    </div>
  );
}
