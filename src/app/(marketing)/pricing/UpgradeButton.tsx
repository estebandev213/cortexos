"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { createCheckoutSession } from "@/server/actions/stripe";

export function UpgradeButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      const { url, error } = await createCheckoutSession();
      if (error) {
        if (error === "Already on Pro plan") {
          router.push("/dashboard");
        }
        return;
      }
      if (url) router.push(url);
    });
  }

  return (
    <button
      onClick={handleClick}
      disabled={isPending}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        width: "100%",
        height: 44,
        borderRadius: 10,
        background: "linear-gradient(135deg, #10b981, #059669)",
        color: "white",
        border: "none",
        fontSize: 15,
        fontWeight: 500,
        letterSpacing: "-0.01em",
        cursor: isPending ? "not-allowed" : "pointer",
        opacity: isPending ? 0.7 : 1,
        boxShadow: "0 0 24px rgba(16,185,129,0.35)",
        transition: "opacity 150ms ease, box-shadow 150ms ease",
      }}
    >
      {isPending ? (
        <>
          <Loader2 size={16} className="animate-spin" />
          Redirecting…
        </>
      ) : (
        "Upgrade to Pro"
      )}
    </button>
  );
}
