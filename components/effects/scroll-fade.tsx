"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useFx } from "@/components/reality/reality";

// Sets --s (0 → 1) as the element scrolls out of view, for cinematic exits:
// e.g. style={{ opacity: "calc(1 - var(--s))" }}. No re-renders.
// Stays at 0 in Clean mode and with reduced motion.
export default function ScrollFade({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const fx = useFx();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!fx) {
      el.style.setProperty("--s", "0");
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const s = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
      el.style.setProperty("--s", s.toFixed(3));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [fx]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
