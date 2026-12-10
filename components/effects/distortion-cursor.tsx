"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useFx } from "@/components/reality/reality";
import { FX } from "@/lib/effects-config";

const FINE = "(pointer: fine)";
const subscribeFine = (cb: () => void) => {
  const mq = window.matchMedia(FINE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

const INTERACTIVE = "[data-cursor], a, button, [role=button], label, summary, select";

// Custom cursor for Glitch mode on mouse/trackpad: a dot, a ring that trails it,
// and red/cyan echo rings. Over links and buttons the ring grows, and shows a
// label from data-cursor="..." (or VISIT for external links).
// The native cursor comes back over text fields and while a dialog is open (see globals.css).
export default function DistortionCursor() {
  const fx = useFx();
  const fine = useSyncExternalStore(subscribeFine, () => window.matchMedia(FINE).matches, () => false);
  const on = fx && fine;

  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const red = useRef<HTMLDivElement>(null);
  const cyan = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!on) return;
    const root = document.documentElement;
    root.classList.add("gd-cursor");

    const target = { x: -100, y: -100 };
    const pts = [{ x: -100, y: -100 }, { x: -100, y: -100 }, { x: -100, y: -100 }];
    const lags = [FX.cursor.ringLag, ...FX.cursor.trailLag];
    const els = [ring.current, red.current, cyan.current];
    let frame = 0;
    let hot = false;
    let down = false;

    const paint = () => {
      frame = 0;
      let moving = false;
      pts.forEach((p, i) => {
        p.x += (target.x - p.x) * lags[i];
        p.y += (target.y - p.y) * lags[i];
        if (Math.abs(target.x - p.x) + Math.abs(target.y - p.y) > 0.2) moving = true;
        const scale = (hot ? 1.8 : 1) * (down ? 0.8 : 1);
        els[i]?.style.setProperty("transform", `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, -50%) scale(${scale})`);
      });
      if (moving) frame = requestAnimationFrame(paint);
    };
    const kick = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      target.x = e.clientX;
      target.y = e.clientY;
      dot.current?.style.setProperty("transform", `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`);
      layer.current?.style.setProperty("opacity", "1");

      const el = (e.target as Element | null)?.closest?.<HTMLElement>(INTERACTIVE) ?? null;
      const text =
        el?.dataset.cursor ??
        (el instanceof HTMLAnchorElement && (el.target === "_blank" || el.origin !== location.origin) ? "visit" : "");
      hot = !!el && !el.matches(":disabled");
      if (label.current && label.current.textContent !== text) label.current.textContent = text;
      ring.current?.toggleAttribute("data-hot", hot);
      kick();
    };
    const onDown = () => {
      down = true;
      kick();
    };
    const onUp = () => {
      down = false;
      kick();
    };
    const onLeave = () => layer.current?.style.setProperty("opacity", "0");

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      root.classList.remove("gd-cursor");
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [on]);

  if (!on) return null;

  const base = "pointer-events-none fixed left-0 top-0 rounded-full will-change-transform";
  return (
    <div ref={layer} aria-hidden="true" className="gd-cursor-layer fixed inset-0 z-[100] opacity-0 transition-opacity duration-200 pointer-events-none">
      <div ref={red} className={`${base} size-8 border border-signal/50 mix-blend-screen`} />
      <div ref={cyan} className={`${base} size-8 border border-pulse/50 mix-blend-screen`} />
      <div
        ref={ring}
        className={`${base} flex size-8 items-center justify-center border border-ink/70 transition-[background-color,border-color] duration-200 data-[hot]:border-ink data-[hot]:bg-ink/10`}
      >
        <span ref={label} className="font-mono text-[6px] uppercase tracking-[0.12em] text-ink" />
      </div>
      <div ref={dot} className={`${base} size-1.5 bg-ink`} />
    </div>
  );
}
