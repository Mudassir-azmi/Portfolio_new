"use client";

import { useEffect, useRef } from "react";
import { isLowPower, useFx } from "@/components/reality/reality";
import { FX } from "@/lib/effects-config";

type Particle = { x: number; y: number; vx: number; vy: number; r: number; c: string };

const COLORS = ["rgba(245,245,245,0.35)", "rgba(245,245,245,0.2)", "rgba(255,36,76,0.7)", "rgba(0,229,255,0.7)"];

// Lightweight canvas particles that drift and move away from the pointer.
// Stops when off screen or the tab is hidden; off in Clean mode, with reduced
// motion, and on low-power devices.
export default function ParticleField({ density = FX.particles.density, className = "" }: { density?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const fx = useFx();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !fx || isLowPower()) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0, h = 0, frame = 0, visible = true;
    let particles: Particle[] = [];
    const pointer = { x: -9999, y: -9999 };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      w = r.width;
      h = r.height;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(FX.particles.max, Math.round(w * h * density));
      particles = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.15,
        vy: (Math.random() - 0.5) * 0.15 - 0.05,
        r: 0.6 + Math.random() * 1.4,
        c: COLORS[i % 9 === 0 ? 2 : i % 7 === 0 ? 3 : i % 2],
      }));
    };

    const step = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of particles) {
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const d2 = dx * dx + dy * dy;
        const R = FX.particles.repelRadius;
        if (d2 < R * R && d2 > 0.01) {
          const f = (1 - Math.sqrt(d2) / R) * 0.6;
          p.vx += (dx / Math.sqrt(d2)) * f;
          p.vy += (dy / Math.sqrt(d2)) * f;
        }
        p.vx *= 0.95;
        p.vy *= 0.95;
        p.x += p.vx + 0.02;
        p.y += p.vy - 0.08;
        if (p.x < -5) p.x = w + 5;
        if (p.x > w + 5) p.x = -5;
        if (p.y < -5) p.y = h + 5;
        if (p.y > h + 5) p.y = -5;
        ctx.fillStyle = p.c;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      frame = visible && !document.hidden ? requestAnimationFrame(step) : 0;
    };
    const start = () => {
      if (!frame && visible && !document.hidden) frame = requestAnimationFrame(step);
    };

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
    };
    const onLeave = () => {
      pointer.x = pointer.y = -9999;
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    });
    const ro = new ResizeObserver(resize);

    resize();
    io.observe(canvas);
    ro.observe(canvas);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", start);
    start();

    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", start);
      ctx.clearRect(0, 0, w, h);
    };
  }, [fx, density]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-500 clean:opacity-0 ${className}`}
    />
  );
}
