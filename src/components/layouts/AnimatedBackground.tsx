"use client";

import { useEffect, useRef } from "react";

/**
 * AnimatedBackground
 *
 * Renders a canvas-based live gradient background that animates
 * soft radial "orbs" in the emerald/teal palette of the design
 * system. Sits fixed behind all content with pointer-events: none.
 */
export function AnimatedBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let t = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    /** Orbs definition — each has base position, amplitude, frequency, size, colour */
    const orbs = [
      // Large primary orb – top-left anchor (matches old static gradient)
      {
        xBase: 0.08,
        yBase: -0.05,
        xAmp: 0.06,
        yAmp: 0.07,
        xFreq: 0.00028,
        yFreq: 0.00021,
        radius: 0.55,
        color: "rgba(16,185,129,0.22)",
      },
      // Secondary orb – bottom-right
      {
        xBase: 1.05,
        yBase: 1.08,
        xAmp: 0.05,
        yAmp: 0.05,
        xFreq: 0.00019,
        yFreq: 0.00033,
        radius: 0.45,
        color: "rgba(16,185,129,0.13)",
      },
      // Accent orb – drifting centre
      {
        xBase: 0.55,
        yBase: 0.45,
        xAmp: 0.12,
        yAmp: 0.1,
        xFreq: 0.00014,
        yFreq: 0.00017,
        radius: 0.3,
        color: "rgba(6,78,59,0.12)",
      },
      // Subtle teal shimmer – upper-right
      {
        xBase: 0.8,
        yBase: 0.1,
        xAmp: 0.08,
        yAmp: 0.06,
        xFreq: 0.00022,
        yFreq: 0.00012,
        radius: 0.28,
        color: "rgba(20,184,166,0.09)",
      },
      // Deep blue-green undertone – mid-left
      {
        xBase: 0.15,
        yBase: 0.65,
        xAmp: 0.07,
        yAmp: 0.09,
        xFreq: 0.00016,
        yFreq: 0.00025,
        radius: 0.32,
        color: "rgba(5,150,105,0.08)",
      },
    ];

    const draw = (timestamp: number) => {
      t = timestamp;
      const W = canvas.width;
      const H = canvas.height;

      // Clear with base colour
      ctx.clearRect(0, 0, W, H);

      // Solid deep background
      ctx.fillStyle = "#060e0b";
      ctx.fillRect(0, 0, W, H);

      // Draw each orb as a radial gradient blended atop
      for (const orb of orbs) {
        const cx = (orb.xBase + Math.sin(t * orb.xFreq) * orb.xAmp) * W;
        const cy = (orb.yBase + Math.cos(t * orb.yFreq) * orb.yAmp) * H;
        const r = orb.radius * Math.max(W, H);

        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        grad.addColorStop(0, orb.color);
        grad.addColorStop(1, "rgba(0,0,0,0)");

        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(cx, cy, r, r * 0.75, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Subtle noise-like grain overlay via semi-transparent mesh lines
      // (cheap approximation — keeps GPU load minimal)
      ctx.save();
      ctx.globalAlpha = 0.018;
      ctx.strokeStyle = "rgba(255,255,255,1)";
      ctx.lineWidth = 0.5;
      const step = 80;
      for (let x = 0; x < W; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let y = 0; y < H; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      ctx.restore();

      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 0,
      }}
    />
  );
}
