"use client";

import { useEffect, useState } from "react";
import { REALITY_EVENT, useReducedMotion, type Reality } from "@/components/reality/reality";
import { FX } from "@/lib/effects-config";

// Short sweep across the screen when the visitor switches Reality Mode.
// Into Glitch: red/cyan bars. Into Clean: a single light bar.
export default function RealityWipe() {
  const reduced = useReducedMotion();
  const [wipe, setWipe] = useState<{ to: Reality; n: number } | null>(null);

  useEffect(() => {
    if (reduced) return;
    let t = 0;
    const onSwitch = (e: Event) => {
      const to = (e as CustomEvent<Reality>).detail;
      setWipe((w) => ({ to, n: (w?.n ?? 0) + 1 }));
      window.clearTimeout(t);
      t = window.setTimeout(() => setWipe(null), FX.wipe.length + 120);
    };
    window.addEventListener(REALITY_EVENT, onSwitch);
    return () => {
      window.removeEventListener(REALITY_EVENT, onSwitch);
      window.clearTimeout(t);
    };
  }, [reduced]);

  if (!wipe) return null;
  const bars = wipe.to === "glitch" ? ["bg-signal", "bg-pulse", "bg-void"] : ["bg-ink", "bg-void"];
  return (
    <div key={wipe.n} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[96] overflow-hidden">
      {bars.map((c, i) => (
        <div
          key={c}
          className={`absolute inset-y-0 -left-1/4 w-[150%] animate-wipe ${c}`}
          style={{ animationDuration: `${FX.wipe.length}ms`, animationDelay: `${i * 50}ms` }}
        />
      ))}
    </div>
  );
}
