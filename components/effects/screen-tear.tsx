"use client";

import { useEffect, useState } from "react";
import { isLowPower, useFx } from "@/components/reality/reality";
import { FX } from "@/lib/effects-config";

type Strip = { top: number; height: number; shift: number; tint: "signal" | "pulse" | "none" };

// A rare, brief screen tear (about once a minute, Glitch mode only).
// Skipped while the tab is hidden, the boot intro or a dialog is open,
// or a portal jump is running.
export default function ScreenTear() {
  const fx = useFx();
  const [strips, setStrips] = useState<Strip[] | null>(null);

  useEffect(() => {
    if (!fx || isLowPower()) return;
    let wait = 0;
    let end = 0;

    const busy = () =>
      document.hidden ||
      document.documentElement.style.overflow === "hidden" ||
      !!document.querySelector("dialog[open], [data-fragment], [data-reconstruct]");

    const schedule = () => {
      const { every, jitter } = FX.tear;
      wait = window.setTimeout(fire, every * (1 - jitter + Math.random() * jitter * 2));
    };
    const fire = () => {
      if (!busy()) {
        const count = 2 + ((Math.random() * 3) | 0);
        setStrips(
          Array.from({ length: count }, (_, i) => ({
            top: Math.random() * 92,
            height: 1 + Math.random() * (i === 0 ? 9 : 4),
            shift: (Math.random() - 0.5) * 60,
            tint: i % 3 === 0 ? "signal" : i % 3 === 1 ? "pulse" : "none",
          })),
        );
        end = window.setTimeout(() => setStrips(null), FX.tear.length);
      }
      schedule();
    };

    schedule();
    return () => {
      window.clearTimeout(wait);
      window.clearTimeout(end);
    };
  }, [fx]);

  if (!fx || !strips) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[95] overflow-hidden">
      {strips.map((s, i) => (
        <div
          key={i}
          className={`absolute inset-x-0 backdrop-invert backdrop-hue-rotate-90 backdrop-saturate-200 ${
            s.tint === "signal" ? "border-y border-signal/80 bg-signal/10" : s.tint === "pulse" ? "border-y border-pulse/70 bg-pulse/10" : ""
          }`}
          style={{ top: `${s.top}%`, height: `${s.height}%`, transform: `translateX(${s.shift}px)` }}
        />
      ))}
    </div>
  );
}
