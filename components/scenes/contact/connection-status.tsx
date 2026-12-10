"use client";

import { useEffect, useRef, useState } from "react";

// Handshake log that runs once when the terminal scrolls into view.
export default function ConnectionStatus({ node }: { node: string }) {
  const lines = [
    "> HANDSHAKE INITIATED",
    `> ROUTING VIA NODE ${node.toUpperCase()}`,
    "> ENCRYPTION LAYER ACTIVE",
    "> CHANNEL OPEN. AWAITING INPUT",
  ];
  const ref = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const instant =
      document.documentElement.getAttribute("data-reality") === "clean" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let timer = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (instant) return setStep(lines.length);
      let i = 0;
      const tick = () => {
        i++;
        setStep(i);
        if (i < lines.length) timer = window.setTimeout(tick, 420);
      };
      tick();
    }, { threshold: 0.4 });
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
    };
  }, [lines.length]);

  const connected = step >= lines.length;
  return (
    <div ref={ref} className="font-mono text-xs tracking-[0.08em]">
      <p className="flex items-center gap-2.5">
        <span className="relative flex size-2.5">
          {connected && <span className="absolute inline-flex size-full animate-ping rounded-full bg-pulse opacity-60 clean:hidden" />}
          <span className={`relative inline-flex size-2.5 rounded-full ${connected ? "bg-pulse" : "animate-blink bg-signal"}`} />
        </span>
        <span className={connected ? "text-pulse" : "text-signal"} role="status">
          {connected ? "CONNECTION ESTABLISHED" : "CONNECTING…"}
        </span>
      </p>
      <ol className="mt-4 flex min-h-[6.5em] flex-col gap-1 text-dim" aria-hidden="true">
        {lines.slice(0, step).map((l, i) => (
          <li key={i} className={i === lines.length - 1 ? "text-ink" : ""}>
            {l}
          </li>
        ))}
      </ol>
    </div>
  );
}
